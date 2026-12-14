---
title: "Image upload: multer, sharp, Postgres"
summary: "Serverless e disk nai, tai chhobi optimize kore DB te. Memory storage, WebP, ar forever cache."
---

## Disk e keno na?

Vercel function er filesystem **ephemeral**: ekta request shesh hole ba notun instance chalu hole likha file harie jay. Tai `uploads/` folder e save korle chhobi kichukkhon por gayeb. Shadharon shomadhan S3/Cloudinary. Ei project e chhoto chhobi, tai DB tei rakha hoyeche, extra service chara.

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

## multer: memory te

```ts
const upload = multer({
  storage: multer.memoryStorage(),                 // file Buffer hishebe req.file.buffer e
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5MB, ekta file
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest("Only JPG, PNG, WEBP, AVIF or GIF images are allowed"));
  },
});

router.post("/", authenticate, upload.single("image"), async (req, res) => { ... });
```

Size limit pere gele `MulterError LIMIT_FILE_SIZE` hoy, ar errorHandler 400 "Image must be 5MB or smaller" dey.

## sharp: chhoto ar nirapod

```ts
output = await sharp(req.file.buffer)
  .rotate()                                          // EXIF onujayi shoja kore (phone er chhobi ulta thake na)
  .resize({ width: 1600, withoutEnlargement: true }) // boro hole 1600px, chhoto hole jemon ache
  .webp({ quality: 75 })
  .toBuffer({ resolveWithObject: true });
```

- 4MB er phone photo sadharonoto 150 to 300KB er WebP hoye jay.
- `mimetype` client bole, tai mithya hote pare. sharp asol pixel decode kore. Chhobi na hole throw kore, ar 400 "could not be processed as an image".
- Notun kore encode korle EXIF metadata (GPS location shoho) bad pore jay, tai privacy o rokkha hoy.

## Serve kora ar cache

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

- URL `/uploads/db/<cuid>.webp`. Regex ojana format atkay, DB te ultapalta query jay na.
- Protita upload er id notun, tai ekta URL er content kokhono bodlay na. Tai 1 bochor `immutable` cache: browser ar CDN abar DB te ashe na. Chhobi bodlale notun URL hoy.
- `select` e shudhu `data`, `mimeType`. Bytes boro, tai list query te `Upload` kokhono include kora hoy na.

## Seed image disk e keno?

Seed er chhobi git e ache, deploy er shathe jay, tai disk theke `express.static` serve kore. Vercel e working directory repo root, kintu code `backend/` e, tai `findUploadRoot()` file er nijer location theke upore uthe `uploads/seed` khuje. `vercel.json` e `includeFiles: "uploads/seed/**"` diye egulo function bundle e dhukano hoy.
