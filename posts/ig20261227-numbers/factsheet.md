# Factsheet — ig20261227-numbers

All numbers are from our own database snapshot (`state/data/2026-12-26.json` = latest.json, generated 2026-12-26,
window 7 days), quoted as "on englishjobsgermany.com". Munich = "Munich, Germany" 465 + "München, Germany" 455 = 920.
Totals jumped this week because the site added job sources (owner confirmed via Mind, 24 Dec); the snapshot uses
the site's own GermanRequired=false filter.

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | 16,422 new jobs in the last 7 days (jobs_new_window) | db | state/data/latest.json | jobs_new_window |
| F2 | 21,423 active jobs (jobs_active_total) | db | state/data/latest.json | jobs_active_total |
| F3 | Berlin: 1,157 new jobs, the most of any city (top_cities_new) | db | state/data/latest.json | top_cities_new |
| F4 | Munich second with 920 (465 + 455), Hamburg 676 (top_cities_new) | db | state/data/latest.json | top_cities_new |
