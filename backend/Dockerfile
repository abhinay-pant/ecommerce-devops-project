# ---------- Stage 1: build dependencies ----------
FROM python:3.11-slim AS builder

WORKDIR /app

# System deps needed to compile psycopg2 and Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

# ---------- Stage 2: runtime image ----------
FROM python:3.11-slim

WORKDIR /app

# Runtime-only system deps (no compilers - keeps image small and reduces attack surface)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy installed packages from the builder stage
COPY --from=builder /root/.local /root/.local
ENV PATH=/root/.local/bin:$PATH

# Create a non-root user - never run production containers as root
RUN groupadd -r django && useradd -r -g django django

COPY . .

RUN mkdir -p /app/staticfiles /app/media /app/logs && \
    chown -R django:django /app

USER django

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_SETTINGS_MODULE=ecommerce.settings.production

EXPOSE 8000

# Liveness check baked into the image itself (Kubernetes probes hit /ready/ over HTTP,
# this HEALTHCHECK is a backup for plain `docker run` usage)
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8000/ready/ || exit 1

# Gunicorn with sync workers - 3 workers is a sane default for 2 vCPU containers.
# Tune via --workers based on actual node CPU count in production.
CMD ["sh", "-c", "python manage.py collectstatic --noinput && python manage.py migrate --noinput && gunicorn ecommerce.wsgi:application --bind 0.0.0.0:8000 --workers 3 --threads 2 --timeout 60 --access-logfile - --error-logfile -"]
