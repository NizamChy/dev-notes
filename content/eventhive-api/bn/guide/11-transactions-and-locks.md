---
title: "Transaction ও row lock (FOR UPDATE)"
summary: "withTransaction helper, atomicity, race condition, আর deadlock থেকে বাঁচার lock order।"
---

```ts
export const withTransaction = async (work) => {
  const client = await pool.connect();       // pool থেকে একটা নির্দিষ্ট connection
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");            // সব ঠিক → সব save
    return result;
  } catch (err) {
    await client.query("ROLLBACK");          // কোথাও error → কিছুই save হবে না
    throw err;
  } finally {
    client.release();                        // connection pool এ ফেরত (না করলে leak!)
  }
};
```

**Transaction কেন?** Booking এ দুইটা কাজ আছে: seat কমানো আর booking insert। একটা হয়ে আরেকটা fail করলে data ভুল হয়ে যাবে। Transaction এ হয় দুইটাই হয়, না হয় কোনোটাই না। একে বলে **atomicity**।

**একই client কেন?** BEGIN/COMMIT একটা connection এর উপর কাজ করে। `pool.query` প্রতিবার আলাদা connection নিতে পারে, তাই transaction এর সব query `client` দিয়ে চালাতে হয়।

## Race condition ও FOR UPDATE

```text
Lock ছাড়া (বিপদ):
  A: SELECT available_seats → 1        B: SELECT available_seats → 1
  A: 1 >= 1 ok, book!                  B: 1 >= 1 ok, book!
  → 2 টা ticket বিক্রি, seat ছিল 1 টা  (oversell)

FOR UPDATE দিয়ে:
  A: SELECT ... FOR UPDATE → 1 (row LOCK)
  B: SELECT ... FOR UPDATE → A এর COMMIT পর্যন্ত অপেক্ষা...
  A: book, seat = 0, COMMIT (lock ছেড়ে দেয়)
  B: এখন পড়ে → 0 → "Insufficient available seats" (400)
```

Test এ 5 seat এর event এ একসাথে 20 টা request পাঠিয়ে দেখা হয়েছে: ঠিক 5 টা 201 আর 15 টা 400 এসেছে, আর seat 0 তে থেমে গেছে।

**Lock এর order:** booking, update, delete আর cancel সবাই **আগে event** lock করে, তারপর booking। সব জায়গায় একই order রাখলে **deadlock** হয় না (deadlock মানে দুইটা transaction একে অপরের lock এর জন্য চিরকাল অপেক্ষা করা)।
