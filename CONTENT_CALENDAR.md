# Content calendar (locked)

Machine-readable copy: `config/calendar.json`. Change both together, and only when the owner asks.
Times are Europe/Berlin. Research behind every choice: `docs/research-2026-11.md`.

## Who we make videos for

1. **People abroad planning to work in Germany.** India is by far the largest group of skilled workers coming in
   (about 91,000 Indian skilled workers on residence permits in April 2026, then Turkey and Vietnam), followed by
   Turkey, Pakistan, Nigeria, the Philippines and others. They want: "can I get a job without German?", visas,
   salaries, how to apply from abroad.
2. **Internationals already in Germany** looking for their next job, or students looking for their first one.

Every video must be useful to at least one of them in the first 3 seconds.

## The week: one named series per day

Named, recurring series make the channel recognisable and let a new viewer binge the back catalogue.

| Day | Series (title prefix) | Slot id | Format | What it is | Source |
|---|---|---|---|---|---|
| Mon | **Jobs of the Week** | `jobs-week` | Short | 3–4 real English-speaking jobs from our DB: role, city, salary if listed, visa/relocation badge | DB snapshot |
| Tue | **Career Tuesday** | `career-guide` | Short | One practical career move in Germany: CV, cover letter, interview, salary talk, notice period, probation, Arbeitszeugnis | 2 sources |
| Wed | **Visa & News** | `news` | Short | The week's real job/visa/immigration news and what it means for you. No news → one visa rule explained (Blue Card, Chancenkarte, recognition) | 2 sources, 1 official |
| Thu | **What It Pays** | `role-spotlight` | Short | One role: official salary range, where the jobs are, open jobs on our site, visa-sponsorship count | official data + DB |
| Fri | **Study & First Job** | `study` | Short | English-taught programmes, costs, student-job rules, entry-level and student jobs on our site | university / DAAD + 1 more, DB |
| Sat | **Moving to Germany** | `living` | Short | Step by step: Anmeldung, tax ID, health insurance, bank, flat hunting, myth vs fact | 2 sources, 1 official |
| Sun | **This Week on English Jobs Germany** | `product` | Long 2–4 min 16:9 + teaser Short | The week's numbers, newly onboarded services, one site feature shown step by step | DB + site |

Sunday features to rotate (all real pages on englishjobsgermany.com): visa-sponsorship jobs, relocation jobs,
Blue Card salary checker, job alerts, smart match, remote jobs, entry-level / student / part-time jobs,
companies directory, career guide, expat services directory.

## When we publish

| What | Time (Berlin) | Why |
|---|---|---|
| Short (Mon–Sat) + Sunday teaser | **16:40** | 21:10 IST in winter (Indian evening peak), German end of work day. Evenings are the most consistent window across the 2026 studies |
| Sunday long video | **11:20** | 15:50 IST, German Sunday late morning |
| Instagram Reel of the Short | **18:40** | German evening; second wave for the same video |
| Instagram image post (Mon / Wed / Fri) | **12:20** | lunch in Germany, 16:50 IST |

These are starting points. The weekly review tests one change at a time (for example 16:40 vs 13:40) and keeps
what wins on our own numbers, which beat any industry average.

## Production clock (scheduled tasks)

| Time | What |
|---|---|
| 05:10 | `data.yml` refreshes the DB snapshot (GitHub Actions) |
| 08:40 Mon–Sat | timer → dispatcher → fresh script chat for that day's Short |
| 08:10 Sun | timer → dispatcher → fresh script chat for the long video + teaser |
| 21:10 daily | Instagram safety net: any public Short not yet on Instagram gets posted |
| 19:40 Sun | weekly review chat |

**The weekday lives in the timer's cron, never in the job text** (see `state/learnings.md`).

## Rules

- One Short a day, never two. Sunday = long + teaser.
- **Event rule:** a newly onboarded service leads the next Sunday video, and gets a "New on englishjobsgermany.com"
  Instagram image the same day (once Instagram is connected).
- **No repeats** within 8 weeks (`state/videos.json`). Wednesday always takes real news over the topic bank.
- If the DB snapshot is older than 48 hours, Monday and Thursday swap to a topic-bank video and say nothing about
  "this week's" numbers.
- Topic ideas live in `state/topics.json`. They are ideas, not facts: every fact is still checked with 2 sources.

## Instagram (when connected)

Every Short is also a Reel (18:40). Image posts: Mon "Jobs of the Week" carousel, Wed news explained,
Fri save-worthy checklist. Until Instagram is connected, nothing is posted and nothing is queued.
