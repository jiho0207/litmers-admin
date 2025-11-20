-- Task 12.4: Add resource filter preferences to settings

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS resource_filter_preferences jsonb DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.settings.resource_filter_preferences IS 'Stores resource dashboard filter preferences (JSON)';
