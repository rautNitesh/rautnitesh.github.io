create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    email text unique not null,
    password_hash text not null,
    failed_logins int not null default 0,
    locked_until timestamptz,
    created_at timestamptz not null default now()
);

create table if not exists sessions (
    token_hash text primary key,
    user_id uuid not null references users on delete cascade,
    expires_at timestamptz not null
);

create table if not exists mv_watched (
    user_id uuid not null references users on delete cascade,
    title_id text not null,
    data jsonb not null,
    at bigint not null,
    primary key (user_id, title_id)
);

alter table mv_watched add column if not exists deleted boolean not null default false;

create table if not exists mv_progress (
    user_id uuid not null references users on delete cascade,
    title_id text not null,
    data jsonb not null,
    at bigint not null,
    primary key (user_id, title_id)
);

create table if not exists rate_limits (
    key text primary key,
    count int not null,
    reset_at timestamptz not null
);
