-- Gemeinsame Bestenliste für alle Spiele (spiel2 Kalkstapel, spiel3 VR, spiel5 Schicht-Survivor)
-- In Supabase: SQL Editor öffnen, alles einfügen, „Run“.
create table if not exists public.bestenliste (
  id bigint generated always as identity primary key,
  spiel text not null check (spiel in ('spiel1', 'spiel2', 'spiel3', 'spiel4', 'spiel5', 'spiel6')),
  name text not null check (char_length(name) between 1 and 12),
  punkte integer not null check (punkte between 0 and 50000000),
  lkw integer not null default 0 check (lkw between 0 and 10000),
  reihen integer not null default 0 check (reihen between 0 and 100000),
  sohle integer not null default 0 check (sohle between 0 and 10000),
  sterne integer not null default 0 check (sterne between 0 and 24),
  created_at timestamptz not null default now()
);
create index if not exists bestenliste_spiel_punkte on public.bestenliste (spiel, punkte desc);
alter table public.bestenliste enable row level security;
-- Alle dürfen lesen und neue Einträge anlegen, niemand darf ändern oder löschen.
drop policy if exists "lesen" on public.bestenliste;
create policy "lesen" on public.bestenliste for select to anon using (true);
drop policy if exists "eintragen" on public.bestenliste;
create policy "eintragen" on public.bestenliste for insert to anon with check (true);

-- NUR FÜR EINE SCHON BESTEHENDE TABELLE: neue Spiele (spiel4, spiel5) erlauben
alter table public.bestenliste drop constraint if exists bestenliste_spiel_check;
alter table public.bestenliste add constraint bestenliste_spiel_check check (spiel in ('spiel1', 'spiel2', 'spiel3', 'spiel4', 'spiel5', 'spiel6'));
