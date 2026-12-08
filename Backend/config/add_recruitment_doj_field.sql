-- Add Date of Joining column to public.recruitments
ALTER TABLE public.recruitments
  ADD COLUMN IF NOT EXISTS doj TEXT DEFAULT '';
