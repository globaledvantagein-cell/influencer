# Upload defaults

## Title pattern

**Lead with a real search phrase** (from `CONTENT_CALENDAR.md` → "What people actually search"):
"jobs in Germany", "job in Germany", "how to get a job in Germany", "from India", "part time jobs in Germany",
"job market in Germany", "English speaking job in Germany", "Blue Card", "Ausbildung". Then the hook.
e.g. `Jobs in Germany without German: 4 new this week` · `How to get a job in Germany from India (step 1)`

- Shorts: ≤ 60 characters, the problem or the number first. One CAPS word at most. Emoji only if it's literally true.
  e.g. `Blue Card salary in 2026: the REAL number 🇩🇪` (only if the number is in the factsheet)
- **Jobs of the Week, employer-led (test from W51, title changed W52):** when one employer has ≥ 3 English-speaking jobs in the
  DB snapshot: the **YouTube title keeps the search phrase first**, then the employer: `Jobs in Germany without German: <Employer> is hiring`
  (if that is over 60 characters, use the short company name).
  (eg018's employer-only title got 36 YT views vs 105 for eg008). The count goes on screen and in the description as
  `<n> English-speaking jobs on englishjobsgermany.com` (never "in Germany", CLAUDE.md §2). The Instagram caption keeps
  the employer hook (eg018 IG: 1,815 views). Employer = the
  company that hires (never a recruitment agency or a person), as written in the job ad; `<n>` from the snapshot.
  Otherwise keep the usual jobs-week title.
- Long: ≤ 70 characters, `What's new on English Jobs Germany: <lead story>`.
- No "#shorts" in titles.

## Description template
```
<2-line summary of the video, the hook first>

👉 Find English-speaking jobs in Germany: <tracked link>

Sources:                 ← every source with its full link (official AND third-party)
- <name>: <link>
- <name>: <link>

Rules can change — check the official page before you apply: <official URL, the exact page>   ← visa/tax/legal videos only
Not legal or tax advice.                                              ← visa/tax/legal videos only

#jobsingermany #workingermany #englishjobsgermany
```

## Tags — use the full 500 characters, chosen from real data

YouTube allows **500 characters** of tags (it counts the commas, and adds 2 for the quotes around every tag with a
space). `check_package.py` requires **450–500** as YouTube counts them. Pick them wisely, in this order:

1. **Your slot's list in `state/data/tags.json`** — refreshed every Monday by `tags.yml` from the YouTube Data API:
   the tags that the videos ranking for our real search phrases (India + Germany, last 90 days) actually use,
   weighted by views. Take the top-scoring ones that are **true for this video**.
2. The video's own specifics: city names, role, visa type, numbers people search ("blue card salary 2026").
3. Always these brand tags: `englishjobsgermany`, `english jobs germany`, `jobs in germany`.
4. Fill the rest with close variants of the title's search phrase (`jobs in germany for indians`,
   `germany jobs for foreigners`, `work in germany`).

Never: off-niche tags (other countries, celebrities), other creators' names, misleading tags, duplicates, `#`.
If `tags.json` is missing or older than 14 days, use the vidIQ keyword list in `CONTENT_CALENDAR.md` instead.

## Pinned comment
One question that invites an answer about the viewer's own situation, e.g. "Which city are you job-hunting in?"

## Hindi (India is our biggest audience)

`metadata.json` → `localizations.hi`: `{"title": ..., "description": ...}` — a faithful Hindi translation, same facts,
same numbers, no extra claims. Hindi viewers then see the title in Hindi. YouTube auto-dubbing (Studio setting)
can add a Hindi audio track; check the first dubs by ear before trusting it.
