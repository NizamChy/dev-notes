---
title: "Transactions & row locks (FOR UPDATE)"
summary: "The withTransaction helper, atomicity, race conditions, and the lock order that prevents deadlocks."
---

```ts
export const withTransaction = async (work) => {
  const client = await pool.connect();       // ONE specific connection from the pool
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");            // all good → save everything
    return result;
  } catch (err) {
    await client.query("ROLLBACK");          // error anywhere → nothing is saved
    throw err;
  } finally {
    client.release();                        // give the connection back to the pool (skip this and it leaks!)
  }
};
```

**Why a transaction?** A booking does two things: lowers the seat count and inserts the booking. If one succeeds and the other fails, the data is wrong. In a transaction, either both happen or neither does. This is called **atomicity**.

**Why the same client?** BEGIN/COMMIT work on one connection. `pool.query` may take a different connection each time, so every query in the transaction must run through `client`.

## Race condition & FOR UPDATE

```text
Without a lock (danger):
  A: SELECT available_seats → 1        B: SELECT available_seats → 1
  A: 1 >= 1 ok, book!                  B: 1 >= 1 ok, book!
  → 2 tickets sold, only 1 seat existed  (oversell)

With FOR UPDATE:
  A: SELECT ... FOR UPDATE → 1 (row LOCK)
  B: SELECT ... FOR UPDATE → waits until A COMMITs...
  A: book, seat = 0, COMMIT (releases the lock)
  B: now reads → 0 → "Insufficient available seats" (400)
```

This was tested by sending 20 requests at once to an event with 5 seats: exactly 5 got 201, 15 got 400, and the seat count stopped at 0.

**Lock order:** booking, update, delete and cancel all lock the **event first**, then the booking. Keeping the same order everywhere prevents **deadlock** (two transactions waiting forever for each other's lock).
