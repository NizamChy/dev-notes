---
title: "Viva-তে কী জিজ্ঞেস করতে পারে"
summary: "16 টা সম্ভাব্য প্রশ্ন আর উত্তরের মূল কথা। Flashcard-এ practice করতে পারো।"
---

| প্রশ্ন | উত্তরের মূল কথা |
| --- | --- |
| Channel data কোথা থেকে আসে? | Open iptv-org database (JSON API), সাথে `youtube.json`-এর official YouTube live channel |
| শুধু https কেন? | Site https; `http:` stream mixed content, browser block করে |
| `user_agent` / `referrer` থাকা stream বাদ কেন? | Web page ঐ header set করতে পারে না, তাই stream কখনো চলবে না |
| Build-এ CORS check কেন? | hls.js XHR দিয়ে playlist আনে; `Access-Control-Allow-Origin` ছাড়া browser নেয় না |
| `geo` মানে কী? | Geo-blocked label-এর stream-এ 403/451: রাখা হয়, rank কম, "Region locked" tag |
| `Promise.all(map)`-এর বদলে worker pool কেন? | একসাথে হাজার হাজারের বদলে সর্বোচ্চ 48 টা connection |
| Object-এর বদলে tuple কেন? | প্রতিটা channel-এ key repeat হয় না → JSON অনেক ছোট; `decode()` object ফিরিয়ে আনে |
| Flag 1, 2, 4, 8 মানে? | Geo-blocked, 24/7 না, YouTube থেকে চলে, TV guide আছে |
| পুরো list কখন load হয়? | শুধু দরকার হলে: "Every channel"-এর কাছে IntersectionObserver, search focus, বা number type |
| YouTube channel id দিয়ে embed কেন? | প্রতিবার restart-এ live stream নতুন video id পায়; `live_stream?channel=` সবসময় follow করে |
| Channel বদলানোর সময় player race কীভাবে এড়ায়? | প্রতিটা `play()` একটা token নেয়; প্রতিটা await-এর পর নতুন token থাকলে বের হয়ে যায় |
| hls.js `import()` দিয়ে load কেন? | শুধু non-native HLS চললে লাগে; প্রথম load ছোট থাকে |
| Page কীভাবে channel-এর guide file খুঁজে পায়? | `shardOf(id)`: build-এর একই string hash, `% 64`; index file নেই |
| Popularity score Wikidata থেকে কেন? | View count নেই; কয়টা Wikipedia ভাষায় channel আছে সেটা free proxy |
| Build-এর দিন TMDB down হলে? | Cache থেকে শেষ সম্পূর্ণ movie build ফিরিয়ে আনা হয় |
| curate.yml কেন `gh workflow run deploy.yml` চালায়? | `GITHUB_TOKEN` দিয়ে করা push অন্য workflow trigger করে না |
