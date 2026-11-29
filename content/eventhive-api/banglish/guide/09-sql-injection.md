---
title: "SQL injection & parameterized query"
summary: "$1 placeholder keno safe, dynamic UPDATE er column whitelist, ar LIKE escape."
---

## Bhul upay (kokhonoi na)

```ts
pool.query(`SELECT * FROM users WHERE email = '${email}'`);
// email = "' OR '1'='1"  hole query hoye jay:
// SELECT * FROM users WHERE email = '' OR '1'='1'   → shob user ber hoye jay!
```

## Thik upay (project e shob jaygay)

```ts
pool.query(`SELECT ... FROM users WHERE email = $1`, [email]);
```

> **Keno safe?** Query er text (`$1` shoho) ar value **alada alada** PostgreSQL e jay. DB age query ta parse kore plan banay, tarpor value boshay. Value kokhono SQL code hishebe pora hoy na, shudhu data hishebe. Tai `' OR '1'='1` pathale sheta ekta odbhut email string hishebe khoja hoy, aar kichu na.

## Dynamic UPDATE: kivabe safe rakha hoyeche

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

- **Column er naam** amader nijer fixed list (whitelist) theke ashe, user input theke na. Tai SQL text e boshano safe.
- **Value** shob shomoy `$1, $2...` diye jay.
- Jemon `{title, total_seats}` ashle query hoy `SET title = $1, total_seats = $2, available_seats = $3 WHERE id = $4`.

## Search e LIKE escape

```ts
const escapeLike = (v) => v.replace(/[\\%_]/g, (ch) => "\\" + ch);
`WHERE title ILIKE $1 OR description ILIKE $1`, [`%${escapeLike(search)}%`]
```

`ILIKE` mane case-insensitive LIKE. Escape na korle user er `%` ba `_` wildcard hishebe kaj korto. Escape korle `"100%"` khujle shotti "100%" lekhatai match kore.
