-- PlacePilot: Row Level Security, Authorisation Gate & Atomic RPCs

-- Helper: checks whether the current authenticated user is on the active allowlist
CREATE OR REPLACE FUNCTION public.is_authorised_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.authorised_users au
    WHERE au.is_active = true
      AND (
        au.user_id = auth.uid()
        OR lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

-- Trigger: sync auth.users signup/login into profiles and link authorised_users.user_id
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = now();

  UPDATE public.authorised_users
  SET user_id = NEW.id
  WHERE lower(email) = lower(coalesce(NEW.email, ''))
    AND user_id IS NULL;

  IF public.is_authorised_user() THEN
    INSERT INTO public.user_settings (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authorised_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_research ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.selection_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preparation_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- profiles policies
CREATE POLICY profiles_select ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_update ON public.profiles FOR UPDATE USING (auth.uid() = id AND public.is_authorised_user()) WITH CHECK (auth.uid() = id AND public.is_authorised_user());

-- authorised_users: users can only read their own allowlist row; no client writes allowed
CREATE POLICY authorised_users_select_self ON public.authorised_users
  FOR SELECT USING (
    auth.uid() = user_id
    OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- user_settings policies
CREATE POLICY user_settings_all ON public.user_settings
  FOR ALL
  USING (auth.uid() = user_id AND public.is_authorised_user())
  WITH CHECK (auth.uid() = user_id AND public.is_authorised_user());

-- Macro-style uniform RLS for user-owned tables
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'companies',
    'applications',
    'job_descriptions',
    'company_research',
    'selection_rounds',
    'communications',
    'preparation_plans',
    'tasks',
    'resumes',
    'resume_versions',
    'application_resumes',
    'attachments',
    'resources',
    'interview_experiences',
    'activity_logs',
    'calendar_events',
    'reminders'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (auth.uid() = user_id AND public.is_authorised_user()) WITH CHECK (auth.uid() = user_id AND public.is_authorised_user());',
      tbl || '_owner_authorised_all',
      tbl
    );
  END LOOP;
END $$;

-- Atomic RPC: change application status + log timeline entry
CREATE OR REPLACE FUNCTION public.change_application_status(
  p_application_id uuid,
  p_new_status text,
  p_note text DEFAULT NULL
)
RETURNS public.applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app public.applications;
  v_prev_status text;
BEGIN
  IF NOT public.is_authorised_user() THEN
    RAISE EXCEPTION 'Unauthorised';
  END IF;

  SELECT * INTO v_app
  FROM public.applications
  WHERE id = p_application_id AND user_id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  v_prev_status := v_app.status;
  IF v_prev_status = p_new_status THEN
    RETURN v_app;
  END IF;

  UPDATE public.applications
  SET status = p_new_status, updated_at = now()
  WHERE id = p_application_id AND user_id = auth.uid()
  RETURNING * INTO v_app;

  INSERT INTO public.activity_logs (
    user_id, application_id, event_type, description, previous_value, new_value
  ) VALUES (
    auth.uid(),
    p_application_id,
    'status_changed',
    coalesce(p_note, format('Status changed from %s to %s', v_prev_status, p_new_status)),
    v_prev_status,
    p_new_status
  );

  RETURN v_app;
END;
$$;

-- Atomic RPC: soft delete / restore application
CREATE OR REPLACE FUNCTION public.soft_delete_application(p_application_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_authorised_user() THEN
    RAISE EXCEPTION 'Unauthorised';
  END IF;

  UPDATE public.applications
  SET deleted_at = now(), updated_at = now()
  WHERE id = p_application_id AND user_id = auth.uid() AND deleted_at IS NULL;

  IF FOUND THEN
    INSERT INTO public.activity_logs (user_id, application_id, event_type, description)
    VALUES (auth.uid(), p_application_id, 'application_deleted', 'Moved application to Trash');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_application(p_application_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_authorised_user() THEN
    RAISE EXCEPTION 'Unauthorised';
  END IF;

  UPDATE public.applications
  SET deleted_at = NULL, updated_at = now()
  WHERE id = p_application_id AND user_id = auth.uid() AND deleted_at IS NOT NULL;

  IF FOUND THEN
    INSERT INTO public.activity_logs (user_id, application_id, event_type, description)
    VALUES (auth.uid(), p_application_id, 'application_restored', 'Restored application from Trash');
  END IF;
END;
$$;
