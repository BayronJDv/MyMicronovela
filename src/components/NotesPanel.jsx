export default function NotesPanel({ notes, endings, labels, newNotes, newEndings, onClear }) {
  return (
    <aside className="notes" aria-label={labels.notes}>
      <header className="notes__head">
        <h2>{labels.notes}</h2>
        <p className="notes__description">
          Aquí se guardan hechos relevantes para la historia o preguntas que podríamos hacernos con tus decisiones.
        </p>
      </header>
      {notes.length ? (
        <ul className="notes__list">
          {notes.map((note) => (
            <li key={note.text} className={newNotes?.has(note.text) ? 'is-new' : undefined}>
              <p>{note.text}</p>
              <small>
                {note.choice ? `Desbloqueado al elegir «${note.choice}»` : 'La decisión que desbloqueó este apunte no quedó registrada.'}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="notes__empty">{labels.noNotes}</p>
      )}
      <section className="endings" aria-labelledby="endings-title">
        <h3 id="endings-title">Finales</h3>
        <ul className="endings__list">
          {endings.map((ending) => (
            <li
              key={ending.id}
              className={`ending${ending.unlocked ? ' is-unlocked' : ''}${newEndings?.has(ending.id) ? ' is-new' : ''}`}
            >
              {ending.unlocked && ending.background && (
                <img src={ending.background} alt="" className="ending__image" />
              )}
              <span className="ending__name">
                {ending.unlocked ? ending.title : 'Final bloqueado'}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <button type="button" className="button button--danger notes__clear" onClick={onClear}>
        Borrar apuntes y finales
      </button>
    </aside>
  )
}
