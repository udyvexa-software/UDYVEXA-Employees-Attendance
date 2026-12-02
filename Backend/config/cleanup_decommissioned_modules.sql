-- ========================================================================
-- UDYVEXA Technologies - Database Decommissioning Migration Script
-- Removes: Exams, FRP, Academic Partners, Student Onboarding, Student Leads, Scholarships
-- Retains: Admins, Roles, Tokens, Attendances, Leaves, Holidays, Tasks, 
--          Daily Task Updates, Notifications, Payroll Members, Recruitments, Collaborations
-- ========================================================================

-- 1. Exams Module Tables
DROP TABLE IF EXISTS public.questions CASCADE;
DROP TABLE IF EXISTS public.results CASCADE;
DROP TABLE IF EXISTS public.test_users CASCADE;
DROP TABLE IF EXISTS public.tests CASCADE;

-- 2. Financial Resource Planning (FRP) Module
DROP TABLE IF EXISTS public.frp CASCADE;

-- 3. Academic Partners Module (Colleges & Institutes)
DROP TABLE IF EXISTS public.colleges CASCADE;
DROP TABLE IF EXISTS public.institutes CASCADE;

-- 4. Student Onboarding Module
DROP TABLE IF EXISTS public.student_onboarding CASCADE;

-- 5. Student Leads Module (Forms & Book Demo)
DROP TABLE IF EXISTS public.forms CASCADE;
DROP TABLE IF EXISTS public.book_demo CASCADE;

-- 6. Scholarships Module
DROP TABLE IF EXISTS public.scholarships CASCADE;
