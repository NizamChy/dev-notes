---
title: "Background jobs in Postgres, and the image pipeline"
summary: "Transactional outbox, FOR UPDATE SKIP LOCKED, retries with backoff, waitUntil on Vercel; images re-encoded off the request path."
---

There is no separate queue service. Jobs are rows in a `jobs` table.

## Outbox: the job commits with the data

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

If the post insert rolls back, the job never existed. If it commits, the job exists. No "post saved but the job was lost" gap.

## Claiming safely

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

- `FOR UPDATE SKIP LOCKED`: a worker locks one row; other workers skip it instead of waiting. Many serverless instances can drain the queue without running a job twice.
- A `RUNNING` job whose `locked_at` is older than 5 minutes is reclaimed (its worker died).
- On failure: back to `PENDING` with `run_at` pushed by 10 s, 20 s, 40 s ... capped at 10 minutes. After `maxAttempts`, `FAILED` and an `onFinalFailure` hook runs.

## Who runs the jobs

```ts
// apps/api/src/modules/jobs/queue.ts (kickJobs)
// On Vercel, keep the function alive until the work is done (no-op elsewhere).
waitUntil(draining);
```

- After a request enqueues, `kickJobs()` drains the queue right after the response is sent. `waitUntil` (from `@vercel/functions`) keeps the serverless function alive for that.
- A daily Vercel cron (`0 3 * * *`) calls `/api/internal/jobs/run`, protected by `CRON_SECRET`, to sweep leftovers and clean old done jobs and staging rows.
- Locally a poller in `dev-server.ts` drains the queue. Tests set `JOBS_MODE=off` and drain explicitly.

## The image pipeline

1. Browser compresses the image before upload (faster on mobile).
2. `multer` keeps it in memory, max 4 MB (Vercel caps bodies at 4.5 MB), MIME allow-list.
3. Inside the request, `inspectImage` asks `sharp` for the **header only**: width/height (swapped for EXIF orientations 5-8). A non-image fails here, whatever its MIME type.
4. The post is created right away with `imageStatus: "PROCESSING"` and the bytes in `upload_staging`.
5. The `image.process` job decodes, rotates, strips EXIF/GPS, resizes, encodes WebP, renders a tiny blur placeholder, uploads to Vercel Blob (local disk in dev), sets `READY`.
6. The web hook `useImageProcessing` polls that one post with backoff (1 s, 2 s, 4 s, max 8 s) and swaps in the final image.

The job is idempotent: a retry after success finds no staging row and does nothing. If the post was deleted meanwhile, the uploaded file is removed.

Images are served through `next/image` (AVIF/WebP, a few widths, one-year cache) since file names are unique and immutable.
