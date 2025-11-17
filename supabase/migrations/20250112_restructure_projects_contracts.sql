-- Migration: Restructure projects and contracts relationship
-- Change: projects.contract_id (single) -> projects.contract_ids (array)
-- Change: Add contracts.project_id to reference projects

-- Step 1: Add project_id column to contracts table
ALTER TABLE contracts
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE CASCADE;

-- Step 2: Migrate existing data
-- For each project, find its contract and set the contract's project_id
UPDATE contracts c
SET project_id = p.id
FROM projects p
WHERE p.contract_id = c.id;

-- Step 3: Add contract_ids column to projects table (as text array)
ALTER TABLE projects
ADD COLUMN IF NOT EXISTS contract_ids TEXT[] DEFAULT '{}';

-- Step 4: Migrate existing contract_id to contract_ids array
UPDATE projects
SET contract_ids = ARRAY[contract_id]
WHERE contract_id IS NOT NULL;

-- Step 5: Drop the old contract_id column from projects
ALTER TABLE projects
DROP COLUMN IF EXISTS contract_id;

-- Step 6: Drop the old foreign key constraint if it exists
ALTER TABLE projects
DROP CONSTRAINT IF EXISTS projects_contract_id_fkey;

-- Step 7: Add index for contract_ids array operations
CREATE INDEX IF NOT EXISTS idx_projects_contract_ids ON projects USING GIN (contract_ids);

-- Step 8: Add index for contracts.project_id
CREATE INDEX IF NOT EXISTS idx_contracts_project_id ON contracts(project_id);

-- Step 9: Add NOT NULL constraint to contracts.project_id (after data migration)
-- Note: This will fail if there are contracts without projects, so we'll make it nullable for now
-- You may want to clean up orphaned contracts first

