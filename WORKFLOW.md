# WORKFLOW.md — the pipeline, step by step

```
05:10  data.yml (GitHub Actions) ── reads MongoDB (read-only) ──► state/data/latest.json  (committed to main)
         │
07:40  Timer (scheduled task) ──► Dispatcher chat ──► fresh SCRIPT chat
                                                        │
                                                        ├─ 1. pick topic for today's slot (CONTENT_CALENDAR.md)
                                                        ├─ 2. research + 2-source fact-check
                                                        ├─ 3. write package, check_package.py = PASS
                                                        ├─ 4. push to main ──► produce.yml (GitHub Actions)
                                                        │        voice → word check → render → mix → QA
                                                        │        └─► handoff/<id> branch + report.json
                                                        ├─ 5. wait for produce.yml, verify checksums
                                                        ├─ 6. publish.yml: upload to YouTube (PRIVATE while approval phase)
                                                        │        └─ message owner: "approve <id>?"
                                                        └─ 7. after approval: public → question comment →
                                                               Instagram Reel → state/videos.json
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

## 4. Produce (GitHub Actions)

A push that adds `videos/*/script.md` starts `produce.yml`:

1. **Voice:** `audio/narrate.py` — Chatterbox (MIT) with `audio/voices/ref.wav`, speed from `config/channel.json`.
2. **Skipped-word guard:** `meta/align_words.py` (faster-whisper). Under 85 % match → retry once → Kokoro fallback.
3. **Render:** `render/pipeline/render_video.py` → Remotion kit (`render/remotion/`) from `cues.json` + word timings.
4. **Mix:** `audio/mix.py` — voice + original music bed (`audio/music.py`), −14 LUFS.
5. **QA:** `render/pipeline/check_video.py` — margins, overlaps, contrast, numbers vs factsheet, loudness, length.
6. Push `handoff/<id>`: `video.mp4`, `cover.jpg`, `thumbnail.jpg`, `captions.srt`, `report.json`, `SHA256SUMS`.

## 5. Wait and verify

`gh run watch` on the produce run. On failure: start a fresh **video fix** chat (`AGENTS.md`) with the report.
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
2. Shorts only: the Instagram job posts the same video as a Reel through the **vidIQ connector**
   (`INSTAGRAM_POSTS.md` → "How we post"; fallback: `publish.yml` `action=ig-reel`). The long Sunday video is never a Reel; its teaser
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
