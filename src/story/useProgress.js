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
    (choice) => {
      const nextVariables = applyEffects(state.variables, choice.effects)
      const nextNotes = [...new Set([...state.unlockedNotes, ...(choice.notes ?? []).filter(Boolean)])]
      setState({ variables: nextVariables, unlockedNotes: nextNotes })
      return nextVariables
    },
    [state.variables, state.unlockedNotes],
  )

  const restore = useCallback((snapshot) => {
    setState({ variables: snapshot.variables, unlockedNotes: snapshot.unlockedNotes })
  }, [])

  const reset = useCallback(() => {
    clearProgress()
    setState({ variables: initialVariables(story), unlockedNotes: [] })
  }, [story])

  return { variables: state.variables, unlockedNotes: state.unlockedNotes, apply, restore, reset }
}
