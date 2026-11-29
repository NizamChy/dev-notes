---
title: "Database schema & constraints"
summary: "CHECK, UNIQUE, foreign keys, NUMERIC, cascade and the updated_at trigger."
---

```sql
CREATE TABLE IF NOT EXISTS events (
  id               SERIAL PRIMARY KEY,
  ...
  total_seats      INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats  INTEGER NOT NULL,
  price            NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  organizer_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT available_seats_range
    CHECK (available_seats >= 0 AND available_seats <= total_seats)
);
```

| Item | Meaning |
| --- | --- |
| `SERIAL PRIMARY KEY` | Auto-increment id (1, 2, 3 ...) |
| `NOT NULL` | Can't be left empty |
| `UNIQUE` (users.email) | The same email can't register twice |
| `CHECK (...)` | A rule for the value, e.g. seats can't go below 0 |
| `REFERENCES ...` | Foreign key: you can't store the id of a user/event that doesn't exist |
| `ON DELETE CASCADE` | When an event is deleted, its bookings are deleted too |
| `NUMERIC(10,2)` | Exact decimal, up to 2 places. No float-style 0.1+0.2 problems. pg returns it as a **string** ("1500.00"), and that's exactly what the spec wants. |
| `TIMESTAMPTZ` | Time with timezone; comes out in JSON as an ISO string |

> **Why constraints in the DB when the app already checks?** This is "defense in depth": even if the app has a bug, the database won't let bad data in. For example, if a bug tries to make seats −1, the CHECK constraint stops it.

## updated_at trigger

```sql
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

**Before** any UPDATE, the trigger sets `updated_at` to the current time. So if a query forgets to set `updated_at`, it's not a problem.

**The cascade rule:** the spec says you can't delete an event that has confirmed bookings. So the service checks first. If there are no confirmed bookings, it deletes the event, and the remaining cancelled bookings get removed through CASCADE.
