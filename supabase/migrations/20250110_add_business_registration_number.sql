-- Add business_registration_number column to companies table
-- Migration: 20250110_add_business_registration_number
-- Description: Adds business_registration_number column to companies table for storing company registration numbers

ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS business_registration_number TEXT;

-- Add comment for documentation
COMMENT ON COLUMN companies.business_registration_number IS '사업자등록번호';

