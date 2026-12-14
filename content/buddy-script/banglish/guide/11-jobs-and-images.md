---
title: "Postgres e background job, ar image pipeline"
summary: "Transactional outbox, FOR UPDATE SKIP LOCKED, backoff shoho retry, Vercel e waitUntil; image request er baire re-encode."
---

Alada kono queue service nai. Job holo `jobs` table er row.

## Outbox: job data er sathe commit hoy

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

Post insert roll back hole job kokhono chilo-i na. Commit hole job ache. "Post save holo kintu job harailo" emon kono fank nai.

## Nirapode claim kora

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

- `FOR UPDATE SKIP LOCKED`: ekta worker ekta row lock kore; onno worker opekkha na kore skip kore. Onek serverless instance ekshathe queue khali korte pare, kono job duibar chole na.
- `locked_at` 5 minute er beshi purono `RUNNING` job abar claim hoy (tar worker mara geche).
- Fail hole: abar `PENDING`, `run_at` 10 s, 20 s, 40 s ... kore pichhay, max 10 minute. `maxAttempts` er pore `FAILED` ar `onFinalFailure` hook chole.

## Job ke chalay

```ts
// apps/api/src/modules/jobs/queue.ts (kickJobs)
// On Vercel, keep the function alive until the work is done (no-op elsewhere).
waitUntil(draining);
```

- Request enqueue korle `kickJobs()` response pathanor thik pore queue khali kore. `waitUntil` (`@vercel/functions` theke) serverless function ke tototkhon jibito rakhe.
- Ekta daily Vercel cron (`0 3 * * *`) `/api/internal/jobs/run` call kore, `CRON_SECRET` diye protected, baki thaka job ar purono done job o staging row porishkar korte.
- Local e `dev-server.ts` er ekta poller queue khali kore. Test `JOBS_MODE=off` set kore nije drain kore.

## Image pipeline

1. Upload er age browser image compress kore (mobile e druto).
2. `multer` memory te rakhe, max 4 MB (Vercel body 4.5 MB e cap kore), MIME allow-list.
3. Request er bhitore `inspectImage` `sharp` ke **shudhu header** jiggesh kore: width/height (EXIF orientation 5-8 hole ulta). Image na hole ekhanei fail, MIME ja-i boluk.
4. Post sathe sathe `imageStatus: "PROCESSING"` diye bane, byte gulo `upload_staging` e.
5. `image.process` job decode, rotate, EXIF/GPS strip, resize, WebP encode, chhoto blur placeholder, Vercel Blob e upload (dev e local disk), `READY` set kore.
6. Web hook `useImageProcessing` oi ekta post ke backoff diye poll kore (1 s, 2 s, 4 s, max 8 s) ar final image boshay.

Job idempotent: success er pore retry hole staging row pay na, kichu kore na. Majhe post delete hole upload kora file muche dey.

File name unique ar immutable, tai image `next/image` diye serve hoy (AVIF/WebP, koyekta width, ek bochor cache).
