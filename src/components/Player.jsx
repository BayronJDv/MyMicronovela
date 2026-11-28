import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import NotesPanel from './NotesPanel'
import { useProgress } from '../story/useProgress'
import {
  loadNotesVisibility,
  resolveChoiceTarget,
  saveNotesVisibility,
} from '../story/state'
import { SPRITE_POSITIONS } from '../story/schema'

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
  const [history, setHistory] = useState([])
  const [choicesVisible, setChoicesVisible] = useState(false)
  const [pendingChoice, setPendingChoice] = useState(null)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(false)
  const [notesVisible, setNotesVisible] = useState(() =>
    loadNotesVisibility(ui.notesOpenByDefault),
  )
  const [highlightedNotes, setHighlightedNotes] = useState(() => new Set())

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

  const assetsReady = assets.total === assets.loaded && assets.failed.length === 0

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
    const previous = lastNotesRef.current
    lastNotesRef.current = visibleNotes
    const added = visibleNotes.filter((note) => !previous.includes(note))
    if (added.length) {
      setNotesVisible(true)
      setHighlightedNotes(new Set(added))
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
  }

  const commitChoice = (choice) => {
    const snapshot = { variables: progress.variables, unlockedNotes: progress.unlockedNotes }
    const nextVariables = progress.apply(choice)
    const target = resolveChoiceTarget(choice, nextVariables)
    setPendingChoice(null)
    if (!target || !story.scenes[target]) {
      setError(`El destino "${target ?? 'sin destino'}" no existe.`)
      return
    }
    setError('')
    setHistory((items) => [...items, { sceneId: scene.id, step, ...snapshot }])
    setSceneId(target)
    setStep(0)
    setChoicesVisible(false)
  }

  const requestChoice = (choice) => {
    if (choice.important) {
      setPendingChoice(choice)
      return
    }
    commitChoice(choice)
  }

  const back = () => {
    if (!history.length) return
    const previous = history[history.length - 1]
    setHistory(history.slice(0, -1))
    progress.restore({ variables: previous.variables, unlockedNotes: previous.unlockedNotes })
    setSceneId(previous.sceneId)
    setStep(previous.step)
    setChoicesVisible(false)
    setError('')
  }

  const closeNotes = () => {
    setNotesVisible(false)
    setHighlightedNotes(new Set())
  }

  const restart = () => {
    progress.reset()
    setSceneId(story.startNode)
    setStep(0)
    setHistory([])
    setChoicesVisible(false)
    setError('')
  }

  if (!scene) {
    return <p className="player__empty">La historia todavía no tiene escenas.</p>
  }

  return (
    <section className={`player${notesVisible ? ' player--with-notes' : ''}`}>
      {notesVisible && (
        <NotesPanel
          notes={visibleNotes}
          labels={labels}
          newNotes={highlightedNotes}
          onClose={closeNotes}
        />
      )}

      <div className="player__main">
        <div className="player__toolbar">
          <button
            type="button"
            className="button button--small"
            onClick={() => (notesVisible ? closeNotes() : setNotesVisible(true))}
            aria-expanded={notesVisible}
          >
            {notesVisible ? labels.hideNotes : labels.showNotes}
            {visibleNotes.length ? ` (${visibleNotes.length})` : ''}
          </button>
        </div>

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
                      {history.length > 0 && (
                        <button type="button" onClick={back}>
                          {labels.back}
                        </button>
                      )}
                      <button type="button" onClick={restart}>
                        {labels.restart}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="player__actions">
                    {history.length > 0 && (
                      <button type="button" onClick={back}>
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
            <div
              className={`choices-band choices-band--${ui.choicesLayout}`}
              onClick={(event) => event.stopPropagation()}
            >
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
              {error && <p className="player__error player__choices-error">{error}</p>}
              {history.length > 0 && (
                <button type="button" className="button player__choices-back" onClick={back}>
                  {labels.back}
                </button>
              )}
            </div>
          )}

          {!started && (
            <div className="player__gate">
              {assetsReady ? (
                <button type="button" className="player__start" onClick={() => setStarted(true)}>
                  Iniciar experiencia
                </button>
              ) : (
                <div className="player__gate-inner">
                  <span className="player__spinner" aria-hidden="true" />
                  <p className="player__gate-text">
                    {assets.failed.length
                      ? `No se pudieron cargar ${assets.failed.length} de ${assets.total} recursos.`
                      : `Cargando recursos… (${assets.loaded}/${assets.total})`}
                  </p>
                  <div className="player__gate-bar" aria-hidden="true">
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
              )}
            </div>
          )}
        </div>
      </div>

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
