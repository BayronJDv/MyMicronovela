import { useCallback, useEffect, useState } from 'react'
import {
  applyEffects,
  clearProgress,
  initialVariables,
  loadProgress,
  saveProgress,
} from './state'

export function useProgress(story) {
  const [state, setState] = useState(() => loadProgress(story))

  useEffect(() => {
    saveProgress(state)
  }, [state])

  const apply = useCallback(
    (choice, sceneTitle) => {
      const nextVariables = applyEffects(state.variables, choice.effects)
      const knownNotes = new Set(state.unlockedNotes.map((note) => note.text))
      const addedNotes = (choice.notes ?? [])
        .filter((note) => note && !knownNotes.has(note))
        .map((text) => ({ text, choice: choice.label, scene: sceneTitle }))
      setState({
        variables: nextVariables,
        unlockedNotes: [...state.unlockedNotes, ...addedNotes],
      })
      return nextVariables
    },
    [state.variables, state.unlockedNotes],
  )

  const restore = useCallback((snapshot) => {
    setState((current) => ({ ...current, variables: snapshot.variables }))
  }, [])

  const reset = useCallback(() => {
    clearProgress()
    setState((current) => ({ variables: initialVariables(story), unlockedNotes: current.unlockedNotes }))
  }, [story])

  const clearNotes = useCallback(() => {
    setState((current) => ({ ...current, unlockedNotes: [] }))
  }, [])

  return { variables: state.variables, unlockedNotes: state.unlockedNotes, apply, restore, reset, clearNotes }
}
