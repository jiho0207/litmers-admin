-- Permission matrix for feature gating per person
create table if not exists public.person_permissions (
  person_id uuid primary key references public.people (id) on delete cascade,
  personal_work_access boolean not null default true,
  project_menu_access boolean not null default false,
  project_cost_access boolean not null default false,
  client_menu_access boolean not null default false,
  workforce_menu_access boolean not null default false,
  manager_dashboard_access boolean not null default false,
  settings_menu_access boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_timestamp_person_permissions
before update on public.person_permissions
for each row execute procedure public.set_updated_at();

-- Seed defaults based on current people roles
insert into public.person_permissions (
  person_id,
  personal_work_access,
  project_menu_access,
  project_cost_access,
  client_menu_access,
  workforce_menu_access,
  manager_dashboard_access,
  settings_menu_access
)
select
  p.id,
  true,
  (p.role = 'PM')::boolean,
  (p.role = 'PM')::boolean,
  (p.role = 'PM')::boolean,
  (p.role = 'PM')::boolean,
  (p.role = 'PM')::boolean,
  (p.role = 'PM')::boolean
from public.people p
on conflict (person_id) do nothing;

