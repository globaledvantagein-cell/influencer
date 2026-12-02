# OPERATIONS.md — who does what, when (the chat system)

The weekly content, the chats that make it, and how the system improves itself every week.
Rules for each job stay in `AGENTS.md`; this file is the org chart and the clock.

## The chats

Three permanent chats: **Mind** (the brain, the owner talks to it), **EJG · Dispatcher** (videos) and
**EJG · Social** (Instagram + Facebook images and cross-posts). Video and analyst work runs in fresh chats.

```
                         ┌──────────────────────────────┐
                         │  BRAIN (controller chat)     │  ← the owner talks to this one
                         │  owns rules, kit, schedule   │
                         │  reviews the weekly report   │
                         └──────────────┬───────────────┘
                                        │ sets up / changes scheduled tasks, rules, kit
                                        ▼
  scheduled tasks ──────────►  ┌──────────────────────────────┐
  (cron, Berlin time,          │  DISPATCHER (long-lived)      │  starts a FRESH chat per job,
   weekday lives here)         │  no creative work             │  with the whole job in message 1
                               └──┬───────────┬───────────┬────┘
                                  │           │           │
                    ┌─────────────▼──┐  ┌─────▼────────┐  ┌▼──────────────────┐
                    │ VIDEO chat      │  │ INSTAGRAM    │  │ ANALYST chat       │
                    │ (fresh, 1/day)  │  │ chat (fresh, │  │ (fresh, Sun 19:40) │
                    │ research →      │  │ 1 per post)  │  │ YouTube + IG data  │
                    │ script → push → │  │ slides →     │  │ → report + 3       │
                    │ produce.yml →   │  │ caption →    │  │ proposals          │
                    │ QA → upload     │  │ publish      │  └────────┬───────────┘
                    └───────┬────────┘  └──────────────┘           │
                            │                                      ▼
                  GitHub Actions (free): voice, render, QA,   BRAIN applies what's
                  upload, DB snapshot, cleanup                 approved → repo
```

| Chat | Lives | Started by | Job | Reads |
|---|---|---|---|---|
| **Brain** | long-lived | the owner | Owns the system: rules, kit, calendar, scheduled tasks. Reads the weekly report, applies approved changes, builds new kit elements when a format needs one. Talks to the owner. | everything, as needed |
| **Dispatcher** | long-lived | owner/brain once | Receives `DISPATCH:` messages from scheduled tasks and starts a fresh chat with the repo attached and the full job text. Guards against doubles. Nothing creative. | `state/sessions.md`, `config/calendar.json` |
| **Video** | fresh per video | dispatcher | Topic → 2-source facts → script → package check → push → `voice.yml` makes the audio → the chat builds + renders the video (`builder.py`) → QA → upload scheduled public at the slot → comment → state | `AGENTS.md` → "Job: script" |
| **EJG · Social** (Instagram + Facebook) | **permanent** | owner/brain once; its own timers fire into it | Image post: slides from the post kit → caption → publish via vidIQ to Instagram **and** the Facebook Page. Short: Instagram Reel + Facebook video. Logs everything. | `AGENTS.md` → "Job: Instagram" |
| **Analyst** | fresh, weekly | dispatcher (Sun 19:40) | Pulls YouTube Analytics + Instagram insights, compares series, hooks, lengths, times; writes `state/analytics/<week>.md` and **3 proposals**, one test each | `AGENTS.md` → "Job: weekly review" |

Why fresh chats: chats forget and get cleared; a fresh chat with the whole job in message 1 never depends on memory,
and chats refuse orders sent as messages from other chats. Hand-offs = git branches + one short message, with a
backup check of the branch.

## The week (Europe/Berlin)

### YouTube

| Day | Series | Format | Publish | Made by (start) |
|---|---|---|---|---|
| Mon | Jobs of the Week | Short 30–45 s | 10:00 IST | Video chat 18:40 the evening before |
| Tue | Career Tuesday | Short | 10:00 IST | Video chat 18:40 the evening before |
| Wed | Visa & News | Short | 10:00 IST | Video chat 18:40 the evening before |
| Thu | What It Pays | Short | 10:00 IST | Video chat 18:40 the evening before |
| Fri | Study & First Job | Short | 10:00 IST | Video chat 18:40 the evening before |
| Sat | Life & Work in Germany | Short | 10:00 IST | Video chat 18:40 the evening before |
| Sun | This Week on English Jobs Germany | Long 2–4 min + teaser Short | 10:00 IST long + teaser | Video chat Sat 16:10 |

### Instagram + Facebook Page (every day: 1 image post + 1 Short — the same on both)

| Day | Image post 12:20 on Instagram + Facebook (made 09:40) | Short 18:40: Instagram Reel + Facebook video |
|---|---|---|
| Mon | **Carousel — Jobs of the Week**: cover (split-flap city), 4–6 job cards from our DB with visa/relocation badges, CTA | Jobs of the Week Short |
| Tue | **Carousel — Career checklist**: one tip, 4–6 steps (e.g. German CV in 5 steps), save-worthy | Career Tuesday Short |
| Wed | **Carousel — News explained**: what changed, who it affects, what to do, official link | Visa & News Short |
| Thu | **Single — Salary card**: role, official salary range bar with the Blue Card line, open jobs on our site | What It Pays Short |
| Fri | **Carousel — Student & entry-level**: jobs on our site this week + one study rule | Study & First Job Short |
| Sat | **Carousel — Myth vs fact**: 3 myths about working in Germany, flipped to facts | Life & Work Short |
| Sun | **Single — Week in numbers**: new jobs, top cities, new services on the site | Sunday teaser Short |

Event: a newly onboarded service gets a "New on englishjobsgermany.com" single image the same day (as an extra post).

### Production clock (scheduled tasks → dispatcher)

| Time | Days | Job |
|---|---|---|
| 05:10 | daily | `data.yml` DB snapshot (GitHub Actions, no chat) |
| 07:10 | Sun | Video chat: long video + teaser |
| 08:40 | Mon–Sat | Video chat: today's Short |
| 09:40 | daily | **EJG · Social**: today's image post (Instagram + Facebook) |
| 17:10 | daily | **EJG · Social**: today's Short as Reel + Facebook video (if public) |
| 21:10 | daily | **EJG · Social**: safety net — any public Short missing on Instagram/Facebook |
| 19:40 | Sun | Analyst chat: weekly report + 3 proposals |
| 20:40 | Sun | Brain: review the report, apply approved changes |

Times avoid :00 and :30 (busy minutes for schedulers). The weekday is always in the cron, never in the job text.

## A video's life

```
08:40 timer → dispatcher → NEW video chat
  GUARD: today's slot already in state/videos.json? → stop
  topic (calendar + topics.json + news) → 2-source factsheet → script → cues → metadata (+ Hindi)
  meta/check_package.py = PASS → push videos/<id>/ to main
  voice.yml (GitHub Actions, AUDIO ONLY): Chatterbox voice → word check → music mix → voice/<id>
  video chat builds the video itself: new kit components if needed → builder.py (Remotion render on the real
  voice) → poster → captions → QA → handoff/<id> (video.mp4, thumbnail, cover, captions, report, contact.jpg)
  video chat: contact sheet + report → publish.yml yt-upload (scheduled public at the slot time, no approval)
  → live → question comment → state/videos.json = live → EJG · Social posts it to Instagram + Facebook at 17:10
```

YouTube Premieres can't be created through the API; scheduled publishing (`publishAt`) is the automated
equivalent and is what we use.

## A post's life (Instagram)

```
09:40 timer → dispatcher → NEW Instagram chat
  GUARD: today's post already in state/instagram_posts.json? → stop
  content: DB snapshot (Mon, Thu, Fri, Sun) or 2-source facts (Tue, Wed, Sat)
  → posts/<post-id>/ (spec.json, caption.md, factsheet.md) → meta/check_post.py PASS → push
  → post.yml (GitHub Actions): Remotion post kit renders 1080×1350 JPEG slides → handoff/<post-id>
  → contact sheet check → slides to vidIQ by their public raw.githubusercontent.com URLs
  → vidIQ: upload slides → draft → publish → log permalink
```

## How the system improves every week

1. **Analyst chat (Sun 19:40)** pulls: YouTube views, average % viewed, swipe-away signal, subscribers per video,
   traffic sources; Instagram reach, saves, shares, profile visits, follows per post.
2. It ranks by series, hook type, length and publish time, and writes `state/analytics/<year>-W<week>.md`.
3. It writes **3 proposals**, each one change with a hypothesis and a metric
   ("Shorts at 13:40 instead of 16:40 on Tue and Thu: expect +10 % views in 48 h").
4. **Brain (Sun 20:40)** applies low-risk proposals itself (topic order, hook styles, posting times within the
   window, captions); anything touching the locked niche, the calendar's series or the brand goes to the owner.
5. Every lesson becomes one line in `state/learnings.md`, which every fresh chat reads.

## Approval

Off (owner's decision, 2026-11-29): videos and posts publish automatically on schedule. The gates are the checks in
code (`check_package.py`, `check_post.py`, video QA). The owner can still write `change <id>: …` to the dispatcher
or Social chat, or switch `approval_required` back on in `config/channel.json`.
