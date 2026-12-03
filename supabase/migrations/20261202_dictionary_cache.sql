-- Shared cache for the dictionary helper (supabase/functions/dictionary-ai): one row per word,
-- so a word's examples + natural Arabic meaning are produced once and reused for every student.
-- RLS is on with no policies: only the edge function (service role) reads or writes it.
create table if not exists public.dictionary_cache (
  word text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.dictionary_cache enable row level security;
