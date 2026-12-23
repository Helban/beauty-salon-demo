-- One row per occupied slot. The primary key is what makes a double booking impossible:
-- of two simultaneous requests for the same slot the database accepts exactly one.
CREATE TABLE taken_slots (
  person TEXT NOT NULL,
  day TEXT NOT NULL,
  hour TEXT NOT NULL,
  booking_id TEXT NOT NULL,
  treatment TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (person, day, hour)
) WITHOUT ROWID;

CREATE INDEX taken_slots_created_at ON taken_slots (created_at);
