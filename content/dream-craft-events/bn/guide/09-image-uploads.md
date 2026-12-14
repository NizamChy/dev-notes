---
title: "Image upload: multer, sharp, Postgres"
summary: "Serverless এ disk নেই, তাই ছবি optimize করে DB তে। Memory storage, WebP, আর forever cache।"
---

## Disk এ কেন না?

Vercel function এর filesystem **ephemeral**: একটা request শেষ হলে বা নতুন instance চালু হলে লেখা file হারিয়ে যায়। তাই `uploads/` folder এ save করলে ছবি কিছুক্ষণ পর গায়েব। সাধারণ সমাধান S3/Cloudinary। এই project এ ছোট ছবি, তাই DB তেই রাখা হয়েছে, extra service ছাড়া।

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

## multer: memory তে

```ts
const upload = multer({
  storage: multer.memoryStorage(),                 // file Buffer হিসেবে req.file.buffer এ
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5MB, একটা file
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(ApiError.badRequest("Only JPG, PNG, WEBP, AVIF or GIF images are allowed"));
  },
});

router.post("/", authenticate, upload.single("image"), async (req, res) => { ... });
```

Size limit পেরিয়ে গেলে `MulterError LIMIT_FILE_SIZE` হয়, আর errorHandler 400 "Image must be 5MB or smaller" দেয়।

## sharp: ছোট আর নিরাপদ

```ts
output = await sharp(req.file.buffer)
  .rotate()                                          // EXIF অনুযায়ী সোজা করে (phone এর ছবি উল্টো থাকে না)
  .resize({ width: 1600, withoutEnlargement: true }) // বড় হলে 1600px, ছোট হলে যেমন আছে
  .webp({ quality: 75 })
  .toBuffer({ resolveWithObject: true });
```

- 4MB এর phone photo সাধারণত 150 থেকে 300KB এর WebP হয়ে যায়।
- `mimetype` client বলে, তাই মিথ্যা হতে পারে। sharp আসল pixel decode করে। ছবি না হলে throw করে, আর 400 "could not be processed as an image"।
- নতুন করে encode করলে EXIF metadata (GPS location সহ) বাদ পড়ে যায়, তাই privacy ও রক্ষা হয়।

## Serve করা আর cache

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

- URL `/uploads/db/<cuid>.webp`। Regex অজানা format আটকায়, DB তে উল্টাপাল্টা query যায় না।
- প্রতিটা upload এর id নতুন, তাই একটা URL এর content কখনো বদলায় না। তাই 1 বছর `immutable` cache: browser আর CDN আবার DB তে আসে না। ছবি বদলালে নতুন URL হয়।
- `select` এ শুধু `data`, `mimeType`। Bytes বড়, তাই list query তে `Upload` কখনো include করা হয় না।

## Seed image disk এ কেন?

Seed এর ছবি git এ আছে, deploy এর সাথে যায়, তাই disk থেকে `express.static` serve করে। Vercel এ working directory repo root, কিন্তু code `backend/` এ, তাই `findUploadRoot()` file এর নিজের location থেকে উপরে উঠে `uploads/seed` খোঁজে। `vercel.json` এ `includeFiles: "uploads/seed/**"` দিয়ে এগুলো function bundle এ ঢোকানো হয়।
