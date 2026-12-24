# WORKFLOW.md — the pipeline, step by step

```
05:10  data.yml (GitHub Actions) ── reads MongoDB (read-only) ──► state/data/latest.json  (committed to main)
         │
07:40  Timer (scheduled task) ──► Dispatcher chat ──► fresh SCRIPT chat
                                                        │
                                                        ├─ 1. pick topic for today's slot (CONTENT_CALENDAR.md)
                                                        ├─ 2. research + 2-source fact-check
                                                        ├─ 3. write package, check_package.py = PASS
                                                        ├─ 4. push to main ──► voice.yml (GitHub Actions: AUDIO ONLY)
                                                        │        voice → word check → music mix → voice/<id> branch
                                                        ├─ 5. the chat BUILDS THE VIDEO itself: new kit components if
                                                        │        needed → builder.py renders on the real voice → QA
                                                        │        └─► handoff/<id> branch + report.json
                                                        ├─ 6. publish.yml: upload, scheduled public at the slot time
                                                        └─ 7. live → question comment → Instagram + Facebook
                                                               (EJG · Social) → state/videos.json
```

Every job starts in a **new chat** with the whole job in its first message. Nothing depends on chat memory.

## 0. Data (GitHub Actions, daily)

`data.yml` runs `data/fetch.py` with the `MONGODB_URI` Actions secret. It writes only whitelisted public fields
(`config/mongo_map.json`) to `state/data/<date>.json` and `state/data/latest.json`, then commits them.
`latest.json` holds: new jobs in the last 7 days, counts by city / category, new services since last run.

## 1. Topic

- Read today's slot from `config/calendar.json` (Berlin time).
- `jobs-week` and `product` come from `state/data/latest.json`. The other slots: search news from the last 7 days
  (for `news`: last 72 hours) within the locked niche.
- Check `state/videos.json`: no topic repeats within 8 weeks.

## 2. Fact-check

Write every fact into `factsheet.md` with 2 sources (see `CLAUDE.md` § 2). Drop anything that has only one.

## 3. Package

`videos/<id>/` — see `videos/README.md`. Id format: `eg<NNN>-<slot>-<slug>`, e.g. `eg014-living-anmeldung`.
Run `python meta/check_package.py videos/<id>` and fix until it prints `PASS`.

## 4. Voice (GitHub Actions) + build (the chat)

A push that adds `videos/*/script.md` starts `voice.yml` — **audio only**:

1. **Voice:** `audio/narrate.py` — Chatterbox (MIT) with `audio/voices/ref.wav`, speed from `config/channel.json`.
2. **Skipped-word guard:** `meta/align_words.py` (faster-whisper). Under 85 % match → retry once → Kokoro fallback.
3. **Mix:** `audio/mix.py` — voice + original music bed (`audio/music.py`), −14 LUFS.
4. Push `voice/<id>`: `voice.wav`, `words.json`, `mix.wav`, `voice_report.json`.

Then the video chat builds the video **itself** (so the look keeps improving and new components get added):
`python render/pipeline/builder.py <id>` → Remotion render from `cues.json` + word timings → poster → captions →
QA (`check_video.py`: margins, overlaps, contrast, numbers vs factsheet, loudness, length) → push `handoff/<id>`:
`video.mp4`, `cover.jpg`, `thumbnail_a/b.jpg`, `captions.srt`, `report.json`, `contact.jpg`, `SHA256SUMS`.
Backup only: `produce.yml` (manual) does everything in Actions.

## 5. Wait and verify

Wait for `voice/<id>` (`gh run watch` on the voice run, or poll `git ls-remote origin voice/<id>`). On a render
or QA failure: fix cues/kit and re-run `builder.py` (max 3 tries), then report.
On success: fetch `handoff/<id>`, run `sha256sum -c SHA256SUMS`, look only at `contact.jpg` and `report.json`.
The script chat does not re-review the video frame by frame.

## 6. Upload and approval

All uploads run in **`publish.yml`** (GitHub Actions), because that's where the YouTube and Instagram keys live.
Chats only start it and read the result:

```
gh workflow run publish.yml -f id=<id> -f action=yt-upload
gh run watch $(gh run list -w publish.yml -L1 --json databaseId -q '.[0].databaseId') --exit-status
```

- `approval_required: true` → uploads **private** with thumbnail + captions. Then the script chat sends the owner
  **one** message: title + YouTube Studio link + `contact.jpg`. Stop.
- The owner replies `approve <id>` (or `change <id>: ...`) to the dispatcher, which starts a fresh **publish** chat:
  `action=yt-make-public`.
- `approval_required: false` → `yt-upload` schedules it for the slot time (`config/channel.json`).

## 7. After public

1. `action=yt-after-live` → checks it's public, posts the question comment, sets `status: live` in `state/videos.json`.
   The API can't pin comments: the owner pins it in YouTube Studio (one tap), or leaves it unpinned.
2. Shorts only: EJG · Social posts the same video as an Instagram Reel + Facebook video at 17:10 through
   `publish.yml` `social-short` (Meta Graph API, our own keys in GitHub secrets; no vidIQ, ever). The long Sunday video is never a Reel; its teaser
   (`<id>-teaser`) is.
3. `cleanup.yml` deletes the hand-off branch once the video is live.

## Script job prompt (the dispatcher pastes this, filled in)

```
Job: script. Repo: globaledvantagein-cell/influencer (attached).
Today: <YYYY-MM-DD> (<weekday>), slot <slot-id>, format <short|long+teaser>.
Follow AGENTS.md "Job: script" and WORKFLOW.md steps 1–7. One job only. CLAUDE.md rules are hard rules.
```

## Branches

- `main` — code, rules, records. The only working branch.
- `handoff/<id>` — temporary produce output. Deleted by `cleanup.yml` once the video is `live`.
