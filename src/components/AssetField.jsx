import { useState } from 'react'
import { uploadAsset } from '../story/remote'

export default function AssetField({ label, value, onChange, accept, folder, hint, onRemove, disabled }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pickFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onChange(await uploadAsset(file, folder))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="asset">
      <span className="asset__label">{label}</span>
      <div className="asset__row">
        <input
          type="text"
          disabled={disabled}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/story/... o URL"
        />
        <label className="button button--small" disabled={disabled}>
          {busy ? 'Subiendo…' : 'Subir'}
          <input type="file" accept={accept} onChange={pickFile} hidden disabled={busy || disabled} />
        </label>
        {onRemove && (
          <button type="button" className="button button--small" disabled={disabled} onClick={onRemove}>
            Quitar
          </button>
        )}
      </div>
      {hint && <p className="asset__hint">{hint}</p>}
      {error && <p className="asset__error">{error}</p>}
    </div>
  )
}
