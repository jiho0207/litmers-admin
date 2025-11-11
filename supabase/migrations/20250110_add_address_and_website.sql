-- Add address and website columns to companies table
-- Migration: 20250110_add_address_and_website
-- Description: Adds address and website columns to companies table for storing company location and website information

ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS website TEXT;

-- Add comments for documentation
COMMENT ON COLUMN companies.address IS '회사 주소';
COMMENT ON COLUMN companies.website IS '회사 웹사이트 URL';

