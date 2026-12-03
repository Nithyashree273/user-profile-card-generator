# Quick Note

A clean, single-page Quick Note web application built with **Python Flask**, **SQLite**, and **HTML / CSS / vanilla JavaScript**.

## Features

- Create notes instantly without page reloads (`POST /api/notes`)
- Load and display all saved notes newest-first (`GET /api/notes`)
- Delete notes from both the database and UI (`DELETE /api/notes/<id>`)
- Automatic SQLite database and `notes` table initialization on first run
- Validation for empty notes and visible error banners on failed requests
- Responsive, modern card-based UI with timestamps and an empty-state message

## Project Structure

```text
.
├── app.py               # Flask backend, API routes, and SQLite setup
├── requirements.txt     # Python dependencies
├── README.md            # Setup and run instructions
├── templates/
│   └── index.html       # Single-page HTML shell
└── static/
    ├── style.css        # Responsive card layout and styling
    └── script.js        # Fetch API logic and DOM updates
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Serves the single-page web application |
| `GET` | `/api/notes` | Returns all saved notes as JSON (newest first) |
| `POST` | `/api/notes` | Validates and saves a new note, returning it as JSON |
| `DELETE` | `/api/notes/<id>` | Deletes a note by ID |

## Database Schema

SQLite database file `notes.db` is created automatically on startup with the following table:

```sql
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL
)
```

## Setup & Run Instructions

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
2. Start the Flask server:
   ```bash
   python app.py
   ```
3. Open your browser and visit:
   ```text
   http://127.0.0.1:5000
   ```
# user-profile-card-generator
