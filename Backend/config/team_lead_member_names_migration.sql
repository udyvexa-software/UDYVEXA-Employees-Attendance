-- =========================================================================
-- ADD team_lead_name & member_name TO public.team_lead_members (OPTION A)
-- Keeps team_lead_id / member_id UUID foreign keys + UNIQUE(member_id)
-- Run this script in the Supabase SQL Editor
-- =========================================================================

-- 1. Add readable name columns alongside existing UUID foreign keys
ALTER TABLE public.team_lead_members
  ADD COLUMN IF NOT EXISTS team_lead_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS member_name TEXT NOT NULL DEFAULT '';

-- 2. Backfill existing rows from public.admins
UPDATE public.team_lead_members tlm
SET
  team_lead_name = COALESCE(tl.name, ''),
  member_name = COALESCE(m.name, '')
FROM public.admins tl, public.admins m
WHERE tl.id = tlm.team_lead_id
  AND m.id = tlm.member_id;

-- 3. Trigger: auto-populate names on INSERT or UPDATE of IDs in team_lead_members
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

-- 4. Trigger: keep names synced whenever a user is renamed in public.admins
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
