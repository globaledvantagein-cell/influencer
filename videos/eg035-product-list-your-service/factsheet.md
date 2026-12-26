# Factsheet — eg035-product-list-your-service

Snapshot: `state/data/2026-12-26.json` (= latest.json, generated 2026-12-26 10:55 UTC; englishjobsgermany.com database, public job-ad
fields only). Owner confirmed the site totals are real (24 Dec). All numbers are "on englishjobsgermany.com", never
"in Germany". Window = 7 days. Munich = "Munich, Germany" (465) + "München, Germany" (455) in top_cities_new: the same
city spelled two ways = 920, second. Hamburg 676 third. `services_new_week` = [] → no new business this week, so the
video is the "list your service with us" one (AGENTS.md, Sunday product rule).
Feature facts: the live pages englishjobsgermany.com/for-businesses and /services (fetched 26 Dec 2026) and their code
in the website repo (read-only): app/for-businesses/page.tsx, page-components/ForBusinesses.tsx, app/services/page.tsx,
page-components/ServicesDirectory.tsx.
Not said: prices or payment, audience or visitor numbers, how many businesses are listed, any listed business's name,
any promise of leads or clients.

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | 16,422 new jobs in the last 7 days (jobs_new_window) | db | state/data/2026-12-26.json | |
| F2 | 21,423 active jobs (jobs_active_total) | db | state/data/2026-12-26.json | |
| F3 | Berlin: 1,157 new jobs in 7 days, the most of any city | db | state/data/2026-12-26.json | |
| F4 | Munich: 920 new jobs in 7 days (465 + 455), second | db | state/data/2026-12-26.json | |
| F5 | Hamburg: 676 new jobs in 7 days, third | db | state/data/2026-12-26.json | |
| F6 | 308 active jobs offer visa sponsorship (jobs_visa_sponsorship_total) | db | state/data/2026-12-26.json | |
| F7 | 11 visa-sponsorship jobs are new this week (jobs_visa_sponsorship_new) | db | state/data/2026-12-26.json | |
| F8 | 678 active jobs offer relocation support (jobs_relocation_total) | db | state/data/2026-12-26.json | |
| F9 | 911 active jobs are remote (jobs_remote_total) | db | state/data/2026-12-26.json | |
| F10 | 1,659 active jobs are entry level (jobs_entry_level_total) | db | state/data/2026-12-26.json | |
| F11 | No new business went live in the last 7 days (services_new_week is empty) | db | state/data/2026-12-26.json | |
| F12 | The Services page lists English-speaking services for the move (immigration lawyers, relocation help, tax advisers, housing, insurance, German courses), checked by us before they go live | general | https://englishjobsgermany.com/services | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/services/page.tsx |
| F13 | Services page filters: "Moving to" city, in person / online, "Speak German: Not yet" | general | https://englishjobsgermany.com/services | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ServicesDirectory.tsx |
| F14 | Categories a business can pick on /for-businesses include relocation help, immigration lawyers, tax advisers, housing, health insurance, German courses, certified translation, moving with pets, CV and career coaching | general | https://englishjobsgermany.com/for-businesses | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ForBusinesses.tsx |
| F15 | Step 1 "You send this": one minute (form: business name, what you offer, contact) | general | https://englishjobsgermany.com/for-businesses | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ForBusinesses.tsx |
| F16 | Step 2 "We call you": within two working days, about 15 minutes | general | https://englishjobsgermany.com/for-businesses | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ForBusinesses.tsx |
| F17 | Step 3 "You add the details": a private link, already filled in with what we agreed | general | https://englishjobsgermany.com/for-businesses | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ForBusinesses.tsx |
| F18 | Step 4 "You go live": shown to people moving to your cities | general | https://englishjobsgermany.com/for-businesses | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ForBusinesses.tsx |
| F19 | "How you will look" card: business name, what you offer, where, a one-line pitch "we shape together after the call" | general | https://englishjobsgermany.com/for-businesses | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ForBusinesses.tsx |
