-- Allow multiple connected accounts per provider (e.g. two Gmail accounts).
-- Uniqueness moves from (user_id, provider) to (user_id, provider, account_email).

alter table connections drop constraint if exists connections_user_id_provider_key;

create unique index if not exists connections_user_provider_account_idx
  on connections (user_id, provider, account_email);

-- External user id within the provider (e.g. Slack user id) — needed for
-- mention detection during sync.
alter table connections add column if not exists external_user_id text;
