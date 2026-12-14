---
title: "The modules: nearest store, food options, doctor serials"
summary: "Six services on one API. The interesting bits: a PostGIS distance sort, food variations and add-ons, and serial booking under a row lock."
---

Every module is a router file under `apps/api/src/modules/`:

| Module | Files | Notable |
| --- | --- | --- |
| Grocery | `store/grocery.ts`, `store/grocery-orders.ts` | nearest store, search, item lists, orders |
| Medicine | `medicine/` | same shape as grocery, `module = "medicine"` |
| Food | `food/food.ts`, `food/food-orders.ts` | categories, menus, variations/add-ons |
| Fashion | `fashion/` | types, brands, filters, size/colour on orders |
| Health care | `healthCare/healthCare.ts`, `appointments.ts` | doctors, centres, serial booking |
| All care | `allcare/allcare.ts` | providers with distance |

## Nearest store with PostGIS

```ts
// apps/api/src/modules/store/grocery.ts
const hasPosition = Number.isFinite(lat) && Number.isFinite(lng);
const distance = hasPosition
  ? sql<number>`round(ST_Distance(${stores.location}, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography))::int`
  : sql<number>`0::int`; // a bare 0 in ORDER BY would mean "column 0"
const rows = await db
  .select({ ...storeColumns, distance })
  .from(stores)
  .leftJoin(districts, eq(districts.id, stores.districtId))
  .where(and(isListed, eq(stores.districtId, districtId)))
  .orderBy(asc(distance), asc(stores.code));
```

- `ST_Distance` on `geography` returns **metres** on the real earth, not degrees.
- Filter by district first (indexed), then sort by distance.
- The tiny comment is a real SQL trap: `ORDER BY 0` would mean "the 0th column", so the fallback is typed `0::int`.
- Drizzle's `sql` template keeps `${lat}` as a **bound parameter**, not string concatenation, so no SQL injection.

Search escapes LIKE wildcards before using user text:

```ts
const searchText = (v: unknown) => {
  const text = String(v ?? "").trim();
  return text.length < 2 ? null : `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
};
```

## Food: variations and add-ons

```ts
// apps/api/src/modules/food/food-orders.ts
// A variation's price replaces the dish price; add-ons add theirs.
const addonTotal = chosenAddons.reduce((t, a) => t + a.price, 0);
const unit = round2((variation ? variation.price : row.item.salePrice) + addonTotal);
```

- A **variation** (Half / Full) is pick-exactly-one; it *replaces* the base price.
- **Add-ons** (extra cheese) each *add* their price.
- The same dish with different options is a different cart line. The key is `JSON.stringify([line._id, variationId, addonIds])` with add-on ids de-duplicated and sorted, so `[a,b]` and `[b,a]` are the same line.
- If a dish has variations and none was picked, the API answers 409 "Please choose an option".

## Doctor serials: no two patients get the same number

```ts
// apps/api/src/modules/healthCare/appointments.ts
const outcome = await db.transaction(async (tx) => {
  // One booking at a time per chamber, so serial numbers don't clash.
  await tx.select({ id: doctorChambers.id }).from(doctorChambers)
    .where(eq(doctorChambers.id, chamber.id)).for("update");
  ...
  const [booked] = await tx.select({ n: count() }).from(appointments).where(and(sameSlot, notCancelled));
  if ((booked?.n ?? 0) >= chamber.limitPerSlot) return { kind: "full" as const };
  // Cancelled serials keep their numbers.
  const [lastAny] = await tx.select({ last: max(appointments.serialNo) }).from(appointments).where(sameSlot);
```

- Without a lock, two requests could both read "last serial = 4" and both save serial 5 (a race condition).
- `SELECT ... FOR UPDATE` on the chamber row makes the second booking wait until the first commits.
- Before that, the server checks the chamber's schedule: open day, a valid slot, booking hours, and a date within the next 7 days. The client's choice is never trusted.
