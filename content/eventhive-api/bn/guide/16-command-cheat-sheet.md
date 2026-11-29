---
title: "Command cheat sheet"
summary: "Local এ চালানো, schema apply, type check আর deploy এর command।"
---

```bash
# local Postgres (Docker) চালু
docker start eventhive-pg

# dev server (watch mode)
npm run dev                       # http://localhost:5000

# schema apply
npm run db:init

# type check / build
npm run typecheck
npm run build && npm start

# deploy: শুধু push করলেই হয়
git add . && git commit -m "docs: update readme" && git push
```
