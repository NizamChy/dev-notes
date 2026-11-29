---
title: "Viva তে কী জিজ্ঞেস করতে পারে"
summary: "15 টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| Price string কেন, number না? | NUMERIC(10,2) exact decimal; precision হারানো ঠেকাতে pg string দেয়; spec ও "1500.00" চায় |
| organizer_id body থেকে না নিয়ে token থেকে কেন? | Body client বদলাতে পারে; token signed, তাই বিশ্বাসযোগ্য। Zod অজানা key strip করে দেয়। |
| দুইজন একই সময়ে শেষ seat book করলে? | Transaction + `SELECT ... FOR UPDATE`; দ্বিতীয়জন অপেক্ষা করে, তারপর 400 পায় |
| updated_at কীভাবে update হয়? | BEFORE UPDATE trigger `set_updated_at()` |
| Confirmed booking থাকলে delete হয় না কেন? | Booking history রাখতে; service আগে `EXISTS` check করে → 400 |
| Event delete হলে cancelled booking এর কী হয়? | FK `ON DELETE CASCADE` দিয়ে মুছে যায় |
| Validation আর DB constraint দুইটাই কেন? | Validation ভালো error message দেয়; constraint শেষ সুরক্ষা (defense in depth) |
| একই email এ একসাথে 2 টা signup? | UNIQUE constraint → 23505 → errorHandler 409 |
| Login এ একই message কেন? | User enumeration ঠেকাতে |
| Express 5 এ async error? | Rejected promise নিজে থেকেই `next(err)` এ যায় |
| ভুল :id (abc) দিলে? | `idParamSchema` → 400, DB তে query যায় না |
| Token expire হলে? | `jwt.verify` TokenExpiredError throw করে → catch → 401 |
| Repository layer কেন? | SQL এক জায়গায় থাকে, service DB-agnostic হয়, change আর test সহজ হয় |
| JS এ price গুণ না করে SQL এ কেন? | Float rounding error এড়াতে (0.1+0.2 সমস্যা) |
| Pool এ max 10 কেন? | Serverless এ অনেক instance হয়; DB এর connection limit বাঁচাতে |
