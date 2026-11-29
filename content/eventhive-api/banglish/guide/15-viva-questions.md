---
title: "Viva te ki jiggesh korte pare"
summary: "15 ta shombhabbo proshno ar uttor er mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttor er mul kotha |
| --- | --- |
| Price string keno, number na? | NUMERIC(10,2) exact decimal; pg precision harano thekate string dey; spec o "1500.00" chay |
| organizer_id body theke na niye token theke keno? | Body client bodlate pare; token signed, tai bishshasjoggo. Zod ojana key strip kore dey. |
| Duijon eki shomoy shesh seat book korle? | Transaction + `SELECT ... FOR UPDATE`; dwitiyo jon opekkha kore, tarpor 400 pay |
| updated_at kivabe update hoy? | BEFORE UPDATE trigger `set_updated_at()` |
| Confirmed booking thakle delete hoy na keno? | Booking history rakhte; service age `EXISTS` check kore → 400 |
| Cancelled booking er ki hoy event delete hole? | FK `ON DELETE CASCADE` diye mucche jay |
| Validation ar DB constraint duitai keno? | Validation bhalo error message dey; constraint shesh surokkha (defense in depth) |
| Eki email e eksathe 2 signup? | UNIQUE constraint → 23505 → errorHandler 409 |
| Login e eki message keno? | User enumeration thekate |
| Express 5 e async error? | Rejected promise auto `next(err)` e jay |
| Bhul :id (abc) dile? | `idParamSchema` → 400, DB te query jay na |
| Token expire hole? | `jwt.verify` TokenExpiredError throw kore → catch → 401 |
| Repository layer keno? | SQL ek jaygay thake, service DB-agnostic hoy, change o test sohoj hoy |
| JS e price gun na kore SQL e keno? | Float rounding error edate (0.1+0.2 shomossha) |
| Pool e max 10 keno? | Serverless e onek instance hoy; DB er connection limit bachate |
