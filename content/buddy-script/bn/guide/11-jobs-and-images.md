---
title: "Postgres এ background job, আর image pipeline"
summary: "Transactional outbox, FOR UPDATE SKIP LOCKED, backoff সহ retry, Vercel এ waitUntil; image request এর বাইরে re-encode।"
---

আলাদা কোনো queue service নেই। Job হলো `jobs` table এর row।

## Outbox: job data এর সাথে commit হয়

```ts
// apps/api/src/modules/posts/posts.service.ts (createPost)
// Outbox: the jobs commit atomically with the post they belong to.
if (data.image) {
  const staging = await tx.uploadStaging.create({
    data: { data: new Uint8Array(data.image.buffer) },
    select: { id: true },
  });
  await processPostImage.enqueue({ postId: created.id, stagingId: staging.id }, { tx, maxAttempts: 3 });
}
if (timelineEnabled()) await fanoutPostJob.enqueue({ postId: created.id }, { tx });
```

Post insert roll back হলে job কখনো ছিলই না। Commit হলে job আছে। "Post save হলো কিন্তু job হারাল" এমন কোনো ফাঁক নেই।

## নিরাপদে claim করা

```sql
-- apps/api/src/modules/jobs/queue.ts (claim)
UPDATE jobs
   SET status = 'RUNNING'::"JobStatus", locked_at = now(), attempts = attempts + 1, updated_at = now()
 WHERE id = (
   SELECT id FROM jobs
    WHERE (status = 'PENDING'::"JobStatus" AND run_at <= now())
       OR (status = 'RUNNING'::"JobStatus" AND locked_at < now() - ${LOCK_TIMEOUT}::interval)
    ORDER BY run_at
    FOR UPDATE SKIP LOCKED
    LIMIT 1)
RETURNING ...
```

- `FOR UPDATE SKIP LOCKED`: একটা worker একটা row lock করে; অন্য worker অপেক্ষা না করে skip করে। অনেক serverless instance একসাথে queue খালি করতে পারে, কোনো job দুইবার চলে না।
- `locked_at` 5 মিনিটের বেশি পুরনো `RUNNING` job আবার claim হয় (তার worker মারা গেছে)।
- Fail হলে: আবার `PENDING`, `run_at` 10 s, 20 s, 40 s ... করে পেছায়, max 10 মিনিট। `maxAttempts` এর পরে `FAILED` আর `onFinalFailure` hook চলে।

## Job কে চালায়

```ts
// apps/api/src/modules/jobs/queue.ts (kickJobs)
// On Vercel, keep the function alive until the work is done (no-op elsewhere).
waitUntil(draining);
```

- Request enqueue করলে `kickJobs()` response পাঠানোর ঠিক পরে queue খালি করে। `waitUntil` (`@vercel/functions` থেকে) serverless function কে ততক্ষণ জীবিত রাখে।
- একটা daily Vercel cron (`0 3 * * *`) `/api/internal/jobs/run` call করে, `CRON_SECRET` দিয়ে protected, বাকি থাকা job আর পুরনো done job ও staging row পরিষ্কার করতে।
- Local এ `dev-server.ts` এর একটা poller queue খালি করে। Test `JOBS_MODE=off` set করে নিজে drain করে।

## Image pipeline

1. Upload এর আগে browser image compress করে (mobile এ দ্রুত)।
2. `multer` memory তে রাখে, max 4 MB (Vercel body 4.5 MB এ cap করে), MIME allow-list।
3. Request এর ভেতরে `inspectImage` `sharp` কে **শুধু header** জিজ্ঞেস করে: width/height (EXIF orientation 5-8 হলে উল্টো)। Image না হলে এখানেই fail, MIME যা-ই বলুক।
4. Post সাথে সাথে `imageStatus: "PROCESSING"` দিয়ে তৈরি হয়, byte গুলো `upload_staging` এ।
5. `image.process` job decode, rotate, EXIF/GPS strip, resize, WebP encode, ছোট blur placeholder, Vercel Blob এ upload (dev এ local disk), `READY` set করে।
6. Web hook `useImageProcessing` ওই একটা post কে backoff দিয়ে poll করে (1 s, 2 s, 4 s, max 8 s) আর final image বসায়।

Job idempotent: success এর পরে retry হলে staging row পায় না, কিছু করে না। মাঝে post delete হলে upload করা file মুছে দেয়।

File name unique আর immutable, তাই image `next/image` দিয়ে serve হয় (AVIF/WebP, কয়েকটা width, এক বছর cache)।
