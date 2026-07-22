# Production Dockerfile for DayFlow AI
FROM python:3.12-slim

# Prevent python from writing pyc files and buffer outputs
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install system dependencies if required
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy and install python dependencies
COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy application files
COPY backend /app

# Expose production port 8080
EXPOSE 8080

# Default environment variables
ENV PORT=8080
ENV HOST=0.0.0.0

# Launch Uvicorn server dynamically reading PORT and HOST
CMD ["sh", "-c", "uvicorn app.main:app --host ${HOST:-0.0.0.0} --port ${PORT:-8080}"]

