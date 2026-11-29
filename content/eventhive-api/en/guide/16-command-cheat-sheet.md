---
title: "Command cheat sheet"
summary: "Commands for running locally, applying the schema, type checking and deploying."
---

```bash
# start local Postgres (Docker)
docker start eventhive-pg

# dev server (watch mode)
npm run dev                       # http://localhost:5000

# schema apply
npm run db:init

# type check / build
npm run typecheck
npm run build && npm start

# deploy: just push
git add . && git commit -m "docs: update readme" && git push
```
