import { useState } from "react";
import { useNavigate } from "react-router-dom";

const categoryMap = {
  Electronics: [
    "Laptop",
    "Tablet",
    "Used Smartphone",
    "Digital Camera",
    "LED TV"
  ],
  "Home Appliances": [
    "Refrigerator",
    "Washing Machine",
    "Microwave Oven",
    "Air Conditioner"
  ],
  Furniture: [
    "Office Chair"
  ],
  "Musical Instruments": [
    "Electric Guitar"
  ],
  "Entertainment Systems": [
    "Home Theater System"
  ],
  "Accessories & Tools": [
    "Scooter Helmet",
    "Power Tools"
  ]
};

export default function CreateAuction() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    productName: "",
    startingPrice: "",
    endTime: "",
    reservePrice: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  /* ================= HANDLE INPUT ================= */

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* ================= IMAGE UPLOAD ================= */

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageFile(file);

    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

  /* ================= AI RESERVE SUGGEST ================= */

  const suggestReserve = () => {
    if (!form.startingPrice) return;

    const suggested = Math.floor(Number(form.startingPrice) * 1.1);

    setForm((prev) => ({
      ...prev,
      reservePrice: suggested,
    }));
  };

  /* ================= AI IMAGE ANALYSIS ================= */

  const handleAnalyzeImage = async () => {
    if (!imageFile) {
      alert("Please upload an image first");
      return;
    }

    setAnalyzing(true);
    setAiResult(null);

    try {
      const data = new FormData();
      data.append("image", imageFile);

      const res = await fetch(window.BACKEND_URL + "/api/auctions/analyze-image", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: data,
      });

      const result = await res.json();

      if (result.success) {
        setForm((prev) => ({
          ...prev,
          category: result.category,
          productName: result.productName,
        }));
        setAiResult(result);
      } else {
        alert(result.error || "Could not identify product");
      }
    } catch (err) {
      console.error("Image analysis error:", err);
      alert("Failed to analyze image");
    } finally {
      setAnalyzing(false);
    }
  };

  /* ================= SUBMIT ================= */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!imageFile) {
      alert("Please upload an image");
      return;
    }

    setLoading(true);

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) =>
      data.append(key, value)
    );
    data.append("image", imageFile);

    try {
      const res = await fetch(
        window.BACKEND_URL + "/api/auctions/create",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: data,
        }
      );

      const result = await res.json();

      if (result.success) {
        alert("Auction Created Successfully!");
        navigate(role === "seller" ? "/seller/dashboard" : "/dashboard");
      } else {
        alert(result.message || "Failed to create auction");
      }
    } catch (error) {
      console.error("Create auction error:", error);
      alert("Error creating auction");
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div className="space-y-6 text-slate-100">
      <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-3xl w-full max-w-xl mx-auto shadow-2xl">
        
        {/* CLOSE BUTTON */}
        <button
          onClick={() => navigate(role === "seller" ? "/seller/dashboard" : "/dashboard")}
          className="absolute top-4 right-4 text-white text-xl hover:text-pink-300 transition"
        >
          ✕
        </button>

        <h2 className="text-3xl font-bold mb-6 text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          Create New Auction
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* IMAGE */}
          <div>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageChange}
              className="w-full"
            />

            {preview && (
              <img
                src={preview}
                alt="Preview"
                className="mt-4 rounded-xl h-48 object-contain bg-black/30 w-full"
              />
            )}
          </div>

          {/* TITLE */}
          <input
            type="text"
            name="title"
            placeholder="Item Title"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full p-3 rounded-xl bg-black/30 border border-white/10"
          />

          {/* DESCRIPTION */}
          <textarea
            name="description"
            placeholder="Item Description"
            value={form.description}
            onChange={handleChange}
            required
            className="w-full p-3 rounded-xl bg-black/30 border border-white/10"
          />

          {/* CATEGORY + PRODUCT with AI button outside */}
          <div className="relative">
            <div className="space-y-5">
              {/* CATEGORY */}
              <select
                name="category"
                value={form.category}
                onChange={(e) => {
                  const selectedCategory = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    category: selectedCategory,
                    productName: "",
                  }));
                  setAiResult(null);
                }}
                required
                className="w-full p-3 rounded-xl bg-black/30 border border-white/10"
              >
                <option value="">Select Category</option>
                {Object.keys(categoryMap).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              {/* PRODUCT NAME */}
              <select
                name="productName"
                value={form.productName}
                onChange={handleChange}
                disabled={!form.category}
                required
                className="w-full p-3 rounded-xl bg-black/30 border border-white/10 disabled:opacity-60"
              >
                <option value="">Select Product</option>
                {form.category &&
                  categoryMap[form.category].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
              </select>
            </div>

            {/* AI button — small, outside the card */}
            <button
              type="button"
              onClick={handleAnalyzeImage}
              disabled={analyzing || !imageFile}
              title="AI: Auto-detect category & product from image"
              className="absolute -right-14 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm shadow-lg shadow-violet-500/30 transition-all hover:scale-110 hover:shadow-xl hover:shadow-violet-500/40 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {analyzing ? (
                <span className="animate-spin text-xs">⏳</span>
              ) : (
                <span>✨</span>
              )}
            </button>
          </div>

          {/* STARTING PRICE */}
          <input
            type="number"
            name="startingPrice"
            placeholder="Starting Price"
            value={form.startingPrice}
            onChange={handleChange}
            required
            className="w-full p-3 rounded-xl bg-black/30 border border-white/10"
          />

          {/* END TIME */}
          <input
            type="datetime-local"
            name="endTime"
            value={form.endTime}
            onChange={handleChange}
            required
            className="w-full p-3 rounded-xl bg-black/30 border border-white/10"
          />

          {/* RESERVE + AI */}
          <div className="flex gap-3">
            <input
              type="number"
              name="reservePrice"
              placeholder="Reserve Price (Optional)"
              value={form.reservePrice}
              onChange={handleChange}
              className="flex-1 p-3 rounded-xl bg-black/30 border border-white/10"
            />

            <button
              type="button"
              onClick={suggestReserve}
              className="px-4 rounded-xl bg-purple-600 hover:scale-105 transition"
            >
              AI Suggest
            </button>
          </div>

          {/* BUTTONS */}
          <div className="flex gap-4 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 hover:scale-105 transition disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create"}
            </button>

            <button
              type="button"
              onClick={() => navigate(role === "seller" ? "/seller/dashboard" : "/dashboard")}
              className="flex-1 py-3 rounded-xl bg-gray-600 hover:bg-gray-700 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
