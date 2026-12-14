---
title: "Module গুলো: কাছের store, food option, doctor serial"
summary: "এক API-তে ছয় service। মজার জিনিস: PostGIS distance sort, food-এর variation আর add-on, আর row lock-এর নিচে serial booking।"
---

প্রতিটা module `apps/api/src/modules/`-এর নিচে একটা router file:

| Module | File | উল্লেখযোগ্য |
| --- | --- | --- |
| Grocery | `store/grocery.ts`, `store/grocery-orders.ts` | nearest store, search, item list, order |
| Medicine | `medicine/` | grocery-র মতোই, `module = "medicine"` |
| Food | `food/food.ts`, `food/food-orders.ts` | category, menu, variation/add-on |
| Fashion | `fashion/` | type, brand, filter, order-এ size/colour |
| Health care | `healthCare/healthCare.ts`, `appointments.ts` | doctor, centre, serial booking |
| All care | `allcare/allcare.ts` | দূরত্ব সহ provider |

## PostGIS দিয়ে কাছের store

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

- `geography`-তে `ST_Distance` আসল পৃথিবীর উপর **meter** দেয়, degree না।
- আগে district দিয়ে filter (indexed), তারপর দূরত্ব দিয়ে sort।
- ছোট্ট comment টা একটা আসল SQL ফাঁদ: `ORDER BY 0` মানে "0 নম্বর column", তাই fallback টা `0::int`।
- Drizzle-এর `sql` template `${lat}`-কে **bound parameter** রাখে, string জোড়া না, তাই SQL injection হয় না।

Search user-এর text ব্যবহারের আগে LIKE wildcard escape করে:

```ts
const searchText = (v: unknown) => {
  const text = String(v ?? "").trim();
  return text.length < 2 ? null : `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
};
```

## Food: variation আর add-on

```ts
// apps/api/src/modules/food/food-orders.ts
// A variation's price replaces the dish price; add-ons add theirs.
const addonTotal = chosenAddons.reduce((t, a) => t + a.price, 0);
const unit = round2((variation ? variation.price : row.item.salePrice) + addonTotal);
```

- **Variation** (Half / Full) ঠিক একটা বাছতে হয়; এটা base price-কে *বদলে দেয়*।
- **Add-on** (extra cheese) প্রতিটা নিজের দাম *যোগ করে*।
- একই dish আলাদা option-এ আলাদা cart line। Key হলো `JSON.stringify([line._id, variationId, addonIds])`, add-on id duplicate বাদ দিয়ে sort করা, তাই `[a,b]` আর `[b,a]` একই line।
- Dish-এ variation আছে কিন্তু কিছু বাছা হয়নি? API 409 দেয় "Please choose an option"।

## Doctor serial: দুজন patient একই number পায় না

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

- Lock ছাড়া দুটো request দুজনেই "last serial = 4" পড়তে পারে আর দুজনেই serial 5 save করতে পারে (race condition)।
- Chamber row-এ `SELECT ... FOR UPDATE` দ্বিতীয় booking-কে প্রথমটা commit হওয়া পর্যন্ত অপেক্ষা করায়।
- তার আগে server chamber-এর schedule check করে: খোলা দিন, ঠিক slot, booking-এর সময়, আর আগামী 7 দিনের মধ্যে date। Client-এর choice কখনো বিশ্বাস করা হয় না।
