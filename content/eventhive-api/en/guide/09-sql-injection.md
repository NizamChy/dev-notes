---
title: "SQL injection & parameterized queries"
summary: "Why the $1 placeholder is safe, the column whitelist for dynamic UPDATE, and escaping LIKE."
---

## The wrong way (never do this)

```ts
pool.query(`SELECT * FROM users WHERE email = '${email}'`);
// if email = "' OR '1'='1" the query becomes:
// SELECT * FROM users WHERE email = '' OR '1'='1'   → returns every user!
```

## The right way (used everywhere in the project)

```ts
pool.query(`SELECT ... FROM users WHERE email = $1`, [email]);
```

> **Why is it safe?** The query text (with `$1`) and the values go to PostgreSQL **separately**. The DB first parses the query and builds a plan, then plugs in the values. A value is never read as SQL code, only as data. So if you send `' OR '1'='1`, the DB just searches for it as an odd email string, nothing more.

## Dynamic UPDATE: how it stays safe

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

- **Column names** come from our own fixed list (a whitelist), not from user input. So putting them in the SQL text is safe.
- **Values** always go through `$1, $2...`.
- For example, if `{title, total_seats}` comes in, the query becomes `SET title = $1, total_seats = $2, available_seats = $3 WHERE id = $4`.

## Escaping LIKE in search

```ts
const escapeLike = (v) => v.replace(/[\\%_]/g, (ch) => "\\" + ch);
`WHERE title ILIKE $1 OR description ILIKE $1`, [`%${escapeLike(search)}%`]
```

`ILIKE` means case-insensitive LIKE. Without escaping, a `%` or `_` from the user would act as a wildcard. With escaping, searching for `"100%"` really matches the text "100%".
