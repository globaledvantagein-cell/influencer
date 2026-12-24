# Factsheet — eg027-study-entry-level-jobs

Friday = Study & First Job. Topic bank: "Entry-level jobs on our site this week" (never used). Checked 24 Dec 2026.
Snapshot: `state/data/2026-12-24.json` (= latest.json, generated 2026-12-24 16:36 UTC; englishjobsgermany.com
database, public job-ad fields only). All numbers are "on englishjobsgermany.com", never "in Germany".
jobs_entry_level_total = 1,466 (jobs flagged entry level, German not required). The live page
/entry-level-jobs counts 2,422 on 24 Dec because it filters on experience 0–2 years (apiFilters experience=entry),
a wider set. The script says "over 1,400" (1,400), true under both counts; the count has risen daily
(984 on 23 Dec, 1,466 on 24 Dec) since new sources were added.
Left out: per-city and per-field counts (live, change daily, not in our snapshot), company examples (ads may close
before 1 Jan), the 18-month job-search permit (visa fact, covered in eg012), "free" for alerts (not stated on the page).
Topic swap: the blocked-account (Sperrkonto) amount for 2027 was the first idea; the 2027 figure rests on a draft
not yet passed and make-it-in-germany / DAAD could not be read (DAAD offline after a cyberattack): left out.

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | Over 1,400 entry-level jobs on englishjobsgermany.com (jobs_entry_level_total 1,466) | db | state/data/2026-12-24.json | jobs_entry_level_total |
| F2 | The page englishjobsgermany.com/entry-level-jobs lists entry-level jobs you can do in English: junior roles, graduate and trainee programmes, first jobs; none of them require German; every ad is checked for German requirements | general | https://englishjobsgermany.com/entry-level-jobs | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/entry-level-jobs/page.tsx |
| F3 | On that page you can search entry-level jobs by city, skill or experience and browse them by field | general | https://englishjobsgermany.com/entry-level-jobs | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/entry-level-jobs/page.tsx |
| F4 | Weekly job alerts: "Get a weekly digest of new English-speaking jobs in Germany" (/alerts) | general | https://englishjobsgermany.com/alerts | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/alerts/page.tsx |
