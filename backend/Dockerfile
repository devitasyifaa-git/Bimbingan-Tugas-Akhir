
FROM python:3.9-slim

WORKDIR /app

# Menyalin dan memasang dependensi Python.
COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

# Menyalin kode backend.
COPY app.py .
COPY database.py .

# Konfigurasi aplikasi.
ENV PYTHONUNBUFFERED=1
ENV DB_PATH=/data/appointments.db

EXPOSE 5000

CMD ["python", "app.py"]
