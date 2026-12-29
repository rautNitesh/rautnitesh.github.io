-- NEPSE tracker schema. Run once in the Supabase SQL editor. Safe to run again.

-- Market data: anyone may read, only the sync job (secret key) writes.
create table if not exists securities (
    symbol text primary key,
    name text not null,
    sector text,
    type text
);
create table if not exists prices (
    symbol text not null,
    date date not null,
    close numeric not null,
    volume bigint not null default 0,
    primary key (symbol, date)
);
create table if not exists index_prices (
    index_name text not null,
    date date not null,
    open numeric,
    high numeric,
    low numeric,
    close numeric not null,
    primary key (index_name, date)
);
create table if not exists corporate_actions (
    symbol text not null,
    book_close_date date not null,
    bonus_pct numeric not null default 0,
    cash_pct numeric not null default 0,
    primary key (symbol, book_close_date)
);
create table if not exists sync_runs (
    id bigint generated always as identity primary key,
    ran_at timestamptz not null default now(),
    ok boolean not null,
    latest_date date,
    message text
);

-- User data: each user reads and deletes only their own rows. Writes go through save_upload.
create table if not exists uploads (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users on delete cascade,
    created_at timestamptz not null default now()
);
create index if not exists uploads_user on uploads (user_id, created_at desc);
create table if not exists holdings (
    upload_id uuid not null references uploads on delete cascade,
    user_id uuid not null references auth.users on delete cascade,
    symbol text not null check (symbol ~ '^[A-Z0-9]{1,15}$'),
    qty numeric not null check (qty >= 0),
    wacc numeric check (wacc >= 0),
    total_cost numeric check (total_cost >= 0),
    csv_price numeric not null check (csv_price >= 0),
    primary key (upload_id, symbol)
);

alter table securities enable row level security;
alter table prices enable row level security;
alter table index_prices enable row level security;
alter table corporate_actions enable row level security;
alter table sync_runs enable row level security;
alter table uploads enable row level security;
alter table holdings enable row level security;

do $$
declare t text;
begin
    foreach t in array array['securities', 'prices', 'index_prices', 'corporate_actions', 'sync_runs'] loop
        execute format('drop policy if exists public_read on %I', t);
        execute format('create policy public_read on %I for select using (true)', t);
        execute format('revoke all on %I from anon, authenticated', t);
        execute format('grant select on %I to anon, authenticated', t);
        execute format('grant all on %I to service_role', t);
    end loop;
end $$;

revoke all on uploads, holdings from anon, authenticated;
grant select, delete on uploads to authenticated;
grant select on holdings to authenticated;
grant all on uploads, holdings to service_role;

drop policy if exists own_read on uploads;
create policy own_read on uploads for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists own_delete on uploads;
create policy own_delete on uploads for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists own_read on holdings;
create policy own_read on holdings for select to authenticated using (user_id = (select auth.uid()));

-- Saves one snapshot atomically and keeps the newest 50 per user.
create or replace function save_upload(rows jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid();
    new_id uuid;
begin
    if uid is null then raise exception 'Not signed in.'; end if;
    if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) not between 1 and 500 then
        raise exception 'A portfolio needs between 1 and 500 rows.';
    end if;
    insert into uploads (user_id) values (uid) returning id into new_id;
    insert into holdings (upload_id, user_id, symbol, qty, wacc, total_cost, csv_price)
    select new_id, uid, r.symbol, r.qty, r.wacc, r.total_cost, r.csv_price
    from jsonb_to_recordset(rows)
        as r(symbol text, qty numeric, wacc numeric, total_cost numeric, csv_price numeric);
    delete from uploads where user_id = uid and id not in (
        select id from uploads where user_id = uid order by created_at desc limit 50);
    return new_id;
end $$;

create or replace function delete_account() returns void
language sql security definer set search_path = public as $$
    delete from auth.users where id = auth.uid();
$$;

-- One JSON value each, so the API's 1000-row limit does not cut the history.
create or replace function price_history(symbols text[], since date) returns jsonb
language sql stable set search_path = public as $$
    select coalesce(jsonb_object_agg(symbol, series), '{}')
    from (
        select symbol, jsonb_agg(jsonb_build_array(date, close) order by date) as series
        from prices
        where symbol = any(symbols[1:500]) and date >= since
        group by symbol
    ) s;
$$;

create or replace function index_history(name text, since date) returns jsonb
language sql stable set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_array(date, close) order by date), '[]')
    from index_prices where index_name = name and date >= since;
$$;

revoke execute on function save_upload(jsonb), delete_account() from public, anon;
grant execute on function save_upload(jsonb), delete_account() to authenticated;
grant execute on function price_history(text[], date), index_history(text, date) to anon, authenticated;
