CREATE TABLE quote_gate (
  key TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL,
  count INTEGER NOT NULL
);
CREATE INDEX quote_gate_expires ON quote_gate (expires);
