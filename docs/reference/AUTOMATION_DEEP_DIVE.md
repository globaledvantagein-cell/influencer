# Reference: how the Spec or Wreck automation works (owner's notes, 2026-11-29)

Kept as the reference design. Our pipeline follows it, with the differences listed at the end.

## Part 1: dispatcher and chat orchestration

- AI chats forget, get cleared or deleted, so nothing relies on chat memory: all state lives in the repo, every job
  runs in a brand-new chat with the whole job in its first message, and chats hand work over through git branches
  plus one short message.
- Pieces: scheduled tasks (cron, time-zone aware) → one long-lived **dispatcher** chat with the repo attached → a
  fresh **script** chat per video → (fresh **video-builder** chat per video) → one **Instagram** chat →
  GitHub Actions for heavy work (voice, cleanup).
- Lessons learned the hard way:
  1. A timer that starts a fresh chat on its own gets **no repo write access and no connectors**. So timers post into
     the dispatcher, and the dispatcher starts the job chats with the repo attached.
  2. **Days live in the timer, not in the job text.** Shorts timers fire Mon–Sat, the long-video timer Sun only.
     Writing the day into the job text made a chat misread it and a video was missed.
  3. **Never send a job to an existing chat by message.** Chats treat messages from other chats as data, not
     orders, and refuse. Start a new chat with the whole order in its first message instead.
  4. **Pre-approved permissions** (`.claude/settings.json`) so chats don't sit stuck on an "allow" prompt.
- A job's life: timer → `DISPATCH: <title> JOB: <full instructions>` → dispatcher starts the script chat →
  GUARD (slot already in `state/videos.json`? stop, no doubles) → research → 2-source fact-check → script →
  metadata → checker PASS → push → voice on Actions → build → hand-off branch → **one** message back
  ("pushed <branch>, <commit>") → if no message by the deadline, check GitHub for the branch yourself (backup) →
  verify checksums → upload → reminder → pinned question comment when public → **one** message to Instagram →
  update `state/videos.json` → cleanup deletes hand-off branches.
- Cheap and stable: one job per chat; read only what the job needs (`AGENTS.md`); numbers before images (one small
  contact sheet); one message per hand-off; re-render only what failed; every lesson into `state/learnings.md`.

## Part 2: the video kit

- One renderer for every video; a new video is only data files, never new code.
- Inputs: `words.json` (every spoken word with times), the voice length, assets (cut-outs with no halos),
  a plan of events tied to words (`{"cue":"price","word":"dollars","nth":1,"sfx":"tick"}`), the full layout, and the
  factsheet (QA checks every number on screen against it).
- Stages: voice → check (must PASS) → stills (one contact sheet = the only image a chat looks at) → video
  (frames, audio mix, encode, poster).
- Timing is always "on the word"; the same cues drive the SFX, so picture and sound land on the same frame.
- Object library: reuse, never redraw. Detailed objects that animate their meaning (a battery fills, a needle
  swings). An index file lists every object; every new object is added once and registered.
- QA in code fails the build on: overlaps, margins (54 px sides, nothing above y 170), contrast (< 3 big / < 4.5
  small text), any on-screen number not in the factsheet, rhythm (counter holds < 1.2 s, headline > 4 s, hard cuts
  outside 8–12.5 per 75 s), loudness outside −15 ± 1.5 LUFS, true peak > −1 dB, file ≥ 20 MB.
- Poster: frame 1, Reel cover and YouTube thumbnail are designed as **one** poster (in the Shorts feed the video
  plays, so frame 1 is the real thumbnail): subject huge, 1–3 huge words that add to the title, one accent number,
  exactly one emotion object, a curiosity gap; phone test in code (words ≥ 14 px at 180×320 / 168×94); A/B pair.
- Audio outside the kit: voice on Actions, original procedural music per video, mix to −14 LUFS.

## Part 3: Instagram

- One dedicated Instagram chat, Instagram only, reads only its own rule files.
- Reels: the script chat sends one message (YouTube link + ready caption); the Instagram chat publishes, polls until
  PUBLISHED, turns the AI-content label on, logs it. **Safety net:** a scheduled task a few minutes after each
  Short's publish time posts any public Short still missing on Instagram. Long videos are never Reels.
- Image posts: made fresh at each slot (8–10 candidate stories → pick the best), 2-source fact-check, one reusable
  slide template filled from JSON; carousels 4–7 slides; checks its own preview.
- Growth loop: daily metrics; every Sunday rank posts by (saves + shares) / reach; change **one** thing per week
  with a written hypothesis; question in every caption; 3–5 relevant hashtags; cross-promote YouTube.
  No fake facts, fake urgency, bought followers or spam comments.

## How to copy it

Repo first (rule books + state + `AGENTS.md`) → data-driven renderer → checks in code → timers → dispatcher → fresh
chat per job → hand-offs via branches + one message + backup check → heavy work on free Actions → one chat per
platform with its own weekly loop → every lesson written into the repo.

## Where englishjobsgermany.com differs (on purpose)

| Spec or Wreck | Us | Why |
|---|---|---|
| Node canvas renderer, hard cuts on beats | **Remotion** (React) kit with smooth transitions, springs, camera moves | Owner asked for super-smooth, detailed motion |
| No burned-in captions | **Burned-in word-by-word captions** + SRT | A job/visa audience often watches muted |
| Separate video-builder chat | **Voice + render + QA all in one GitHub Actions run** (`produce.yml`) | Rendering is deterministic code, so no chat is needed; fewer hand-offs, fewer tokens |
| Verdict score (spec/wreck) | No verdict; problem → answer → CTA | Different format |
| Product images ≥ 60 % of screen time | Our own graphics, job cards from our DB, the site's split-flap tiles | Jobs and visas have no "product photo" |
| Instagram via vidIQ | vidIQ if available, else the official Graph API (`ig/publish.py`) | Owner's choice pending |
| Owner approves nothing | Owner approves every video for the first 1–2 weeks | Real brand, new channel |
