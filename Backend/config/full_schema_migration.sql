-- =========================================================================
-- COMPLETE SUPABASE SCHEMA INITIALIZATION FOR UDYVEXA ATTENDANCE SYSTEM
-- Project Ref: mvcclxslqbmpvyninpeb
-- Run this entire script in Supabase Dashboard -> SQL Editor -> New Query
-- =========================================================================

-- =========================================================
-- ASPIRE ADMIN DASHBOARD — SUPABASE (POSTGRESQL) SCHEMA DDL
-- =========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------
-- 1. ADMINS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Admin',
    profile_picture TEXT DEFAULT '',
    permissions JSONB DEFAULT '{
      "attendance": false,
      "exams": false,
      "studentLeads": false,
      "scholarships": false,
      "collaborations": false,
      "recruitments": false,
      "security": false,
      "mouUploads": false,
      "tasks": false,
      "academic-partners": false,
      "frp": false,
      "payroll": false
    }'::jsonb,
    status TEXT DEFAULT 'active',
    department TEXT DEFAULT '',
    designation TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admins_email ON public.admins(email);
CREATE INDEX IF NOT EXISTS idx_admins_role ON public.admins(role);

-- ---------------------------------------------------------
-- 2. ROLES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    type TEXT DEFAULT 'Employee',
    reports_to UUID REFERENCES public.roles(id) ON DELETE SET NULL,
    permissions JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 3. TOKENS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 4. ATTENDANCES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.attendances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    name TEXT,
    date TEXT NOT NULL, -- Format: YYYY-MM-DD
    status TEXT NOT NULL DEFAULT 'Present',
    logs JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(admin_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendances_admin_date ON public.attendances(admin_id, date);
CREATE INDEX IF NOT EXISTS idx_attendances_date ON public.attendances(date);

-- ---------------------------------------------------------
-- 5. LEAVES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leaves (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    leave_type TEXT NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    reason TEXT NOT NULL,
    comment TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    document_url TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leaves_user_id ON public.leaves(user_id);
CREATE INDEX IF NOT EXISTS idx_leaves_status ON public.leaves(status);

-- ---------------------------------------------------------
-- 6. HOLIDAYS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.holidays (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    date TIMESTAMPTZ NOT NULL,
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 7. TASKS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    assigned_to UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    due_date TIMESTAMPTZ NOT NULL,
    priority TEXT NOT NULL DEFAULT 'Low',
    status TEXT NOT NULL DEFAULT 'Pending',
    is_new BOOLEAN DEFAULT TRUE,
    requests JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON public.tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_by ON public.tasks(assigned_by);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);

-- ---------------------------------------------------------
-- 8. DAILY TASK UPDATES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_task_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    summary TEXT NOT NULL,
    hours_spent NUMERIC DEFAULT 0,
    date TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_updates_user ON public.daily_task_updates(user_id);

-- ---------------------------------------------------------
-- 9. NOTIFICATIONS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'general',
    sender_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
    recipient_id UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    target_tab TEXT DEFAULT 'attendance',
    target_id TEXT DEFAULT '',
    is_read BOOLEAN DEFAULT FALSE,
    read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id, is_read);

-- ---------------------------------------------------------
-- 10. COLLEGES TABLE (Academic Partners / Colleges)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.colleges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT DEFAULT '',
    location TEXT DEFAULT '',
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 11. INSTITUTES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.institutes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT DEFAULT '',
    location TEXT DEFAULT '',
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 12. FRP TABLE (Faculty / Research Programs)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.frp (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    user_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 13. PAYROLL MEMBERS & PAYSLIPS TABLES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payroll_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID REFERENCES public.admins(id) ON DELETE CASCADE,
    base_salary NUMERIC DEFAULT 0,
    allowances JSONB DEFAULT '{}'::jsonb,
    deductions JSONB DEFAULT '{}'::jsonb,
    net_salary NUMERIC DEFAULT 0,
    payslips JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 14. RECRUITMENTS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recruitments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    department TEXT DEFAULT '',
    positions INT DEFAULT 1,
    status TEXT DEFAULT 'Open',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 15. SCHOLARSHIPS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scholarships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    amount NUMERIC DEFAULT 0,
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 16. COLLABORATIONS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collaborations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_name TEXT NOT NULL,
    type TEXT DEFAULT '',
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 17. FORMS & FORM DATA TABLES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.forms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    fields JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.book_demo (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT,
    email TEXT,
    phone TEXT,
    college TEXT,
    message TEXT,
    status TEXT DEFAULT 'Pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- 18. ASPIRE TEST / EXAMS TABLES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_id TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    applicable_to JSONB DEFAULT '[]'::jsonb,
    question_count INT DEFAULT 30,
    duration_minutes INT DEFAULT 60,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject TEXT NOT NULL, -- test_id mapping
    text TEXT DEFAULT '',
    options JSONB DEFAULT '[]'::jsonb,
    correct_answer TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_id TEXT NOT NULL,
    test_title TEXT DEFAULT '',
    user_id UUID,
    user_name TEXT DEFAULT '',
    email TEXT DEFAULT '',
    score NUMERIC DEFAULT 0,
    total_questions INT DEFAULT 0,
    answers JSONB DEFAULT '[]'::jsonb,
    meta JSONB DEFAULT '{}'::jsonb,
    is_new BOOLEAN DEFAULT TRUE,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.test_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT,
    email TEXT,
    role TEXT,
    meta JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ---------------------------------------------------------
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Allow service role full access by default
CREATE POLICY "Service Role Full Access Admins" ON public.admins FOR ALL USING (true);
CREATE POLICY "Service Role Full Access Attendances" ON public.attendances FOR ALL USING (true);
CREATE POLICY "Service Role Full Access Leaves" ON public.leaves FOR ALL USING (true);
CREATE POLICY "Service Role Full Access Tasks" ON public.tasks FOR ALL USING (true);
CREATE POLICY "Service Role Full Access Notifications" ON public.notifications FOR ALL USING (true);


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


-- ---------------------------------------------------------
-- GRANT PERMISSIONS TO API ROLES (anon, authenticated, service_role)
-- ---------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;
