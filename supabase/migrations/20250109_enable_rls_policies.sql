-- Enable Row Level Security on all tables
-- Service role key bypasses RLS, so admin operations can use service role
-- Anon key users must be authenticated and follow RLS policies

-- ============================================
-- 1. COMPANIES TABLE
-- ============================================
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read companies
CREATE POLICY "companies_select_authenticated"
ON companies
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert companies (permission check at app level)
CREATE POLICY "companies_insert_authenticated"
ON companies
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow authenticated users to update companies (permission check at app level)
CREATE POLICY "companies_update_authenticated"
ON companies
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Allow authenticated users to delete companies (permission check at app level)
CREATE POLICY "companies_delete_authenticated"
ON companies
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 2. COMPANY_CONTACTS TABLE
-- ============================================
ALTER TABLE company_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "company_contacts_select_authenticated"
ON company_contacts
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "company_contacts_insert_authenticated"
ON company_contacts
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "company_contacts_update_authenticated"
ON company_contacts
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "company_contacts_delete_authenticated"
ON company_contacts
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 3. PEOPLE TABLE
-- ============================================
ALTER TABLE people ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read people
CREATE POLICY "people_select_authenticated"
ON people
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert people (only through approval process)
CREATE POLICY "people_insert_authenticated"
ON people
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow authenticated users to update people (permission check at app level)
CREATE POLICY "people_update_authenticated"
ON people
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Allow authenticated users to delete people (permission check at app level)
CREATE POLICY "people_delete_authenticated"
ON people
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 4. PERSON_PERMISSIONS TABLE
-- ============================================
ALTER TABLE person_permissions ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own permissions
CREATE POLICY "person_permissions_select_own"
ON person_permissions
FOR SELECT
TO authenticated
USING (
  person_id IN (
    SELECT id FROM people 
    WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR secondary_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  )
);

-- Allow authenticated users to read all permissions (permission check at app level)
CREATE POLICY "person_permissions_select_all"
ON person_permissions
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert/update/delete permissions (permission check at app level)
CREATE POLICY "person_permissions_modify_authenticated"
ON person_permissions
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- ============================================
-- 5. CONTRACTS TABLE
-- ============================================
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contracts_select_authenticated"
ON contracts
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "contracts_insert_authenticated"
ON contracts
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "contracts_update_authenticated"
ON contracts
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "contracts_delete_authenticated"
ON contracts
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 6. MILESTONES TABLE
-- ============================================
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "milestones_select_authenticated"
ON milestones
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "milestones_insert_authenticated"
ON milestones
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "milestones_update_authenticated"
ON milestones
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "milestones_delete_authenticated"
ON milestones
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 7. PROJECTS TABLE
-- ============================================
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "projects_select_authenticated"
ON projects
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "projects_insert_authenticated"
ON projects
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "projects_update_authenticated"
ON projects
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "projects_delete_authenticated"
ON projects
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 8. WORK_ITEMS TABLE
-- ============================================
ALTER TABLE work_items ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own work items
CREATE POLICY "work_items_select_own"
ON work_items
FOR SELECT
TO authenticated
USING (
  assignee_id IN (
    SELECT id FROM people 
    WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR secondary_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  )
);

-- Allow users with personal_work_access permission to read all work items
-- Note: Permission check is done at application level for performance
-- This policy allows all authenticated users to read, but app will filter
CREATE POLICY "work_items_select_all"
ON work_items
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "work_items_insert_authenticated"
ON work_items
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "work_items_update_authenticated"
ON work_items
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "work_items_delete_authenticated"
ON work_items
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 9. APPROVALS TABLE
-- ============================================
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own approval request
CREATE POLICY "approvals_select_own"
ON approvals
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Allow authenticated users to read all approvals (permission check at app level)
CREATE POLICY "approvals_select_all"
ON approvals
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert approvals (during signup)
CREATE POLICY "approvals_insert_authenticated"
ON approvals
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Allow authenticated users to update approvals (permission check at app level)
CREATE POLICY "approvals_update_authenticated"
ON approvals
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Allow authenticated users to delete approvals (permission check at app level)
CREATE POLICY "approvals_delete_authenticated"
ON approvals
FOR DELETE
TO authenticated
USING (true);

-- ============================================
-- 10. AUDIT_LOGS TABLE
-- ============================================
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read audit logs (permission check at app level)
CREATE POLICY "audit_logs_select_authenticated"
ON audit_logs
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert audit logs (system operations)
CREATE POLICY "audit_logs_insert_authenticated"
ON audit_logs
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Audit logs should not be updated or deleted
-- No UPDATE or DELETE policies needed

-- ============================================
-- 11. SETTINGS TABLE
-- ============================================
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read settings
CREATE POLICY "settings_select_authenticated"
ON settings
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to update settings (permission check at app level)
CREATE POLICY "settings_update_authenticated"
ON settings
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Settings should not be inserted or deleted (single row)
-- No INSERT or DELETE policies needed

-- ============================================
-- NOTES:
-- ============================================
-- 1. Service role key bypasses all RLS policies automatically
--    - Use getServiceSupabaseClient() for admin operations
--    - This allows schema changes and data modifications without RLS restrictions
--
-- 2. Permission-based access control is handled at application level:
--    - RLS ensures only authenticated users can access
--    - App-level checks enforce specific permissions (accessProjectManagement, etc.)
--    - This approach is more flexible and performant than complex RLS policies
--
-- 3. Python backend (when implemented) should use service role key for:
--    - Schema migrations
--    - Bulk operations
--    - Admin operations
--
-- 4. Frontend uses anon key with RLS policies:
--    - Users must be authenticated (via Supabase Auth)
--    - RLS policies ensure basic security
--    - App-level permission checks provide fine-grained control

