from contextlib import closing
from datetime import datetime, timezone
import os
import sqlite3
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Store the SQLite database in the project root directory.
DB_PATH = os.path.join(app.root_path, "notes.db")


def get_db_connection():
    """Open a SQLite connection with row_factory set to sqlite3.Row for dict-like access."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Auto-create the SQLite database and notes table on first run."""
    with closing(get_db_connection()) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY,
                content TEXT NOT NULL,
                created_at DATETIME NOT NULL
            )
            """
        )
        conn.commit()


def serialize_note(row):
    """Convert a sqlite3.Row record into a JSON-serializable dictionary."""
    return {
        "id": row["id"],
        "content": row["content"],
        "created_at": row["created_at"],
    }


# Ensure the database and table exist whether run via `python app.py` or `flask run`.
init_db()


@app.route("/", methods=["GET"])
def index():
    """Serve the single-page HTML application."""
    return render_template("index.html")


@app.route("/api/notes", methods=["GET"])
def get_notes():
    """
    Request-response flow:
    1. Frontend sends GET /api/notes on page load via fetch().
    2. Flask queries SQLite for all notes ordered newest first.
    3. Flask returns the rows as a JSON array; JS renders each note card in the DOM.
    """
    with closing(get_db_connection()) as conn:
        rows = conn.execute(
            "SELECT id, content, created_at FROM notes ORDER BY created_at DESC, id DESC"
        ).fetchall()

    notes = [serialize_note(row) for row in rows]
    return jsonify(notes), 200


@app.route("/api/notes", methods=["POST"])
def create_note():
    """
    Request-response flow:
    1. Frontend sends POST /api/notes with JSON {"content": "..."} via fetch().
    2. Flask validates non-empty text, generates a UTC timestamp, and inserts into SQLite.
    3. SQLite assigns an auto-generated id; Flask returns the saved note JSON (201 Created).
    4. Frontend prepends the returned note to the list without reloading the page.
    """
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("content"), str):
        return jsonify({"error": "Request body must be JSON with a 'content' string."}), 400

    content = data["content"].strip()
    if not content:
        return jsonify({"error": "Note cannot be empty. Please write something before saving."}), 400

    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    with closing(get_db_connection()) as conn:
        cursor = conn.execute(
            "INSERT INTO notes (content, created_at) VALUES (?, ?)",
            (content, created_at),
        )
        note_id = cursor.lastrowid
        conn.commit()

        row = conn.execute(
            "SELECT id, content, created_at FROM notes WHERE id = ?",
            (note_id,),
        ).fetchone()

    return jsonify(serialize_note(row)), 201


@app.route("/api/notes/<int:note_id>", methods=["DELETE"])
def delete_note(note_id):
    """
    Request-response flow:
    1. Frontend sends DELETE /api/notes/<id> via fetch() when user clicks Delete.
    2. Flask deletes the matching row from SQLite.
    3. Flask returns a JSON confirmation (or 404 if missing); JS removes the card from the DOM.
    """
    with closing(get_db_connection()) as conn:
        cursor = conn.execute("DELETE FROM notes WHERE id = ?", (note_id,))
        conn.commit()

    if cursor.rowcount == 0:
        return jsonify({"error": f"Note {note_id} was not found."}), 404

    return jsonify({"deleted": True, "id": note_id}), 200


if __name__ == "__main__":
    init_db()
    app.run(host="127.0.0.1", port=5000, debug=True)
