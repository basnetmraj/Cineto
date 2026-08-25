-- ============================================================
-- CINETO — Supabase / PostgreSQL Schema
-- Run this entire file in Supabase SQL Editor.
-- ============================================================

create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

-- ============================================================
-- 1. COUNTRIES
-- ============================================================
create table if not exists countries (
    id          serial primary key,
    name        text not null unique,
    iso_code    varchar(5) not null unique,
    flag_emoji  text,
    region      text,
    created_at  timestamptz default now()
);

-- ============================================================
-- 2. USERS  (mirrors Supabase auth.users, extended with app data)
-- ============================================================
create table if not exists users (
    id              uuid primary key references auth.users(id) on delete cascade,
    email           text unique,
    phone           text unique,
    display_name    text,
    avatar_url      text,
    auth_provider   text check (auth_provider in ('google','facebook','whatsapp')) not null,
    role            text check (role in ('user','admin')) default 'user',
    preferred_countries int[] default '{}',
    preferred_genres    text[] default '{}',
    created_at      timestamptz default now(),
    updated_at      timestamptz default now()
);

-- ============================================================
-- 3. MOVIES
-- ============================================================
create table if not exists movies (
    id              serial primary key,
    tmdb_id         integer unique,
    title           text not null,
    original_title  text,
    overview        text,
    poster_url      text,
    backdrop_url    text,
    release_date    date,
    runtime_minutes integer,
    country_id      integer references countries(id),
    genres          text[] default '{}',
    language        text,
    avg_rating      numeric(3,1) default 0,
    rating_count    integer default 0,
    popularity      numeric default 0,
    created_at      timestamptz default now(),
    updated_at      timestamptz default now()
);
create index if not exists idx_movies_country on movies(country_id);
create index if not exists idx_movies_genres on movies using gin(genres);
create index if not exists idx_movies_rating on movies(avg_rating desc);

-- ============================================================
-- 4. SERIES
-- ============================================================
create table if not exists series (
    id              serial primary key,
    tmdb_id         integer unique,
    title           text not null,
    original_title  text,
    overview        text,
    poster_url      text,
    backdrop_url    text,
    first_air_date  date,
    status          text,
    country_id      integer references countries(id),
    genres          text[] default '{}',
    language        text,
    avg_rating      numeric(3,1) default 0,
    rating_count    integer default 0,
    popularity      numeric default 0,
    created_at      timestamptz default now(),
    updated_at      timestamptz default now()
);
create index if not exists idx_series_country on series(country_id);
create index if not exists idx_series_genres on series using gin(genres);

-- ============================================================
-- 5. SEASONS
-- ============================================================
create table if not exists seasons (
    id              serial primary key,
    series_id       integer references series(id) on delete cascade,
    season_number   integer not null,
    title           text,
    overview        text,
    poster_url      text,
    air_date        date,
    unique(series_id, season_number)
);

-- ============================================================
-- 6. EPISODES
-- ============================================================
create table if not exists episodes (
    id              serial primary key,
    season_id       integer references seasons(id) on delete cascade,
    episode_number  integer not null,
    title           text,
    overview        text,
    still_url       text,
    air_date        date,
    runtime_minutes integer,
    avg_rating      numeric(3,1) default 0,
    rating_count    integer default 0,
    unique(season_id, episode_number)
);

-- ============================================================
-- 7. MOVIE RATINGS  (1-10, one per user per movie)
-- ============================================================
create table if not exists movie_ratings (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid references users(id) on delete cascade,
    movie_id    integer references movies(id) on delete cascade,
    rating      smallint check (rating between 1 and 10) not null,
    created_at  timestamptz default now(),
    updated_at  timestamptz default now(),
    unique(user_id, movie_id)
);

-- ============================================================
-- 8. SERIES RATINGS  (overall show rating, 1-10)
-- ============================================================
create table if not exists series_ratings (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid references users(id) on delete cascade,
    series_id   integer references series(id) on delete cascade,
    rating      smallint check (rating between 1 and 10) not null,
    created_at  timestamptz default now(),
    updated_at  timestamptz default now(),
    unique(user_id, series_id)
);

-- ============================================================
-- 9. EPISODE RATINGS  (per-episode rating, 1-10)
-- ============================================================
create table if not exists episode_ratings (
    id          uuid primary key default gen_random_uuid(),
    user_id     uuid references users(id) on delete cascade,
    episode_id  integer references episodes(id) on delete cascade,
    rating      smallint check (rating between 1 and 10) not null,
    created_at  timestamptz default now(),
    updated_at  timestamptz default now(),
    unique(user_id, episode_id)
);

-- ============================================================
-- TRIGGERS — keep cached avg_rating / rating_count in sync
-- ============================================================
create or replace function refresh_movie_rating() returns trigger as $$
begin
    update movies set
        avg_rating = (select coalesce(round(avg(rating)::numeric,1),0) from movie_ratings where movie_id = coalesce(new.movie_id, old.movie_id)),
        rating_count = (select count(*) from movie_ratings where movie_id = coalesce(new.movie_id, old.movie_id))
    where id = coalesce(new.movie_id, old.movie_id);
    return null;
end;
$$ language plpgsql;

drop trigger if exists trg_movie_rating on movie_ratings;
create trigger trg_movie_rating
after insert or update or delete on movie_ratings
for each row execute function refresh_movie_rating();

create or replace function refresh_series_rating() returns trigger as $$
begin
    update series set
        avg_rating = (select coalesce(round(avg(rating)::numeric,1),0) from series_ratings where series_id = coalesce(new.series_id, old.series_id)),
        rating_count = (select count(*) from series_ratings where series_id = coalesce(new.series_id, old.series_id))
    where id = coalesce(new.series_id, old.series_id);
    return null;
end;
$$ language plpgsql;

drop trigger if exists trg_series_rating on series_ratings;
create trigger trg_series_rating
after insert or update or delete on series_ratings
for each row execute function refresh_series_rating();

create or replace function refresh_episode_rating() returns trigger as $$
begin
    update episodes set
        avg_rating = (select coalesce(round(avg(rating)::numeric,1),0) from episode_ratings where episode_id = coalesce(new.episode_id, old.episode_id)),
        rating_count = (select count(*) from episode_ratings where episode_id = coalesce(new.episode_id, old.episode_id))
    where id = coalesce(new.episode_id, old.episode_id);
    return null;
end;
$$ language plpgsql;

drop trigger if exists trg_episode_rating on episode_ratings;
create trigger trg_episode_rating
after insert or update or delete on episode_ratings
for each row execute function refresh_episode_rating();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table users enable row level security;
alter table movie_ratings enable row level security;
alter table series_ratings enable row level security;
alter table episode_ratings enable row level security;

create policy "Users can view own profile" on users
    for select using (auth.uid() = id);
create policy "Users can update own profile" on users
    for update using (auth.uid() = id);

create policy "Anyone can read movie ratings" on movie_ratings for select using (true);
create policy "Users manage own movie ratings" on movie_ratings
    for insert with check (auth.uid() = user_id);
create policy "Users update own movie ratings" on movie_ratings
    for update using (auth.uid() = user_id);
create policy "Users delete own movie ratings" on movie_ratings
    for delete using (auth.uid() = user_id);

create policy "Anyone can read series ratings" on series_ratings for select using (true);
create policy "Users manage own series ratings" on series_ratings
    for insert with check (auth.uid() = user_id);
create policy "Users update own series ratings" on series_ratings
    for update using (auth.uid() = user_id);
create policy "Users delete own series ratings" on series_ratings
    for delete using (auth.uid() = user_id);

create policy "Anyone can read episode ratings" on episode_ratings for select using (true);
create policy "Users manage own episode ratings" on episode_ratings
    for insert with check (auth.uid() = user_id);
create policy "Users update own episode ratings" on episode_ratings
    for update using (auth.uid() = user_id);
create policy "Users delete own episode ratings" on episode_ratings
    for delete using (auth.uid() = user_id);

-- ============================================================
-- SEED DATA — Countries (subset shown; expand to full ISO list as needed)
-- ============================================================
insert into countries (name, iso_code, flag_emoji, region) values
    ('Nepal', 'NP', '🇳🇵', 'South Asia'),
    ('India', 'IN', '🇮🇳', 'South Asia'),
    ('United States', 'US', '🇺🇸', 'North America'),
    ('United Kingdom', 'GB', '🇬🇧', 'Europe'),
    ('South Korea', 'KR', '🇰🇷', 'East Asia'),
    ('Japan', 'JP', '🇯🇵', 'East Asia'),
    ('China', 'CN', '🇨🇳', 'East Asia'),
    ('France', 'FR', '🇫🇷', 'Europe'),
    ('Spain', 'ES', '🇪🇸', 'Europe'),
    ('Germany', 'DE', '🇩🇪', 'Europe'),
    ('Brazil', 'BR', '🇧🇷', 'South America'),
    ('Nigeria', 'NG', '🇳🇬', 'Africa'),
    ('Turkey', 'TR', '🇹🇷', 'Middle East'),
    ('Thailand', 'TH', '🇹🇭', 'Southeast Asia'),
    ('Iran', 'IR', '🇮🇷', 'Middle East')
    -- NOTE: extend this list with the full ~195-country ISO set for production.
on conflict (iso_code) do nothing;
