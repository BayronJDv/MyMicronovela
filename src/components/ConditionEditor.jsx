import { CONDITION_OPS } from '../story/schema'

export default function ConditionEditor({ value, variables, onChange, disabled }) {
  const rules = value?.rules ?? []
  const mode = value?.mode ?? 'all'

  const commit = (nextRules, nextMode = mode) => {
    if (disabled) return
    onChange({ mode: nextMode, rules: nextRules })
  }

  const updateRule = (index, patch) => {
    if (disabled) return
    commit(rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)))
  }

  const addRule = () => {
    if (disabled) return
    commit([...rules, { variable: variables[0]?.name ?? '', op: '==', value: 0 }])
  }

  const removeRule = (index) => {
    if (disabled) return
    commit(rules.filter((_, i) => i !== index))
  }

  return (
    <div className="condition">
      <div className="condition__head">
        <label className="field">
          Combinar reglas
          <select
            disabled={disabled}
            value={mode}
            onChange={(event) => commit(rules, event.target.value)}
          >
            <option value="all">Todas deben cumplirse</option>
            <option value="any">Basta con una</option>
          </select>
        </label>
        <button
          type="button"
          className="button button--small"
          disabled={disabled || !variables.length}
          onClick={addRule}
        >
          Añadir regla
        </button>
      </div>

      {!variables.length && (
        <p className="panel__hint">Primero define una variable en la pestaña “Historia”.</p>
      )}

      <div className="rules">
        {rules.map((rule, index) => (
          <div key={index} className="rule">
            <select
              disabled={disabled}
              value={rule.variable}
              onChange={(event) => updateRule(index, { variable: event.target.value })}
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
              value={rule.op}
              onChange={(event) => updateRule(index, { op: event.target.value })}
            >
              {CONDITION_OPS.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            <input
              type="number"
              disabled={disabled}
              value={rule.value}
              onChange={(event) => updateRule(index, { value: Number(event.target.value) })}
            />
            <button
              type="button"
              className="button button--small"
              disabled={disabled}
              onClick={() => removeRule(index)}
            >
              Quitar
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
