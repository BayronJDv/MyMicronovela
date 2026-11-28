const LABEL_FIELDS = [
  ['continue', 'Botón continuar'],
  ['showChoices', 'Botón ver opciones'],
  ['back', 'Botón volver'],
  ['restart', 'Botón reiniciar'],
  ['end', 'Texto de final'],
  ['sceneEnd', 'Fin de escena'],
  ['narrator', 'Nombre del narrador'],
  ['notes', 'Título de apuntes'],
  ['showNotes', 'Botón mostrar apuntes'],
  ['hideNotes', 'Botón ocultar apuntes'],
  ['noNotes', 'Apuntes vacíos'],
  ['confirmTitle', 'Título de confirmación'],
  ['confirmAccept', 'Botón confirmar'],
  ['confirmCancel', 'Botón cancelar'],
  ['important', 'Aviso de decisión importante'],
]

export default function StoryPanel({ story, update, canSave }) {
  const patchStory = (patch) => {
    if (!canSave) return
    update((current) => ({ ...current, ...patch }))
  }

  const patchUi = (patch) => patchStory({ ui: { ...story.ui, ...patch } })

  const patchLabel = (key, value) =>
    patchStory({ ui: { ...story.ui, labels: { ...story.ui.labels, [key]: value } } })

  const patchVariable = (index, patch) => {
    if (!canSave) return
    patchStory({
      variables: story.variables.map((variable, i) => (i === index ? { ...variable, ...patch } : variable)),
    })
  }

  const addVariable = () => {
    if (!canSave) return
    patchStory({ variables: [...story.variables, { name: 'variable', initial: 0 }] })
  }

  const removeVariable = (index) => {
    if (!canSave) return
    patchStory({ variables: story.variables.filter((_, i) => i !== index) })
  }

  const disabled = !canSave

  return (
    <div className="panel">
      <header className="panel__head">
        <h2>Historia</h2>
      </header>

      <section className="panel__section">
        <label className="field">
          Título
          <input
            type="text"
            disabled={disabled}
            value={story.title}
            onChange={(event) => patchStory({ title: event.target.value })}
          />
        </label>
      </section>

      <section className="panel__section">
        <header className="panel__section-head">
          <h3>Interfaz del juego</h3>
        </header>

        <div className="panel__row">
          <label className="checkbox">
            <input
              type="checkbox"
              disabled={disabled}
              checked={story.ui.showSceneTitle}
              onChange={(event) => patchUi({ showSceneTitle: event.target.checked })}
            />
            Mostrar el título de la escena
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              disabled={disabled}
              checked={story.ui.showSpeaker}
              onChange={(event) => patchUi({ showSpeaker: event.target.checked })}
            />
            Mostrar el hablante
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              disabled={disabled}
              checked={story.ui.notesOpenByDefault}
              onChange={(event) => patchUi({ notesOpenByDefault: event.target.checked })}
            />
            Abrir los apuntes al empezar
          </label>
        </div>

        <label className="field">
          Distribución de las opciones
          <select
            disabled={disabled}
            value={story.ui.choicesLayout}
            onChange={(event) => patchUi({ choicesLayout: event.target.value })}
          >
            <option value="evenly">Espaciado uniforme</option>
            <option value="between">Extremos a los lados</option>
            <option value="center">Centradas</option>
          </select>
        </label>

        <label className="field">
          Aviso de confirmación por defecto
          <input
            type="text"
            disabled={disabled}
            value={story.ui.confirmDefault}
            onChange={(event) => patchUi({ confirmDefault: event.target.value })}
          />
        </label>

        <details className="choice__advanced">
          <summary>Etiquetas de la interfaz</summary>
          {LABEL_FIELDS.map(([key, name]) => (
            <label key={key} className="field">
              {name}
              <input
                type="text"
                disabled={disabled}
                value={story.ui.labels[key]}
                onChange={(event) => patchLabel(key, event.target.value)}
              />
            </label>
          ))}
        </details>
      </section>

      <section className="panel__section">
        <header className="panel__section-head">
          <h3>Variables</h3>
          <button
            type="button"
            className="button button--small"
            disabled={disabled}
            onClick={addVariable}
          >
            Añadir variable
          </button>
        </header>
        <p className="panel__hint">
          Son números. Un flag es una variable que vale 1. Se guardan en el navegador del jugador.
        </p>
        {story.variables.map((variable, index) => (
          <div key={index} className="var-row">
            <label className="field">
              Nombre
              <input
                type="text"
                disabled={disabled}
                value={variable.name}
                onChange={(event) => patchVariable(index, { name: event.target.value })}
              />
            </label>
            <label className="field">
              Valor inicial
              <input
                type="number"
                disabled={disabled}
                value={variable.initial}
                onChange={(event) => patchVariable(index, { initial: Number(event.target.value) })}
              />
            </label>
            <button
              type="button"
              className="button button--small"
              disabled={disabled}
              onClick={() => removeVariable(index)}
            >
              Quitar
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
