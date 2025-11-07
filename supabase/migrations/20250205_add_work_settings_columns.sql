-- Add work settings fields to settings table
alter table public.settings
  add column if not exists work_hours_per_day integer not null default 8,
  add column if not exists work_days_this_month text[] not null default '{}';

comment on column public.settings.work_hours_per_day is 'Number of working hours per business day used for cost calculations.';
comment on column public.settings.work_days_this_month is 'Array of YYYY-MM-DD strings representing working days for the active month.';
