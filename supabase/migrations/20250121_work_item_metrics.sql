-- Add actual_hours and actual_cost columns to work_items

ALTER TABLE public.work_items
  ADD COLUMN IF NOT EXISTS actual_hours numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS actual_cost numeric NOT NULL DEFAULT 0;

UPDATE public.work_items
SET
  actual_hours = COALESCE(actual_hours, 0),
  actual_cost = COALESCE(actual_cost, 0);

