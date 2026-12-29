CREATE SCHEMA seven;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE seven.players (
 owner_id uuid PRIMARY KEY, revision bigint NOT NULL DEFAULT 0 CHECK (revision>=0),
 preferences jsonb NOT NULL CHECK(jsonb_typeof(preferences)='object'),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE seven.records (
 owner_id uuid NOT NULL REFERENCES seven.players ON DELETE CASCADE,
 id uuid NOT NULL, kind text NOT NULL CHECK(length(kind) BETWEEN 1 AND 100),
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 500),
 campaign_id uuid, world_id uuid, parent_id uuid, due date, status text, bin text,
 data jsonb NOT NULL, position integer NOT NULL, created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL,
 PRIMARY KEY(owner_id,id),
 FOREIGN KEY(owner_id,campaign_id) REFERENCES seven.records(owner_id,id) DEFERRABLE INITIALLY DEFERRED,
 FOREIGN KEY(owner_id,world_id) REFERENCES seven.records(owner_id,id) DEFERRABLE INITIALLY DEFERRED,
 FOREIGN KEY(owner_id,parent_id) REFERENCES seven.records(owner_id,id) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX records_date ON seven.records(owner_id,due) WHERE bin IS NULL;
CREATE INDEX records_world ON seven.records(owner_id,world_id,kind);
CREATE INDEX records_text ON seven.records USING gin(to_tsvector('simple', title || ' ' || coalesce(data->>'notes','')));
CREATE TABLE seven.xp (
 owner_id uuid NOT NULL REFERENCES seven.players ON DELETE CASCADE,
 id uuid NOT NULL, record_id uuid, world_id uuid, amount integer NOT NULL CHECK(amount<>0), reason text NOT NULL, created_at timestamptz NOT NULL,
 PRIMARY KEY(owner_id,id)
);
CREATE INDEX xp_history ON seven.xp(owner_id,record_id,created_at);
CREATE TABLE seven.operations (
 owner_id uuid NOT NULL REFERENCES seven.players ON DELETE CASCADE, id uuid NOT NULL, revision bigint NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,id), UNIQUE(owner_id,revision)
);
CREATE TABLE seven.documents (
 owner_id uuid NOT NULL, record_id uuid NOT NULL, hash text NOT NULL, model text NOT NULL,
 embedding vector(384), attempts int NOT NULL DEFAULT 0, retry_at timestamptz DEFAULT now(), indexed_at timestamptz,
 PRIMARY KEY(owner_id,record_id), FOREIGN KEY(owner_id,record_id) REFERENCES seven.records(owner_id,id) ON DELETE CASCADE
);
CREATE INDEX documents_pending ON seven.documents(owner_id,retry_at) WHERE embedding IS NULL;
DO $rls$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['players','records','xp','operations','documents'] LOOP
 EXECUTE format('ALTER TABLE seven.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE seven.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY tenant ON seven.%I USING (owner_id = nullif(current_setting(''seven.user_id'',true),'''')::uuid) WITH CHECK (owner_id = nullif(current_setting(''seven.user_id'',true),'''')::uuid)',t);
 END LOOP;
END
$rls$;
