-- Phase 1: student applications submitted from the public /apply form.
-- Apply manually in the Supabase SQL Editor after 20261117142509_profiles_and_roles.sql.
-- This file depends on adigun_video_lab_private.is_admin() from that migration.
--
-- Verification queries (run after applying, read-only):
--
--   SELECT column_name, data_type, is_nullable
--   FROM information_schema.columns
--   WHERE table_schema = 'public' AND table_name = 'applications'
--   ORDER BY ordinal_position;
--
--   SELECT policyname, cmd, roles, qual, with_check
--   FROM pg_policies
--   WHERE schemaname = 'public' AND tablename = 'applications'
--   ORDER BY policyname;
--
--   SELECT grantee, privilege_type
--   FROM information_schema.role_table_grants
--   WHERE table_schema = 'public' AND table_name = 'applications'
--   ORDER BY grantee, privilege_type;

BEGIN;

CREATE TYPE public.application_status AS ENUM ('pending', 'reviewed', 'accepted', 'rejected');

CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Human-readable code shown to the applicant and to admins. The server
  -- derives it from submission_id, so a retried submission keeps its code.
  reference text NOT NULL,
  -- One token per rendered form; a duplicate key means a retried submission.
  submission_id uuid NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  whatsapp text NOT NULL,
  location text NOT NULL,
  experience_level text NOT NULL,
  interests text[] NOT NULL DEFAULT '{}'::text[],
  goals text,
  weekly_time text,
  equipment text NOT NULL,
  status public.application_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT applications_reference_format CHECK (reference ~ '^AVL-[0-9A-F]{12}$'),
  CONSTRAINT applications_full_name_length CHECK (
    pg_catalog.char_length(full_name) BETWEEN 2 AND 120
  ),
  CONSTRAINT applications_email_normalized CHECK (
    email = pg_catalog.lower(pg_catalog.btrim(email))
  ),
  CONSTRAINT applications_email_length CHECK (pg_catalog.char_length(email) <= 254),
  CONSTRAINT applications_whatsapp_length CHECK (
    pg_catalog.char_length(whatsapp) BETWEEN 7 AND 20
  ),
  CONSTRAINT applications_location_length CHECK (
    pg_catalog.char_length(location) BETWEEN 2 AND 120
  ),
  CONSTRAINT applications_experience_level_allowed CHECK (
    experience_level IN ('beginner', 'some_experience', 'intermediate', 'advanced')
  ),
  CONSTRAINT applications_equipment_allowed CHECK (
    equipment IN ('smartphone', 'laptop', 'desktop', 'smartphone_laptop')
  ),
  CONSTRAINT applications_interests_allowed CHECK (
    pg_catalog.cardinality(interests) <= 10
    AND interests <@ ARRAY[
      'Inspirational stories',
      'Emotional stories',
      'Moral stories',
      'Christian content',
      'African stories',
      'Educational content',
      'Entertainment',
      'Business content',
      'Children''s content',
      'Other'
    ]::text[]
  ),
  CONSTRAINT applications_goals_length CHECK (
    goals IS NULL OR pg_catalog.char_length(goals) <= 2000
  ),
  CONSTRAINT applications_weekly_time_length CHECK (
    weekly_time IS NULL OR pg_catalog.char_length(weekly_time) <= 200
  )
);

COMMENT ON TABLE public.applications IS
  'Phase 1 student applications. Anonymous visitors may submit; only administrators may read or update.';

-- Retry protection for a single rendered form.
CREATE UNIQUE INDEX applications_submission_id_unique
  ON public.applications (submission_id);

-- Reference codes shown to applicants.
CREATE UNIQUE INDEX applications_reference_unique
  ON public.applications (reference);

-- One open application per email address. Rejected or accepted applicants may
-- submit again later; the index only covers applications still under review.
CREATE UNIQUE INDEX applications_active_email_unique
  ON public.applications (pg_catalog.lower(email))
  WHERE status IN ('pending'::public.application_status, 'reviewed'::public.application_status);

CREATE INDEX applications_created_at_idx ON public.applications (created_at DESC);
CREATE INDEX applications_status_idx ON public.applications (status);

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.applications FROM PUBLIC, anon, authenticated, service_role;

-- Visitors and signed-in students may create an application with the fields a
-- submission provides. status, timestamps and id stay outside the grant, so
-- clients cannot self-approve or backdate a record.
GRANT INSERT (
  reference,
  submission_id,
  full_name,
  email,
  whatsapp,
  location,
  experience_level,
  interests,
  goals,
  weekly_time,
  equipment
) ON TABLE public.applications TO anon, authenticated;

-- Administrators read and update through the policies below. Only status is
-- writable, so review notes cannot overwrite submitted applicant details.
GRANT SELECT ON TABLE public.applications TO authenticated;
GRANT UPDATE (status) ON TABLE public.applications TO authenticated;

CREATE POLICY applications_insert_public
  ON public.applications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending'::public.application_status);

CREATE POLICY applications_select_admin
  ON public.applications
  FOR SELECT
  TO authenticated
  USING ((SELECT adigun_video_lab_private.is_admin()));

CREATE POLICY applications_update_admin
  ON public.applications
  FOR UPDATE
  TO authenticated
  USING ((SELECT adigun_video_lab_private.is_admin()))
  WITH CHECK ((SELECT adigun_video_lab_private.is_admin()));

CREATE FUNCTION adigun_video_lab_private.set_application_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION adigun_video_lab_private.set_application_updated_at()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER applications_set_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION adigun_video_lab_private.set_application_updated_at();

COMMIT;
