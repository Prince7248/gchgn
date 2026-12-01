create table companies (
  id bigint generated always as identity primary key,
  company text not null,
  equipment text not null,
  serial text,
  dept text,
  person text,
  contact text,
  start_date date,
  end_date date not null,
  created_at timestamptz default now()
);

alter table companies enable row level security;

create policy "read"   on companies for select to authenticated using (true);
create policy "add"    on companies for insert to authenticated with check (true);
create policy "remove" on companies for delete to authenticated using (true);
