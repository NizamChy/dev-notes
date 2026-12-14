---
title: "TV guide: XMLTV stream kore pora, shard ar now/next"
summary: "epgshare01 er gzip kora XMLTV stream hishebe parse hoy, name diye channel er shathe melano, 37 ghontar window te kata, ar channel id er hash diye 64 ta chhoto file e bhag."
---

Player er nicher "Now / Next" box ashe epgshare01 er free XMLTV file theke.

## Boro file puro ta memory te na ene pora

```js
// scripts/lib/epg.mjs
const res = await fetch(`${SOURCE}${name}.xml.gz`, { signal: AbortSignal.timeout(120000) });
const text = Readable.fromWeb(res.body).pipe(createGunzip());
text.setEncoding('utf8');
let buf = '';
for await (const chunk of text) {
  buf += chunk;
  ...
  buf = buf.slice(cut);
}
```

- Response body Node stream e bodle `createGunzip()` er moddhe diye pipe hoy, tarpor chunk by chunk pora hoy.
- Ekta regex buffer e shompurno `<channel>` ar `<programme>` element khoje; shesh shompurno match er porer ongsho (`cut`) porer chunk er jonno rakha hoy.
- Tai onek boro guide file eo memory kom lage. Kono XML library nai.

Shat ta file pora hoy: `['IN1', 'IN4', 'US2', 'UK1', 'PLEX1', 'SG1', 'AE1']`, jegulo Torongo r list er shathe mele. Ekta fail korle `stats` e lekha thake, bakigulo cholte thake.

## Guide channel amader channel er shathe melano

Guide id dekhte `Somechannel.in` er moto. Id country code diye shesh hole name **ebong** oi country duitai milte hobe. Na hole name match tokhoni neya hoy jokhon oi name e amader thik ekta-i channel ache (`loose?.size === 1`), jate ek channel e onner schedule na boshe.

Shudhu 1 ghonta age theke 36 ghonta por porjonto programme rakha hoy, title 64 character e kata hoy, ar shomoy rakha hoy **epoch theke minute** hishebe (millisecond er cheye chhoto number).

## Hash diye 64 shard

```js
// scripts/lib/epg.mjs
export function shardOf(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % SHARDS;
}
```

Eki function `src/lib/channels.ts` e copy kora, tai browser **kono index file chara-i** ber korte pare kon file e ekta channel er guide ache. Shudhu oi ekta chhoto file fetch hoy. `>>> 0` hash ke unsigned 32-bit number rakhe.

Page protita shard er *promise* ekta `Map` e cache kore, tai eki shard er duita channel ekta request share kore, ar fail hole delete hoy jate abar try kora jay:

```tsx
// src/components/App.tsx
if (!shards.current.has(i)) shards.current.set(i, fetch(`${base}data/guide/${i}.json`).then((r) => r.json()));
let live = true;
shards.current.get(i)!.then((sh) => live && setProgrammes(sh[current.id])).catch(() => shards.current.delete(i));
return () => { live = false; };
```

`live` flag purono response ke notun channel er guide e likhte dey na.

## Now ar next

```ts
// src/lib/channels.ts
export function nowNext(list: Programme[] | undefined, at = Date.now()) {
  if (!list) return null;
  const m = at / 60000;
  const i = list.findIndex((p) => p[0] <= m && m < p[1]);
  if (i < 0) return null;
  return { now: list[i], next: list[i + 1] && list[i + 1][0] - list[i][1] < 30 ? list[i + 1] : undefined };
}
```

"Next" shudhu tokhoni dekhay jokhon sheta "now" shesh howar 30 minute er moddhe shuru hoy, tai data te fak thakle bhul "next" dekhay na. Ekta `setInterval` proti 30 s e `clock` update kore, tate progress bar egoy ar reload chara programme bodlay.

Je channel er guide ache she flag `8` pay, tai page shudhu tokhoni shard fetch kore jokhon tate kichu ache.
