-- Automatic replies of the issue collector, one row per mail of the current UTC day.
create table if not exists public.auto_replies (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('confirmation', 'notice')),
  recipient  text not null,
  created_at timestamptz not null default now()
);

-- No policy: board users, guests included, must not be able to reset the caps.
alter table public.auto_replies enable row level security;
revoke all on table public.auto_replies from anon, authenticated;
grant select, insert, delete on table public.auto_replies to service_role;

-- Records a reply and returns true, or returns false if one of the caps is reached.
create or replace function public.claim_auto_reply(
  p_kind          text,
  p_recipient     text,
  p_per_recipient integer,
  p_total         integer
)
returns boolean language plpgsql set search_path = '' as $$
declare
  v_day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_recipient integer;
  v_total     integer;
begin
  -- One claim at a time, so that parallel claims cannot pass the caps together.
  perform pg_advisory_xact_lock(hashtext('public.claim_auto_reply'));

  delete from public.auto_replies where created_at < v_day_start;

  select count(*) filter (where recipient = p_recipient), count(*)
    into v_recipient, v_total
    from public.auto_replies
    where kind = p_kind;

  if v_recipient >= p_per_recipient or v_total >= p_total then
    return false;
  end if;

  insert into public.auto_replies (kind, recipient) values (p_kind, p_recipient);
  return true;
end;
$$;

revoke execute on function public.claim_auto_reply(text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.claim_auto_reply(text, text, integer, integer)
  to service_role;
