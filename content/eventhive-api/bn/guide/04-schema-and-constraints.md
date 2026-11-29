---
title: "Database schema ও constraints"
summary: "CHECK, UNIQUE, foreign key, NUMERIC, cascade আর updated_at trigger।"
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

| জিনিস | মানে |
| --- | --- |
| `SERIAL PRIMARY KEY` | Auto-increment id (1, 2, 3 ...) |
| `NOT NULL` | খালি রাখা যাবে না |
| `UNIQUE` (users.email) | এক email দুইবার register করা যাবে না |
| `CHECK (...)` | Value এর নিয়ম, যেমন seat 0 এর নিচে যাবে না |
| `REFERENCES ...` | Foreign key: অজানা user/event এর id রাখা যাবে না |
| `ON DELETE CASCADE` | Event delete হলে তার bookings ও delete হয়ে যায় |
| `NUMERIC(10,2)` | Exact decimal, দশমিকের পর 2 ঘর পর্যন্ত। Float এর মতো 0.1+0.2 ধরনের গণ্ডগোল হয় না। pg এটা **string** হিসেবে দেয় ("1500.00"), আর spec ও ঠিক এটাই চায়। |
| `TIMESTAMPTZ` | Timezone সহ সময়; JSON এ ISO string হয়ে বের হয় |

> **App এ check করার পরও DB তে constraint কেন?** এটা "defense in depth": app এ bug থাকলেও database ভুল data ঢুকতে দেবে না। যেমন কোনো bug এর কারণে seat −1 হতে গেলে CHECK constraint সেটা আটকাবে।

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

যেকোনো UPDATE এর **আগে** trigger টা `updated_at` কে এখনকার সময়ে set করে দেয়। ফলে কোনো query তে `updated_at` set করতে ভুলে গেলেও কোনো সমস্যা নেই।

**Cascade এর নিয়ম:** spec বলে confirmed booking থাকলে event delete করা যাবে না। তাই service আগে check করে। Confirmed booking না থাকলে delete করে, আর বাকি cancelled booking গুলো CASCADE এর মাধ্যমে মুছে যায়।
