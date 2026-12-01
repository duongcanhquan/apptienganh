-- Speak Quest — bảng minh chứng phiếu điểm (Supabase SQL Editor)
create table if not exists public.test_verifications (
  verification_id text primary key,
  grade text not null,
  total_score integer not null default 0,
  max_score integer not null default 400,
  cefr text,
  job_ready_label text,
  skill_scores jsonb not null default '{}'::jsonb,
  job_axes jsonb,
  partner_trust integer,
  student_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.test_verifications enable row level security;

drop policy if exists "anon_select_verifications" on public.test_verifications;
drop policy if exists "anon_upsert_verifications" on public.test_verifications;
drop policy if exists "anon_update_verifications" on public.test_verifications;

create policy "anon_select_verifications"
  on public.test_verifications for select
  to anon, authenticated
  using (true);

create policy "anon_upsert_verifications"
  on public.test_verifications for insert
  to anon, authenticated
  with check (true);

create policy "anon_update_verifications"
  on public.test_verifications for update
  to anon, authenticated
  using (true)
  with check (true);
