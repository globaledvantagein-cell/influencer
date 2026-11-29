# Spec or Wreck: how the automated pipeline works

**Spec or Wreck** is a faceless tech channel on YouTube and Instagram. Each video looks at one new gadget and gives it a
verdict: a **spec** (worth it) or a **wreck** (not worth it).

AI chats do everything. Nobody edits by hand. All the rules, code and records live in one GitHub repo, so any new chat
can pick up the work without remembering earlier chats.

---

## The big picture

```
Timer (scheduled task)
   │
   ▼
Dispatcher chat ──► starts a fresh SCRIPT chat for the job
                        │
                        ├─ 1. research + fact-check
                        ├─ 2. write script + title/tags/description
                        ├─ 3. push to GitHub ──► GitHub Actions makes the VOICE
                        ├─ 4. starts a fresh VIDEO-BUILDER chat ──► builds the video
                        │                                             │
                        │◄──────────── "video ready" ─────────────────┘
                        ├─ 5. upload to YouTube (scheduled or public)
                        ├─ 6. pinned question comment
                        └─ 7. tells the INSTAGRAM chat ──► posts it as a Reel
```

Every job starts in a **new chat**, and the full job is written into that chat's first message. Nothing depends on an
old chat remembering anything, so clearing or deleting chats never breaks the pipeline.

---

## 1. Trigger: the dispatcher

- Scheduled timers fire at fixed times.
- Each timer posts a job ("make a Short", "make the long video") into one **dispatcher** chat.
- The dispatcher has one task: start a fresh script chat with the repo attached and the full job text. It does no
  creative work.

## 2. Script chat: research and writing

1. **Pick a topic.** It looks for the hottest physical-tech news of the last few hours, mainly from big international
   brands (GPUs, Apple, AI hardware, record-breaking gadgets, surprise prices). Official high-resolution product images
   must exist before a topic is picked.
2. **Fact-check.** Every fact, price and number needs **2 sources**. Anything uncertain is left out, and nothing is made
   up.
3. **Score the verdict.** A fixed 100-point rubric (`VERDICT.md`):
   - price vs 3 rivals (25)
   - does the headline claim hold up (20)
   - is it new or best in class (15)
   - does it last, can it be repaired (15)
   - the catch (15)
   - can you actually buy it (10)

   **55 or more = SPEC, under 55 = WRECK.** Sensitive topics get no verdict.
4. **Write the script.** The style rules (`SCRIPT_STYLE.md`) are based on research into what keeps viewers listening:
   - talk to "you", with contractions and short sentences of 5–12 words
   - a reaction word in each section ("Wait.", "Honestly?", "Here's the catch.")
   - an emotion arc: surprise → curiosity → wow → doubt → confident verdict → a question for the viewer
   - numbers written the way people say them, and no hype words
   - the verdict as full sentences: *"Sixty-eight out of a hundred. It's a spec."*
5. **Write the package.** Each video gets a folder in the repo:
   - `script.md`: the narration
   - `factsheet.md`: every fact with its sources
   - `cues.json`: shot-by-shot plan, which objects and numbers to show, thumbnail words
   - `metadata.json`: title, description, tags, the pinned comment
6. **Titles and tags.** Trending tags come from the YouTube API, in a techy order. Titles are short, with one CAPS word
   and an emoji only when the claim is true. Nothing misleading.
7. **Checker.** `meta/check_package.py` must say PASS, or the script chat fixes the package and runs it again. It checks
   word count, title length, tags, sources, the verdict sentence and style warnings.
8. **Push** to GitHub on `main`.

## 3. Voice: GitHub Actions (free)

- A push that adds a script automatically starts the **voice workflow** on GitHub's free servers.
- **Voice engine:** Chatterbox (open source, MIT licence, free for commercial use). It copies the channel's own voice from a
  10-second reference clip, so every video sounds the same.
- The voice is sped up about 9 %, which the owner picked by ear.
- **Skipped-word guard:** Whisper speech-to-text listens to the result and compares it with the script.
  - If fewer than 80 % of the words match, it retries once.
  - If it still fails, it falls back to the older Kokoro voice, so a video is never blocked.
- Word timings are saved, so every picture and sound effect lands on the exact spoken word.
- Results go to a hand-off branch: voice file, word timings, length, timing report and checksums.

## 4. Video-builder chat

The script chat starts a **fresh** builder chat, with the whole build order in its first message. (Orders sent to an
existing chat get refused, which once cost a Short.)

The builder uses a reusable **render kit** in the repo:

- **Per-video plan.** Each visual event is tied to a spoken word (for example the price tag pops on "dollars"). The same
  plan drives the sound effects, so picture and sound always match.
- **Object library.** Detailed flat 2-D objects such as a battery with cells, a price tag with string, calipers, a chip
  with pins, maps and charts. New objects are added to the library so no chat draws the same thing twice.
- **Look rules** (`PRODUCTION_SPEC.md`):
  - real official product images on screen for at least 60 % of the time
  - flat warm backgrounds and a centred layout
  - small headlines
  - nothing in the top notch area, 54 px side margins, nothing overlapping
  - at least 5 numbers shown per Short
  - short muted clips from the brand's own product page are allowed, with limits
- **Automatic QA in code, not by eye.** Overlaps, margins, text contrast, on-screen numbers vs the factsheet, loudness,
  cut rhythm, and a phone-size readability test for the thumbnail. Images are only checked as one small contact sheet,
  which saves tokens.
- **Export:**
  - Shorts: 1080×1920, H.264, about 5–12 MB
  - long videos: 1920×1080
- **Thumbnail and cover.**
  - The product is huge, with 1–3 big words that add to the title and one accent number.
  - There's one emotion object (✕, "?", stamp).
  - It leaves a curiosity gap.
  - Two versions are made for A/B testing.
- **Hand-off.** It pushes the video, cover, thumbnail, captions and QA report to a hand-off branch, then sends one message
  back: "ready".

## 5. Upload: back in the script chat

- The script chat doesn't review the video; the builder owns quality. It only checks the checksums.
- It uploads through the YouTube Data API, with a scheduled time or public right away. Then it sets the thumbnail and
  captions.
- A few minutes after the video goes public it checks it's live, posts the pinned question comment, and updates the
  records (`state/videos.json`).

## 6. Instagram chat

- It gets one message with the YouTube link and caption, then posts the Short as a **Reel** through the vidIQ
  connector.
- A backup task checks for any public Short missing on Instagram and cross-posts it. Long videos are never posted as
  Reels.
- It also makes its own **image posts** (single images and carousels about tech news), and acts as a marketer: a weekly
  review of saves and shares, then changes to what it posts.

## 7. Learning and cleanup

- **Weekly analysis chat:** pulls YouTube Analytics and competitor data and writes what to test next into
  `state/learnings.md`. Future chats read it.
- **Cleanup workflow** (GitHub Actions): deletes finished hand-off branches automatically.
- **Token-saving rules** (`CLAUDE.md`):
  - one job per chat
  - read only the files that job needs
  - numbers before images
  - quiet tool output
  - one message per hand-off
  - re-render only the scenes that failed

---

## Hard rules that every chat follows

- No made-up facts, quotes, prices or stats. Every fact needs two sources, and anything uncertain is left out.
- No other creators' footage, scripts, thumbnails, music or catchphrases.
- No misleading titles, tags or thumbnails.
- Keys stay in environment variables and are never printed or committed.
- Free tools only.

## Repo map (where to look)

| File / folder | What it is |
|---|---|
| `AGENTS.md`, `README.md` | Start here: which files each job reads |
| `CLAUDE.md` | Hard rules + token rules |
| `WORKFLOW.md` | Step-by-step pipeline |
| `VERDICT.md` | The 100-point spec-or-wreck score |
| `SCRIPT_STYLE.md` | How scripts must sound |
| `PRODUCTION_SPEC.md` | How videos must look and sound |
| `INSTAGRAM_POSTS.md` | Instagram rules |
| `scripts/<video>/` | One folder per video (script, facts, cues, metadata) |
| `render/kit/` | The renderer + reusable object library (`OBJECTS.md`) |
| `audio/` | Voice scripts and the voice reference |
| `meta/check_package.py` | The script checker |
| `yt/` | YouTube upload code |
| `.github/workflows/` | Voice + cleanup automation |
| `state/` | Records: videos, learnings, analytics, competitors |

**Tools used:**
- Claude for every chat
- GitHub and GitHub Actions
- Chatterbox (main voice), Kokoro (backup voice) and Whisper (word check)
- YouTube Data and Analytics APIs
- vidIQ for Instagram
