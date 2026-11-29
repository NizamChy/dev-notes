---
title: "Database schema & constraints"
summary: "CHECK, UNIQUE, foreign key, NUMERIC, cascade ar updated_at trigger."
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

| Jinish | Mane |
| --- | --- |
| `SERIAL PRIMARY KEY` | Auto-increment id (1, 2, 3 ...) |
| `NOT NULL` | Khali rakha jabe na |
| `UNIQUE` (users.email) | Ek email duibar register kora jabe na |
| `CHECK (...)` | Value er niyom, jemon seat 0 er niche jabe na |
| `REFERENCES ...` | Foreign key: ojana user/event er id rakha jabe na |
| `ON DELETE CASCADE` | Event delete hole tar bookings o delete hoye jay |
| `NUMERIC(10,2)` | Exact decimal, 2 ghor porjonto. Float er moto 0.1+0.2 type gondogol hoy na. pg eta **string** hishebe dey ("1500.00"), ar spec o thik eta chay. |
| `TIMESTAMPTZ` | Timezone shoho time; JSON e ISO string hoye ber hoy |

> **App e check korar poro DB te constraint keno?** Eta "defense in depth": app e bug thakleo database bhul data dhukte dibe na. Jemon kono bug er karone seat −1 hote gele CHECK constraint seta atkabe.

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

Je kono UPDATE er **age** trigger ta `updated_at` ke ekhonkar time e set kore dey. Fole kono query te `updated_at` set korte bhule gele o kono shomossha nai.

**Cascade er niyom:** spec bole confirmed booking thakle event delete kora jabe na. Tai service age check kore. Confirmed booking na thakle delete kore, ar baki cancelled booking gulo CASCADE er maddhome mucche jay.
