export default function NotesPanel({ notes, labels, onClose }) {
  return (
    <aside className="notes" aria-label={labels.notes}>
      <header className="notes__head">
        <h2>{labels.notes}</h2>
        <button type="button" className="button button--small" onClick={onClose}>
          {labels.hideNotes}
        </button>
      </header>
      {notes.length ? (
        <ul className="notes__list">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : (
        <p className="notes__empty">{labels.noNotes}</p>
      )}
    </aside>
  )
}
