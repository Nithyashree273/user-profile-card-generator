const noteForm = document.getElementById("note-form");
const noteInput = document.getElementById("note-input");
const saveBtn = document.getElementById("save-btn");
const notesList = document.getElementById("notes-list");
const emptyState = document.getElementById("empty-state");
const noteCount = document.getElementById("note-count");
const errorBanner = document.getElementById("error-banner");
const errorMessage = document.getElementById("error-message");
const dismissErrorBtn = document.getElementById("dismiss-error");

function showError(message) {
    errorMessage.textContent = message;
    errorBanner.classList.remove("hidden");
}

function hideError() {
    errorBanner.classList.add("hidden");
}

function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return isoString;
    }
    return date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function updateNotesState() {
    const total = notesList.children.length;
    noteCount.textContent = total === 1 ? "1 note" : `${total} notes`;
    emptyState.classList.toggle("hidden", total > 0);
}

function createNoteCard(note) {
    const card = document.createElement("article");
    card.className = "note-card";
    card.dataset.noteId = String(note.id);

    const contentEl = document.createElement("p");
    contentEl.className = "note-content";
    contentEl.textContent = note.content;

    const metaEl = document.createElement("div");
    metaEl.className = "note-meta";

    const timeEl = document.createElement("time");
    timeEl.className = "note-timestamp";
    timeEl.dateTime = note.created_at;
    timeEl.textContent = formatTimestamp(note.created_at);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => handleDeleteNote(note.id, card, deleteBtn));

    metaEl.append(timeEl, deleteBtn);
    card.append(contentEl, metaEl);
    return card;
}

/**
 * Request-response flow (Load notes on startup):
 * Frontend fetch(GET /api/notes) -> Flask queries SQLite -> JSON array response -> render cards in UI.
 */
async function loadNotes() {
    hideError();
    try {
        const response = await fetch("/api/notes");
        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(data?.error || "Failed to load notes.");
        }

        notesList.replaceChildren(...data.map(createNoteCard));
        updateNotesState();
    } catch (error) {
        showError(error.message || "Unable to load notes from the server.");
        updateNotesState();
    }
}

/**
 * Request-response flow (Create a note):
 * Frontend fetch(POST /api/notes, JSON) -> Flask validates & inserts into SQLite
 * -> returns saved note JSON -> UI prepends the new note card without reloading.
 */
async function handleSaveNote(event) {
    event.preventDefault();
    hideError();

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
        const response = await fetch("/api/notes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: noteInput.value }),
        });

        const data = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(data?.error || "Failed to save note.");
        }

        const newCard = createNoteCard(data);
        notesList.prepend(newCard);
        noteInput.value = "";
        noteInput.focus();
        updateNotesState();
    } catch (error) {
        showError(error.message || "Could not save note. Please try again.");
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Note";
    }
}

/**
 * Request-response flow (Delete a note):
 * Frontend fetch(DELETE /api/notes/<id>) -> Flask deletes row in SQLite
 * -> JSON confirmation response -> UI removes the card from the DOM.
 */
async function handleDeleteNote(noteId, cardElement, deleteBtn) {
    hideError();
    deleteBtn.disabled = true;
    deleteBtn.textContent = "Deleting...";

    try {
        const response = await fetch(`/api/notes/${noteId}`, {
            method: "DELETE",
        });

        const data = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(data?.error || "Failed to delete note.");
        }

        cardElement.remove();
        updateNotesState();
    } catch (error) {
        deleteBtn.disabled = false;
        deleteBtn.textContent = "Delete";
        showError(error.message || "Could not delete note. Please try again.");
    }
}

noteForm.addEventListener("submit", handleSaveNote);
dismissErrorBtn.addEventListener("click", hideError);

noteInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        noteForm.requestSubmit();
    }
});

document.addEventListener("DOMContentLoaded", loadNotes);
