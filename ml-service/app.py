from flask import Flask, jsonify, request
import os
import io

import joblib
import numpy as np
import pandas as pd
import torch
from torchvision import models, transforms
from PIL import Image as PILImage

app = Flask("BidGenie ML Service")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PRICE_MODEL_PATH = os.path.join(BASE_DIR, "price_model.pkl")
FRAUD_MODEL_PATH = os.path.join(BASE_DIR, "fraud_model.pkl")
AUTOBID_MODEL_PATH = os.path.join(BASE_DIR, "autobid_model.pkl")
CATEGORY_ENCODER_PATH = os.path.join(BASE_DIR, "category_encoder.pkl")

NUMERIC_FEATURE_ORDER = [
    "starting_price",
    "total_bids",
    "unique_bidders",
    "duration",
    "bid_velocity",
    "price_growth_rate",
    "current_price_ratio",
    "velocity_pressure",
]


PRICE_MODEL = None
FRAUD_MODEL = None
AUTOBID_MODEL = None
CATEGORY_ENCODER = None
LOAD_ERROR = None


def derive_category(product_name: str) -> str:
    text = str(product_name or "").strip().lower()

    if any(keyword in text for keyword in [
        "iphone", "samsung", "laptop", "console", "tablet", "smartphone",
        "phone", "camera", "tv", "led", "digital", "theater", "home theater",
        "monitor", "headphone", "speaker"
    ]):
        return "electronics"
    if any(keyword in text for keyword in ["gold", "silver", "diamond", "platinum"]):
        return "precious"
    if any(keyword in text for keyword in ["art", "painting", "antique", "vintage"]):
        return "collectibles"
    return "other"


def _map_platform_category(category_name: str) -> str:
    """Map platform UI category names to ML category labels."""
    text = str(category_name or "").strip().lower()
    if text in ("electronics", "entertainment systems"):
        return "electronics"
    if text == "precious":
        return "precious"
    if text == "collectibles":
        return "collectibles"
    return "other"


def load_artifacts() -> None:
    global PRICE_MODEL, FRAUD_MODEL, AUTOBID_MODEL, CATEGORY_ENCODER, LOAD_ERROR

    # Price, fraud, and encoder are mandatory; autobid model is optional
    mandatory = [PRICE_MODEL_PATH, FRAUD_MODEL_PATH, CATEGORY_ENCODER_PATH]
    missing = [p for p in mandatory if not os.path.exists(p)]
    if missing:
        LOAD_ERROR = "Missing model artifacts: " + ", ".join(os.path.basename(p) for p in missing)
        return

    try:
        PRICE_MODEL = joblib.load(PRICE_MODEL_PATH)
        FRAUD_MODEL = joblib.load(FRAUD_MODEL_PATH)
        CATEGORY_ENCODER = joblib.load(CATEGORY_ENCODER_PATH)

        # Load dedicated autobid model if available, otherwise fall back to price model
        if os.path.exists(AUTOBID_MODEL_PATH):
            AUTOBID_MODEL = joblib.load(AUTOBID_MODEL_PATH)
        else:
            AUTOBID_MODEL = PRICE_MODEL
    except Exception as exc:
        LOAD_ERROR = f"Failed to load model artifacts: {exc}"


def _pick(payload: dict, keys):
    for key in keys:
        value = payload.get(key)
        if value is not None and value != "":
            return value
    return None


def _to_float(value, field_name: str):
    try:
        return float(value)
    except (TypeError, ValueError):
        raise ValueError(f"Invalid numeric value for '{field_name}'") from None


def _extract_feature_values(payload: dict, strict: bool = False):
    current_raw = _pick(payload, ["current_price", "currentPrice"])
    starting_raw = _pick(payload, ["starting_price", "startingPrice"])

    if current_raw is None and strict:
        raise ValueError("Missing required field: current_price")

    current_price = _to_float(current_raw, "current_price") if current_raw is not None else 0.0

    if starting_raw is None:
        bid_increment_raw = _pick(payload, ["bid_increment", "bidIncrement"])
        if bid_increment_raw is not None:
            bid_increment = _to_float(bid_increment_raw, "bid_increment")
            starting_price = max(0.0, current_price - bid_increment)
        elif strict:
            raise ValueError("Missing required field: starting_price")
        else:
            starting_price = current_price
    else:
        starting_price = _to_float(starting_raw, "starting_price")

    duration_raw = _pick(payload, ["duration"])
    if duration_raw is None:
        time_remaining_ms_raw = _pick(payload, ["timeRemainingMs", "time_remaining_ms"])
        time_remaining_raw = _pick(payload, ["time_remaining", "timeRemaining"])
        if time_remaining_ms_raw is not None:
            duration = _to_float(time_remaining_ms_raw, "timeRemainingMs") / 1000.0
        elif time_remaining_raw is not None:
            duration = _to_float(time_remaining_raw, "time_remaining")
        else:
            duration = 1.0
    else:
        duration = _to_float(duration_raw, "duration")

    duration = max(duration, 1.0)

    total_bids_raw = _pick(payload, ["total_bids", "totalBids", "bidCount", "bid_count"])
    unique_bidders_raw = _pick(payload, ["unique_bidders", "uniqueBidders"])
    bid_velocity_raw = _pick(payload, ["bid_velocity", "bidVelocity"])

    if total_bids_raw is None and bid_velocity_raw is not None:
        total_bids = _to_float(bid_velocity_raw, "bid_velocity") * duration
    elif total_bids_raw is None:
        total_bids = 1.0
    else:
        total_bids = _to_float(total_bids_raw, "total_bids")

    if unique_bidders_raw is None:
        unique_bidders = max(1.0, min(total_bids, 5.0))
    else:
        unique_bidders = _to_float(unique_bidders_raw, "unique_bidders")

    if bid_velocity_raw is None:
        bid_velocity = total_bids / max(duration, 1.0)
    else:
        bid_velocity = _to_float(bid_velocity_raw, "bid_velocity")

    growth_raw = _pick(payload, ["price_growth_rate", "priceGrowthRate"])
    if growth_raw is None:
        price_growth_rate = (current_price - starting_price) / max(starting_price, 1.0)
    else:
        price_growth_rate = _to_float(growth_raw, "price_growth_rate")

    current_price_ratio = current_price / max(starting_price, 1.0)
    velocity_pressure = bid_velocity * price_growth_rate

    product_name = _pick(payload, ["product_name", "productName", "Product_Name"])

    return {
        "starting_price": starting_price,
        "current_price": current_price,
        "total_bids": total_bids,
        "unique_bidders": unique_bidders,
        "duration": duration,
        "bid_velocity": bid_velocity,
        "price_growth_rate": price_growth_rate,
        "current_price_ratio": current_price_ratio,
        "velocity_pressure": velocity_pressure,
        "product_name": str(product_name or ""),
    }


def _build_feature_frame(payload: dict, model, strict: bool = False):
    values = _extract_feature_values(payload, strict=strict)

    # Use explicit category from backend if provided, otherwise derive from product name
    explicit_category = _pick(payload, ["category"])
    if explicit_category:
        category = _map_platform_category(explicit_category)
    else:
        category = derive_category(values["product_name"])
    category_input = pd.DataFrame({"category": [category]})
    encoded = CATEGORY_ENCODER.transform(category_input)
    category_columns = [f"category_{label}" for label in CATEGORY_ENCODER.categories_[0]]

    feature_map = {
        key: float(values[key]) for key in NUMERIC_FEATURE_ORDER
    }

    for idx, column in enumerate(category_columns):
        feature_map[column] = float(encoded[0][idx])

    model_columns = list(getattr(model, "feature_names_in_", feature_map.keys()))
    ordered = {column: float(feature_map.get(column, 0.0)) for column in model_columns}

    frame = pd.DataFrame([ordered], columns=model_columns)
    return frame, values


def _fraud_probability(features: pd.DataFrame) -> float:
    probabilities = FRAUD_MODEL.predict_proba(features)
    if probabilities.shape[1] == 1:
        # Classifier was trained on a single class — imbalanced dataset.
        single_class = int(FRAUD_MODEL.classes_[0])
        return float(1.0 if single_class == 1 else 0.0)

    raw_prob = float(probabilities[0][1])

    # Class-imbalance calibration: if the fraud class is severely
    # under-represented (< 5% of training data), the model tends to
    # produce near-zero probabilities even for genuinely suspicious
    # patterns.  Apply a mild calibration to widen the output range.
    fraud_class_ratio = _fraud_class_ratio()
    if fraud_class_ratio is not None and fraud_class_ratio < 0.05:
        # Scale the raw probability so that the effective range is
        # [0, ~1] rather than [0, ~0.05].  Clamp to [0, 1].
        calibrated = raw_prob / max(fraud_class_ratio, 0.01)
        return float(np.clip(calibrated, 0.0, 1.0))

    return raw_prob


def _fraud_class_ratio() -> float | None:
    """Return the proportion of fraud-positive samples seen during training."""
    if FRAUD_MODEL is None:
        return None
    classes = getattr(FRAUD_MODEL, "classes_", None)
    if classes is None or len(classes) < 2:
        return None
    # For tree-based models the class prior can be approximated from
    # the number of samples per class in the first tree.
    estimators = getattr(FRAUD_MODEL, "estimators_", None)
    if estimators is None or len(estimators) == 0:
        return None
    tree = estimators[0].tree_
    # Sum leaf-node weighted samples for each class
    total = float(tree.weighted_n_node_samples[0])
    # class index 1 = fraud-positive
    fraud_count = float(tree.value[0][0][1]) if tree.value[0].shape[0] > 0 and tree.value[0][0].shape[0] > 1 else 0.0
    if total <= 0:
        return None
    return fraud_count / total


def _model_error_response():
    return jsonify({"success": False, "error": LOAD_ERROR or "Model artifacts not loaded"}), 500


load_artifacts()


@app.route("/")
def home():
    return jsonify({"message": "BidGenie ML Service Running"})


@app.route("/predict", methods=["POST"])
def predict():
    if LOAD_ERROR or PRICE_MODEL is None or FRAUD_MODEL is None or CATEGORY_ENCODER is None:
        return _model_error_response()

    payload = request.json or {}

    try:
        features, values = _build_feature_frame(payload, PRICE_MODEL, strict=True)
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 400

    raw_predicted = float(PRICE_MODEL.predict(features)[0])

    try:
        fraud_features, _ = _build_feature_frame(payload, FRAUD_MODEL, strict=False)
        fraud_probability = _fraud_probability(fraud_features)
    except ValueError:
        fraud_probability = 0.0

    current_price = float(values["current_price"])

    # The predicted final price cannot logically be below the current
    # highest bid, but we do NOT artificially inflate it.  If the raw
    # model output is below current price the auction is "overvalued".
    overvalued = raw_predicted < current_price
    predicted_price = max(raw_predicted, current_price)

    confidence_score = 1.0 - abs(predicted_price - current_price) / max(predicted_price, 1.0)
    confidence_score = float(np.clip(confidence_score, 0.4, 0.95))

    winning_probability_ratio = float(
        np.clip(current_price / max(predicted_price, 1.0), 0.0, 1.0)
    )

    return jsonify(
        {
            "predicted_final_price": predicted_price,
            "confidence_score": confidence_score,
            "fraud_probability": float(fraud_probability),
            "winning_probability_ratio": winning_probability_ratio,
            "overvalued": overvalued,
            # Backward-compatible aliases
            "predicted_price": predicted_price,
            "winning_probability": winning_probability_ratio,
            "confidence": confidence_score,
            "suggestedBid": float(predicted_price * 0.97),
        }
    )


@app.route("/predict-fraud", methods=["POST"])
def predict_fraud():
    if LOAD_ERROR or FRAUD_MODEL is None or CATEGORY_ENCODER is None:
        return _model_error_response()

    payload = request.json or {}

    try:
        features, _ = _build_feature_frame(payload, FRAUD_MODEL, strict=False)
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 400

    probability = _fraud_probability(features)
    return jsonify({"fraud_probability": float(probability)})


@app.route("/predict-autobid", methods=["POST"])
def predict_autobid():
    if LOAD_ERROR or AUTOBID_MODEL is None or CATEGORY_ENCODER is None:
        return _model_error_response()

    payload = request.json or {}

    try:
        features, values = _build_feature_frame(payload, AUTOBID_MODEL, strict=False)
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 400

    raw_predicted = float(AUTOBID_MODEL.predict(features)[0])
    current_price = float(values["current_price"])

    # Floor at current price (no artificial inflation) and flag overvalued
    overvalued = raw_predicted < current_price
    predicted_price = max(raw_predicted, current_price)
    safe_bid = float(predicted_price * 0.97)
    safe_bid = max(safe_bid, current_price + 50)  # Maintain minimum viable increment

    budget_raw = _pick(payload, ["budget", "maxBudget"])
    if budget_raw is not None:
        try:
            budget = _to_float(budget_raw, "budget")
            safe_bid = min(safe_bid, budget)
        except ValueError:
            pass

    confidence_score = 1.0 - abs(predicted_price - current_price) / max(predicted_price, 1.0)
    confidence_score = float(np.clip(confidence_score, 0.4, 0.95))

    return jsonify(
        {
            "safe_bid": safe_bid,
            "recommended_bid": safe_bid,
            "confidence": confidence_score,
            "overvalued": overvalued,
        }
    )


# ═══════════════════════════════════════════════════════════
#  IMAGE CLASSIFICATION (MobileNetV2)
# ═══════════════════════════════════════════════════════════

IMAGE_MODEL = None
IMAGE_LABELS = None
IMAGE_PREPROCESS = None


def _load_image_model():
    global IMAGE_MODEL, IMAGE_LABELS, IMAGE_PREPROCESS
    if IMAGE_MODEL is not None:
        return
    weights = models.MobileNet_V2_Weights.IMAGENET1K_V1
    IMAGE_MODEL = models.mobilenet_v2(weights=weights)
    IMAGE_MODEL.eval()
    IMAGE_PREPROCESS = weights.transforms()
    IMAGE_LABELS = weights.meta["categories"]


def _match_label(label: str):
    """Map an ImageNet label to a platform (category, productName) pair."""
    lbl = label.lower().replace("_", " ")

    # Electronics
    if any(k in lbl for k in ["laptop", "notebook", "computer keyboard", "mouse", "space bar"]):
        return ("Electronics", "Laptop")
    if any(k in lbl for k in ["cellular", "phone", "ipod", "dial telephone", "remote control"]):
        return ("Electronics", "Used Smartphone")
    if any(k in lbl for k in ["television", "monitor", "screen", "projection"]):
        return ("Electronics", "LED TV")
    if any(k in lbl for k in ["camera", "polaroid", "reflex", "binocular"]):
        return ("Electronics", "Digital Camera")
    if any(k in lbl for k in ["tablet", "ipad"]):
        return ("Electronics", "Tablet")

    # Home Appliances
    if any(k in lbl for k in ["refrigerator", "fridge"]):
        return ("Home Appliances", "Refrigerator")
    if any(k in lbl for k in ["washer", "washing", "dishwasher"]):
        return ("Home Appliances", "Washing Machine")
    if any(k in lbl for k in ["microwave", "toaster", "oven", "stove", "waffle"]):
        return ("Home Appliances", "Microwave Oven")
    if any(k in lbl for k in ["fan", "vacuum", "iron", "radiator"]):
        return ("Home Appliances", "Air Conditioner")

    # Furniture
    if any(k in lbl for k in ["chair", "desk", "table", "bookcase", "cabinet",
                               "couch", "sofa", "bench", "throne", "wardrobe",
                               "shelf", "cradle", "bed"]):
        return ("Furniture", "Office Chair")

    # Musical Instruments
    if any(k in lbl for k in ["guitar", "banjo", "violin", "cello", "drum",
                               "harmonica", "organ", "piano", "saxophone",
                               "trombone", "flute", "oboe", "maraca", "harp",
                               "accordion", "cornet"]):
        return ("Musical Instruments", "Electric Guitar")

    # Entertainment Systems
    if any(k in lbl for k in ["speaker", "loudspeaker", "cd player", "tape",
                               "radio", "stereo", "amplifier", "headphone",
                               "earphone", "microphone"]):
        return ("Entertainment Systems", "Home Theater System")

    # Accessories & Tools
    if any(k in lbl for k in ["drill", "screwdriver", "hammer", "saw", "wrench",
                               "plunger", "shovel", "hatchet", "nail", "chain saw",
                               "lawn mower", "power tool"]):
        return ("Accessories & Tools", "Power Tools")
    if any(k in lbl for k in ["helmet", "hard hat", "mask", "goggle",
                               "sunglass", "crash helmet"]):
        return ("Accessories & Tools", "Scooter Helmet")

    return None


@app.route("/analyze-image", methods=["POST"])
def analyze_image():
    """Classify an uploaded product image into platform category & product."""
    if "image" not in request.files:
        return jsonify({"success": False, "error": "No image file provided"}), 400

    try:
        _load_image_model()
    except Exception as exc:
        return jsonify({"success": False, "error": f"Image model load failed: {exc}"}), 500

    try:
        file = request.files["image"]
        image = PILImage.open(file.stream).convert("RGB")
        input_tensor = IMAGE_PREPROCESS(image).unsqueeze(0)

        with torch.no_grad():
            output = IMAGE_MODEL(input_tensor)

        probs = torch.nn.functional.softmax(output[0], dim=0)
        top10 = torch.topk(probs, 10)

        # Try each top prediction until one maps to a platform category
        for idx, score in zip(top10.indices, top10.values):
            raw_label = IMAGE_LABELS[idx.item()]
            match = _match_label(raw_label)
            if match:
                return jsonify({
                    "success": True,
                    "category": match[0],
                    "productName": match[1],
                    "confidence": round(float(score), 4),
                    "detected_as": raw_label,
                })

        # No match found — return top prediction anyway
        best_label = IMAGE_LABELS[top10.indices[0].item()]
        return jsonify({
            "success": False,
            "error": f"Could not map to a platform category (detected: {best_label})",
            "detected_as": best_label,
            "confidence": round(float(top10.values[0]), 4),
        })

    except Exception as exc:
        return jsonify({"success": False, "error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))

    import socket
    probe = socket.socket()
    try:
        probe.bind(("0.0.0.0", port))
    except OSError:
        print(f"ML Service already running on port {port}")
        raise SystemExit(0)
    finally:
        probe.close()

    app.run(host="0.0.0.0", port=port)
