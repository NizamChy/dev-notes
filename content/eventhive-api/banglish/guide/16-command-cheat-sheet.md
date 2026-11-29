---
title: "Command cheat sheet"
summary: "Local e chalano, schema apply, type check ar deploy er command."
---

```bash
# local Postgres (Docker) chalu
docker start eventhive-pg

# dev server (watch mode)
npm run dev                       # http://localhost:5000

# schema apply
npm run db:init

# type check / build
npm run typecheck
npm run build && npm start

# deploy: shudhu push korlei hoy
git add . && git commit -m "docs: update readme" && git push
```
