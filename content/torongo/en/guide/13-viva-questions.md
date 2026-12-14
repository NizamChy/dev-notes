---
title: "Viva questions"
summary: "16 likely questions and the core of each answer. Practise them with the flashcards."
---

| Question | Core of the answer |
| --- | --- |
| Where does the channel data come from? | The open iptv-org database (JSON API), plus official YouTube live channels from `youtube.json` |
| Why https only? | The site is https; an `http:` stream is mixed content and the browser blocks it |
| Why drop streams with `user_agent` / `referrer`? | A web page can't set those headers, so the stream would never play |
| Why check CORS in the build? | hls.js fetches playlists with XHR; without `Access-Control-Allow-Origin` the browser refuses them |
| What does `geo` mean? | 403/451 on a stream labelled Geo-blocked: kept, ranked lower, tagged "Region locked" |
| Why a worker pool instead of `Promise.all(map)`? | Caps open connections at 48 instead of thousands at once |
| Why tuples instead of objects? | Keys aren't repeated per channel → much smaller JSON; `decode()` rebuilds objects |
| What do the flags 1, 2, 4, 8 mean? | Geo-blocked, not 24/7, plays from YouTube, has a TV guide |
| How is the full list loaded? | Only when needed: IntersectionObserver near "Every channel", search focus, or typing a number |
| Why embed YouTube by channel id? | A live stream gets a new video id after each restart; `live_stream?channel=` always follows it |
| How does the player avoid a race when zapping? | Each `play()` takes a token; after every await it quits if a newer token exists |
| Why load hls.js with `import()`? | It is only needed when a non-native HLS stream plays; the first load stays small |
| How does the page find a channel's guide file? | `shardOf(id)`: the same string hash as the build, `% 64`; no index file |
| Why does the popularity score come from Wikidata? | No view counts exist; the number of Wikipedia languages covering a channel is a free proxy |
| What happens if TMDB is down on build day? | The last complete movie build is restored from the cache |
| Why does curate.yml run `gh workflow run deploy.yml`? | Pushes made with `GITHUB_TOKEN` don't trigger other workflows |
