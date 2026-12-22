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
    team_lead_name TEXT NOT NULL DEFAULT '',
    member_id UUID NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
    member_name TEXT NOT NULL DEFAULT '',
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
INSERT INTO public.team_lead_members (team_lead_id, team_lead_name, member_id, member_name)
SELECT sub.tl_id, COALESCE(sub.tl_name, ''), sub.mem_id, COALESCE(m.name, '')
FROM (
  SELECT
    a.id AS tl_id,
    a.name AS tl_name,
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

-- 5. Keep team_lead_name & member_name automatically synchronized
CREATE OR REPLACE FUNCTION public.sync_team_lead_member_names()
RETURNS TRIGGER AS $$
BEGIN
  SELECT COALESCE(name, '') INTO NEW.team_lead_name
  FROM public.admins
  WHERE id = NEW.team_lead_id;

  SELECT COALESCE(name, '') INTO NEW.member_name
  FROM public.admins
  WHERE id = NEW.member_id;

  NEW.team_lead_name := COALESCE(NEW.team_lead_name, '');
  NEW.member_name := COALESCE(NEW.member_name, '');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_team_lead_member_names ON public.team_lead_members;
CREATE TRIGGER trg_sync_team_lead_member_names
BEFORE INSERT OR UPDATE OF team_lead_id, member_id ON public.team_lead_members
FOR EACH ROW
EXECUTE FUNCTION public.sync_team_lead_member_names();

CREATE OR REPLACE FUNCTION public.propagate_admin_name_to_team_lead_members()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.name IS DISTINCT FROM OLD.name THEN
    UPDATE public.team_lead_members
    SET team_lead_name = COALESCE(NEW.name, '')
    WHERE team_lead_id = NEW.id;

    UPDATE public.team_lead_members
    SET member_name = COALESCE(NEW.name, '')
    WHERE member_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_propagate_admin_name_to_tlm ON public.admins;
CREATE TRIGGER trg_propagate_admin_name_to_tlm
AFTER UPDATE OF name ON public.admins
FOR EACH ROW
EXECUTE FUNCTION public.propagate_admin_name_to_team_lead_members();
