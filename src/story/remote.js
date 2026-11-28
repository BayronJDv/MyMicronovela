import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { normalizeStory, serializeStory } from './schema'

const STORY_ID = 'main'
const BUCKET = 'story-assets'

function requireClient() {
  if (!isSupabaseConfigured) {
    throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local')
  }
  return supabase
}

export async function loadStory() {
  const client = requireClient()
  const { data, error } = await client
    .from('stories')
    .select('data, updated_at')
    .eq('id', STORY_ID)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return { story: normalizeStory(data.data), updatedAt: data.updated_at }
}

export async function saveStory(story) {
  const client = requireClient()
  const { data, error } = await client
    .from('stories')
    .upsert(
      {
        id: STORY_ID,
        title: story.title,
        data: serializeStory(story),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('updated_at')
    .single()
  if (error) throw error
  return data.updated_at
}

export async function uploadAsset(file, folder) {
  const client = requireClient()
  const extension = (file.name.split('.').pop() || 'bin').toLowerCase()
  const path = `${folder}/${crypto.randomUUID()}.${extension}`
  const { error } = await client.storage.from(BUCKET).upload(path, file, { cacheControl: '3600' })
  if (error) throw error
  return client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
