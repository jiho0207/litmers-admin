-- Add approval status enum
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Add match type enum  
CREATE TYPE match_type AS ENUM ('exact_primary', 'exact_secondary', 'partial', 'no_match');

-- NOTE: User approval status is stored in auth.user_metadata.status, avoiding direct mutations to auth.users ownership-protected columns.

-- Create approvals table
CREATE TABLE IF NOT EXISTS public.approvals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_type match_type NOT NULL,
  candidate_people_ids UUID[] DEFAULT '{}',
  linked_person_id UUID REFERENCES public.people(id) ON DELETE SET NULL,
  status approval_status DEFAULT 'pending' NOT NULL,
  reviewed_by TEXT,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Add index for faster queries
CREATE INDEX idx_approvals_user ON public.approvals(user_id);
CREATE INDEX idx_approvals_status ON public.approvals(status);
CREATE INDEX idx_approvals_created ON public.approvals(created_at DESC);

-- Add trigger for updated_at
CREATE TRIGGER set_timestamp_approvals
  BEFORE UPDATE ON public.approvals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Grant permissions
GRANT ALL ON TABLE public.approvals TO anon;
GRANT ALL ON TABLE public.approvals TO authenticated;
GRANT ALL ON TABLE public.approvals TO service_role;

-- Ensure people table carries primary/secondary email and phone fields for matching
ALTER TABLE public.people ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.people ADD COLUMN IF NOT EXISTS secondary_email TEXT;
ALTER TABLE public.people ADD COLUMN IF NOT EXISTS phone TEXT;

-- Add workforce_person_id link to auth metadata (stored in user_metadata)
-- This will be handled in application code via user_metadata.person_id

COMMENT ON TABLE public.approvals IS '회원가입 승인 요청 및 인력 매칭 관리';
COMMENT ON COLUMN public.approvals.match_type IS 'exact_primary: 주 이메일 일치, exact_secondary: 보조 이메일 일치, partial: 부분 일치, no_match: 일치 없음';
COMMENT ON COLUMN public.approvals.candidate_people_ids IS '매칭 가능한 인력 후보 ID 목록';
COMMENT ON COLUMN public.approvals.linked_person_id IS '승인 후 연결된 인력 ID';
