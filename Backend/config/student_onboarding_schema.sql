-- =========================================================
-- ASPIRE ADMIN DASHBOARD — STUDENT ONBOARDING TABLE & POLICIES
-- Execute this SQL script inside your Supabase SQL Editor.
-- =========================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Sequence for human-readable Student ID: e.g., ASP-0001
CREATE SEQUENCE IF NOT EXISTS student_id_seq START 1;

-- Function to generate sequential formatted Student ID (e.g. ASP-1001)
CREATE OR REPLACE FUNCTION generate_student_id() 
RETURNS TEXT AS $$
DECLARE
    next_val INT;
BEGIN
    next_val := nextval('student_id_seq');
    RETURN 'ASP-' || LPAD(next_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- 1. CREATE STUDENT_ONBOARDING TABLE (IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS public.student_onboarding (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id TEXT UNIQUE NOT NULL DEFAULT generate_student_id(),
    student_name TEXT NOT NULL,
    mobile_number TEXT UNIQUE NOT NULL,
    email TEXT NULL,
    admission_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure email column is nullable if table already existed
ALTER TABLE public.student_onboarding ALTER COLUMN email DROP NOT NULL;

-- Drop strict unique constraint on email if present
ALTER TABLE public.student_onboarding DROP CONSTRAINT IF EXISTS student_onboarding_email_key;

-- 2. PARTIAL UNIQUE INDEX FOR NON-EMPTY EMAILS ONLY
DROP INDEX IF EXISTS idx_student_onboarding_email;
DROP INDEX IF EXISTS idx_student_onboarding_email_unique;
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_onboarding_email_unique
ON public.student_onboarding (LOWER(email))
WHERE email IS NOT NULL AND TRIM(email) <> '';

-- 3. INDEXES FOR HIGH-PERFORMANCE SEARCH & SORTING
CREATE INDEX IF NOT EXISTS idx_student_onboarding_student_id ON public.student_onboarding(student_id);
CREATE INDEX IF NOT EXISTS idx_student_onboarding_mobile ON public.student_onboarding(mobile_number);
CREATE INDEX IF NOT EXISTS idx_student_onboarding_admission_date ON public.student_onboarding(admission_date);
CREATE INDEX IF NOT EXISTS idx_student_onboarding_created_at ON public.student_onboarding(created_at DESC);

-- 4. AUTO-UPDATE UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION update_student_onboarding_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_student_onboarding_updated_at ON public.student_onboarding;
CREATE TRIGGER trg_update_student_onboarding_updated_at
BEFORE UPDATE ON public.student_onboarding
FOR EACH ROW
EXECUTE FUNCTION update_student_onboarding_updated_at();

-- 5. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.student_onboarding ENABLE ROW LEVEL SECURITY;

-- Allow full access for anon, authenticated, and service_role
DROP POLICY IF EXISTS "Admins full access student_onboarding" ON public.student_onboarding;
CREATE POLICY "Admins full access student_onboarding" 
ON public.student_onboarding 
FOR ALL 
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access student_onboarding" ON public.student_onboarding;
CREATE POLICY "Service Role Full Access student_onboarding" 
ON public.student_onboarding 
FOR ALL 
USING (true)
WITH CHECK (true);
