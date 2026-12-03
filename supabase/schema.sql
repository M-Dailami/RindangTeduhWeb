-- Rindang Teduh: Supabase schema for the Vercel deployment.
-- Run this once in the Supabase SQL Editor on a fresh project.
--
-- WARNING: this script drops the existing application tables so the first
-- deployment starts from a known state. Do not run it against a database
-- that already holds production data without taking a backup first.

drop table if exists activity_logs cascade;
drop table if exists reservations cascade;
drop table if exists reservation_rules cascade;
drop table if exists menu_items cascade;
drop table if exists menu_categories cascade;
drop table if exists cafe_settings cascade;
drop table if exists user_profiles cascade;
drop type if exists reservation_status_type cascade;
drop type if exists over_capacity_mode_type cascade;
drop type if exists user_role_type cascade;

create extension if not exists "uuid-ossp";

-- 1. ENUM TYPES
create type user_role_type as enum ('OWNER', 'MANAGEMENT', 'CASHIER', 'DEVELOPER');
create type over_capacity_mode_type as enum ('STRICT', 'WARNING');
create type reservation_status_type as enum ('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED');

-- 2. STAFF PROFILES
-- Accounts live in Supabase Auth (email + password handled by Supabase).
-- Create the user in Authentication > Users, then insert a matching row here
-- with the same id. Passwords are never stored in application tables.
create table user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role user_role_type not null default 'CASHIER',
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3. CAFE SETTINGS (single row)
create table cafe_settings (
  id int primary key default 1,
  cafe_name text not null default 'Rindang Teduh Warkop',
  tagline text not null default 'Teduh Bernaung, Hangat Berbincang',
  story_title text not null default 'Lebih Dari Sekadar Tempat Duduk & Kopi',
  story_text text not null,
  features jsonb not null default '[]'::jsonb,
  address text not null,
  maps_embed_url text,
  maps_link_url text,
  instagram_url text not null default 'https://www.instagram.com/rindangteduh_/',
  operating_hours jsonb not null,
  hero_image_url text,
  hero_caption_title text not null default 'Suasana Teduh & Semilir Angin Senja',
  hero_caption_desc text not null default 'Dikelilingi pepohonan rindang dengan pencahayaan hangat saat malam tiba.',
  updated_at timestamptz not null default now(),
  constraint single_settings_row check (id = 1)
);

-- 4. MENU CATEGORIES
create table menu_categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  sort_order int not null default 1,
  is_active boolean not null default true
);

-- 5. MENU ITEMS
create table menu_items (
  id text primary key,
  category_id text not null references menu_categories(id) on delete cascade,
  subcategory text not null default '',
  name text not null,
  description text not null default '',
  price int not null default 0,
  image_url text not null default '',
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order int not null default 1,
  badge text not null default '',
  temp_options text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create index menu_items_category_id_idx on menu_items(category_id);
create index menu_items_sort_order_idx on menu_items(sort_order);

-- 6. RESERVATION RULES (single row)
create table reservation_rules (
  id int primary key default 1,
  is_booking_open boolean not null default true,
  min_guests int not null default 5,
  max_guests int not null default 80,
  over_capacity_mode over_capacity_mode_type not null default 'WARNING',
  over_capacity_note text not null default '',
  price_per_person int not null default 25000,
  price_per_hour int not null default 50000,
  base_fee int not null default 0,
  available_durations int[] not null default '{2,3,4}',
  available_time_slots text[] not null default '{}',
  terms_and_conditions text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint single_rules_row check (id = 1)
);

-- 7. RESERVATIONS
create table reservations (
  id text primary key,
  booking_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  booking_date date not null,
  booking_time text not null,
  duration_hours int not null default 2,
  guest_count int not null default 5,
  estimated_price int not null default 0,
  customer_notes text not null default '',
  status reservation_status_type not null default 'PENDING',
  privacy_consent boolean not null default true,
  retention_until date default (current_date + interval '1 year'),
  processed_by text,
  created_at timestamptz not null default now()
);

create index reservations_created_at_idx on reservations(created_at desc);
create index reservations_phone_created_idx on reservations(customer_phone, created_at desc);
create index reservations_status_idx on reservations(status);

-- 8. ACTIVITY LOGS
create table activity_logs (
  id text primary key,
  user_id text,
  user_name text not null,
  user_role text not null,
  action_type text not null,
  description text not null,
  ip_address text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now()
);

create index activity_logs_created_at_idx on activity_logs(created_at desc);

-- 9. ROW LEVEL SECURITY
-- The application talks to Supabase with the service role key from server
-- routes only, and enforces permissions in the API layer. These policies are
-- defense in depth if the anon key is ever used directly.
alter table user_profiles enable row level security;
alter table cafe_settings enable row level security;
alter table menu_categories enable row level security;
alter table menu_items enable row level security;
alter table reservation_rules enable row level security;
alter table reservations enable row level security;
alter table activity_logs enable row level security;

create policy "Public read cafe_settings" on cafe_settings for select using (true);
create policy "Public read menu_categories" on menu_categories for select using (is_active = true);
create policy "Public read menu_items" on menu_items for select using (true);
create policy "Public read reservation_rules" on reservation_rules for select using (true);
create policy "Public insert reservations" on reservations for insert with check (true);
