-- Task 10 Subtask 4: work item template storage

CREATE TABLE IF NOT EXISTS public.work_item_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  project_types text[] NOT NULL DEFAULT '{}'::text[],
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.work_item_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY work_item_templates_select_authenticated ON public.work_item_templates
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY work_item_templates_insert_authenticated ON public.work_item_templates
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY work_item_templates_update_authenticated ON public.work_item_templates
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY work_item_templates_delete_authenticated ON public.work_item_templates
  FOR DELETE
  TO authenticated
  USING (true);
