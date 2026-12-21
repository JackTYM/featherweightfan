-- auth.user_id() lives in Neon's `auth` schema, which the Data API's `authenticated` role has no
-- USAGE on (and neondb_owner cannot grant it: the schema belongs to cloud_admin). Column DEFAULTs
-- are evaluated under the caller's privileges, so they must go through this SECURITY DEFINER
-- wrapper. Lesson from random-shit-tracker migrations 0008-0010.
CREATE OR REPLACE FUNCTION public.current_owner_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$ SELECT (auth.user_id())::uuid; $$;

REVOKE EXECUTE ON FUNCTION public.current_owner_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_owner_id() TO authenticated;
