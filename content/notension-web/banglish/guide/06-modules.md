---
title: "Module gula: kacher store, food option, doctor serial"
summary: "Ek API te chhoy service. Mojar jinish: PostGIS distance sort, food er variation ar add-on, ar row lock er niche serial booking."
---

Protita module `apps/api/src/modules/` er niche ekta router file:

| Module | File | Ullekhjoggo |
| --- | --- | --- |
| Grocery | `store/grocery.ts`, `store/grocery-orders.ts` | nearest store, search, item list, order |
| Medicine | `medicine/` | grocery er motoi, `module = "medicine"` |
| Food | `food/food.ts`, `food/food-orders.ts` | category, menu, variation/add-on |
| Fashion | `fashion/` | type, brand, filter, order e size/colour |
| Health care | `healthCare/healthCare.ts`, `appointments.ts` | doctor, centre, serial booking |
| All care | `allcare/allcare.ts` | durotto shoho provider |

## PostGIS diye kacher store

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

- `geography` te `ST_Distance` ashol prithibir upor **meter** dey, degree na.
- Age district diye filter (indexed), tarpor durotto diye sort.
- Chhotto comment ta ekta ashol SQL fad: `ORDER BY 0` mane "0 number column", tai fallback ta `0::int`.
- Drizzle er `sql` template `${lat}` ke **bound parameter** rakhe, string jora na, tai SQL injection hoy na.

Search user er text use korar age LIKE wildcard escape kore:

```ts
const searchText = (v: unknown) => {
  const text = String(v ?? "").trim();
  return text.length < 2 ? null : `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
};
```

## Food: variation ar add-on

```ts
// apps/api/src/modules/food/food-orders.ts
// A variation's price replaces the dish price; add-ons add theirs.
const addonTotal = chosenAddons.reduce((t, a) => t + a.price, 0);
const unit = round2((variation ? variation.price : row.item.salePrice) + addonTotal);
```

- **Variation** (Half / Full) thik ekta bachhte hoy; eta base price ke *bodle dey*.
- **Add-on** (extra cheese) protita nijer dam *jog kore*.
- Eki dish alada option e alada cart line. Key holo `JSON.stringify([line._id, variationId, addonIds])`, add-on id duplicate bad diye sort kora, tai `[a,b]` ar `[b,a]` eki line.
- Dish e variation ache kintu kichu bacha hoyni? API 409 dey "Please choose an option".

## Doctor serial: duijon patient eki number pay na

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

- Lock chara duita request duijonei "last serial = 4" porte pare ar duijonei serial 5 save korte pare (race condition).
- Chamber row e `SELECT ... FOR UPDATE` ditiyo booking ke prothom ta commit howa porjonto wait koray.
- Tar age server chamber er schedule check kore: khola din, thik slot, booking er shomoy, ar agami 7 diner moddhe date. Client er choice kokhono bishwas kora hoy na.
