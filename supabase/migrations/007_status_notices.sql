-- Whom to mail when an external ticket changes its status. Every board user may
-- edit public.tasks, so recipient and title are copied here when the API creates
-- the ticket, and later edits do not reach the mail.
create table if not exists public.status_notices (
  task_id     uuid primary key references public.tasks(id) on delete cascade,
  recipient   text not null,
  title       text not null,
  last_status text not null
);

-- No policy: board users, guests included, must not read or change recipients.
alter table public.status_notices enable row level security;
revoke all on table public.status_notices from anon, authenticated;
grant select, insert, update on table public.status_notices to service_role;

-- Not security definer: current_user has to name the caller. Only POST /api/tasks
-- inserts as service_role. The pattern allows one plain address and no list.
create or replace function public.record_status_notice()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'service_role'
    and new.creator_type = 'external'
    and new.creator_email ~ '^[^[:space:]@,;:<>()"\\]+@[^[:space:]@,;:<>()"\\]+$'
  then
    insert into public.status_notices (task_id, recipient, title, last_status)
    values (new.id, new.creator_email, left(new.title, 120), new.status);
  end if;
  return new;
end;
$$;

create or replace trigger on_task_created_record_status_notice
  after insert on public.tasks
  for each row execute function public.record_status_notice();

-- Returns the mail for a status that was not reported yet, and marks it as reported.
create or replace function public.claim_status_notice(p_task_id uuid)
returns table (recipient text, title text, status text)
language sql set search_path = '' as $$
  update public.status_notices n
    set last_status = t.status
    from public.tasks t
    where n.task_id = p_task_id
      and t.id = n.task_id
      and n.last_status <> t.status
    returning n.recipient, n.title, t.status;
$$;

revoke execute on function public.claim_status_notice(uuid)
  from public, anon, authenticated;
grant execute on function public.claim_status_notice(uuid) to service_role;

-- Status mails share the counter of the automatic replies, with caps of their own.
alter table public.auto_replies drop constraint if exists auto_replies_kind_check;
alter table public.auto_replies add constraint auto_replies_kind_check
  check (kind in ('confirmation', 'notice', 'status'));
