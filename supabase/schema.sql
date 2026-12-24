-- 在 Supabase Dashboard → SQL Editor 執行一次
create table progress (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table progress enable row level security;

create policy "only own progress" on progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
