-- QR menu builder, one menu per user. Run in the SQL editor of the menu's own Supabase project. Safe to run again.

create table if not exists menus (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users on delete cascade,
    slug text not null unique check (length(slug) between 3 and 60 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text not null check (length(trim(name)) between 1 and 80),
    description text not null default '' check (length(description) <= 300),
    content jsonb not null default '{"items": []}',
    blocked boolean not null default false, -- set by the site owner to hide a menu
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create unique index if not exists menus_one_per_user on menus (user_id);

-- A deleted menu's link is never handed out again, so an old printed QR cannot be taken over.
create table if not exists retired_slugs (slug text primary key);
alter table retired_slugs enable row level security;
revoke all on retired_slugs from anon, authenticated;

alter table menus drop constraint if exists menu_size;
alter table menus add constraint menu_size check (
    octet_length(content::text) <= 100000
    and case when jsonb_typeof(content -> 'items') = 'array' then jsonb_array_length(content -> 'items') <= 100 else false end
);

create or replace function menu_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if exists (select 1 from retired_slugs where slug = new.slug) then
        raise unique_violation using message = 'That link is taken.';
    end if;
    return new;
end $$;
drop trigger if exists menu_limits on menus;
create trigger menu_limits before insert on menus for each row execute function menu_before_insert();

create or replace function menu_after_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into retired_slugs values (old.slug) on conflict do nothing;
    return old;
end $$;
drop trigger if exists menu_retire on menus;
create trigger menu_retire after delete on menus for each row execute function menu_after_delete();

create or replace function menu_touch() returns trigger language plpgsql as $$
begin
    new.updated_at := now();
    return new;
end $$;
drop trigger if exists menu_touch on menus;
create trigger menu_touch before update on menus for each row execute function menu_touch();

-- Owners manage their own menus. The link and the blocked flag cannot be changed by them.
alter table menus enable row level security;
revoke all on menus from anon, authenticated;
grant select, delete on menus to authenticated;
grant insert (slug, name, description, content) on menus to authenticated;
grant update (name, description, content) on menus to authenticated;
grant all on menus, retired_slugs to service_role;

drop policy if exists own_menus on menus;
create policy own_menus on menus for all to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Visitors can fetch one menu by its link, but cannot list menus.
create or replace function get_menu(link text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('name', name, 'description', description, 'content', content)
    from menus where slug = link and not blocked;
$$;
grant execute on function get_menu(text) to anon, authenticated;

-- Photos: public to view, 100 KB each, JPEG only, each user writes only to their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu', 'menu', true, 102400, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 102400, allowed_mime_types = array['image/jpeg'];

create or replace function menu_file_count() returns int
language sql stable security definer set search_path = public as $$
    select count(*)::int from storage.objects
    where bucket_id = 'menu' and name like auth.uid()::text || '/%';
$$;

drop policy if exists menu_photo_add on storage.objects;
create policy menu_photo_add on storage.objects for insert to authenticated with check (
    bucket_id = 'menu' and (storage.foldername(name))[1] = (select auth.uid())::text and menu_file_count() < 250
);
drop policy if exists menu_photo_read on storage.objects;
create policy menu_photo_read on storage.objects for select to authenticated
    using (bucket_id = 'menu' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists menu_photo_remove on storage.objects;
create policy menu_photo_remove on storage.objects for delete to authenticated
    using (bucket_id = 'menu' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Lets people delete their own account. Their menu goes with it; the app removes photos first.
create or replace function delete_account() returns void
language sql security definer set search_path = public as $$
    delete from auth.users where id = auth.uid();
$$;
revoke execute on function delete_account() from public, anon;
grant execute on function delete_account() to authenticated;
