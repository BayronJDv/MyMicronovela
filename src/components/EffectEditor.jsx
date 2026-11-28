import { EFFECT_OPS } from '../story/schema'

export default function EffectEditor({ value, variables, onChange, disabled }) {
  const effects = value ?? []

  const update = (index, patch) => {
    if (disabled) return
    onChange(effects.map((effect, i) => (i === index ? { ...effect, ...patch } : effect)))
  }

  const add = () => {
    if (disabled) return
    onChange([...effects, { variable: variables[0]?.name ?? '', op: 'add', value: 1 }])
  }

  const remove = (index) => {
    if (disabled) return
    onChange(effects.filter((_, i) => i !== index))
  }

  return (
    <div className="effects">
      {!variables.length && (
        <p className="panel__hint">Primero define una variable en la pestaña “Historia”.</p>
      )}
      <div className="rules">
        {effects.map((effect, index) => (
          <div key={index} className="rule">
            <select
              disabled={disabled}
              value={effect.variable}
              onChange={(event) => update(index, { variable: event.target.value })}
            >
              <option value="">— variable —</option>
              {variables.map((variable) => (
                <option key={variable.name} value={variable.name}>
                  {variable.name}
                </option>
              ))}
            </select>
            <select
              disabled={disabled}
              value={effect.op}
              onChange={(event) => update(index, { op: event.target.value })}
            >
              {EFFECT_OPS.map((op) => (
                <option key={op} value={op}>
                  {op === 'add' ? 'sumar' : 'fijar'}
                </option>
              ))}
            </select>
            <input
              type="number"
              disabled={disabled}
              value={effect.value}
              onChange={(event) => update(index, { value: Number(event.target.value) })}
            />
            <button
              type="button"
              className="button button--small"
              disabled={disabled}
              onClick={() => remove(index)}
            >
              Quitar
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="button button--small"
        disabled={disabled || !variables.length}
        onClick={add}
      >
        Añadir efecto
      </button>
    </div>
  )
}
