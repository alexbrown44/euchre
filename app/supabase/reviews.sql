-- Player reviews for the About page ("What players say").
-- Run once in the Supabase dashboard: SQL Editor → New query → paste this → Run.
--
-- Anyone can read reviews and post one; nobody can edit or delete through the app.
-- To remove a post: Table Editor → reviews → tick the row → Delete.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text check (name is null or char_length(name) between 1 and 40),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (char_length(message) between 3 and 1000)
);

alter table public.reviews enable row level security;

drop policy if exists "Anyone can read reviews" on public.reviews;
create policy "Anyone can read reviews" on public.reviews
  for select to anon, authenticated using (true);

drop policy if exists "Anyone can post a review" on public.reviews;
create policy "Anyone can post a review" on public.reviews
  for insert to anon, authenticated with check (true);

grant select, insert on public.reviews to anon, authenticated;
