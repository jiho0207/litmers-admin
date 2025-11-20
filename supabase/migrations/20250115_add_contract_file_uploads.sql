-- Migration: Add file upload columns to contracts table
-- Add columns for SRS, estimate, and service contract file URLs

ALTER TABLE contracts
ADD COLUMN IF NOT EXISTS srs_file_url TEXT,
ADD COLUMN IF NOT EXISTS estimate_file_url TEXT,
ADD COLUMN IF NOT EXISTS service_contract_file_url TEXT;

COMMENT ON COLUMN contracts.srs_file_url IS 'URL to the SRS (Software Requirements Specification) file';
COMMENT ON COLUMN contracts.estimate_file_url IS 'URL to the estimate/quotation file';
COMMENT ON COLUMN contracts.service_contract_file_url IS 'URL to the service contract file';

