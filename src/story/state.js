export const PROGRESS_KEY = 'micronovela:progress'
export const ENDINGS_KEY = 'micronovela:endings'
export const NOTES_VISIBLE_KEY = 'micronovela:notes-visible:v2'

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
  const noteChoices = new Map()
  for (const scene of Object.values(story.scenes ?? {})) {
    for (const choice of scene.choices ?? []) {
      for (const note of choice.notes ?? []) {
        if (!noteChoices.has(note)) noteChoices.set(note, { choice: choice.label, scene: scene.title })
      }
    }
  }
  const unlockedNotes = Array.isArray(raw?.unlockedNotes) ? raw.unlockedNotes : []
  const notes = unlockedNotes
    .map((entry) => {
      if (typeof entry === 'string') {
        return noteChoices.has(entry) ? { text: entry, choice: '', scene: '' } : null
      }
      if (typeof entry?.text !== 'string' || !noteChoices.has(entry.text)) return null
      return {
        text: entry.text,
        choice: typeof entry.choice === 'string' ? entry.choice : '',
        scene: typeof entry.scene === 'string' ? entry.scene : '',
      }
    })
    .filter(Boolean)
    .filter((entry, index, all) => all.findIndex((item) => item.text === entry.text) === index)
  return { variables, unlockedNotes: notes }
}

export function loadEndings(story) {
  try {
    const endings = JSON.parse(localStorage.getItem(ENDINGS_KEY) ?? '[]')
    return Array.isArray(endings) ? [...new Set(endings.filter((id) => story.endNodes.includes(id)))] : []
  } catch {
    return []
  }
}

export function saveEndings(endings) {
  try {
    localStorage.setItem(ENDINGS_KEY, JSON.stringify(endings))
    return true
  } catch {
    return false
  }
}

export function clearCollection() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (raw) {
      try {
        const progress = JSON.parse(raw)
        progress.unlockedNotes = []
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
      } catch {
        localStorage.removeItem(PROGRESS_KEY)
      }
    }
    localStorage.removeItem(ENDINGS_KEY)
    return true
  } catch {
    return false
  }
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
