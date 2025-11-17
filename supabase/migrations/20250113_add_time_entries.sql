-- Task 10 Subtask 3: create time_entries table for actual hour tracking

CREATE TABLE IF NOT EXISTS public.time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_item_id uuid REFERENCES public.work_items (id) ON DELETE SET NULL,
  project_id uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  assignee_id uuid NOT NULL REFERENCES public.people (id) ON DELETE CASCADE,
  date date NOT NULL,
  expected_hours numeric NOT NULL DEFAULT 0,
  actual_hours numeric NOT NULL DEFAULT 0,
  is_modified boolean NOT NULL DEFAULT false,
  notes text,
  status text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS time_entries_assignee_date_idx ON public.time_entries (assignee_id, date);
CREATE INDEX IF NOT EXISTS time_entries_work_item_idx ON public.time_entries (work_item_id);
CREATE INDEX IF NOT EXISTS time_entries_project_idx ON public.time_entries (project_id);

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY time_entries_select_authenticated ON public.time_entries
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY time_entries_insert_authenticated ON public.time_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY time_entries_update_authenticated ON public.time_entries
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY time_entries_delete_authenticated ON public.time_entries
  FOR DELETE
  TO authenticated
  USING (true);
