import { useEffect, useRef } from 'react'

export default function ConfirmDialog({
  title,
  message,
  acceptLabel,
  cancelLabel,
  onAccept,
  onCancel,
  focusCancel = false,
}) {
  const acceptRef = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    ;(focusCancel ? cancelRef.current : acceptRef.current)?.focus()
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [focusCancel, onCancel])

  return (
    <div
      className="confirm"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div className="confirm__box" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="confirm__actions">
          <button ref={cancelRef} type="button" className="button" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            ref={acceptRef}
            type="button"
            className="button button--primary"
            onClick={onAccept}
          >
            {acceptLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
