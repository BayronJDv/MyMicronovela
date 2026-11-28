import { useState } from 'react'

export default function Auth({ onSignIn, configured = true }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSignIn(email, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth">
      <h2>Inicia sesión para editar la historia</h2>
      <p className="auth__hint">
        Jugar es público. Solo hace falta una cuenta para modificar la historia y subir imágenes o sonidos.
      </p>
      {!configured && (
        <p className="auth__error">
          Falta configurar Supabase: copia <code>.env.example</code> a <code>.env.local</code> con la URL y la clave
          anon de tu proyecto.
        </p>
      )}
      <form className="auth__form" onSubmit={submit}>
        <label>
          Correo
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="auth__error">{error}</p>}
        <button type="submit" disabled={busy || !configured}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="auth__hint">
        La cuenta se crea en Supabase → Authentication → Users. La contraseña nunca se guarda en el navegador.
      </p>
    </section>
  )
}
