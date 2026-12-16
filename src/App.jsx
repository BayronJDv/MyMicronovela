import { useEffect, useRef, useState } from 'react'
import { useAuth } from './story/useAuth'
import { useStory } from './story/useStory'
import { isSupabaseConfigured } from './lib/supabase'
import Auth from './components/Auth'
import Editor from './components/Editor'
import Player from './components/Player'
import ConfirmDialog from './components/ConfirmDialog'
import './App.css'

const statusLabels = {
  loading: 'Cargando…',
  idle: 'Listo',
  dirty: 'Cambios sin guardar',
  saving: 'Guardando…',
  saved: 'Guardado',
  error: 'Error al guardar',
}

export default function App() {
  const [mode, setMode] = useState('play')
  const [showAuth, setShowAuth] = useState(false)
  const [confirmModeChange, setConfirmModeChange] = useState(false)
  const [modeMenuOpen, setModeMenuOpen] = useState(false)
  const modeMenuRef = useRef(null)
  const modeMenuButtonRef = useRef(null)
  const { user, loading: authLoading, signIn, signOut } = useAuth()
  const { story, update, status, error, updatedAt, saveNow, reload, loadCount } = useStory(Boolean(user))

  const requestModeChange = (nextMode) => {
    if (mode === 'play' && nextMode === 'edit') {
      setConfirmModeChange(true)
      return
    }
    setMode(nextMode)
  }

  useEffect(() => {
    if (!modeMenuOpen) return undefined
    const closeOnOutsideClick = (event) => {
      if (!modeMenuRef.current?.contains(event.target)) setModeMenuOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return
      setModeMenuOpen(false)
      modeMenuButtonRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [modeMenuOpen])

  const handleSignIn = async (email, password) => {
    await signIn(email, password)
    setShowAuth(false)
  }

  const statusText =
    status === 'saved' && updatedAt
      ? `Guardado ${new Date(updatedAt).toLocaleTimeString()}`
      : (statusLabels[status] ?? status)

  return (
    <div className={`app ${mode === 'edit' ? 'app--editing' : ''}`}>
      <header className="app__header">
        <div className="app__brand">
          <span className="app__mark" aria-hidden="true">
            ◆
          </span>
          <div>
            <h1>{story.title}</h1>
            <p className={`app__status app__status--${status}`}>{statusText}</p>
          </div>
        </div>

        <div className="app__mode-menu" ref={modeMenuRef}>
          <button
            ref={modeMenuButtonRef}
            type="button"
            className="app__mode-menu-trigger"
            aria-label="Abrir menú de modos"
            aria-expanded={modeMenuOpen}
            onClick={() => setModeMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">•••</span>
          </button>
          {modeMenuOpen && (
            <nav className="app__mode-menu-popover" aria-label="Modos de la aplicación">
              <button
                type="button"
                className={mode === 'play' ? 'is-active' : ''}
                onClick={() => {
                  setModeMenuOpen(false)
                  requestModeChange('play')
                }}
              >
                Jugar
              </button>
              <button
                type="button"
                className={mode === 'edit' ? 'is-active' : ''}
                onClick={() => {
                  setModeMenuOpen(false)
                  requestModeChange('edit')
                }}
              >
                Editar
              </button>
            </nav>
          )}
        </div>

        <div className="app__session">
          {user ? (
            <>
              <span>{user.email}</span>
              <button type="button" className="button button--small" onClick={signOut}>
                Salir
              </button>
            </>
          ) : (
            <>
              <span>{authLoading ? 'Comprobando sesión…' : 'Sesión: invitado'}</span>
              {!authLoading && (
                <button
                  type="button"
                  className="button button--small"
                  onClick={() => setShowAuth(true)}
                >
                  Iniciar sesión
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {error && <p className="app__banner">{error}</p>}

      {mode === 'play' ? (
        status === 'loading' && loadCount === 0 ? (
          <div className="player__boot">Cargando historia…</div>
        ) : (
          <Player key={loadCount} story={story} />
        )
      ) : (
        <Editor
          story={story}
          update={update}
          onSave={saveNow}
          onReload={reload}
          canSave={Boolean(user)}
        />
      )}

      {confirmModeChange && (
        <ConfirmDialog
          title="Salir de la partida"
          message="Si cambias a Edición, la partida actual se perderá. Al volver a Jugar, la historia comenzará desde el inicio. Tus apuntes y finales desbloqueados se conservarán."
          acceptLabel="Ir a edición"
          cancelLabel="Seguir jugando"
          onAccept={() => {
            setMode('edit')
            setConfirmModeChange(false)
          }}
          onCancel={() => setConfirmModeChange(false)}
          focusCancel
        />
      )}

      {showAuth && !user && (
        <div
          className="confirm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowAuth(false)
          }}
        >
          <div className="confirm__box confirm__box--auth">
            <Auth onSignIn={handleSignIn} configured={isSupabaseConfigured} />
            <button type="button" className="button" onClick={() => setShowAuth(false)}>
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
