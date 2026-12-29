CREATE FUNCTION seven.verified_player() RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
 AS $fn$ SELECT EXISTS (SELECT 1 FROM neon_auth."user" u JOIN neon_auth.account a ON a."userId"=u.id
 WHERE u.id=nullif(current_setting('seven.user_id',true),'')::uuid AND u."emailVerified" AND a."providerId"='google') $fn$;
CREATE TABLE seven.history (
 owner_id uuid NOT NULL REFERENCES seven.players ON DELETE CASCADE, id uuid NOT NULL DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL, description text NOT NULL, PRIMARY KEY(owner_id,id)
);
ALTER TABLE seven.history ENABLE ROW LEVEL SECURITY;
ALTER TABLE seven.history FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant ON seven.history USING (owner_id=nullif(current_setting('seven.user_id',true),'')::uuid) WITH CHECK (owner_id=nullif(current_setting('seven.user_id',true),'')::uuid);
GRANT SELECT,INSERT ON seven.history TO seven_app;
GRANT EXECUTE ON FUNCTION seven.verified_player() TO seven_app;
