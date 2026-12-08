-- Kurip: digital twin of a paper notebook.

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 'scan' = photo of a paper page, 'quick' = typed on the phone (widget / app)
  source text not null check (source in ('scan', 'quick')),
  page_number int,
  page_date date not null default current_date,
  image_path text,               -- storage path in the "pages" bucket (scan only)
  image_width int,
  image_height int,
  raw_text text,                 -- full transcription, used for search
  title text,
  status text not null default 'pending'
    check (status in ('pending', 'reading', 'researching', 'ready', 'error')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position int not null default 0,
  kind text not null check (kind in ('idea', 'task', 'note')),
  text text not null,
  -- bounding box on the page image, in image pixels (null for quick notes)
  box_x int, box_y int, box_w int, box_h int,
  done boolean not null default false,
  research_status text not null default 'none'
    check (research_status in ('none', 'pending', 'ready', 'error')),
  research text,                 -- short research note (markdown)
  links jsonb not null default '[]', -- [{title, url}]
  created_at timestamptz not null default now()
);

create index pages_user_date on public.pages (user_id, page_date desc, created_at desc);
create index items_page on public.items (page_id, position);

-- Full-text search across transcriptions and item text
alter table public.pages add column search tsvector
  generated always as (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(raw_text, ''))) stored;
create index pages_search on public.pages using gin (search);

-- Explicit grants (new projects may not expose new tables to the API automatically)
grant select, insert, update, delete on public.pages, public.items to authenticated;

alter table public.pages enable row level security;
alter table public.items enable row level security;

create policy "own pages" on public.pages for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own items" on public.items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger pages_touch before update on public.pages
  for each row execute function public.touch_updated_at();

-- Private bucket for page photos, one folder per user: <user_id>/<page_id>.jpg
insert into storage.buckets (id, name, public) values ('pages', 'pages', false)
  on conflict (id) do nothing;

create policy "own page images read" on storage.objects for select
  using (bucket_id = 'pages' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own page images write" on storage.objects for insert
  with check (bucket_id = 'pages' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own page images delete" on storage.objects for delete
  using (bucket_id = 'pages' and (storage.foldername(name))[1] = auth.uid()::text);

-- Live updates so the app sees processing progress
alter publication supabase_realtime add table public.pages, public.items;
