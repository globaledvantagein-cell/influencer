# Factsheet — eg036-jobs-week-bmw-sap-berlin

Snapshot: `state/data/latest.json` = `state/data/2026-12-27.json` (generated 2026-12-27 11:05 UTC, window 7 days). Quoted as "on englishjobsgermany.com".
Job fields are public job-ad fields only (company, title, city, level, German required). No personal data, no recruiter names.
Each job was also checked on its live englishjobsgermany.com record (the site's own job API, 27 Dec 2026): same title, company, city, german_required = false, no salary stated, visa_sponsorship = false.

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | Security Engineer Infotainment (f/m/x), BMW AG, Ulm, Mid level, german_required = false, added to the site 2026-12-27; https://englishjobsgermany.com/jobs/6b30abdd883dc7772af05f5d | db | state/data/2026-12-27.json | |
| F2 | The BMW listing on englishjobsgermany.com has relocation_support = true (live site record, 27 Dec 2026). Script: "The listing offers relocation support" | db | state/data/2026-12-27.json | |
| F3 | Physical AI Open Source Product Manager (f/m/d), R&I Autonomous & Physical AI Exploration team, SAP SE, Potsdam, german_required = false, added 2026-12-27; https://englishjobsgermany.com/jobs/6b30ac7a883dc7772af05f83 | db | state/data/2026-12-27.json | |
| F4 | Transfer Pricing Manager, Springer Nature AG & Co. KGaA, Berlin, german_required = false, added 2026-12-27; ad text: "Location: Berlin - Hybrid, Permanent"; https://englishjobsgermany.com/jobs/6b30b316883dc7772af060fd | db | state/data/2026-12-27.json | |
| F5 | Bartender - HRC Berlin, Hard Rock Cafe Germany, Berlin, german_required = false, added 2026-12-27; https://englishjobsgermany.com/jobs/6b30b319883dc7772af06102 | db | state/data/2026-12-27.json | |
| F6 | jobs_active_total = 21,601 on englishjobsgermany.com (snapshot 27 Dec 2026). Script: "over 21,000 jobs on the site" | db | state/data/2026-12-27.json | |
| F7 | jobs_new_window = 16,386 new jobs in the last 7 days; the 300 newest were added on 26 and 27 Dec (supports "new jobs land every day") | db | state/data/2026-12-27.json | |

No salary is quoted: none of these ads lists one. No visa claim: none of the four is marked visa sponsorship.
"New" = new on englishjobsgermany.com (added 27 Dec), not the date the employer first posted the ad.
