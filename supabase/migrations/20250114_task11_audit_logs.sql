-- Task 11: Comprehensive audit logging system
-- 1) Replace audit_logs schema with JSON diff storage
-- 2) Attach generic trigger to core tables
-- 3) Add retention + archive tooling and FTS search support

SET statement_timeout = 0;
SET lock_timeout = 0;

------------------------------------------------------------
-- Helper function: safe uuid casting
------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.try_cast_uuid(value text)
RETURNS uuid
LANGUAGE plpgsql
AS $$
DECLARE
  result uuid;
BEGIN
  IF value IS NULL OR trim(value) = '' THEN
    RETURN NULL;
  END IF;
  BEGIN
    result := value::uuid;
    RETURN result;
  EXCEPTION
    WHEN others THEN
      RETURN NULL;
  END;
END;
$$;

------------------------------------------------------------
-- Rebuild audit_logs table with JSON diff storage
------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'audit_logs'
  ) THEN
    EXECUTE 'ALTER TABLE public.audit_logs RENAME TO audit_logs_legacy';
  END IF;
END;
$$;

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id uuid,
  action public.audit_action NOT NULL,
  actor_id uuid,
  actor_name text,
  summary text,
  performed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  old_values jsonb,
  new_values jsonb,
  diff jsonb,
  ip_address inet,
  user_agent text,
  session_id text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(entity_type, '')), 'A')
    || setweight(to_tsvector('simple', coalesce(actor_name, '')), 'B')
    || setweight(to_tsvector('simple', coalesce(summary, '')), 'B')
    || setweight(to_tsvector('simple', coalesce((diff)::text, '')), 'C')
  ) STORED
);

COMMENT ON TABLE public.audit_logs IS 'Immutable audit trail with JSON diff storage';
COMMENT ON COLUMN public.audit_logs.diff IS 'Field-level diff, keyed by column with {old,new} payloads';

-- Preserve historic logs when present
DO $$
DECLARE
  legacy_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'audit_logs_legacy'
  ) INTO legacy_exists;

  IF legacy_exists THEN
    INSERT INTO public.audit_logs (
      id,
      entity_type,
      entity_id,
      action,
      actor_name,
      summary,
      performed_at,
      diff
    )
    SELECT
      gen_random_uuid(),
      legacy.entity_type,
      public.try_cast_uuid(legacy.entity_id),
      legacy.action,
      legacy.actor,
      legacy.message,
      legacy.at,
      legacy.diff::jsonb
    FROM public.audit_logs_legacy legacy;

    DROP TABLE public.audit_logs_legacy;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON public.audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON public.audit_logs (actor_id, actor_name);
CREATE INDEX IF NOT EXISTS audit_logs_performed_idx ON public.audit_logs (performed_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_search_idx ON public.audit_logs USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS audit_logs_diff_idx ON public.audit_logs USING GIN ((COALESCE(diff, '{}'::jsonb)));

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_select_authenticated
ON public.audit_logs
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY audit_logs_insert_authenticated
ON public.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (true);

-- No UPDATE/DELETE policies to guarantee immutability

------------------------------------------------------------
-- Archive + retention policy tables and helpers
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs_archive (
  LIKE public.audit_logs INCLUDING ALL
);

CREATE TABLE IF NOT EXISTS public.audit_log_policies (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  retention_days integer NOT NULL DEFAULT 180 CHECK (retention_days BETWEEN 14 AND 1825),
  archive_enabled boolean NOT NULL DEFAULT true,
  archive_table text NOT NULL DEFAULT 'audit_logs_archive',
  last_run_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.audit_log_policies (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.apply_audit_log_retention()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  policy_record public.audit_log_policies%ROWTYPE;
  cutoff timestamptz;
  archived integer := 0;
BEGIN
  SELECT * INTO policy_record FROM public.audit_log_policies WHERE id = 1 FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.audit_log_policies (id) VALUES (1) RETURNING * INTO policy_record;
  END IF;

  cutoff := timezone('utc', now()) - make_interval(days => policy_record.retention_days);

  IF policy_record.archive_enabled THEN
    EXECUTE format(
      'INSERT INTO %I SELECT * FROM public.audit_logs WHERE performed_at < $1 ON CONFLICT (id) DO NOTHING',
      policy_record.archive_table
    )
    USING cutoff;
    GET DIAGNOSTICS archived = ROW_COUNT;
  END IF;

  DELETE FROM public.audit_logs WHERE performed_at < cutoff;
  GET DIAGNOSTICS archived = archived + ROW_COUNT;

  UPDATE public.audit_log_policies
  SET last_run_at = timezone('utc', now()), updated_at = timezone('utc', now())
  WHERE id = 1;

  RETURN archived;
END;
$$;

COMMENT ON FUNCTION public.apply_audit_log_retention() IS 'Applies retention policy + optional archival for audit logs';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('audit_log_retention_job');
    PERFORM cron.schedule(
      'audit_log_retention_job',
      '0 3 * * *',
      $$SELECT public.apply_audit_log_retention();$$
    );
  END IF;
END;
$$;

------------------------------------------------------------
-- Generic audit trigger for entity tables
------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  entity_label text := COALESCE(TG_ARGV[0], TG_TABLE_NAME);
  excluded_columns text[] := ARRAY['created_at', 'updated_at', 'search_vector'];
  safe_old jsonb;
  safe_new jsonb;
  diff_body jsonb := '{}'::jsonb;
  actor_claims jsonb;
  actor_headers jsonb;
  actor_id uuid;
  actor_name text;
  session_id text;
  ip inet;
  ua text;
  entity_uuid uuid;
  entity_identifier text;
  summary text;
BEGIN
  IF TG_ARGV[1] IS NOT NULL THEN
    excluded_columns := excluded_columns || TG_ARGV[1]::text[];
  END IF;

  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    safe_old := to_jsonb(OLD) - excluded_columns;
  ELSE
    safe_old := NULL;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    safe_new := to_jsonb(NEW) - excluded_columns;
  ELSE
    safe_new := NULL;
  END IF;

  IF safe_old IS NOT NULL OR safe_new IS NOT NULL THEN
    SELECT COALESCE(
      jsonb_object_agg(key, jsonb_build_object('old', safe_old -> key, 'new', safe_new -> key)),
      '{}'::jsonb
    )
    INTO diff_body
    FROM (
      SELECT key
      FROM (
        SELECT jsonb_object_keys(COALESCE(safe_old, '{}'::jsonb)) AS key
        UNION
        SELECT jsonb_object_keys(COALESCE(safe_new, '{}'::jsonb)) AS key
      ) AS keys
      WHERE (safe_old -> key) IS DISTINCT FROM (safe_new -> key)
    ) AS changed;
  END IF;

  IF diff_body = '{}'::jsonb THEN
    diff_body := NULL;
  END IF;

  BEGIN
    actor_claims := NULLIF(current_setting('request.jwt.claims', true), '')::jsonb;
  EXCEPTION
    WHEN others THEN
      actor_claims := NULL;
  END;

  IF actor_claims IS NOT NULL THEN
    IF actor_claims ? 'sub' THEN
      actor_id := public.try_cast_uuid(actor_claims ->> 'sub');
    END IF;
    actor_name := COALESCE(actor_claims ->> 'name', actor_claims ->> 'email', actor_claims ->> 'role');
    session_id := actor_claims ->> 'session_id';
  END IF;

  BEGIN
    actor_headers := NULLIF(current_setting('request.headers', true), '')::jsonb;
  EXCEPTION
    WHEN others THEN
      actor_headers := NULL;
  END;

  IF actor_headers IS NOT NULL THEN
    ip := NULLIF(actor_headers ->> 'x-real-ip', '')::inet;
    IF ip IS NULL AND actor_headers ? 'x-forwarded-for' THEN
      ip := split_part(actor_headers ->> 'x-forwarded-for', ',', 1)::inet;
    END IF;
    ua := actor_headers ->> 'user-agent';
  END IF;

  IF TG_OP = 'DELETE' THEN
    entity_identifier := (OLD.id)::text;
    entity_uuid := public.try_cast_uuid(entity_identifier);
  ELSE
    entity_identifier := (NEW.id)::text;
    entity_uuid := public.try_cast_uuid(entity_identifier);
  END IF;

  summary := format(
    '%s[%s] %s',
    entity_label,
    COALESCE(entity_uuid::text, entity_identifier, 'n/a'),
    lower(TG_OP)
  );

  IF diff_body IS NOT NULL THEN
    summary := summary || format(
      ' (%s)',
      (
        SELECT string_agg(key, ', ' ORDER BY key)
        FROM jsonb_object_keys(diff_body) AS key
      )
    );
  END IF;

  INSERT INTO public.audit_logs (
    entity_type,
    entity_id,
    action,
    actor_id,
    actor_name,
    summary,
    performed_at,
    old_values,
    new_values,
    diff,
    ip_address,
    user_agent,
    session_id
  )
  VALUES (
    entity_label,
    entity_uuid,
    CASE TG_OP
      WHEN 'INSERT' THEN 'CREATE'
      WHEN 'UPDATE' THEN 'UPDATE'
      ELSE 'DELETE'
    END::public.audit_action,
    actor_id,
    actor_name,
    summary,
    timezone('utc', now()),
    safe_old,
    safe_new,
    diff_body,
    ip,
    ua,
    session_id
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

------------------------------------------------------------
-- Attach triggers to tracked tables
------------------------------------------------------------
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN
    SELECT table_name, entity_label FROM (VALUES
      ('companies', 'Company'),
      ('company_contacts', 'CompanyContact'),
      ('approvals', 'Approval'),
      ('people', 'Person'),
      ('contracts', 'Contract'),
      ('projects', 'Project'),
      ('milestones', 'Milestone'),
      ('work_items', 'WorkItem'),
      ('time_entries', 'TimeEntry'),
      ('settings', 'Setting'),
      ('person_permissions', 'PersonPermission'),
      ('audit_log_policies', 'AuditPolicy')
    ) AS t(table_name, entity_label)
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS audit_trigger_%I ON public.%I;', target.table_name, target.table_name);
    EXECUTE format(
      'CREATE TRIGGER audit_trigger_%1$I
         AFTER INSERT OR UPDATE OR DELETE ON public.%1$I
         FOR EACH ROW EXECUTE FUNCTION public.record_audit_log(%2$L);',
      target.table_name,
      target.entity_label
    );
  END LOOP;
END;
$$;
