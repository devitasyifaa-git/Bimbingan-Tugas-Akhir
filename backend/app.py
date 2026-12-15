
import os
import socket
from datetime import datetime

from flask import Flask, jsonify, request

try:
    from .database import (
        init_db,
        get_all_appointments,
        create_appointment,
        update_feedback,
        delete_appointment
    )
except ImportError:
    from database import (
        init_db,
        get_all_appointments,
        create_appointment,
        update_feedback,
        delete_appointment
    )

app = Flask(__name__)

# Identitas container untuk kebutuhan load balancing.
CONTAINER_ID = socket.gethostname()

# Status yang diperbolehkan.
VALID_STATUSES = ["Pending", "Approved", "Revision"]


def make_response(data, status_code=200):
    """Membuat respons JSON dengan identitas container."""
    response = jsonify({
        "data": data,
        "container_id": CONTAINER_ID
    })

    response.status_code = status_code
    response.headers["X-Handled-By"] = CONTAINER_ID

    return response


def make_error(message, status_code):
    """Membuat respons error JSON."""
    response = jsonify({
        "error": message,
        "container_id": CONTAINER_ID
    })

    response.status_code = status_code
    response.headers["X-Handled-By"] = CONTAINER_ID

    return response


def validate_appointment(data):
    """Memvalidasi data pengajuan jadwal."""

    required_fields = [
        "student_name",
        "nim",
        "lecturer_name",
        "chapter",
        "scheduled_at",
        "draft_url"
    ]

    for field in required_fields:
        value = data.get(field)

        if not isinstance(value, str) or not value.strip():
            return "{} wajib diisi dan harus berupa teks.".format(field)

    # Validasi format tanggal ISO 8601.
    # Validasi format tanggal ISO 8601.
    try:
        scheduled_at = data["scheduled_at"].strip()

        # Kompatibilitas Python 3.9 dengan akhiran Z (UTC).
        if scheduled_at.endswith("Z"):
            scheduled_at = scheduled_at[:-1] + "+00:00"

        datetime.fromisoformat(scheduled_at)

    except ValueError:
        return "scheduled_at harus menggunakan format ISO 8601."

    # Validasi URL draft sederhana.
    if not (
        data["draft_url"].startswith("http://")
        or data["draft_url"].startswith("https://")
    ):
        return "draft_url harus berupa URL HTTP atau HTTPS."

    return None


@app.route("/health", methods=["GET"])
def health():
    """Memeriksa kondisi backend."""
    response = jsonify({
        "status": "ok",
        "container_id": CONTAINER_ID
    })

    response.status_code = 200
    response.headers["X-Handled-By"] = CONTAINER_ID

    return response


@app.route("/appointments", methods=["GET"])
def list_appointments():
    """Mengambil seluruh jadwal bimbingan."""
    try:
        appointments = get_all_appointments()
        return make_response(appointments)

    except Exception:
        app.logger.exception("Gagal mengambil jadwal")
        return make_error("Terjadi kesalahan pada server.", 500)


@app.route("/appointments", methods=["POST"])
def add_appointment():
    """Mengajukan jadwal bimbingan baru."""
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return make_error("Request body harus berupa JSON object.", 400)

        validation_error = validate_appointment(data)

        if validation_error:
            return make_error(validation_error, 400)

        appointment = create_appointment(data)

        return make_response(appointment, 201)

    except Exception:
        app.logger.exception("Gagal membuat jadwal")
        return make_error("Terjadi kesalahan pada server.", 500)


@app.route("/appointments/<int:appointment_id>/feedback", methods=["PUT"])
def give_feedback(appointment_id):
    """Dosen memberikan persetujuan atau revisi."""
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return make_error("Request body harus berupa JSON object.", 400)

        status = data.get("status")
        feedback = data.get("feedback", "")

        if status not in ["Approved", "Revision"]:
            return make_error(
                "Status harus Approved atau Revision.",
                400
            )

        if not isinstance(feedback, str):
            return make_error("Feedback harus berupa teks.", 400)

        updated = update_feedback(
            appointment_id,
            status,
            feedback.strip()
        )

        if updated is None:
            return make_error("Jadwal tidak ditemukan.", 404)

        return make_response(updated)

    except Exception:
        app.logger.exception("Gagal memperbarui feedback")
        return make_error("Terjadi kesalahan pada server.", 500)


@app.route("/appointments/<int:appointment_id>", methods=["DELETE"])
def remove_appointment(appointment_id):
    """Menghapus jadwal bimbingan."""
    try:
        deleted = delete_appointment(appointment_id)

        if not deleted:
            return make_error("Jadwal tidak ditemukan.", 404)

        response = jsonify({
            "message": "Jadwal berhasil dihapus.",
            "container_id": CONTAINER_ID
        })

        response.status_code = 200
        response.headers["X-Handled-By"] = CONTAINER_ID

        return response

    except Exception:
        app.logger.exception("Gagal menghapus jadwal")
        return make_error("Terjadi kesalahan pada server.", 500)


# Menjalankan inisialisasi database dan Flask.
if __name__ == "__main__":
    init_db()

    port = int(os.getenv("PORT", 5000))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
