-- Fix Settings table RLS policies and initialize default settings

-- Drop existing policy if it exists and create new one
DROP POLICY IF EXISTS "settings_insert_authenticated" ON settings;

-- Add INSERT policy for settings (needed for initial setup)
CREATE POLICY "settings_insert_authenticated"
ON settings
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Initialize default settings if not exists
INSERT INTO settings (
  id,
  project_types,
  dev_modes,
  tags,
  work_hours_per_day,
  work_days_this_month,
  created_at,
  updated_at
)
SELECT 
  gen_random_uuid(),
  ARRAY[]::text[],
  ARRAY[]::text[],
  ARRAY[]::text[],
  8,
  ARRAY[]::text[],
  NOW(),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM settings LIMIT 1
);

