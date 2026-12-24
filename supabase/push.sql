-- 在 Supabase Dashboard → SQL Editor 執行一次（PROJECT_REF 換成你的專案代號）
create table push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subscription jsonb not null,
  remind_at text not null default '21:00', -- 本地時間 HH:MM
  tz text not null,                        -- 例如 Asia/Taipei
  last_sent text                           -- 最後推播的本地日期，避免一天推兩次
);

alter table push_subscriptions enable row level security;

create policy "only own subscriptions" on push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 每 15 分鐘呼叫一次 remind 函式
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('daily-reminder', '*/15 * * * *',
  $$ select net.http_post(url := 'https://PROJECT_REF.supabase.co/functions/v1/remind') $$);
