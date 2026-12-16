export const ANIMATIONS = ['zoom-in', 'zoom-out', 'shake', 'fade-in', 'slide-in']
export const SPRITE_POSITIONS = ['left', 'center', 'right']
export const CONDITION_OPS = ['==', '!=', '>=', '>', '<=', '<']
export const EFFECT_OPS = ['add', 'set']
export const CHOICES_LAYOUTS = ['evenly', 'between', 'center']

export const DEFAULT_UI = {
  labels: {
    continue: 'Continuar',
    showChoices: 'Ver opciones',
    back: 'Volver a leer',
    restart: 'Reiniciar historia',
    end: 'FIN',
    sceneEnd: 'Fin de la escena',
    narrator: 'Narrador',
    notes: 'Memorias y reflexiones',
    showNotes: 'Ver memorias',
    hideNotes: 'Ocultar memorias',
    noNotes: 'Aún no hay apuntes.',
    confirmTitle: 'Confirmar decisión',
    confirmAccept: 'Sí, continuar',
    confirmCancel: 'Cancelar',
    important: 'Decisión importante',
  },
  showSceneTitle: true,
  showSpeaker: true,
  notesOpenByDefault: true,
  choicesLayout: 'evenly',
  confirmDefault: '¿Seguro que quieres tomar esta decisión?',
}

const text = (value) => (typeof value === 'string' ? value : '')

const textOrNull = (value) => {
  const clean = text(value).trim()
  return clean ? clean : null
}

const number = (value, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export const emptyVisual = () => ({
  background: '',
  sprites: [],
  sound: null,
  animation: null,
})

export function normalizeCondition(raw) {
  if (!raw || typeof raw !== 'object') return null
  const rules = (Array.isArray(raw.rules) ? raw.rules : [])
    .map((rule) => ({
      variable: text(rule?.variable).trim(),
      op: CONDITION_OPS.includes(rule?.op) ? rule.op : '==',
      value: number(rule?.value),
    }))
    .filter((rule) => rule.variable)
  if (!rules.length) return null
  return { mode: raw.mode === 'any' ? 'any' : 'all', rules }
}

export function normalizeEffects(raw) {
  return (Array.isArray(raw) ? raw : [])
    .map((effect) => ({
      variable: text(effect?.variable).trim(),
      op: EFFECT_OPS.includes(effect?.op) ? effect.op : 'add',
      value: number(effect?.value),
    }))
    .filter((effect) => effect.variable)
}

export function normalizeOutcomes(raw) {
  return (Array.isArray(raw) ? raw : []).map((outcome) => ({
    condition: normalizeCondition(outcome?.condition),
    target: textOrNull(outcome?.target),
  }))
}

export function normalizeUi(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const labels = {}
  for (const key of Object.keys(DEFAULT_UI.labels)) {
    labels[key] = typeof source.labels?.[key] === 'string' ? source.labels[key] : DEFAULT_UI.labels[key]
  }
  if (['Volver', 'Volver a la escena anterior', 'Volver a la última escena'].includes(labels.back)) {
    labels.back = DEFAULT_UI.labels.back
  }
  return {
    labels,
    showSceneTitle:
      typeof source.showSceneTitle === 'boolean' ? source.showSceneTitle : DEFAULT_UI.showSceneTitle,
    showSpeaker: typeof source.showSpeaker === 'boolean' ? source.showSpeaker : DEFAULT_UI.showSpeaker,
    notesOpenByDefault:
      typeof source.notesOpenByDefault === 'boolean'
        ? source.notesOpenByDefault
        : DEFAULT_UI.notesOpenByDefault,
    choicesLayout: CHOICES_LAYOUTS.includes(source.choicesLayout)
      ? source.choicesLayout
      : DEFAULT_UI.choicesLayout,
    confirmDefault:
      typeof source.confirmDefault === 'string' ? source.confirmDefault : DEFAULT_UI.confirmDefault,
  }
}

export function normalizeVariables(raw) {
  const seen = new Set()
  const variables = []
  for (const item of Array.isArray(raw) ? raw : []) {
    const name = text(item?.name).trim()
    if (!name || seen.has(name)) continue
    seen.add(name)
    variables.push({ name, initial: number(item?.initial) })
  }
  return variables
}

export function normalizeStory(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const rawScenes = Array.isArray(source.scenes)
    ? source.scenes
    : Object.values(source.scenes ?? {})

  const scenes = {}
  for (const rawScene of rawScenes) {
    if (!rawScene || typeof rawScene !== 'object') continue
    const id = text(rawScene.id).trim()
    if (!id) continue

    const narrative = (Array.isArray(rawScene.narrative) ? rawScene.narrative : []).map((line) => ({
      speaker: textOrNull(line?.speaker),
      text: text(line?.text),
    }))

    const visual = narrative.map((_, index) => {
      const item = Array.isArray(rawScene.visual) ? rawScene.visual[index] : null
      const sprites = (Array.isArray(item?.sprites) ? item.sprites : [])
        .map((sprite) =>
          typeof sprite === 'string'
            ? { src: sprite, position: 'center' }
            : {
                src: text(sprite?.src),
                position: SPRITE_POSITIONS.includes(sprite?.position) ? sprite.position : 'center',
              },
        )
        .filter((sprite) => sprite.src)
      return {
        background: text(item?.background),
        sprites,
        sound: textOrNull(item?.sound),
        animation: ANIMATIONS.includes(item?.animation) ? item.animation : null,
      }
    })

    const choices = (Array.isArray(rawScene.choices) ? rawScene.choices : []).map((choice, index) => ({
      id: text(choice?.id) || `${id}-choice-${index + 1}`,
      label: text(choice?.label),
      target: textOrNull(choice?.target),
      important: Boolean(choice?.important),
      confirm: textOrNull(choice?.confirm),
      notes: (Array.isArray(choice?.notes) ? choice.notes : [])
        .map((note) => text(note).trim())
        .filter(Boolean),
      effects: normalizeEffects(choice?.effects),
      outcomes: normalizeOutcomes(choice?.outcomes),
    }))

    scenes[id] = { id, title: text(rawScene.title) || id, narrative, visual, choices }
  }

  const ids = Object.keys(scenes)
  const positions = {}
  for (const [id, position] of Object.entries(source.positions ?? {})) {
    if (!scenes[id] || !position) continue
    positions[id] = { x: number(position.x), y: number(position.y) }
  }

  return {
    title: text(source.title) || 'Micro-novela',
    startNode: ids.includes(source.startNode) ? source.startNode : (ids[0] ?? ''),
    endNodes: (Array.isArray(source.endNodes) ? source.endNodes : []).filter((id) => ids.includes(id)),
    positions,
    ui: normalizeUi(source.ui),
    variables: normalizeVariables(source.variables),
    scenes,
  }
}

export function serializeStory(story) {
  return {
    version: 2,
    title: story.title,
    startNode: story.startNode,
    endNodes: story.endNodes,
    positions: story.positions,
    ui: story.ui,
    variables: story.variables,
    scenes: Object.values(story.scenes),
  }
}

export function validateStory(story) {
  const issues = []
  const ids = Object.keys(story.scenes)
  const variableNames = new Set((story.variables ?? []).map((variable) => variable.name))

  if (!ids.length) issues.push({ level: 'error', message: 'La historia no tiene escenas.' })
  if (!story.startNode) issues.push({ level: 'error', message: 'No hay nodo inicial.' })
  else if (!story.scenes[story.startNode]) issues.push({ level: 'error', message: 'El nodo inicial no existe.' })
  if (!story.endNodes.length) issues.push({ level: 'warning', message: 'No hay finales marcados.' })

  const seenVariables = new Set()
  for (const variable of story.variables ?? []) {
    if (seenVariables.has(variable.name)) {
      issues.push({ level: 'error', message: `La variable "${variable.name}" está duplicada.` })
    }
    seenVariables.add(variable.name)
  }

  for (const scene of Object.values(story.scenes)) {
    if (!scene.narrative.length) {
      issues.push({ level: 'warning', message: `La escena "${scene.title}" no tiene diálogos.` })
    }
    if (scene.narrative.length !== scene.visual.length) {
      issues.push({
        level: 'error',
        message: `La escena "${scene.title}" tiene narrativa y visual desalineadas.`,
      })
    }
    for (const choice of scene.choices) {
      if (!choice.label.trim()) {
        issues.push({ level: 'warning', message: `Hay un botón sin texto en "${scene.title}".` })
      }
      if (choice.target && !story.scenes[choice.target]) {
        issues.push({
          level: 'error',
          message: `"${scene.title}" apunta a "${choice.target}" y esa escena no existe.`,
        })
      }
      for (const effect of choice.effects) {
        if (!variableNames.has(effect.variable)) {
          issues.push({
            level: 'error',
            message: `El botón "${choice.label || choice.id}" usa la variable "${effect.variable}", que no está definida.`,
          })
        }
      }
      if (choice.outcomes.length && !choice.target) {
        issues.push({
          level: 'warning',
          message: `El botón "${choice.label || choice.id}" tiene resultados condicionales pero ningún destino de respaldo.`,
        })
      }
      choice.outcomes.forEach((outcome, index) => {
        if (outcome.target && !story.scenes[outcome.target]) {
          issues.push({
            level: 'error',
            message: `Un resultado condicional de "${choice.label || choice.id}" apunta a "${outcome.target}" y esa escena no existe.`,
          })
        }
        if ((!outcome.condition || !outcome.condition.rules?.length) && index < choice.outcomes.length - 1) {
          issues.push({
            level: 'warning',
            message: `Un resultado condicional de "${choice.label || choice.id}" siempre coincide: muévelo al final.`,
          })
        }
        for (const rule of outcome.condition?.rules ?? []) {
          if (!variableNames.has(rule.variable)) {
            issues.push({
              level: 'error',
              message: `Un resultado condicional de "${choice.label || choice.id}" usa la variable "${rule.variable}", que no está definida.`,
            })
          }
        }
      })
    }
  }

  return issues
}

export function layoutPositions(story) {
  const depths = {}
  if (story.startNode && story.scenes[story.startNode]) {
    const queue = [story.startNode]
    depths[story.startNode] = 0
    while (queue.length) {
      const id = queue.shift()
      for (const choice of story.scenes[id].choices) {
        const target = choice.target
        if (!target || !story.scenes[target] || depths[target] !== undefined) continue
        depths[target] = depths[id] + 1
        queue.push(target)
      }
    }
  }

  const deepest = Math.max(0, ...Object.values(depths))
  const columns = {}
  for (const id of Object.keys(story.scenes)) {
    const level = depths[id] ?? deepest + 1
    columns[level] = columns[level] ?? []
    columns[level].push(id)
  }

  const positions = {}
  for (const [level, ids] of Object.entries(columns)) {
    ids.forEach((id, index) => {
      positions[id] = {
        x: Number(level) * 300,
        y: index * 170 - ((ids.length - 1) * 170) / 2,
      }
    })
  }
  return positions
}

export function storyToFlow(story) {
  const fallback = layoutPositions(story)
  const positions = { ...fallback, ...story.positions }

  const nodes = Object.values(story.scenes).map((scene) => ({
    id: scene.id,
    type: 'scene',
    position: positions[scene.id] ?? { x: 0, y: 0 },
    data: {
      title: scene.title,
      isStart: scene.id === story.startNode,
      isEnd: story.endNodes.includes(scene.id),
      lines: scene.narrative.length,
      choices: scene.choices.length,
    },
  }))

  const edges = []
  for (const scene of Object.values(story.scenes)) {
    for (const choice of scene.choices) {
      if (!choice.target || !story.scenes[choice.target]) continue
      edges.push({
        id: `${scene.id}->${choice.id}`,
        source: scene.id,
        target: choice.target,
        label: choice.label || undefined,
      })
    }
  }

  return { nodes, edges }
}

export function uid() {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2, 10)
}

export function uniqueSceneId(story, base) {
  const slug =
    base
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'escena'
  let id = slug
  let index = 2
  while (story.scenes[id]) {
    id = `${slug}-${index}`
    index += 1
  }
  return id
}

export function newScene(id, title = 'Nueva escena') {
  return {
    id,
    title,
    narrative: [{ speaker: null, text: '' }],
    visual: [emptyVisual()],
    choices: [],
  }
}

export function newChoice(sceneId) {
  return {
    id: `${sceneId}-choice-${uid()}`,
    label: 'Nueva opción',
    target: null,
    important: false,
    confirm: null,
    effects: [],
    outcomes: [],
  }
}
