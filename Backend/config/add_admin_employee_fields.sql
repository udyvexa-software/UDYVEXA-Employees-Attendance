-- Add Employee ID and Date of Joining columns to public.admins
ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS employee_id TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS doj TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_admins_employee_id ON public.admins(employee_id);
