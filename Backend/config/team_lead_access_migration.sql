-- =========================================================================
-- TEAM LEAD (TL) TASKS & STANDUP ACCESS MIGRATION
-- Run this script in the Supabase SQL Editor
-- =========================================================================

-- 1. Add is_team_lead flag to public.admins
ALTER TABLE public.admins
ADD COLUMN IF NOT EXISTS is_team_lead BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill any existing isTeamLead values stored in permissions->__profile
UPDATE public.admins
SET is_team_lead = TRUE
WHERE COALESCE((permissions->'__profile'->>'isTeamLead')::boolean, FALSE) = TRUE;

CREATE INDEX IF NOT EXISTS idx_admins_is_team_lead
ON public.admins(is_team_lead);

-- 2. Create TL -> Candidate mapping table (each employee belongs to at most ONE TL)
CREATE TABLE IF NOT EXISTS public.team_lead_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_lead_id UUID NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT chk_tl_not_self CHECK (team_lead_id <> member_id),
    CONSTRAINT uq_team_lead_members_member UNIQUE (member_id)
);

CREATE INDEX IF NOT EXISTS idx_team_lead_members_tl
ON public.team_lead_members(team_lead_id);

CREATE INDEX IF NOT EXISTS idx_team_lead_members_member
ON public.team_lead_members(member_id);

-- 3. RLS & API Role Grants (matching existing schema conventions)
ALTER TABLE public.team_lead_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service Role Full Access Team Lead Members" ON public.team_lead_members;
CREATE POLICY "Service Role Full Access Team Lead Members"
ON public.team_lead_members FOR ALL USING (true);

GRANT ALL ON public.team_lead_members TO anon, authenticated, service_role;

-- 4. Backfill any existing candidate assignments stored in permissions->__profile->teamMemberIds
INSERT INTO public.team_lead_members (team_lead_id, member_id)
SELECT sub.tl_id, sub.mem_id
FROM (
  SELECT
    a.id AS tl_id,
    CASE
      WHEN elem.value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN elem.value::uuid
      ELSE NULL
    END AS mem_id
  FROM public.admins a
  CROSS JOIN LATERAL jsonb_array_elements_text(
    CASE
      WHEN jsonb_typeof(a.permissions->'__profile'->'teamMemberIds') = 'array'
        THEN a.permissions->'__profile'->'teamMemberIds'
      ELSE '[]'::jsonb
    END
  ) AS elem(value)
) AS sub
JOIN public.admins m ON m.id = sub.mem_id
WHERE sub.mem_id IS NOT NULL
  AND sub.tl_id <> m.id
ON CONFLICT (member_id) DO NOTHING;
