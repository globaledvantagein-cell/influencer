# Factsheet — eg026-role-spotlight-data-scientist

Salary data: Federal Employment Agency (Bundesagentur für Arbeit), Entgeltatlas, occupation code KldB 43104
(group 431 "Informatik", without specialisation, level 4 "Experte" = highly complex tasks, normally a university
degree). BERUFENET files "Data Scientist" (id 129987) under KldB 43104. Median gross monthly pay of full-time employees
subject to social insurance, latest data (25,870 employees, Germany). Source 1 = the Entgeltatlas data service (the API
behind the official Entgeltatlas), source 2 = the official Entgeltatlas page where the same table is shown.
Script rounds: €6,702 → "about 6,700", €5,413 → "about 5,400", München €7,970 → "about 8,000", Frankfurt am Main
€7,030 → "about 7,000", Berlin €6,767 → "about 6,800".
Chart axis on screen: €5,000 to €8,500 a month (scale only, not a fact).

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F0 | Data Scientist belongs to occupation code KldB 43104 | official | https://rest.arbeitsagentur.de/infosysbub/bnet/pc/v1/berufe/129987 | https://web.arbeitsagentur.de/berufenet/beruf/129987 |
| F1 | Computer science without specialisation, expert level, Germany: median gross pay €6,702 a month (full time) — "about 6,700" | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/43104 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F2 | Same group: lower quartile €5,413, upper quartile €7,969 a month — a quarter under about 5,400 | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/43104 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F3 | Median by city (same group): München €7,970 (about 8,000), Frankfurt am Main €7,030 (about 7,000), Berlin €6,767 (about 6,800) | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/43104 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F4 | Regular EU Blue Card minimum gross salary 2026: €50,700 a year, adjusted every year. €5,413 × 12 = €64,956, above it | official | https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/iss-en/issue-03-2026/blue-card | https://stockholm.diplo.de/resource/blob/2598496/ba3ba9dd58bc040bea17eefa2c14895e/mb-blaue-karte-18g-neu-singles--data.pdf |
| F5 | The line is set to rise to €53,100 a year in January 2027 (50 % of the 2027 pension contribution ceiling of €106,200); €64,956 is above it too | official | https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/bundeskabinett-beschliesst-sozialversicherungsrechengroessen-2027.html | https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/261008-bundeskabinett-sv-rechengroessen-2027.html |
| F6 | 10,313 active technical jobs and 307 jobs with visa sponsorship on englishjobsgermany.com (snapshot 24 Dec 2026) | db | state/data/2026-12-24.json | top_categories + jobs_visa_sponsorship_total (latest.json, generated 2026-12-24) |
