-- Reject contacts whose name is empty or only whitespace, whichever client
-- writes them. NOT VALID enforces this for every new or updated row without
-- failing on blank rows that are already stored; those stay deletable in the UI.
alter table public.contacts
  add constraint contacts_name_not_blank check (name ~ '\S') not valid;
