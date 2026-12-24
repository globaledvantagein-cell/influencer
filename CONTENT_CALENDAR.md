# Content calendar (locked)

Machine-readable copy: `config/calendar.json`. Change both together, and only when the owner asks.
Times are Europe/Berlin. Research behind every choice: `docs/research/RESEARCH_2026_11.md`.

## Who we make videos for

1. **People abroad planning to work in Germany.** India is by far the largest group of skilled workers coming in
   (about 91,000 Indian skilled workers on residence permits in April 2026, then Turkey and Vietnam), followed by
   Turkey, Pakistan, Nigeria, the Philippines and others. They want: "can I get a job without German?", visas,
   salaries, how to apply from abroad.
2. **Internationals already in Germany** looking for their next job, or students looking for their first one.

Every video must be useful to at least one of them in the first 3 seconds.

## What people actually search (vidIQ, 2026-11)

"job in germany" ≈ 62k searches/month · "jobs in germany" ≈ 58k (+102 %) · "germany job market" ≈ 16k ·
"part time jobs in germany" ≈ 9.6k · "how to get a job in germany" ≈ 9.4k (+56 %) · "job market in germany" ≈ 8k
(+94 %) · "how to get job as an experienced professional in germany from india" ≈ 5.1k · "how to get job in
germany from india" ≈ 4.9k · "jobs in germany for indians" ≈ 3.9k · "how to get a english speaking job in germany" ≈ 3.7k.
Shorts that break out (26× their channel's normal): Ausbildung after 12th/ITI, nursing jobs for freshers, work
culture shocks. **Titles use these real search phrases** (`config/upload_defaults.md`).

## The week: one named series per day

Named, recurring series make the channel recognisable and let a new viewer binge the back catalogue.

| Day | Series (title prefix) | Slot id | Format | What it is | Source |
|---|---|---|---|---|---|
| Mon | **Jobs of the Week** | `jobs-week` | Short | 3–4 real English-speaking jobs from our DB: role, city, salary if listed, visa/relocation badge | DB snapshot |
| Tue | **Career Tuesday** | `career-guide` | Short | One practical career move in Germany: CV, cover letter, interview, salary talk, notice period, probation, Arbeitszeugnis | 2 sources |
| Wed | **Visa & News** | `news` | Short | The week's real job/visa/immigration news and what it means for you. No news → one visa rule explained (Blue Card, Chancenkarte, recognition) | 2 sources, 1 official |
| Thu | **What It Pays** | `role-spotlight` | Short | One role: official salary range, where the jobs are, open jobs on our site, visa-sponsorship count | official data + DB |
| Fri | **Study & First Job** | `study` | Short | English-taught programmes, costs, **part-time / student jobs and their rules**, **Ausbildung** (paid training), entry-level jobs on our site | university / DAAD + 1 more, DB |
| Sat | **Life & Work in Germany** | `living` | Short | Alternates: (a) moving step by step — Anmeldung, tax ID, insurance, bank, flat; (b) **German work culture** — workplace habits and culture shocks, myth vs fact | 2 sources, 1 official for rules |
| Sun | **This Week on English Jobs Germany** | `product` | **Main: a stand-alone Short** (test from 27 Dec) + long 2–4 min 16:9 explainer | **New businesses of the week, all their listing details + logo** (`services_new_week`); if none: "list your service with us" (for-businesses page) | DB + site |

Sunday features to rotate (all real pages on englishjobsgermany.com): visa-sponsorship jobs, relocation jobs,
Blue Card salary checker, job alerts, smart match, remote jobs, entry-level / student / part-time jobs,
companies directory, career guide, expat services directory.

## When we publish

| What | Time (Berlin) | Why |
|---|---|---|
| Every video: Short (Mon–Sat), Sunday long + teaser | **10:00 IST** (05:30 Berlin in winter) | Owner's decision 2026-12-02: ~2 h for YouTube to process and index before Indian late morning, and it's already up when Germany wakes. Made the evening before. | Evenings are the most consistent window across the 2026 studies |
| (old) Sunday long video | replaced by 10:00 IST above | 15:50 IST, German Sunday late morning |
| Instagram Reel of the Short | **18:40** | German evening; second wave for the same video |
| Instagram image post (Mon / Wed / Fri) | **12:20** | lunch in Germany, 16:50 IST |

These are starting points. The weekly review tests one change at a time (for example 10:00 IST vs 18:40 IST) and keeps
what wins on our own numbers, which beat any industry average.

## Production clock (scheduled tasks)

| Time (Berlin) | What |
|---|---|
| 05:10 | `data.yml` refreshes the DB snapshot (GitHub Actions) |
| 18:40 Sun–Fri | timer → dispatcher → fresh video chat for **tomorrow's** Short (public 10:00 IST next morning) |
| 16:10 Sat | timer → dispatcher → fresh video chat for Sunday's long video + teaser |
| 22:40 daily | video check: tomorrow's video uploaded? if not, restart the job |
| 21:10 daily | Instagram safety net: any public Short not yet on Instagram gets posted |
| 19:40 Sun | weekly review chat |

**The weekday lives in the timer's cron, never in the job text** (see `state/learnings.md`).

## Rules

- **Launch day override:** a new feature or page (e.g. a new service page) can take over ONE day. The owner (or Mind
  on the owner's word) adds the date to `state/overrides.json` with the URL, angle, facts and a `do_not` list. That day
  the video and the image post are about the launch (slot `launch`); the normal slot moves to next week.

- One Short a day, never two. Sunday = long + teaser.
- **Event rule:** a newly onboarded service leads the next Sunday video, and gets a "New on englishjobsgermany.com"
  Instagram image the same day (once Instagram is connected).
- **No repeats** within 8 weeks (`state/videos.json`). Wednesday always takes real news over the topic bank.
- If the DB snapshot is older than 48 hours, Monday and Thursday swap to a topic-bank video and say nothing about
  "this week's" numbers.
- Topic ideas live in `state/topics.json`. They are ideas, not facts: every fact is still checked with 2 sources.

## Instagram + Facebook (Meta Graph API with our own keys in GitHub secrets; no vidIQ, ever. Page "English Jobs Germany")

Facebook gets the same posts. Every day: **one image post at 12:20** (made by a fresh Instagram chat at 09:40) and **one Reel at 18:40**
(the day's Short, once it is public). Full table and the chat flow: `docs/OPERATIONS.md`.

| Day | Image post (super-detailed, from the post kit) |
|---|---|
| Mon | Carousel — Jobs of the Week (DB) |
| Tue | Carousel — Career checklist |
| Wed | Carousel — News explained (official source) |
| Thu | Single — Salary card (range bar + Blue Card line + open jobs) |
| Fri | Carousel — Student & entry-level jobs + one study rule |
| Sat | Carousel — Myth vs fact |
| Sun | Single — Week in numbers |
