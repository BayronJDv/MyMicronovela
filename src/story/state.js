export const PROGRESS_KEY = 'micronovela:progress'
export const NOTES_VISIBLE_KEY = 'micronovela:notes-visible'

export function evaluateCondition(condition, variables) {
  if (!condition || !Array.isArray(condition.rules) || !condition.rules.length) return true
  const results = condition.rules.map((rule) => {
    const value = Number(variables?.[rule.variable] ?? 0) || 0
    const target = Number(rule.value) || 0
    switch (rule.op) {
      case '!=':
        return value !== target
      case '>=':
        return value >= target
      case '>':
        return value > target
      case '<=':
        return value <= target
      case '<':
        return value < target
      case '==':
      default:
        return value === target
    }
  })
  return condition.mode === 'any' ? results.some(Boolean) : results.every(Boolean)
}

export function applyEffects(variables, effects) {
  const next = { ...variables }
  for (const effect of effects ?? []) {
    const current = Number(next[effect.variable] ?? 0) || 0
    const value = Number(effect.value) || 0
    next[effect.variable] = effect.op === 'set' ? value : current + value
  }
  return next
}

export function collectNotes(story) {
  const notes = []
  for (const scene of Object.values(story.scenes ?? {})) {
    for (const choice of scene.choices ?? []) {
      for (const note of choice.notes ?? []) {
        if (!notes.includes(note)) notes.push(note)
      }
    }
  }
  return notes
}

export function initialVariables(story) {
  const variables = {}
  for (const variable of story.variables ?? []) variables[variable.name] = variable.initial
  return variables
}

export function resolveChoiceTarget(choice, variables) {
  for (const outcome of choice.outcomes ?? []) {
    if (!outcome.target) continue
    if (evaluateCondition(outcome.condition, variables)) return outcome.target
  }
  return choice.target ?? null
}

export function loadProgress(story) {
  let raw = null
  try {
    raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null')
  } catch {
    raw = null
  }
  const variables = initialVariables(story)
  for (const variable of story.variables ?? []) {
    const stored = raw?.variables?.[variable.name]
    if (typeof stored === 'number' && Number.isFinite(stored)) variables[variable.name] = stored
  }
  const notes = Array.isArray(raw?.unlockedNotes)
    ? raw.unlockedNotes.filter((note) => collectNotes(story).includes(note))
    : []
  return { variables, unlockedNotes: notes }
}

export function saveProgress(state) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY)
    return true
  } catch {
    return false
  }
}

export function loadNotesVisibility(fallback) {
  try {
    const stored = localStorage.getItem(NOTES_VISIBLE_KEY)
    if (stored === null) return fallback
    return stored === 'true'
  } catch {
    return fallback
  }
}

export function saveNotesVisibility(visible) {
  try {
    localStorage.setItem(NOTES_VISIBLE_KEY, String(visible))
    return true
  } catch {
    return false
  }
}
