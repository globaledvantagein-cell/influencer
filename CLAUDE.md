# CLAUDE.md — hard rules for every chat

This repo runs the faceless video + Instagram pipeline for **englishjobsgermany.com**.
Read `AGENTS.md` next: it says which files your job needs. Read nothing else.

## How the system works (read first, owner's rule)

`docs/OPERATIONS.md` is the one map of the flow: who does what, the clock, a video's life, a post's life.
Short version: **GitHub Actions makes only the audio** (plus DB snapshot, post slide images and the keyed API calls);
**chats make every video and Reel** and hand off through `handoff/<id>` branches + `publish.yml` runs, one at a time. Don't invent
another flow; if a change would break it, ask Mind / the owner first.

## 0. Repos (hard rule)

- **Write code only in this repo (`globaledvantagein-cell/influencer`).**
- `globaledvantagein-cell/englishjobsgermany` (the website) is **read-only**: read it to learn the database fields,
  pages and features, never edit, commit, branch or push there.

- Folder map: `docs/CODEBASE_MAP.md`. Naming rules: `docs/NAMING_CONVENTIONS.md` — new code follows them.

## 1. Locked niche (never change without the owner)

Every video and post must fit **one** of these, and nothing else:

- English-speaking jobs in Germany (from our own database first)
- Careers in Germany: CVs, interviews, salaries, roles, career moves
- Germany job-market, visa and immigration **news** that affects international workers
- Studying in Germany: English-taught programmes, universities, student jobs
- Moving to and living in Germany as a worker: Anmeldung, Blue Card, Chancenkarte, taxes, insurance
- englishjobsgermany.com itself: features, how to use it, newly onboarded services

Off-niche topics (gadgets, celebrities, politics outside work/visa rules, other countries' jobs) are refused.
The locked weekly slots are in `CONTENT_CALENDAR.md`. YouTube category is locked to **Education (27)**.

## 2. Truth rules

- No made-up facts, quotes, salaries, numbers, jobs or companies.
- Every outside fact needs **2 sources**. Visa, tax, legal and salary-threshold facts need at least **one official
  source** (make-it-in-germany.com, bamf.de, auswaertiges-amt.de, arbeitsagentur.de, destatis.de, bundesregierung.de,
  daad.de, or the university's own site). If two sources disagree, use the official one or leave it out.
- Facts about our own site (job counts, new services, features) come from the daily database snapshot in
  `state/data/` — that snapshot counts as the source. Quote it as "on englishjobsgermany.com", never as "in Germany".
- Visa/tax/legal videos say rules can change and point to the official page. Never say "guaranteed" about visas or jobs.
- Anything uncertain is left out.

## 3. Privacy rules (GDPR)

- **Read only, never write** (owner's hard rule): no insert, update, delete, index or collection change, ever. The
  database is read **only** by `data/fetch.py` in GitHub Actions, with a read-only user and a field whitelist;
  `data.yml` fails if write calls appear in `data/`.
- Chats never get the database URI and never connect to the database.
- Never show or store personal data: no applicant names, emails, phone numbers, CVs, user accounts or recruiter
  contact details. Company names and public job-ad fields only.

## 4. Content rules

- No other creators' footage, scripts, thumbnails, music or catchphrases. Music is made by `audio/music.py`.
- Company logos/photos only if the company published them for press or on our site with permission. Otherwise use
  our own 2-D graphics.
- No misleading titles, tags or thumbnails. No clickbait salary numbers that aren't in the factsheet.
- Every video and post ends with one clear call to action and the tracked link (`meta/utm.py`).

## 5. Keys

Keys live only in environment variables / GitHub Actions secrets. Never print, echo, log or commit them.
`secrets/` is gitignored and local only.

## 6. Money

Free tools only. Paid ads are a separate decision by the owner.

## 7. Approval

`config/channel.json` → `approval_required` is **false** (owner's decision): videos are scheduled public at their slot
time and posts publish automatically. The checks in code are the only gate, so never skip them. If it is ever set
back to true, upload private and wait for the owner's `approve <id>`.

## 8. Token rules

- One job per chat. Every job's full instructions are in its first message.
- Read only the files your job lists in `AGENTS.md`.
- Numbers and JSON before images. Look at images only as one small contact sheet.
- Quiet tool output (`-q`, `| tail -5`).
- One message per hand-off.
- GitHub Actions makes only the audio (`voice.yml`). The video chat builds and renders the graphics itself
  (`render/pipeline/builder.py`). A failed QA means fixing `cues.json`/the kit and re-running `builder.py`.
- Write what you learned to `state/learnings.md` (newest first, one line each).
