CREATE TABLE IF NOT EXISTS growth_leads (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  website TEXT NOT NULL,
  email TEXT NOT NULL,
  consent_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS growth_leads_created_at_idx
  ON growth_leads (created_at DESC);
