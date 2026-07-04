-- AI Life Organizer — core schema.
-- All tables are owned by an authenticated user (auth.uid()) and protected
-- by row-level security so a user can only ever see their own data.

create extension if not exists "pgcrypto";

-- ── connections ─────────────────────────────────────────────────────
-- One row per (user, provider). OAuth tokens live here only — never sent
-- to the browser. Server routes use the service role client to read them.
create table if not exists connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('gmail', 'gcal', 'slack', 'canvas', 'notion')),
  account_email text,
  access_token text,
  refresh_token text,
  scope text,
  expires_at timestamptz,
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz,
  unique (user_id, provider)
);

alter table connections enable row level security;

create policy "connections_select_own" on connections
  for select using (auth.uid() = user_id);
create policy "connections_modify_own" on connections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── tasks ────────────────────────────────────────────────────────────
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  source text not null check (source in ('gmail', 'slack', 'gcal', 'canvas', 'notion', 'manual')),
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  deadline timestamptz, -- null means "no deadline found" — never fabricated
  next_step text not null default '',
  priority_reason text not null default '',
  effort_minutes integer not null default 30,
  completed boolean not null default false,
  evidence text not null default '',
  source_ref text, -- external id (gmail message id, canvas assignment id, etc.) for de-duplication on sync
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table tasks enable row level security;

create policy "tasks_select_own" on tasks
  for select using (auth.uid() = user_id);
create policy "tasks_modify_own" on tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists tasks_user_deadline_idx on tasks (user_id, deadline);
create unique index if not exists tasks_user_source_ref_idx on tasks (user_id, source, source_ref)
  where source_ref is not null;

-- ── drafts ───────────────────────────────────────────────────────────
create table if not exists drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  channel text not null check (channel in ('gmail', 'slack')),
  recipient text not null,
  subject text,
  original_message text not null default '',
  body text not null default '',
  tone text not null default 'professional' check (tone in ('short', 'professional', 'casual', 'friendly', 'detailed')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'dismissed')),
  source_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table drafts enable row level security;

create policy "drafts_select_own" on drafts
  for select using (auth.uid() = user_id);
create policy "drafts_modify_own" on drafts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── inbox_messages ───────────────────────────────────────────────────
create table if not exists inbox_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('gmail', 'slack', 'gcal', 'canvas', 'notion')),
  sender text not null default '',
  subject text not null default '',
  snippet text not null default '',
  received_at timestamptz not null default now(),
  needs_reply boolean not null default false,
  unread boolean not null default true,
  source_ref text,
  created_at timestamptz not null default now()
);

alter table inbox_messages enable row level security;

create policy "inbox_select_own" on inbox_messages
  for select using (auth.uid() = user_id);
create policy "inbox_modify_own" on inbox_messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create unique index if not exists inbox_user_source_ref_idx on inbox_messages (user_id, source, source_ref)
  where source_ref is not null;

-- ── calendar_events ──────────────────────────────────────────────────
create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind text not null check (kind in ('meeting', 'deadline', 'suggested-block')),
  approved boolean not null default false,
  related_task_id uuid references tasks (id) on delete set null,
  source_ref text,
  created_at timestamptz not null default now()
);

alter table calendar_events enable row level security;

create policy "events_select_own" on calendar_events
  for select using (auth.uid() = user_id);
create policy "events_modify_own" on calendar_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create unique index if not exists events_user_source_ref_idx on calendar_events (user_id, source_ref)
  where source_ref is not null;

-- ── automation_rules ─────────────────────────────────────────────────
create table if not exists automation_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

alter table automation_rules enable row level security;

create policy "rules_select_own" on automation_rules
  for select using (auth.uid() = user_id);
create policy "rules_modify_own" on automation_rules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── updated_at trigger ───────────────────────────────────────────────
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger tasks_set_updated_at before update on tasks
  for each row execute function set_updated_at();
create trigger drafts_set_updated_at before update on drafts
  for each row execute function set_updated_at();
