---
title: "Transaction & row lock (FOR UPDATE)"
summary: "withTransaction helper, atomicity, race condition, ar deadlock er theke bachar lock order."
---

```ts
export const withTransaction = async (work) => {
  const client = await pool.connect();       // pool theke EKTA nirdishto connection
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");            // shob thik → shob save
    return result;
  } catch (err) {
    await client.query("ROLLBACK");          // kothao error → kichui save hobe na
    throw err;
  } finally {
    client.release();                        // connection pool e ferot (na korle leak!)
  }
};
```

**Transaction keno?** Booking e duita kaj ache: seat komano ar booking insert. Ekta hoye arekta fail korle data bhul hoye jabe. Transaction e hoy duitai hoy, na hoy kono tai na. Eke bole **atomicity**.

**Same client keno?** BEGIN/COMMIT ekta connection er upor kaj kore. `pool.query` protibar alada connection nite pare, tai transaction er shob query `client` diye chalate hoy.

## Race condition & FOR UPDATE

```text
Lock chara (bipod):
  A: SELECT available_seats → 1        B: SELECT available_seats → 1
  A: 1 >= 1 ok, book!                  B: 1 >= 1 ok, book!
  → 2 ta ticket bikri, seat chilo 1 ta  (oversell)

FOR UPDATE diye:
  A: SELECT ... FOR UPDATE → 1 (row LOCK)
  B: SELECT ... FOR UPDATE → A er COMMIT porjonto opekkha...
  A: book, seat = 0, COMMIT (lock chere dey)
  B: ekhon pore → 0 → "Insufficient available seats" (400)
```

Test e 5 seat er event e eksathe 20 ta request pathiye dekha hoyeche: thik 5 ta 201 ar 15 ta 400 eseche, ar seat 0 te theme geche.

**Lock er order:** booking, update, delete ar cancel shobai **age event** lock kore, tarpor booking. Shob jaygay eki order rakhle **deadlock** hoy na (dui transaction ekjon arekjoner lock er jonno chirokal opekkha kora).
