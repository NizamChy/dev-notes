---
title: "Viva te ki jiggesh korte pare"
summary: "16 ta shombhabbo proshno ar uttor er mul kotha. Flashcard e practice korte paro."
---

| Proshno | Uttor er mul kotha |
| --- | --- |
| Channel data kothay theke ashe? | Open iptv-org database (JSON API), shathe `youtube.json` er official YouTube live channel |
| Shudhu https keno? | Site https; `http:` stream mixed content, browser block kore |
| `user_agent` / `referrer` thaka stream bad keno? | Web page oi header set korte pare na, tai stream kokhono cholbe na |
| Build e CORS check keno? | hls.js XHR diye playlist ane; `Access-Control-Allow-Origin` chara browser ney na |
| `geo` mane ki? | Geo-blocked label er stream e 403/451: rakha hoy, rank kom, "Region locked" tag |
| `Promise.all(map)` er bodole worker pool keno? | Ekshathe hajar hajar er bodole shorbochcho 48 ta connection |
| Object er bodole tuple keno? | Protita channel e key repeat hoy na → JSON onek chhoto; `decode()` object firiye ane |
| Flag 1, 2, 4, 8 mane? | Geo-blocked, 24/7 na, YouTube theke chole, TV guide ache |
| Puro list kokhon load hoy? | Shudhu dorkar hole: "Every channel" er kache IntersectionObserver, search focus, ba number type |
| YouTube channel id diye embed keno? | Protibar restart e live stream notun video id pay; `live_stream?channel=` shob shomoy follow kore |
| Channel bodlanor shomoy player race kivabe eray? | Protita `play()` ekta token ney; protita await er por notun token thakle ber hoye jay |
| hls.js `import()` diye load keno? | Shudhu non-native HLS chole tokhon lage; prothom load chhoto thake |
| Page kivabe channel er guide file khuje pay? | `shardOf(id)`: build er eki string hash, `% 64`; index file nai |
| Popularity score Wikidata theke keno? | View count nai; koyta Wikipedia bhashay channel ache sheta free proxy |
| Build er din TMDB down hole? | Cache theke shesh shompurno movie build firiye ana hoy |
| curate.yml keno `gh workflow run deploy.yml` chalay? | `GITHUB_TOKEN` diye kora push onno workflow trigger kore na |
