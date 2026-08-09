-- VESTA: profiles + community (posts/likes/comments) tables, Row Level
-- Security policies, a public Storage bucket for post images, and the
-- profile auto-provisioning trigger.
--
-- Run this once against your Supabase project: Dashboard > SQL Editor > New query,
-- paste this whole file, and click Run. Safe to re-run (uses IF NOT EXISTS / OR REPLACE).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Public read: the community feed (posts/comments) needs to show *any*
-- author's display_name/avatar_url to *any* viewer, including guests, not
-- just to the profile's own owner. No sensitive data lives in this table
-- (no email, etc.), so this is safe to open up. Editing stays owner-only.
drop policy if exists "Profiles are viewable by their owner" on public.profiles;
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Profiles are editable by their owner" on public.profiles;
create policy "Profiles are editable by their owner"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row whenever someone signs up. display_name/avatar_url
-- are seeded from whichever metadata key is present: `display_name` comes from
-- the `options.data` payload passed to supabase.auth.signUp() (email/password
-- sign-up); `full_name`/`name` and `avatar_url`/`picture` are what Google's
-- OAuth identity populates instead.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Keep updated_at current on every edit.
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_profiles_updated on public.profiles;
create trigger on_profiles_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- Community: posts, likes, comments ------------------------------------------
--
-- user_id on every table below references public.profiles (id), not
-- auth.users (id) directly — profiles.id is always equal to the matching
-- auth.users.id (1:1, provisioned by handle_new_user() above), and
-- referencing profiles lets PostgREST auto-detect the FK for embedded
-- selects like `.select('*, profiles(display_name, avatar_url)')` used by
-- hooks/usePosts.ts and hooks/useComments.ts. Cascade behavior is identical
-- either way since profiles itself cascades from auth.users.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  image_url text not null,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;

drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone"
  on public.posts for select
  using (true);

drop policy if exists "Posts are insertable by their owner" on public.posts;
create policy "Posts are insertable by their owner"
  on public.posts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Posts are deletable by their owner" on public.posts;
create policy "Posts are deletable by their owner"
  on public.posts for delete
  using (auth.uid() = user_id);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_likes enable row level security;

drop policy if exists "Likes are viewable by everyone" on public.post_likes;
create policy "Likes are viewable by everyone"
  on public.post_likes for select
  using (true);

drop policy if exists "Likes are insertable by their owner" on public.post_likes;
create policy "Likes are insertable by their owner"
  on public.post_likes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Likes are deletable by their owner" on public.post_likes;
create policy "Likes are deletable by their owner"
  on public.post_likes for delete
  using (auth.uid() = user_id);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.post_comments enable row level security;

drop policy if exists "Comments are viewable by everyone" on public.post_comments;
create policy "Comments are viewable by everyone"
  on public.post_comments for select
  using (true);

drop policy if exists "Comments are insertable by their owner" on public.post_comments;
create policy "Comments are insertable by their owner"
  on public.post_comments for insert
  with check (auth.uid() = user_id);

drop policy if exists "Comments are deletable by their owner" on public.post_comments;
create policy "Comments are deletable by their owner"
  on public.post_comments for delete
  using (auth.uid() = user_id);

-- Storage bucket for post images. Public read (feed images need to load for
-- guests too, and via plain https URLs with no auth header attached), while
-- uploads/deletes are restricted to the uploader via the `<user_id>/...`
-- path-prefix convention that hooks/usePosts.ts's useCreatePost() uploads to.
insert into storage.buckets (id, name, public)
values ('posts', 'posts', true)
on conflict (id) do nothing;

drop policy if exists "Post images are viewable by everyone" on storage.objects;
create policy "Post images are viewable by everyone"
  on storage.objects for select
  using (bucket_id = 'posts');

drop policy if exists "Users can upload their own post images" on storage.objects;
create policy "Users can upload their own post images"
  on storage.objects for insert
  with check (bucket_id = 'posts' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can delete their own post images" on storage.objects;
create policy "Users can delete their own post images"
  on storage.objects for delete
  using (bucket_id = 'posts' and auth.uid()::text = (storage.foldername(name))[1]);

-- Notifications ---------------------------------------------------------------
--
-- Rows are created *only* by the trigger functions below (security definer,
-- so they run with elevated privilege) — there is deliberately no insert
-- policy for the authenticated/anon roles, so a client can never fabricate a
-- notification for themselves or anyone else. user_id is the recipient,
-- actor_id is whoever performed the like/comment; both reference
-- public.profiles (id) for the same PostgREST-embedding reason as
-- posts/post_likes/post_comments above. Two separate FKs to the same table
-- (user_id and actor_id both -> profiles) means any embed of `profiles` here
-- MUST name which one: `profiles!notifications_actor_id_fkey(...)`, see
-- hooks/useNotifications.ts.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  comment_id uuid references public.post_comments (id) on delete cascade,
  type text not null check (type in ('like', 'comment')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "Notifications are viewable by their recipient" on public.notifications;
create policy "Notifications are viewable by their recipient"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Notifications are markable as read by their recipient" on public.notifications;
create policy "Notifications are markable as read by their recipient"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Notifications are deletable by their recipient" on public.notifications;
create policy "Notifications are deletable by their recipient"
  on public.notifications for delete
  using (auth.uid() = user_id);

-- Notify a post's owner when someone else likes it. No self-notifications.
create or replace function public.handle_new_like()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  post_owner uuid;
begin
  select user_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.user_id then
    insert into public.notifications (user_id, actor_id, post_id, type)
    values (post_owner, new.user_id, new.post_id, 'like');
  end if;
  return new;
end;
$$;

drop trigger if exists on_post_like_created on public.post_likes;
create trigger on_post_like_created
  after insert on public.post_likes
  for each row execute procedure public.handle_new_like();

-- Notify a post's owner when someone else comments on it. No self-notifications.
create or replace function public.handle_new_comment()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  post_owner uuid;
begin
  select user_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.user_id then
    insert into public.notifications (user_id, actor_id, post_id, comment_id, type)
    values (post_owner, new.user_id, new.post_id, new.id, 'comment');
  end if;
  return new;
end;
$$;

drop trigger if exists on_post_comment_created on public.post_comments;
create trigger on_post_comment_created
  after insert on public.post_comments
  for each row execute procedure public.handle_new_comment();

-- Body photos (for the future AI virtual try-on feature) ---------------------
--
-- One row per user per slot (front/side/back), overwritten in place on
-- re-upload rather than accumulating history — hooks/useBodyPhotos.ts always
-- upserts on the (user_id, slot) unique constraint and uploads to a
-- deterministic `<user_id>/<slot>.<ext>` storage path with `upsert: true`,
-- so retaking a photo replaces the old file/row rather than adding a new one.
create table if not exists public.body_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  slot text not null check (slot in ('front', 'side', 'back')),
  storage_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slot)
);

alter table public.body_photos enable row level security;

-- Unlike posts, body photos are never shown to other users — select is
-- owner-only, not public.
drop policy if exists "Body photos are viewable by their owner" on public.body_photos;
create policy "Body photos are viewable by their owner"
  on public.body_photos for select
  using (auth.uid() = user_id);

drop policy if exists "Body photos are insertable by their owner" on public.body_photos;
create policy "Body photos are insertable by their owner"
  on public.body_photos for insert
  with check (auth.uid() = user_id);

drop policy if exists "Body photos are updatable by their owner" on public.body_photos;
create policy "Body photos are updatable by their owner"
  on public.body_photos for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Body photos are deletable by their owner" on public.body_photos;
create policy "Body photos are deletable by their owner"
  on public.body_photos for delete
  using (auth.uid() = user_id);

drop trigger if exists on_body_photos_updated on public.body_photos;
create trigger on_body_photos_updated
  before update on public.body_photos
  for each row execute procedure public.handle_updated_at();

-- Private bucket (public: false) — body photos are sensitive and, unlike post
-- images, are only ever meant to be read by their owner (and later, a
-- server-side Edge Function via the service role key for the actual try-on
-- API call), never rendered to other users. Reads go through short-lived
-- signed URLs (see useBodyPhotos()), not public URLs.
insert into storage.buckets (id, name, public)
values ('body-photos', 'body-photos', false)
on conflict (id) do nothing;

drop policy if exists "Users can view their own body photos" on storage.objects;
create policy "Users can view their own body photos"
  on storage.objects for select
  using (bucket_id = 'body-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can upload their own body photos" on storage.objects;
create policy "Users can upload their own body photos"
  on storage.objects for insert
  with check (bucket_id = 'body-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can update their own body photos" on storage.objects;
create policy "Users can update their own body photos"
  on storage.objects for update
  using (bucket_id = 'body-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can delete their own body photos" on storage.objects;
create policy "Users can delete their own body photos"
  on storage.objects for delete
  using (bucket_id = 'body-photos' and auth.uid()::text = (storage.foldername(name))[1]);

-- Try-on history ----------------------------------------------------------
--
-- One row per successful AI generation. Unlike body_photos, this
-- accumulates — no unique constraint, no slot, never updated after insert.
-- storage_path points into the private `try-on-results` bucket below;
-- hooks/useTryOn.ts's useGenerateTryOn() downloads the result from fashn.ai's
-- CDN and re-uploads it here right after a successful generation, so a
-- user's history doesn't depend on that CDN link staying valid indefinitely.
create table if not exists public.try_on_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

alter table public.try_on_results enable row level security;

-- Same reasoning as body_photos: personal generated images, never shown to
-- other users unless explicitly posted (which copies into the separate
-- public `posts` bucket via useCreatePost() — this table/bucket is untouched
-- by that).
drop policy if exists "Try-on results are viewable by their owner" on public.try_on_results;
create policy "Try-on results are viewable by their owner"
  on public.try_on_results for select
  using (auth.uid() = user_id);

drop policy if exists "Try-on results are insertable by their owner" on public.try_on_results;
create policy "Try-on results are insertable by their owner"
  on public.try_on_results for insert
  with check (auth.uid() = user_id);

drop policy if exists "Try-on results are deletable by their owner" on public.try_on_results;
create policy "Try-on results are deletable by their owner"
  on public.try_on_results for delete
  using (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('try-on-results', 'try-on-results', false)
on conflict (id) do nothing;

drop policy if exists "Users can view their own try-on results" on storage.objects;
create policy "Users can view their own try-on results"
  on storage.objects for select
  using (bucket_id = 'try-on-results' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can upload their own try-on results" on storage.objects;
create policy "Users can upload their own try-on results"
  on storage.objects for insert
  with check (bucket_id = 'try-on-results' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users can delete their own try-on results" on storage.objects;
create policy "Users can delete their own try-on results"
  on storage.objects for delete
  using (bucket_id = 'try-on-results' and auth.uid()::text = (storage.foldername(name))[1]);

-- Add notifications to the Realtime publication so contexts/NotificationsSync.tsx's
-- postgres_changes subscription actually receives INSERT events for it. Guarded
-- with a existence check since, unlike the `create`/`drop ... if exists`
-- statements above, `alter publication ... add table` errors (rather than
-- no-ops) if the table is already a member — this makes it idempotent too.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
