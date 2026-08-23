-- Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'User',
 avatar_url text,
 last_seen timestamptz default now(),
 created_at timestamptz not null default now()
);

create table if not exists public.conversations(
 id uuid primary key default gen_random_uuid(),
 title text,
 is_group boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.conversation_members(
 conversation_id uuid references public.conversations(id) on delete cascade,
 user_id uuid references auth.users(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(conversation_id,user_id)
);

create table if not exists public.messages(
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(length(trim(body)) between 1 and 4000),
 created_at timestamptz not null default now(),
 edited_at timestamptz,
 deleted_at timestamptz
);

create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at);
create index if not exists members_user_idx on public.conversation_members(user_id);

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using(true);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check(id=auth.uid());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());

drop policy if exists conversations_read_member on public.conversations;
create policy conversations_read_member on public.conversations for select to authenticated using(exists(select 1 from public.conversation_members m where m.conversation_id=id and m.user_id=auth.uid()));
drop policy if exists conversations_insert_auth on public.conversations;
create policy conversations_insert_auth on public.conversations for insert to authenticated with check(true);

drop policy if exists members_read_own on public.conversation_members;
create policy members_read_own on public.conversation_members for select to authenticated using(user_id=auth.uid());
drop policy if exists members_insert_own on public.conversation_members;
create policy members_insert_own on public.conversation_members for insert to authenticated with check(user_id=auth.uid());

drop policy if exists messages_read_member on public.messages;
create policy messages_read_member on public.messages for select to authenticated using(exists(select 1 from public.conversation_members m where m.conversation_id=messages.conversation_id and m.user_id=auth.uid()));
drop policy if exists messages_insert_member on public.messages;
create policy messages_insert_member on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.conversation_members m where m.conversation_id=messages.conversation_id and m.user_id=auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$begin
 insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',split_part(coalesce(new.email,'User'),'@',1),'User')) on conflict(id) do nothing;
 return new;
end;$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path=public
as $$begin update public.conversations set updated_at=now() where id=new.conversation_id; return new; end;$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation after insert on public.messages for each row execute procedure public.touch_conversation();

-- Realtime
do $$begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='messages' and schemaname='public')
 then alter publication supabase_realtime add table public.messages; end if;
end$$;
