import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import NotesPanel from './NotesPanel'
import { useProgress } from '../story/useProgress'
import {
  clearCollection,
  loadEndings,
  loadNotesVisibility,
  resolveChoiceTarget,
  saveEndings,
  saveNotesVisibility,
} from '../story/state'
import { SPRITE_POSITIONS } from '../story/schema'
import loadingTip from '../assets/loading-tip.svg'

function collectAssetUrls(story) {
  const urls = new Set()
  for (const scene of Object.values(story.scenes)) {
    for (const visual of scene.visual) {
      if (visual.background) urls.add(visual.background)
      for (const sprite of visual.sprites) {
        if (sprite.src) urls.add(sprite.src)
      }
    }
  }
  return [...urls]
}

export default function Player({ story }) {
  const ui = story.ui
  const labels = ui.labels

  const [sceneId, setSceneId] = useState(story.startNode)
  const [step, setStep] = useState(0)
  const [choicesVisible, setChoicesVisible] = useState(false)
  const [reviewingChoices, setReviewingChoices] = useState(false)
  const [pendingChoice, setPendingChoice] = useState(null)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(false)
  const [notesVisible, setNotesVisible] = useState(() =>
    loadNotesVisibility(ui.notesOpenByDefault),
  )
  const [highlightedNotes, setHighlightedNotes] = useState(() => new Set())
  const [unlockedEndings, setUnlockedEndings] = useState(() => loadEndings(story))
  const [highlightedEndings, setHighlightedEndings] = useState(() => new Set())
  const [showClearCollection, setShowClearCollection] = useState(false)
  const [unlockNotice, setUnlockNotice] = useState('')

  const endings = useMemo(() => {
    const unlocked = new Set(unlockedEndings)
    return story.endNodes.map((id) => {
      const ending = story.scenes[id]
      const background = [...(ending?.visual ?? [])].reverse().find((item) => item.background)?.background ?? ''
      return { id, title: ending?.title ?? id, background, unlocked: unlocked.has(id) }
    })
  }, [story, unlockedEndings])
  const assetUrls = useMemo(() => collectAssetUrls(story), [story])
  const [assets, setAssets] = useState({ total: assetUrls.length, loaded: 0, failed: [] })
  const preloadRun = useRef(0)

  const preloadAssets = useCallback(() => {
    const run = ++preloadRun.current
    if (!assetUrls.length) return
    let loadedCount = 0
    const failedUrls = []
    const settle = (url, ok) => {
      if (preloadRun.current !== run) return
      if (!ok) failedUrls.push(url)
      loadedCount += 1
      setAssets({ total: assetUrls.length, loaded: loadedCount, failed: [...failedUrls] })
    }
    for (const url of assetUrls) {
      const image = new Image()
      image.onload = () => settle(url, true)
      image.onerror = () => settle(url, false)
      image.src = url
    }
  }, [assetUrls])

  const retryPreload = () => {
    setAssets({ total: assetUrls.length, loaded: 0, failed: [] })
    preloadAssets()
  }

  useEffect(() => {
    preloadAssets()
  }, [preloadAssets])

  const assetsReady = assets.total === assets.loaded

  const progress = useProgress(story)

  const scene = story.scenes[sceneId] ?? story.scenes[story.startNode]
  const line = scene?.narrative[step]
  const visual = scene?.visual[step]
  const lastStep = scene ? scene.narrative.length - 1 : -1
  const atEnd = !scene || lastStep < 0 || step >= lastStep
  const choices = scene?.choices ?? []
  const hasChoices = choices.length > 0
  const isFinal = Boolean(scene && story.endNodes.includes(scene.id))

  const visibleNotes = progress.unlockedNotes
  const lastNotesRef = useRef(visibleNotes)

  useEffect(() => {
    saveNotesVisibility(notesVisible)
  }, [notesVisible])

  useEffect(() => {
    saveEndings(unlockedEndings)
  }, [unlockedEndings])

  useEffect(() => {
    if (!unlockNotice) return undefined
    const timer = window.setTimeout(() => setUnlockNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [unlockNotice])

  useEffect(() => {
    const previous = lastNotesRef.current
    lastNotesRef.current = visibleNotes
    const previousTexts = new Set(previous.map((note) => note.text))
    const added = visibleNotes.filter((note) => !previousTexts.has(note.text))
    if (added.length) {
      setHighlightedNotes(new Set(added.map((note) => note.text)))
      setUnlockNotice((current) => `${current ? `${current}. ` : ''}Memoria o reflexión desbloqueada: ${added[0].text}`)
      return
    }
    setHighlightedNotes((current) => (current.size ? new Set() : current))
  }, [visibleNotes])

  useEffect(() => {
    if (!started || !visual?.sound) return
    const audio = new Audio(visual.sound)
    audio.volume = 0.5
    audio.play().catch(() => {})
  }, [sceneId, step, visual?.sound, started])

  const advance = () => {
    if (!started || !scene) return
    if (step < lastStep) {
      setStep(step + 1)
      return
    }
    setChoicesVisible(true)
    setReviewingChoices(false)
  }

  const reviewDialogue = () => {
    setStep(Math.max(lastStep, 0))
    setReviewingChoices(true)
    setChoicesVisible(false)
  }

  const goBackDialogue = () => {
    if (step > 0) setStep(step - 1)
  }

  const commitChoice = (choice) => {
    const nextVariables = progress.apply(choice, scene.title)
    const target = resolveChoiceTarget(choice, nextVariables)
    setPendingChoice(null)
    if (!target || !story.scenes[target]) {
      setError(`El destino "${target ?? 'sin destino'}" no existe.`)
      return
    }
    setError('')
    if (story.endNodes.includes(target) && !unlockedEndings.includes(target)) {
      setUnlockedEndings((current) => [...current, target])
      setHighlightedEndings((current) => new Set([...current, target]))
      setUnlockNotice((current) => `${current ? `${current}. ` : ''}Final desbloqueado: ${story.scenes[target].title}`)
    }
    setSceneId(target)
    setStep(0)
    setChoicesVisible(false)
    setReviewingChoices(false)
  }

  const requestChoice = (choice) => {
    if (choice.important) {
      setPendingChoice(choice)
      return
    }
    commitChoice(choice)
  }

  const closeNotes = () => {
    setNotesVisible(false)
    setHighlightedNotes(new Set())
    setHighlightedEndings(new Set())
  }

  const restart = () => {
    progress.reset()
    setSceneId(story.startNode)
    setStep(0)
    setChoicesVisible(false)
    setReviewingChoices(false)
    setError('')
  }

  const removeCollection = () => {
    clearCollection()
    progress.clearNotes()
    setUnlockedEndings([])
    setHighlightedNotes(new Set())
    setHighlightedEndings(new Set())
    setShowClearCollection(false)
    setUnlockNotice('')
  }

  if (!scene) {
    return <p className="player__empty">La historia todavía no tiene escenas.</p>
  }

  return (
    <section className={`player${notesVisible ? ' player--with-notes' : ''}`}>
      {notesVisible && (
        <NotesPanel
          notes={visibleNotes}
          endings={endings}
          labels={labels}
          newNotes={highlightedNotes}
          newEndings={highlightedEndings}
          onClear={() => setShowClearCollection(true)}
          onClose={closeNotes}
        />
      )}

      <div className="player__main">
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {unlockNotice}
        </div>
        {unlockNotice && <p className="player__unlock-notice" aria-hidden="true">{unlockNotice}</p>}
        {!notesVisible && (
          <div className="player__toolbar">
            <button
              type="button"
              className="button button--small player__notes-button"
              onClick={() => setNotesVisible(true)}
              aria-controls="notes-panel"
              aria-expanded={false}
            >
              {labels.showNotes}
              {visibleNotes.length ? ` (${visibleNotes.length})` : ''}
            </button>
          </div>
        )}

        <div
          className={`player__stage${visual?.animation ? ` anim-${visual.animation}` : ''}`}
          key={`${scene.id}-${step}`}
          style={visual?.background ? { backgroundImage: `url("${visual.background}")` } : undefined}
          onClick={started ? advance : undefined}
          role="presentation"
        >
          <div className="player__sprites">
            {SPRITE_POSITIONS.map((position) => (
              <div key={position} className={`player__slot player__slot--${position}`}>
                {(visual?.sprites ?? [])
                  .filter((sprite) => sprite.position === position)
                  .map((sprite) => (
                    <img key={sprite.src} className="player__sprite" src={sprite.src} alt="" />
                  ))}
              </div>
            ))}
          </div>
          {ui.showSceneTitle && <span className="player__scene-title">{scene.title}</span>}

          {started && !(choicesVisible && hasChoices) && (
            <div className="player__dialogue" onClick={(event) => event.stopPropagation()}>
              <div className="player__box">
                {ui.showSpeaker && (
                  <p className="player__speaker">{line?.speaker || labels.narrator}</p>
                )}
                <p className="player__text">{line?.text}</p>
                {error && <p className="player__error">{error}</p>}

                {atEnd && !hasChoices ? (
                  <div className="player__end">
                    <p className="player__end-title">{isFinal ? labels.end : labels.sceneEnd}</p>
                    <div className="player__actions">
                      <button type="button" onClick={restart}>
                        {labels.restart}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="player__actions">
                    {reviewingChoices && step > 0 && (
                      <button type="button" onClick={goBackDialogue}>
                        {labels.back}
                      </button>
                    )}
                    {!choicesVisible && (
                      <button type="button" className="player__next" onClick={advance}>
                        {atEnd ? labels.showChoices : labels.continue}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {started && choicesVisible && hasChoices && (
            <div className="choices-band" onClick={(event) => event.stopPropagation()}>
              <div className="choices-band__intro">
                <p>Elige una opción. Puedes volver a leer el diálogo antes de decidir.</p>
                <button type="button" onClick={reviewDialogue}>
                  {labels.back}
                </button>
              </div>
              <div className={`choices-band__options choices-band__options--${ui.choicesLayout}`}>
                {choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className={`choice-button${choice.important ? ' is-important' : ''}`}
                    onClick={() => requestChoice(choice)}
                  >
                    {choice.important && (
                      <span className="choice-button__mark" title={labels.important} aria-hidden="true">
                        !
                      </span>
                    )}
                    {choice.label}
                  </button>
                ))}
              </div>
              {error && <p className="player__error player__choices-error">{error}</p>}
            </div>
          )}

          {!started && (
            <div className="player__gate">
              {assetsReady ? (
                <div className="player__gate-inner">
                  {assets.failed.length > 0 && (
                    <p className="player__gate-text" role="status">
                      No se pudieron cargar {assets.failed.length} de {assets.total} recursos. Puedes
                      continuar de todos modos.
                    </p>
                  )}
                  <button type="button" className="player__start" onClick={() => setStarted(true)}>
                    Iniciar experiencia
                  </button>
                </div>
              ) : (
                <div className="player__gate-content">
                  <div className="player__loading-tip">
                    <img
                      className="player__loading-map"
                      src={loadingTip}
                      alt="Diagrama: tus decisiones llevan a los apuntes y a los finales"
                    />
                    <p>Los apuntes reúnen hechos y preguntas de la historia. En Finales se guardan los desenlaces que descubras.</p>
                  </div>
                  <div className="player__gate-inner">
                    <span className="player__spinner" aria-hidden="true" />
                    <p className="player__gate-text" role="status">
                      {assets.failed.length
                        ? `No se pudieron cargar ${assets.failed.length} de ${assets.total} recursos. Cargando el resto (${assets.loaded}/${assets.total}).`
                        : `Cargando recursos… (${assets.loaded}/${assets.total})`}
                    </p>
                    <div
                      className="player__gate-bar"
                      role="progressbar"
                      aria-label="Carga de recursos"
                      aria-valuemin="0"
                      aria-valuemax={assets.total}
                      aria-valuenow={assets.loaded}
                    >
                      <span
                        style={{
                          width: `${assets.total ? (assets.loaded / assets.total) * 100 : 100}%`,
                        }}
                      />
                    </div>
                    {assets.failed.length > 0 && (
                      <button type="button" className="button" onClick={retryPreload}>
                        Reintentar
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showClearCollection && (
        <ConfirmDialog
          title="Borrar apuntes y finales"
          message="Se borrarán permanentemente todos los apuntes y finales desbloqueados de este navegador. La escena actual y tus variables de historia se conservarán. Esta acción no se puede deshacer."
          acceptLabel="Borrar colección"
          cancelLabel="Conservar colección"
          onAccept={removeCollection}
          onCancel={() => setShowClearCollection(false)}
          focusCancel
        />
      )}

      {pendingChoice && (
        <ConfirmDialog
          title={labels.confirmTitle}
          message={pendingChoice.confirm || ui.confirmDefault}
          acceptLabel={labels.confirmAccept}
          cancelLabel={labels.confirmCancel}
          onAccept={() => commitChoice(pendingChoice)}
          onCancel={() => setPendingChoice(null)}
        />
      )}
    </section>
  )
}
