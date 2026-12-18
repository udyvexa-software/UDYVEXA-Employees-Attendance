-- =========================================================================
-- HYBRID WORK MODE (WFO / WFH) DATABASE MIGRATION
-- Run this script in the Supabase SQL Editor
-- =========================================================================

-- 1. Add hybrid_enabled flag to public.admins
ALTER TABLE public.admins
ADD COLUMN IF NOT EXISTS hybrid_enabled BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill any existing hybrid_enabled values stored in permissions->__profile
UPDATE public.admins
SET hybrid_enabled = TRUE
WHERE COALESCE((permissions->'__profile'->>'hybridEnabled')::boolean, FALSE) = TRUE;

-- 2. Add work_mode column ('WFO' | 'WFH' | '') to public.attendances
ALTER TABLE public.attendances
ADD COLUMN IF NOT EXISTS work_mode TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_attendances_work_mode
ON public.attendances(work_mode);

-- Backfill work_mode from existing IN log entries in attendances.logs JSONB
UPDATE public.attendances
SET work_mode = COALESCE(
  (
    SELECT elem->>'workMode'
    FROM jsonb_array_elements(COALESCE(logs, '[]'::jsonb)) AS elem
    WHERE elem->>'type' = 'IN' AND NULLIF(elem->>'workMode', '') IS NOT NULL
    LIMIT 1
  ),
  ''
)
WHERE COALESCE(work_mode, '') = ''
  AND jsonb_typeof(logs) = 'array';
