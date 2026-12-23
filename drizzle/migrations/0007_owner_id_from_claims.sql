-- auth.user_id() (the pg_session_jwt extension) returns null for the first request on every new Data API
-- connection, so parallel requests randomly ran as nobody: SELECTs came back empty and writes failed with 42501.
-- PostgREST sets request.jwt.claims from the JWT it has already verified, on every request, so read that instead.
CREATE OR REPLACE FUNCTION public.current_owner_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $$ SELECT (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid; $$;
