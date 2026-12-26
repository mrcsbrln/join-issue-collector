-- Daily ticket limit of the issue collector, one row per UTC day. It used to be
-- counted from public.tasks, where every board user can delete or change rows and
-- where mails that failed after the AI call never showed up.
create table if not exists public.ticket_slots (
  day     date primary key,
  used    integer not null default 0,
  created integer not null default 0
);

-- No policy: board users, guests included, must not be able to reset the limit.
alter table public.ticket_slots enable row level security;
revoke all on table public.ticket_slots from anon, authenticated;
grant select, insert, update on table public.ticket_slots to service_role;

-- Uses up one slot before the AI call. Returns false if none is left. The single
-- statement locks the row, so parallel mails cannot pass the limit together.
create or replace function public.reserve_ticket_slot(p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
begin
  insert into public.ticket_slots as s (day, used)
    values ((now() at time zone 'utc')::date, 1)
    on conflict (day) do update set used = s.used + 1
      where s.used < p_limit;
  return found;
end;
$$;

-- Counts one ticket creation, with or without a reserved slot. Returns false if
-- the limit is reached.
create or replace function public.claim_ticket_creation(p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
begin
  insert into public.ticket_slots as s (day, used, created)
    values ((now() at time zone 'utc')::date, 1, 1)
    on conflict (day) do update
      set created = s.created + 1,
          used = greatest(s.used, s.created + 1)
      where s.created < p_limit;
  return found;
end;
$$;

revoke execute on function public.reserve_ticket_slot(integer)
  from public, anon, authenticated;
revoke execute on function public.claim_ticket_creation(integer)
  from public, anon, authenticated;
grant execute on function public.reserve_ticket_slot(integer) to service_role;
grant execute on function public.claim_ticket_creation(integer) to service_role;

-- Many mails name no deadline.
alter table public.tasks alter column due_date drop not null;
