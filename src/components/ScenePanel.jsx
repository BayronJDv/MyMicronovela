import { useState } from 'react'
import AssetField from './AssetField'
import ChoiceEditor from './ChoiceEditor'
import { ANIMATIONS, emptyVisual, newChoice, SPRITE_POSITIONS } from '../story/schema'

export default function ScenePanel({ story, scene, update, canSave, onDelete, onDuplicate, onClose, onRenamed }) {
  const [idDraft, setIdDraft] = useState(scene.id)
  const [lastSceneId, setLastSceneId] = useState(scene.id)

  if (scene.id !== lastSceneId) {
    setLastSceneId(scene.id)
    setIdDraft(scene.id)
  }

  const disabled = !canSave

  const patchScene = (patch) => {
    if (disabled) return
    update((current) => ({
      ...current,
      scenes: { ...current.scenes, [scene.id]: { ...current.scenes[scene.id], ...patch } },
    }))
  }

  const updateNarrative = (index, patch) =>
    patchScene({
      narrative: scene.narrative.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    })

  const updateVisual = (index, patch) =>
    patchScene({
      visual: scene.visual.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    })

  const addLine = () =>
    patchScene({
      narrative: [...scene.narrative, { speaker: null, text: '' }],
      visual: [
        ...scene.visual,
        {
          ...emptyVisual(),
          background: scene.visual[scene.visual.length - 1]?.background ?? '',
        },
      ],
    })

  const duplicateLine = (index) =>
    patchScene({
      narrative: [
        ...scene.narrative.slice(0, index + 1),
        structuredClone(scene.narrative[index]),
        ...scene.narrative.slice(index + 1),
      ],
      visual: [
        ...scene.visual.slice(0, index + 1),
        structuredClone(scene.visual[index]),
        ...scene.visual.slice(index + 1),
      ],
    })

  const removeLine = (index) =>
    patchScene({
      narrative: scene.narrative.filter((_, i) => i !== index),
      visual: scene.visual.filter((_, i) => i !== index),
    })

  const moveLine = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= scene.narrative.length) return
    const narrative = [...scene.narrative]
    const visual = [...scene.visual]
    ;[narrative[index], narrative[target]] = [narrative[target], narrative[index]]
    ;[visual[index], visual[target]] = [visual[target], visual[index]]
    patchScene({ narrative, visual })
  }

  const updateChoice = (index, patch) =>
    patchScene({
      choices: scene.choices.map((choice, i) => (i === index ? { ...choice, ...patch } : choice)),
    })

  const addChoice = () => {
    if (disabled) return
    patchScene({ choices: [...scene.choices, newChoice(scene.id)] })
  }

  const removeChoice = (index) =>
    patchScene({ choices: scene.choices.filter((_, i) => i !== index) })

  const setStart = () => {
    if (disabled) return
    update((current) => ({ ...current, startNode: scene.id }))
  }

  const toggleEnd = () => {
    if (disabled) return
    update((current) => ({
      ...current,
      endNodes: current.endNodes.includes(scene.id)
        ? current.endNodes.filter((id) => id !== scene.id)
        : [...current.endNodes, scene.id],
    }))
  }

  const commitId = () => {
    if (disabled) return
    const clean = idDraft.trim()
    if (!clean || clean === scene.id || story.scenes[clean]) {
      setIdDraft(scene.id)
      return
    }
    update((current) => {
      const scenes = {}
      for (const [id, value] of Object.entries(current.scenes)) {
        const renamed = id === scene.id
        scenes[renamed ? clean : id] = {
          ...value,
          id: renamed ? clean : value.id,
          choices: value.choices.map((choice) => ({
            ...choice,
            target: choice.target === id ? clean : choice.target,
          })),
        }
      }
      const positions = { ...current.positions }
      if (positions[scene.id]) {
        positions[clean] = positions[scene.id]
        delete positions[scene.id]
      }
      return {
        ...current,
        scenes,
        positions,
        startNode: current.startNode === scene.id ? clean : current.startNode,
        endNodes: current.endNodes.map((id) => (id === scene.id ? clean : id)),
      }
    })
    onRenamed?.(clean)
  }

  return (
    <div className="panel">
      <header className="panel__head">
        <h2>Editar escena</h2>
        <button type="button" className="button button--small" onClick={onClose}>
          Cerrar
        </button>
      </header>

      <section className="panel__section">
        <label className="field">
          Título
          <input
            type="text"
            value={scene.title}
            disabled={disabled}
            onChange={(event) => patchScene({ title: event.target.value })}
          />
        </label>
        <label className="field">
          Identificador
          <input
            type="text"
            value={idDraft}
            disabled={disabled}
            onChange={(event) => setIdDraft(event.target.value)}
            onBlur={commitId}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.target.blur()
            }}
          />
        </label>
        <div className="panel__row">
          <label className="checkbox">
            <input
              type="radio"
              name="start-node"
              checked={story.startNode === scene.id}
              disabled={disabled}
              onChange={setStart}
            />
            Nodo inicial
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={story.endNodes.includes(scene.id)}
              disabled={disabled}
              onChange={toggleEnd}
            />
            Final
          </label>
        </div>
      </section>

      <section className="panel__section">
        <header className="panel__section-head">
          <h3>Diálogos y representación visual</h3>
          <button type="button" className="button button--small" disabled={disabled} onClick={addLine}>
            Añadir diálogo
          </button>
        </header>

        {scene.narrative.length === 0 && <p className="panel__hint">Esta escena todavía no tiene diálogos.</p>}

        <ol className="lines">
          {scene.narrative.map((line, index) => (
            <li key={index} className="line">
              <div className="line__head">
                <span className="line__index">#{index + 1}</span>
                <div className="line__actions">
                  <button
                    type="button"
                    className="button button--small"
                    disabled={disabled || index === 0}
                    onClick={() => moveLine(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="button button--small"
                    disabled={disabled || index === scene.narrative.length - 1}
                    onClick={() => moveLine(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="button button--small"
                    disabled={disabled}
                    onClick={() => duplicateLine(index)}
                  >
                    Duplicar
                  </button>
                  <button type="button" className="button button--small" disabled={disabled} onClick={() => removeLine(index)}>
                    Quitar
                  </button>
                </div>
              </div>

              <label className="field">
                Hablante
                <input
                  type="text"
                  disabled={disabled}
                  value={line.speaker ?? ''}
                  placeholder="Narrador"
                  onChange={(event) => updateNarrative(index, { speaker: event.target.value || null })}
                />
              </label>
              <label className="field">
                Texto
                <textarea
                  rows={3}
                  disabled={disabled}
                  value={line.text}
                  onChange={(event) => updateNarrative(index, { text: event.target.value })}
                />
              </label>

              <div className="line__visual">
                <AssetField
                  label="Fondo"
                  value={scene.visual[index]?.background}
                  onChange={(value) => updateVisual(index, { background: value })}
                  accept="image/*"
                  folder="backgrounds"
                  disabled={disabled}
                />
                {(scene.visual[index]?.sprites ?? []).map((sprite, spriteIndex) => (
                  <div key={spriteIndex} className="sprite-row">
                    <AssetField
                      label={`Sprite ${spriteIndex + 1}`}
                      value={sprite.src}
                      onChange={(value) =>
                        updateVisual(index, {
                          sprites: scene.visual[index].sprites.map((item, i) =>
                            i === spriteIndex ? { ...item, src: value } : item,
                          ),
                        })
                      }
                      accept="image/*"
                      folder="sprites"
                      disabled={disabled}
                      onRemove={() =>
                        updateVisual(index, {
                          sprites: scene.visual[index].sprites.filter((_, i) => i !== spriteIndex),
                        })
                      }
                    />
                    <label className="field">
                      Posición
                      <select
                        disabled={disabled}
                        value={sprite.position}
                        onChange={(event) =>
                          updateVisual(index, {
                            sprites: scene.visual[index].sprites.map((item, i) =>
                              i === spriteIndex ? { ...item, position: event.target.value } : item,
                            ),
                          })
                        }
                      >
                        {SPRITE_POSITIONS.map((position) => (
                          <option key={position} value={position}>
                            {position === 'left'
                              ? 'Izquierda'
                              : position === 'center'
                                ? 'Centro'
                                : 'Derecha'}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
                <button
                  type="button"
                  className="button button--small"
                  disabled={disabled}
                  onClick={() =>
                    updateVisual(index, {
                      sprites: [...(scene.visual[index]?.sprites ?? []), { src: '', position: 'center' }],
                    })
                  }
                >
                  Añadir sprite
                </button>
                <AssetField
                  label="Efecto de sonido"
                  value={scene.visual[index]?.sound}
                  onChange={(value) => updateVisual(index, { sound: value || null })}
                  accept="audio/*"
                  folder="audio"
                  disabled={disabled}
                />
                <label className="field">
                  Animación
                  <select
                    disabled={disabled}
                    value={scene.visual[index]?.animation ?? ''}
                    onChange={(event) => updateVisual(index, { animation: event.target.value || null })}
                  >
                    <option value="">Ninguna</option>
                    {ANIMATIONS.map((animation) => (
                      <option key={animation} value={animation}>
                        {animation}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel__section">
        <header className="panel__section-head">
          <h3>Botones</h3>
          <button type="button" className="button button--small" disabled={disabled} onClick={addChoice}>
            Añadir botón
          </button>
        </header>
        {scene.choices.length === 0 && <p className="panel__hint">Sin botones: la escena termina aquí.</p>}
        <div className="choices">
          {scene.choices.map((choice, index) => (
            <ChoiceEditor
              key={choice.id}
              story={story}
              choice={choice}
              disabled={disabled}
              onChange={(next) => updateChoice(index, next)}
              onRemove={() => removeChoice(index)}
            />
          ))}
        </div>
      </section>

      <footer className="panel__foot">
        <button type="button" className="button" disabled={disabled} onClick={() => onDuplicate(scene.id)}>
          Duplicar
        </button>
        <button type="button" className="button button--danger" disabled={disabled} onClick={() => onDelete(scene.id)}>
          Eliminar escena
        </button>
      </footer>
    </div>
  )
}
