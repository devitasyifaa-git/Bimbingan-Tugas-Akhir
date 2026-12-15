
import os
import sqlite3
from contextlib import contextmanager

# Membaca lokasi database dari environment variable DB_PATH.
# Jika tidak diatur, database disimpan di folder backend.
DB_PATH = os.getenv(
    "DB_PATH",
    os.path.join(os.path.dirname(__file__), "appointments.db")
)


def get_connection():
    """Membuat koneksi ke database SQLite."""
    connection = sqlite3.connect(
        DB_PATH,
        timeout=30
    )
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA busy_timeout = 30000")

    return connection


def init_db():
    """Membuat database dan tabel appointments jika belum tersedia."""
    database_directory = os.path.dirname(DB_PATH)

    if database_directory:
        os.makedirs(database_directory, exist_ok=True)

    connection = get_connection()

    try:
        connection.execute("PRAGMA journal_mode = WAL")

        connection.execute("""
            CREATE TABLE IF NOT EXISTS appointments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_name TEXT NOT NULL,
                nim TEXT NOT NULL,
                lecturer_name TEXT NOT NULL,
                chapter TEXT NOT NULL,
                scheduled_at TEXT NOT NULL,
                draft_url TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending'
                    CHECK(status IN ('Pending', 'Approved', 'Revision')),
                feedback TEXT DEFAULT '',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.commit()

    finally:
        connection.close()


@contextmanager
def database_transaction():
    """Mengelola transaksi penulisan database."""
    connection = get_connection()

    try:
        connection.execute("BEGIN IMMEDIATE")
        yield connection
        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def get_all_appointments():
    """Mengambil seluruh jadwal bimbingan."""
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT * FROM appointments
            ORDER BY created_at DESC, id DESC
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_appointment_by_id(appointment_id):
    """Mengambil satu jadwal berdasarkan ID."""
    connection = get_connection()

    try:
        row = connection.execute(
            "SELECT * FROM appointments WHERE id = ?",
            (appointment_id,)
        ).fetchone()

        return dict(row) if row else None

    finally:
        connection.close()


def create_appointment(data):
    """Menyimpan jadwal bimbingan baru."""
    with database_transaction() as connection:
        cursor = connection.execute("""
            INSERT INTO appointments (
                student_name,
                nim,
                lecturer_name,
                chapter,
                scheduled_at,
                draft_url
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            data["student_name"],
            data["nim"],
            data["lecturer_name"],
            data["chapter"],
            data["scheduled_at"],
            data["draft_url"]
        ))

        appointment_id = cursor.lastrowid

    return get_appointment_by_id(appointment_id)


def update_feedback(appointment_id, status, feedback):
    """Memperbarui status dan feedback dosen."""
    with database_transaction() as connection:
        cursor = connection.execute("""
            UPDATE appointments
            SET status = ?, feedback = ?
            WHERE id = ?
        """, (status, feedback, appointment_id))

        updated = cursor.rowcount > 0

    if not updated:
        return None

    return get_appointment_by_id(appointment_id)


def delete_appointment(appointment_id):
    """Menghapus jadwal berdasarkan ID."""
    with database_transaction() as connection:
        cursor = connection.execute(
            "DELETE FROM appointments WHERE id = ?",
            (appointment_id,)
        )

        return cursor.rowcount > 0
