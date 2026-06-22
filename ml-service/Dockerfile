FROM python:3.11-slim

WORKDIR /usr/src/app

# Install system dependencies needed for compiling any python native packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./

# Install CPU-only PyTorch to minimize image size, then install the remaining requirements
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirements.txt

COPY . .

# Run model training during the build process so models are generated inside the container image
RUN python train_models.py

EXPOSE 5001

CMD ["python", "app.py"]
