create table if not exists public.weekly_planner_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  planner_data jsonb not null default '{"weeks": {}, "recurring": []}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.weekly_planner_data enable row level security;

drop policy if exists "Users can read their own planner" on public.weekly_planner_data;
create policy "Users can read their own planner"
on public.weekly_planner_data
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own planner" on public.weekly_planner_data;
create policy "Users can insert their own planner"
on public.weekly_planner_data
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own planner" on public.weekly_planner_data;
create policy "Users can update their own planner"
on public.weekly_planner_data
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
