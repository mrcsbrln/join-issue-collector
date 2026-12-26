-- Restrict profiles to their owner. Unlike contacts and tasks, profiles are not
-- part of the shared board, and guest sessions also have the role "authenticated".
-- No delete policy on purpose: rows go away with auth.users (on delete cascade).

drop policy if exists "authenticated full access" on public.profiles;

create policy "select own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "insert own profile" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
