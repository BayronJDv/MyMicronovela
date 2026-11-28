import { serializeStory } from './schema'

export function downloadStory(story) {
  const blob = new Blob([JSON.stringify(serializeStory(story), null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'story.json'
  link.click()
  URL.revokeObjectURL(url)
}
