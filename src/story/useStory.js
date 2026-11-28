import { useCallback, useEffect, useRef, useState } from 'react'
import demoStory from './demo-story.json'
import { normalizeStory } from './schema'
import { loadStory, saveStory } from './remote'

export function useStory(canSave) {
  const [story, setStory] = useState(() => normalizeStory(demoStory))
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [loadCount, setLoadCount] = useState(0)

  const storyRef = useRef(story)
  const dirtyRef = useRef(false)
  const versionRef = useRef(0)
  const savingRef = useRef(false)
  const loadedRef = useRef(false)

  const update = useCallback((updater) => {
    const current = storyRef.current
    const next = typeof updater === 'function' ? updater(current) : updater
    storyRef.current = next
    versionRef.current += 1
    dirtyRef.current = true
    setStory(next)
    setStatus('dirty')
  }, [])

  const saveNow = useCallback(async () => {
    if (!canSave || !dirtyRef.current || savingRef.current) return
    savingRef.current = true
    const version = versionRef.current
    setStatus('saving')
    try {
      const savedAt = await saveStory(storyRef.current)
      setUpdatedAt(savedAt)
      setError(null)
      if (versionRef.current === version) {
        dirtyRef.current = false
        setStatus('saved')
      } else {
        setStatus('dirty')
      }
    } catch (err) {
      setError(err.message)
      setStatus('error')
    } finally {
      savingRef.current = false
    }
  }, [canSave])

  const reload = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const result = await loadStory()
      if (result) {
        storyRef.current = result.story
        setStory(result.story)
        setUpdatedAt(result.updatedAt)
      }
      dirtyRef.current = false
      versionRef.current += 1
      setStatus('idle')
      setLoadCount((count) => count + 1)
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    if (loadedRef.current) return
    loadedRef.current = true
    reload()
  }, [reload])

  useEffect(() => {
    if (status !== 'dirty' || !canSave) return undefined
    const timer = setTimeout(() => saveNow(), 800)
    return () => clearTimeout(timer)
  }, [status, canSave, saveNow])

  useEffect(() => {
    const warn = (event) => {
      if (!dirtyRef.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  return { story, update, status, error, updatedAt, saveNow, reload, loadCount }
}
