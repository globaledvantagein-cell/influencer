# AGENTS.md — start here

Every chat does **one job**. Find your job below, read only those files, in that order.
Lost? `docs/CODEBASE_MAP.md` maps every folder and file. Adding code? Follow `docs/NAMING_CONVENTIONS.md`.
**The flow (who does what, the clock): `docs/OPERATIONS.md` — read it first, never break it.** `CLAUDE.md` is loaded automatically.

Repo: `https://github.com/globaledvantagein-cell/influencer` (write here only; the website repo is read-only).
Dates and weekdays are always **Europe/Berlin**.

---

## Job: dispatcher (one long-lived chat — "EJG · Dispatcher")

You receive two kinds of messages and do nothing creative:

1. **`DISPATCH <job>`** from a scheduled task. `<job>` is one of: `video-short`, `video-long`, `weekly-review`,
   `video-check`.
   (Instagram/Facebook jobs don't come here: they go straight to the permanent **EJG · Social** chat.)
2. **`approve <id>`** or **`change <id>: …`** from the owner.

For each message:
- Work out today's date and weekday (Berlin). **Video jobs are for TOMORROW** (they run the evening before and the
  video goes public at 10:00 IST next morning): use tomorrow's date, weekday and slot from `config/calendar.json` in the
  prompt, guard and title. Post jobs (Social) are for today.
- **Launch day:** if `state/overrides.json` → `days` has the video's date (tomorrow for video jobs), the slot is `launch` instead: put
  `OVERRIDE: state/overrides.json <date>` in the job prompt (title `EJG · video-short · <date> launch`).
- **Guard:** for `video-*`, if `state/videos.json` (fetch `main` first) already has a video for today's slot, reply
  "skipped: already made" and stop.
- Start **one fresh session** with `create_session`: `source_url` = the repo above, a title like
  `EJG · video-short · 2026-12-01 jobs-week`, and as `prompt` the matching template from "Job prompts" below with
  the blanks filled in. Never send a job to an existing chat.
- Reply with one line: job, session id, title. Keep the last 30 lines of that log in `state/sessions.md` (commit
  once a day at most).
- **`video-check` (22:40 daily, safety net):** if TOMORROW's video is already `scheduled`/`live` in `state/videos.json`,
  reply "ok" and stop. Otherwise a chat died (usage limit, crash): if `videos/<id>/` for tomorrow is on `main`, start a
  fresh session with the video prompt plus "package exists: do Job: video from step 4 for <id>"; if not, start the
  normal video job again. Never two sessions for the same id at once (check the log; a session that ended without
  a result counts as dead).
- `approve <id>` → start a fresh `publish` session. `change <id>: …` → start a fresh `video-fix` session with the
  owner's words in the prompt.

## Job prompts (the dispatcher copies these into the new session's first message)

```
JOB video — <date> (<weekday>), slot <slot-id>, series "<series>", format <short | long+teaser>.
Repo: globaledvantagein-cell/influencer. Read AGENTS.md → "Job: video" and do only that job.
```
```
JOB publish — video <id>. The owner approved it. Read AGENTS.md → "Job: publish" and do only that job.
```
```
JOB video-fix — video <id>. Owner's note: "<text>". Read AGENTS.md → "Job: video fix" and do only that job.
```
```
JOB weekly-review — week ending <date>. Read AGENTS.md → "Job: weekly review".
```

---

## Job: video (daily Short, or Sunday long video + teaser)

Read, in order:
1. `CONTENT_CALENDAR.md` — today's slot, audience, search phrases
2. `state/learnings.md` — top 20 lines only
3. `state/data/latest.json` — our site's numbers (if older than 48 h: no "this week" numbers, use the topic bank)
4. `state/videos.json` and `state/topics.json` — avoid repeats (8 weeks)
5. `SCRIPT_STYLE.md`
6. `videos/README.md` — the package contract
7. `render/remotion/KIT.md` — scene types and fields for `cues.json`
8. `config/channel.json`, `config/upload_defaults.md` (tags: use 450–500 characters, from `state/data/tags.json` → your slot)

Do:
0. **Launch day first:** if `state/overrides.json` has today's date, that entry replaces the slot: slot `launch`,
   topic, angle, facts and sources come from it (facts: only those listed there or on the live page). Id
   `eg<NNN>-launch-<slug>`. Respect its `do_not` list.
**Sunday (test from 27 Dec, owner yes 2026-12-23): the teaser is the MAIN Sunday video.** Write `videos/<id>/teaser/` as a complete, stand-alone Short (25-45 s): the week's single strongest point with its own hook, proof and payoff, never "watch the full video". It gets the best title and the full 450-500 character tag set, and ends with the tracked site link like every Short. The long video is the explainer for people who want more: same day, same 10:00 IST. Metric: Sunday total views vs W49 (292); Research keeps or rolls back.
**Sunday product video: new businesses first (owner, 2026-12-23).** Read `state/data/latest.json` → `services_new_week` (everything that went live on the site in the last 7 days, with its public listing fields).
   - **One or more new businesses:** the video is about them; tell everything their listing says: what they do, who it's for (`audiences`), where (`cities`, `work_mode`, `base_city`), `languages`, `highlights`, `offer`/`perk`, `price` only if present (they chose to show it), `regulatory` (chamber membership) as plain fact. Show their **logo**: download `logo_url` (and `banner_url` if useful) into `render/remotion/public/services/<slug>.webp` and use it in an `image` scene; note it in `assets_sources.md` as "logo from <name>'s listing on englishjobsgermany.com". End with their listing link (`url`, tracked). Only facts from the listing: no ratings, no "best", no promises, nothing about what they charge beyond `price`. Several new ones: one scene each (max 4), the Short leads with the most useful one.
   - **No new business this week:** make the "list your service with us" video for businesses that help internationals (relocation, lawyers, tax, insurance, coaches, language schools): who we reach, what a listing shows, how to apply at englishjobsgermany.com/for-businesses. Facts only from that live page; no prices, no audience numbers we can't source, no promises of leads.
   - Never show or say contact names, emails or phone numbers (they are not in the snapshot on purpose).
1. Pick the topic (news first on Wednesday). Facts: 2 sources each, 1 official for visa/tax/legal (`CLAUDE.md`).
2. Write `videos/<id>/` (script, factsheet, cues, metadata incl. `localizations.hi`, assets_sources).
   If a scene needs a visual the kit doesn't have, build it first (`KIT.md` → "Adding a new element"), commit, reuse.
   **Motion pass (owner, 24 Dec — every video):** pick names from `render/remotion/kit_names.json` (meanings:
   `KIT.md` → "VFX", "Effect packs", "Seamless transitions"; read only those sections, e.g. with `grep -A`).
   - The hook gets a `vfx`; Shorts need ≥ 2 scenes with `vfx`, long videos ≥ 4. Choose by meaning: `coins` /
     `growArrow` on money, `confetti` / `fireworks` on good news, `rain` / `snow` / `frost` on weather or winter,
     `comicBurst` / `shockwave` when a rule lands, `questionMarks` on a question, `trainView` / `skyline` / city
     scenery on moving and living. Particles fall behind words: keep them off text-heavy scenes.
   - ≥ 2 scenes (long: ≥ 4) get a seamless `transition_in` (not lift/push/slide/zoom/wipe/flap), chosen by meaning
     (`stampSlam` for a rule, `calendarFlip` for a date, `tramPass` / `movingVan` for moving, `coinRoll` for money).
   - **Variety:** look at the last 3 videos' `cues.json`; don't reuse an effect or transition they used, unless
     nothing else fits the meaning (eg022–eg031 overused `questionMarks` and `stampSlam`).
   - Every `icon` uses the most specific object (127 of them: `tram`, `anmeldung`, `calculator`, `healthcard`,
     `nurse`, `engineer`, `berlin` …), not the generic `euro` / `doc` / `chat` when a better one fits.
3. `python meta/check_package.py videos/<id>` until PASS (it fails a package without the motion pass). Commit + push to `main` → `voice.yml` starts.
   **GitHub Actions makes only the audio** (voice, word check, music mix) → branch `voice/<id>` (≈ 5–8 min).
4. **You build the video yourself, in this chat.** While the voice runs, design the scenes: if the script needs a
   visual the kit doesn't have, build the new component in `render/remotion/src/kit/` (+ `KIT.md`), commit it so
   every later chat can reuse it. Then, once `voice/<id>` exists:
   `python render/pipeline/builder.py <id> --no-push` → renders here on the real voice timings + QA.
5. Look only at `build/<id>/contact.jpg` + `report.json`. Fix cues/kit and re-run step 4 (no new voice needed unless
   `script.md` changed) until QA passes and it looks right (max 3 tries, then report). Then
   `python render/pipeline/builder.py <id>` pushes `handoff/<id>`. Never render in Actions (`produce.yml` is retired).
6. Upload: `gh api -X POST repos/globaledvantagein-cell/influencer/actions/workflows/publish.yml/dispatches
   -f ref=main -f 'inputs[id]=<id>' -f 'inputs[action]=yt-upload'` and wait for it (if `gh` fails: push a new `requests/<id>-yt-upload.json`, see `requests/README.md`). **No approval step**
   (`approval_required` is false): it is scheduled to go public at the slot time: **10:00 IST next morning** (What It Pays: 18:40 IST until 7 Jan, a test) (05:30 Berlin in winter), Shorts and the
   Sunday long video alike.
   Don't set `publish_at` yourself unless it's a special case — `publish.py` uses the India-time slot.
   **Advance builds and backlogs ARE that special case:** set `publish_at` to the intended date's slot time, or
   `publish.py` schedules it for the next slot counted from now.
7. `state/videos.json` now has it as `scheduled` (the workflow commits it). The social-short job at 17:10 marks it
   live and posts the question comment.
8. Final reply (one message, for the log): title, YouTube link, publish time, contact sheet. Then stop.

## Job: publish (only if the owner asks to publish something by hand)

`publish.yml` with `action=yt-make-public` (or, before 10:00 IST, schedule it for 10:00 IST — `youtube/publish.py`
handles `publish_at`), then `action=yt-after-live` once public. Update `state/videos.json` (`live`). The social
cross-post happens in the `social-short` job at 17:10; if it's already past 17:10, do the social-short steps now.

## Job: video fix

Read: `render/remotion/KIT.md`, the QA report and `contact.jpg` on `handoff/<id>`, the video's `cues.json`, the
owner's note. Fix cues/script/kit, then `python render/pipeline/builder.py <id>` (wait for `voice.yml` first only if `script.md`
changed), then continue from "Job: video" step 5.

## EJG · Social (permanent chat) — runs the next three jobs

Scheduled tasks send `DISPATCH ig-post` (11:40), `DISPATCH social-short` (17:10) and `DISPATCH social-safety-net`
(21:10) straight into this chat. **Never ask the owner before posting.** Always `git pull` first — the repo is the
memory, not the chat. Guard: never post the same thing twice (`state/instagram_posts.json`; the code also skips).

**How to post (main route = Meta Graph API in GitHub Actions, like YouTube — no chat tool, no prompt):**
start `publish.yml` with `gh workflow run publish.yml -f id=<id> -f action=<action>`, or if `gh` fails push a new
`requests/<id>-<action>-<n>.json` = `{"id": "<id>", "action": "<action>"}`. Actions:
- `social-post` + post id (`ig<date>-<type>`): the slides from `handoff/<id>` → Instagram (single/carousel) + Facebook.
- `social-short` + video id: the Short from `handoff/<id>` → Instagram Reel + Facebook video.
The workflow logs each post (with links) in `state/instagram_posts.json`. Read the log after the run to report.
**No vidIQ, ever** (owner, 5 Dec): if the workflow fails, read the run log, fix `social/graph_publish.py` or report it.

## Job: ig-post (daily image post — Instagram + Facebook)

Read: `INSTAGRAM_POSTS.md`, `posts/README.md`, `render/remotion/KIT.md` → "Instagram posts",
`state/instagram_posts.json` (last 20), `state/data/latest.json`, `config/calendar.json` → `instagram_image_posts`.
**Launch day first:** if `state/overrides.json` has today's date, today's image post is about that launch instead
(its `image_post` type, facts and `do_not` list), whatever the calendar says.
Do: `posts/<id>/` (spec, caption, factsheet) → `python meta/check_post.py posts/<id>` PASS → push → wait for
`post.yml` → check `contact.jpg` → **make the slide Reel here in the chat** (Actions only makes audio): fetch
`handoff/<id>` into `build/<id>`, `python social/slide_reel.py <id> build/<id>`, commit `reel.mp4` onto
`handoff/<id>` and push → `publish.yml` `social-post <id>` (it goes out right away, ~11:45–11:55; it posts the Reel when
`reel.mp4` is on the branch, else the carousel).
**No approval step**; the checks are the gate. Final reply: what went out + links. Instagram never gets its own videos.

## Job: social-short (17:10 — the day's Short on Instagram + Facebook)

First, if today's Short (on Sundays: the long video AND its teaser) is `scheduled` in `state/videos.json` and
YouTube shows it public, run `publish.yml` with `action=yt-after-live` for each (marks it live, posts the question
comment; the owner pins it in Studio). Then, if today's Short is `live` and not
yet in `state/instagram_posts.json` for both platforms: `publish.yml` `social-short <video-id>`. Otherwise reply
"nothing to post" and stop. The Sunday long video is never cross-posted; its teaser (`<id>-teaser`) is.

## Job: social-safety-net (21:10)

Any Short that is public on YouTube but missing on Instagram or Facebook (compare `state/videos.json` with
`state/instagram_posts.json`), and any rendered post (`handoff/ig…`) not posted: run `social-short` / `social-post`
for it now. The code skips whatever is already posted.

## EJG · Research (permanent chat) — the weekly improver

Scheduled task sends `DISPATCH weekly-research` (Sunday 19:40) straight into this chat. `git pull` first. It does the
"weekly review" job below, then **applies its own proposals** when they are low-risk: title formulas and hook styles
(`config/upload_defaults.md`, `SCRIPT_STYLE.md`), topics (`state/topics.json`), tag seeds (`config/tag_seeds.json`),
watched accounts (`config/competitors.json`), one publish-time test, caption style (`INSTAGRAM_POSTS.md`), and new
kit elements a winning format needs. Each change: one line in `state/learnings.md` with the hypothesis and the metric,
and next week it checks whether the metric moved (keep or roll back). Anything touching the locked niche, the series
list, the brand, money or the hard rules is NOT applied: it goes to Mind as a proposal (send_message to the Mind
session in `state/sessions.md`). Final reply: what changed, what was proposed.

## Job: weekly review (the analysis the Research chat runs every Sunday)

Read: `state/research/latest.json` (made at 17:20 by `research.yml`: our own numbers + what wins for others),
`state/analytics/` (last 2), `state/videos.json`, `state/instagram_posts.json`, `state/learnings.md` (top 20),
`CONTENT_CALENDAR.md`, `SCRIPT_STYLE.md`, `config/upload_defaults.md`. If `latest.json` is older than 2 days, push a new
`requests/research-<n>.json` (`{}`) and wait for it. No vidIQ needed.

Write `state/analytics/<year>-W<week>.md`:
1. **Us** — per series and platform: views, average % viewed, subs gained, reach, saves, shares; best and worst
   post with the likely reason.
2. **What wins for others** — from `winners`: the 5 biggest Shorts by views/day and the 5 biggest outliers in our
   niche. For each: the hook (first words of the title), the topic, the length, the publish hour (convert to IST and
   Berlin), and the format. Then the patterns that repeat across them (topic, title formula, length, hour, format).
   Instagram: what the watched accounts' top posts have in common (type, topic, first caption line).
3. **Gap** — what they do that we don't, ranked by how often it shows up in the winners.
4. **3 proposals**, each one concrete change + hypothesis + metric, e.g. a new title formula, a hook style, a topic
   for the bank, a length, a publish time to test, a format. Never copy their videos, titles or scripts: learn the
   pattern, write our own.
Also: add 2–5 strong niche accounts you found to `config/competitors.json` (Instagram usernames of public
business/creator accounts, YouTube channel ids), drop dead ones. Add 3–5 lines to the top of `state/learnings.md`.
Commit. Final reply: the 3 proposals. Mind (20:40) applies them.
