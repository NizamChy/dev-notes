---
title: "Image upload: multer, sharp, Postgres"
summary: "Serverless has no disk, so images are optimized and stored in the DB. Memory storage, WebP, and forever caching."
---

## Why not on disk?

A Vercel function's filesystem is **ephemeral**: written files are lost when a request ends or a new instance starts. So if you save to an `uploads/` folder, the image disappears after a while. The usual fix is S3/Cloudinary. This project has small images, so they are kept in the DB itself, without an extra service.

```prisma
model Upload {
  id       String @id @default(cuid())
  data     Bytes                       // Postgres bytea
  mimeType String @default("image/webp")
  width    Int
  height   Int
  size     Int
}
```

## multer: in memory

```ts
const upload = multer({
  storage: multer.memoryStorage(),                 // file as a Buffer in req.file.buffer
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5MB, one file
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest("Only JPG, PNG, WEBP, AVIF or GIF images are allowed"));
  },
});

router.post("/", authenticate, upload.single("image"), async (req, res) => { ... });
```

Going over the size limit gives `MulterError LIMIT_FILE_SIZE`, and errorHandler returns 400 "Image must be 5MB or smaller".

## sharp: small and safe

```ts
output = await sharp(req.file.buffer)
  .rotate()                                          // straightens it using EXIF (phone photos don't end up sideways)
  .resize({ width: 1600, withoutEnlargement: true }) // 1600px if larger, unchanged if smaller
  .webp({ quality: 75 })
  .toBuffer({ resolveWithObject: true });
```

- A 4MB phone photo usually becomes a 150 to 300KB WebP.
- The client states the `mimetype`, so it can be a lie. sharp decodes the real pixels. If it's not an image, it throws, and we return 400 "could not be processed as an image".
- Re-encoding drops the EXIF metadata (including GPS location), so privacy is protected too.

## Serving and caching

```ts
uploadFileRouter.get("/:file", async (req, res) => {
  const id = /^([a-z0-9]{20,40})\.webp$/.exec(req.params.file)?.[1];
  const file = id ? await prisma.upload.findUnique({ where: { id }, select: { data: true, mimeType: true } }) : null;
  if (!file) throw ApiError.notFound("Image not found");
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.send(Buffer.from(file.data));
});
```

- The URL is `/uploads/db/<cuid>.webp`. The regex blocks unknown formats, so junk queries never reach the DB.
- Every upload gets a new id, so the content behind a URL never changes. That's why it has a 1-year `immutable` cache: the browser and CDN don't come back to the DB. Changing an image gives a new URL.
- `select` takes only `data` and `mimeType`. The bytes are large, so `Upload` is never included in list queries.

## Why are seed images on disk?

Seed images are in git and ship with the deploy, so `express.static` serves them from disk. On Vercel the working directory is the repo root, but the code is in `backend/`, so `findUploadRoot()` walks up from the file's own location to find `uploads/seed`. In `vercel.json`, `includeFiles: "uploads/seed/**"` puts them into the function bundle.
