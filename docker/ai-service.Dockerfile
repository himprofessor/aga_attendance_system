FROM python:3.11-slim AS builder

# insightface compiles a Cython extension (face3d thirdparty module) at
# install time, which needs a C++ toolchain even though our use case never
# calls into that module. Isolated to the builder stage so the final image
# doesn't carry the ~150MB+ build toolchain.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Bake the model weights into the venv at build time so the runtime image
# has no internet dependency and starts up fast/reproducibly.
RUN python -c "from insightface.app import FaceAnalysis; FaceAnalysis(name='buffalo_s', providers=['CPUExecutionProvider']).prepare(ctx_id=0, det_size=(640, 640))"

FROM python:3.11-slim AS runtime

# libgl1/libglib2.0-0 are required by opencv-python-headless's transitive
# dependencies at import time even in headless mode.
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV PATH="/opt/venv/bin:$PATH"

COPY --from=builder /opt/venv /opt/venv
COPY --from=builder /root/.insightface /root/.insightface
COPY app ./app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=3)" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
