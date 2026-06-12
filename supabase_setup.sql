-- ==========================================
-- SUPABASE MEDICAL EXPLAINER SETUP SCRIPT
-- ==========================================
-- Run this in your Supabase Project -> SQL Editor

-- 1. Create Profiles Table (Syncs with Auth)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Profiles
alter table public.profiles enable row level security;

-- Create Policies for Profiles
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- 2. Create Trigger to Sync Auth Users to Profiles Table
create or replace function public.handle_new_user()
returns trigger
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$ language plpgsql;

-- Recreate trigger cleanly
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3. Create Reports Table
create table if not exists public.reports (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  file_name text not null,
  file_url text not null,
  report_type text,
  patient_name text,
  report_date date,
  analysis_json jsonb not null,
  language text default 'ur' not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on Reports
alter table public.reports enable row level security;

-- Create Policies for Reports
create policy "Users can view own reports" on public.reports
  for select using (auth.uid() = user_id);

create policy "Users can insert own reports" on public.reports
  for insert with check (auth.uid() = user_id);

create policy "Users can delete own reports" on public.reports
  for delete using (auth.uid() = user_id);

-- 4. Storage Bucket configuration advice:
-- Create a storage bucket called "medical-reports" inside Supabase Storage dashboard.
-- Set it to Private (authenticated reads only).
-- Set the following storage policies (in Supabase Dashboard Storage policies):
-- 
-- Storage Select Policy:
-- auth.uid() = (storage.foldername(name))[1]::uuid
-- (allows users to read only files uploaded into their user-id folders)
-- 
-- Storage Insert/Update Policy:
-- auth.uid() = (storage.foldername(name))[1]::uuid
-- (allows users to upload/update files only into their own user-id folder, e.g., bucket/user-id/filename.ext)
