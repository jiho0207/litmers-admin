-- Task 10 Subtask 1: extend work_items schema with status and estimation fields

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type typ
    JOIN pg_namespace nsp ON nsp.oid = typ.typnamespace
    WHERE nsp.nspname = 'public'
      AND typ.typname = 'work_item_status'
  ) THEN
    CREATE TYPE public.work_item_status AS ENUM ('예정됨', '진행중', '완료됨', '지연됨');
  END IF;
END$$;

ALTER TABLE public.work_items
  ADD COLUMN IF NOT EXISTS status public.work_item_status NOT NULL DEFAULT '예정됨',
  ADD COLUMN IF NOT EXISTS estimated_work_hours numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS estimated_cost numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS estimated_work_amount numeric DEFAULT 0 NOT NULL;

-- Ensure workload_pct is always between 0 and 100
ALTER TABLE public.work_items
  ALTER COLUMN workload_pct SET DEFAULT 0,
  ALTER COLUMN workload_pct SET NOT NULL;

ALTER TABLE public.work_items
  DROP CONSTRAINT IF EXISTS work_items_workload_pct_range;

ALTER TABLE public.work_items
  ADD CONSTRAINT work_items_workload_pct_range CHECK (workload_pct >= 0 AND workload_pct <= 100);

UPDATE public.work_items
SET
  status = COALESCE(status, '예정됨')::public.work_item_status,
  estimated_work_hours = COALESCE(estimated_work_hours, 0),
  estimated_cost = COALESCE(estimated_cost, 0),
  estimated_work_amount = COALESCE(estimated_work_amount, 0),
  workload_pct = COALESCE(workload_pct, 0);

CREATE INDEX IF NOT EXISTS work_items_project_date_idx ON public.work_items (project_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS work_items_assignee_date_idx ON public.work_items (assignee_id, start_date, end_date);
