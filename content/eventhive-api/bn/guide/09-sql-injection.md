---
title: "SQL injection ও parameterized query"
summary: "$1 placeholder কেন safe, dynamic UPDATE এ column whitelist, আর LIKE escape।"
---

## ভুল উপায় (কখনোই না)

```ts
pool.query(`SELECT * FROM users WHERE email = '${email}'`);
// email = "' OR '1'='1"  হলে query হয়ে যায়:
// SELECT * FROM users WHERE email = '' OR '1'='1'   → সব user বের হয়ে যায়!
```

## সঠিক উপায় (project এ সব জায়গায়)

```ts
pool.query(`SELECT ... FROM users WHERE email = $1`, [email]);
```

> **কেন safe?** Query এর text (`$1` সহ) আর value **আলাদা আলাদা** PostgreSQL এ যায়। DB আগে query টা parse করে plan বানায়, তারপর value বসায়। Value কখনো SQL code হিসেবে পড়া হয় না, শুধু data হিসেবে। তাই `' OR '1'='1` পাঠালে সেটাকে একটা অদ্ভুত email string হিসেবে খোঁজা হয়, আর কিছু না।

## Dynamic UPDATE: কীভাবে safe রাখা হয়েছে

```ts
const UPDATABLE_COLUMNS = ["title", "description", "category", "date",
                           "location", "total_seats", "available_seats", "price"] as const;
for (const column of UPDATABLE_COLUMNS) {
  if (fields[column] !== undefined) {
    values.push(fields[column]);
    setClauses.push(`${column} = $${values.length}`);
  }
}
values.push(id);
`UPDATE events SET ${setClauses.join(", ")} WHERE id = $${values.length} RETURNING ...`
```

- **Column এর নাম** আমাদের নিজেদের fixed list (whitelist) থেকে আসে, user input থেকে না। তাই SQL text এ বসানো safe।
- **Value** সবসময় `$1, $2...` দিয়ে যায়।
- যেমন `{title, total_seats}` এলে query হয় `SET title = $1, total_seats = $2, available_seats = $3 WHERE id = $4`।

## Search এ LIKE escape

```ts
const escapeLike = (v) => v.replace(/[\\%_]/g, (ch) => "\\" + ch);
`WHERE title ILIKE $1 OR description ILIKE $1`, [`%${escapeLike(search)}%`]
```

`ILIKE` মানে case-insensitive LIKE। Escape না করলে user এর `%` বা `_` wildcard হিসেবে কাজ করত। Escape করলে `"100%"` খুঁজলে সত্যিই "100%" লেখাটাই match করে।
