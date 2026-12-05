# Factsheet — eg007-product-services-lawyer

Snapshot: `state/data/2026-12-05.json` (= latest.json, generated 2026-12-05 13:14 UTC; englishjobsgermany.com database,
public job-ad fields only). All numbers are "on englishjobsgermany.com", never "in Germany". Window = 7 days.
Munich = "Munich, Germany" (456) + "München, Germany" (178) in top_cities_new: the same city spelled two ways.
The service: from `services_new` / `services_all` (the business's own public listing). Only its listing name, its
summary, its categories and "cities: all" are used. Not said: prices, its "ready-made GmbH" offer, any result or
success claim, any contact details. Site features: the live Services page and its code in the website repo (read-only):
packages/frontend/src/page-components/ServicesDirectory.tsx and components/services/MoveHero.tsx.

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | 3,353 new jobs in the last 7 days (jobs_new_window) | db | state/data/2026-12-05.json | |
| F2 | 7,245 active jobs (jobs_active_total) | db | state/data/2026-12-05.json | |
| F3 | Berlin: 772 new jobs in 7 days, the most of any city | db | state/data/2026-12-05.json | |
| F4 | Munich: 634 new jobs in 7 days (456 + 178), second | db | state/data/2026-12-05.json | |
| F5 | Hamburg: 194 new jobs in 7 days, third | db | state/data/2026-12-05.json | |
| F6 | 289 active jobs offer visa sponsorship (jobs_visa_sponsorship_total) | db | state/data/2026-12-05.json | |
| F7 | 124 visa-sponsorship jobs are new this week (jobs_visa_sponsorship_new) | db | state/data/2026-12-05.json | |
| F8 | 570 active jobs offer relocation support | db | state/data/2026-12-05.json | |
| F9 | 630 active jobs are remote | db | state/data/2026-12-05.json | |
| F10 | 733 active jobs are entry level | db | state/data/2026-12-05.json | |
| F11 | services_total = 1: the Services page has 1 listing, new this week (created 2026-12-04) | db | state/data/2026-12-05.json | |
| F12 | Listing "Foreigners Lawyer Alexander von Engelhardt": German/American business immigration lawyer; brings SMEs, artists & freelancers to Germany and incorporates their companies; categories immigration-lawyers + freelancing; cities: all | db | state/data/2026-12-05.json | https://englishjobsgermany.com/services?s=foreigners-lawyer-alexander-von-engelhardt |
| F13 | Services page title "Help for your move"; info text: every business pays to be listed, each is checked before it goes live; matching city/situation first | general | https://englishjobsgermany.com/services | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/ServicesDirectory.tsx |
| F14 | "Your move" panel: Moving to (city), I'm (situation), Speak German; filters: type of service; meet Any / In person / Online; outside Germany → online services first | general | https://englishjobsgermany.com/services | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/components/services/MoveHero.tsx |
| F15 | Service types include Immigration lawyers, Relocation help, Tax advisers, Freelancing and business setup | general | https://englishjobsgermany.com/services | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/data/serviceCatalog.ts |
| F16 | A listing shows About, What they help with, Details (works in, etc.) | general | https://englishjobsgermany.com/services | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/components/services/ServiceDetailPanel.tsx |
