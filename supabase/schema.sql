-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.
-- Historia única de la micro-novela: una fila en public.stories con id = 'main'.

create table if not exists public.stories (
  id text primary key,
  title text not null default '',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.stories enable row level security;

grant select on public.stories to anon, authenticated;
grant insert, update on public.stories to authenticated;

drop policy if exists "stories_read_public" on public.stories;
create policy "stories_read_public" on public.stories
  for select using (true);

drop policy if exists "stories_insert_authenticated" on public.stories;
create policy "stories_insert_authenticated" on public.stories
  for insert to authenticated with check (true);

drop policy if EXISTS "stories_update_authenticated" on public.stories;
create policy "stories_update_authenticated" on public.stories
  for update to authenticated using (true) with check (true);

-- Bucket público para fondos, sprites y efectos de sonido.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-assets',
  'story-assets',
  true,
  10485760,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
    'audio/mpeg',
    'audio/ogg',
    'audio/wav'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "assets_read_public" on storage.objects;
create policy "assets_read_public" on storage.objects
  for select using (bucket_id = 'story-assets');

drop policy if exists "assets_insert_authenticated" on storage.objects;
create policy "assets_insert_authenticated" on storage.objects
  for insert to authenticated with check (bucket_id = 'story-assets');

drop policy if exists "assets_update_authenticated" on storage.objects;
create policy "assets_update_authenticated" on storage.objects
  for update to authenticated using (bucket_id = 'story-assets') with check (bucket_id = 'story-assets');
