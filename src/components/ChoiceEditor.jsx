import ConditionEditor from './ConditionEditor'
import EffectEditor from './EffectEditor'

export default function ChoiceEditor({ story, choice, onChange, onRemove, disabled }) {
  const variables = story.variables ?? []

  const patch = (changes) => {
    if (disabled) return
    onChange({ ...choice, ...changes })
  }

  const updateOutcome = (index, changes) =>
    patch({ outcomes: choice.outcomes.map((outcome, i) => (i === index ? { ...outcome, ...changes } : outcome)) })

  const addOutcome = () =>
    patch({
      outcomes: [
        ...choice.outcomes,
        { condition: { mode: 'all', rules: [] }, target: null },
      ],
    })

  const removeOutcome = (index) =>
    patch({ outcomes: choice.outcomes.filter((_, i) => i !== index) })

  const moveOutcome = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= choice.outcomes.length) return
    const outcomes = [...choice.outcomes]
    ;[outcomes[index], outcomes[target]] = [outcomes[target], outcomes[index]]
    patch({ outcomes })
  }

  return (
    <div className="choice">
      <label className="field">
        Texto
        <input
          type="text"
          disabled={disabled}
          value={choice.label}
          onChange={(event) => patch({ label: event.target.value })}
        />
      </label>

      <label className="field">
        Destino (si no hay resultados condicionales)
        <select
          disabled={disabled}
          value={choice.target ?? ''}
          onChange={(event) => patch({ target: event.target.value || null })}
        >
          <option value="">— sin destino —</option>
          {Object.values(story.scenes).map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>

      <label className="checkbox">
        <input
          type="checkbox"
          disabled={disabled}
          checked={choice.important}
          onChange={(event) => patch({ important: event.target.checked })}
        />
        Decisión importante (pide confirmación)
      </label>

      {choice.important && (
        <label className="field">
          Aviso de confirmación
          <input
            type="text"
            disabled={disabled}
            value={choice.confirm ?? ''}
            placeholder={story.ui.confirmDefault}
            onChange={(event) => patch({ confirm: event.target.value || null })}
          />
        </label>
      )}

      <div className="choice-notes">
        <span className="asset__label">Apuntes que se añaden al elegir</span>
        {(choice.notes ?? []).map((note, index) => (
          <div key={index} className="asset__row">
            <input
              type="text"
              disabled={disabled}
              value={note}
              placeholder="Recuerda que…"
              onChange={(event) =>
                patch({
                  notes: choice.notes.map((item, i) => (i === index ? event.target.value : item)),
                })
              }
            />
            <button
              type="button"
              className="button button--small"
              disabled={disabled}
              onClick={() => patch({ notes: choice.notes.filter((_, i) => i !== index) })}
            >
              Quitar
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button button--small"
          disabled={disabled}
          onClick={() => patch({ notes: [...(choice.notes ?? []), ''] })}
        >
          Añadir apunte
        </button>
      </div>

      <details className="choice__advanced">
        <summary>Efectos y resultados condicionales</summary>

        <h4 className="choice__subtitle">Efectos al elegir</h4>
        <EffectEditor
          value={choice.effects}
          variables={variables}
          disabled={disabled}
          onChange={(effects) => patch({ effects })}
        />

        <h4 className="choice__subtitle">Resultados condicionales</h4>
        <p className="panel__hint">
          Se evalúan en orden con las variables ya actualizadas; gana el primero que cumple.
        </p>
        <div className="outcomes">
          {choice.outcomes.map((outcome, index) => (
            <div key={index} className="outcome">
              <div className="outcome__head">
                <span className="outcome__index">#{index + 1}</span>
                <div className="line__actions">
                  <button
                    type="button"
                    className="button button--small"
                    disabled={disabled || index === 0}
                    onClick={() => moveOutcome(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="button button--small"
                    disabled={disabled || index === choice.outcomes.length - 1}
                    onClick={() => moveOutcome(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="button button--small"
                    disabled={disabled}
                    onClick={() => removeOutcome(index)}
                  >
                    Quitar
                  </button>
                </div>
              </div>
              <label className="field">
                Escena de destino
                <select
                  disabled={disabled}
                  value={outcome.target ?? ''}
                  onChange={(event) => updateOutcome(index, { target: event.target.value || null })}
                >
                  <option value="">— sin destino —</option>
                  {Object.values(story.scenes).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>
              <ConditionEditor
                value={outcome.condition}
                variables={variables}
                disabled={disabled}
                onChange={(condition) => updateOutcome(index, { condition })}
              />
            </div>
          ))}
        </div>
        <button type="button" className="button button--small" disabled={disabled} onClick={addOutcome}>
          Añadir resultado
        </button>
      </details>

      <button type="button" className="button button--small" disabled={disabled} onClick={onRemove}>
        Quitar botón
      </button>
    </div>
  )
}
