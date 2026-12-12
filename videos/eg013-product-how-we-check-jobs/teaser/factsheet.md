# Factsheet — eg013-product-how-we-check-jobs-teaser

Snapshot: `state/data/2026-12-11.json` (= latest.json, generated 2026-12-11 20:45 UTC; englishjobsgermany.com database,
public job-ad fields only). All numbers are "on englishjobsgermany.com", never "in Germany". Window = 7 days.
Munich = "Munich, Germany" (428) + "München, Germany" (105) in top_cities_new: the same city spelled two ways.
Frankfurt = "Frankfurt, Germany" (74) + "Frankfurt Am Main, Germany" (54). ("Germany" with no city, 128, is not a city.)
Process facts: the live page englishjobsgermany.com/how-we-curate and its code in the website repo (read-only).
Not said: the page's live numbers (checked / rejected counts, thresholds in %, re-check hours) — they are not in our
snapshot. Filter + apply facts: the /jobs page code (BrowseSidebar.tsx, PublicJobDetail.tsx) and the
/visa-sponsorship-jobs page. No visa rule is stated beyond "it doesn't promise you a visa; rules can change".

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | 2,270 new jobs in the last 7 days (jobs_new_window) | db | state/data/2026-12-11.json | |
| F2 | 6,419 active jobs (jobs_active_total) | db | state/data/2026-12-11.json | |
| F3 | Berlin: 535 new jobs in 7 days, the most of any city | db | state/data/2026-12-11.json | |
| F4 | Munich: 533 new jobs in 7 days (428 + 105), second | db | state/data/2026-12-11.json | |
| F5 | Frankfurt: 128 new jobs in 7 days (74 + 54), third (Hamburg 109) | db | state/data/2026-12-11.json | |
| F6 | 348 active jobs offer visa sponsorship (jobs_visa_sponsorship_total) | db | state/data/2026-12-11.json | |
| F7 | 128 visa-sponsorship jobs are new this week (jobs_visa_sponsorship_new) | db | state/data/2026-12-11.json | |
| F8 | 716 active jobs offer relocation support (jobs_relocation_total) | db | state/data/2026-12-11.json | |
| F9 | 533 active jobs are remote (jobs_remote_total) | db | state/data/2026-12-11.json | |
| F10 | 598 active jobs are entry level (jobs_entry_level_total) | db | state/data/2026-12-11.json | |
| F11 | Jobs come from employers' own hiring systems (Greenhouse, Ashby, Workday, SmartRecruiters…) and the German Federal Employment Agency | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/how-we-curate/page.tsx |
| F12 | The whole ad is read, not just the title; an AI model decides whether German is required, with a confidence score | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/how-we-curate/page.tsx |
| F13 | Very sure → live; in between → a person reviews it first; below → rejected | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/how-we-curate/page.tsx |
| F14 | Ads asking for a German level (fluent, B2, C1), or where the work is done in German (e.g. selling to German customers), are left out, even under "nice to have"; German as "a plus" with no level can stay | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/how-we-curate/page.tsx |
| F15 | Every live job is re-checked; when the employer closes it, it is removed | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/how-we-curate/page.tsx |
| F16 | Wrong listing → write to the support email on the page | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/how-we-curate/page.tsx |
| F17 | /jobs filters: search box at the top; "Perks & salary" with "Visa sponsorship" and "Relocation support" check boxes, each with a count | general | https://englishjobsgermany.com/jobs | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/components/BrowseSidebar.tsx |
| F18 | Job page button "Apply now" → the employer's own application page; no charge to apply | general | https://englishjobsgermany.com/how-we-curate | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/components/PublicJobDetail.tsx |
| F19 | On our site, visa sponsorship = the ad says the employer supports the visa | general | https://englishjobsgermany.com/visa-sponsorship-jobs | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/visa-sponsorship-jobs/page.tsx |
