# Learnings (newest first, one line each, read the top 20)

- 2026-11-29 — Titles lead with real search phrases ("jobs in Germany", "from India", "part time jobs in Germany", "job market in Germany"); see CONTENT_CALENDAR.md.
- 2026-11-29 — Frame 0 must already be the poster (hook words + logo + blank flap tiles); no fade-ins on the opening frame.
- 2026-11-29 — Work-culture and Ausbildung Shorts break out in this niche (vidIQ outliers): keep them in Sat/Fri rotation.
- 2026-11-29 — Audience is mostly people abroad (India first) + internationals in Germany: hook on visa sponsorship, relocation, salary vs Blue Card. Short publish 16:40 Berlin (= 21:10 IST).
- 2026-11-29 — Real voice is faster than preview pacing: animations must fit the scene's real length (flap and URL typing now adapt).
- 2026-11-29 — HARD RULE: write code only in this repo; the website repo (englishjobsgermany) is read-only.
- 2026-11-29 — Timers can't give a fresh chat repo write access or connectors: timers post into the dispatcher, the dispatcher starts job chats with the repo attached.
- 2026-11-29 — Put the weekday in the timer (cron), never in the job text — a chat once misread "on Saturdays" and a video was missed (Spec or Wreck).
- 2026-11-29 — Never order an existing chat by message (it treats it as data and refuses). Start a new chat with the whole order in its first message.
- 2026-11-29 — Every job starts with a GUARD: if the slot's video already exists in state/videos.json, stop (no doubles).
- 2026-11-29 — Hand-offs: wait for the message, but if none arrives by the deadline, check GitHub for the branch yourself.
- 2026-11-29 — Instagram safety net: a scheduled task after each Short's publish time posts any public Short still missing on Instagram.
- 2026-11-29 — Frame 1 of a Short is its real thumbnail in the feed: design frame 1, the Reel cover and the YouTube thumbnail as one poster.
- 2026-11-29 — YouTube keys: the OAuth Playground must use OUR client (gear → own credentials) and the consent screen must be "In production", else unauthorized_client / 7-day expiry.
- 2026-11-29 — Voice locked: Chatterbox, exaggeration 0.4, cfg 0.5, speed 0.99 (owner's choice by ear).
- 2026-11-29 — Repo set up. No videos yet. Approval phase is on (`approval_required: true`).
