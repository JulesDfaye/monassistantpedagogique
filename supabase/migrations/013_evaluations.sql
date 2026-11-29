create type public.evaluation_section as enum ('trimestre_1','trimestre_2','trimestre_3','essai_cm2');
create type public.evaluation_kind as enum ('evaluation','epreuve');

create table public.evaluation_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  section public.evaluation_section not null,
  kind public.evaluation_kind not null default 'epreuve',
  level public.school_level,
  discipline text,
  file_path text not null,
  file_type text not null check (file_type in ('pdf','docx')),
  file_size integer,
  uploaded_by uuid references public.profiles(id) on delete set null,
  status text not null default 'published' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now()
);
create index evaluation_resources_section_idx on public.evaluation_resources(section);
create index evaluation_resources_level_idx on public.evaluation_resources(level);

alter table public.evaluation_resources enable row level security;

create policy "evaluation_resources_read_published"
on public.evaluation_resources for select to authenticated
using (status = 'published' or public.is_super_admin());

create policy "evaluation_resources_manage_super_admin"
on public.evaluation_resources for all to authenticated
using (public.is_super_admin()) with check (public.is_super_admin());

insert into storage.buckets (id, name, public)
values ('evaluations-official', 'evaluations-official', false)
on conflict (id) do nothing;

create policy "evaluations_files_read_published"
on storage.objects for select to authenticated
using (
  bucket_id = 'evaluations-official'
  and (
    public.is_super_admin()
    or exists (select 1 from public.evaluation_resources r where r.file_path = name and r.status = 'published')
  )
);

create policy "evaluations_files_manage_super_admin"
on storage.objects for all to authenticated
using (bucket_id = 'evaluations-official' and public.is_super_admin())
with check (bucket_id = 'evaluations-official' and public.is_super_admin());
