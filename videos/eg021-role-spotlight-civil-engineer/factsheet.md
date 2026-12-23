# Factsheet — eg021-role-spotlight-civil-engineer

Salary data: Federal Employment Agency (Bundesagentur für Arbeit), Entgeltatlas, occupation code KldB 31104
(group 311 "Bauplanung und -überwachung", without specialisation, level 4 "Experte" = highly complex tasks, normally a
university degree = "degree-level"). BERUFENET files "Ingenieur/in - Bau" (civil engineer) under KldB 31104. Median
gross monthly pay of full-time employees subject to social insurance, latest data (48,207 employees, Germany).
Source 1 = the Entgeltatlas data service (the API behind the official Entgeltatlas), source 2 = the official
Entgeltatlas page where the same table is shown.
Script rounds: €6,038 → "about 6,000", €4,932 → "about 4,900", €7,324 → "about 7,300", Düsseldorf €6,809 →
"about 6,800", Stuttgart €6,543 → "about 6,500", Berlin €5,786 → "about 5,800".
Chart axis on screen: €4,000 to €8,000 a month (scale only, not a fact).

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F0 | Civil engineer ("Ingenieur/in - Bau") belongs to occupation code KldB 31104 | official | https://rest.arbeitsagentur.de/infosysbub/bnet/pc/v1/berufe/58576 | https://web.arbeitsagentur.de/berufenet/beruf/58576 |
| F1 | Construction planning/civil engineering, expert/degree level, Germany: median gross pay €6,038 a month (full time) — "about 6,000" | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/31104 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F2 | Same group: lower quartile €4,932, upper quartile €7,324 a month — a quarter under about 4,900, a quarter over about 7,300 | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/31104 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F3 | Median by city (same group): Düsseldorf €6,809 (about 6,800), Stuttgart €6,543 (about 6,500), Berlin €5,786 (about 5,800) | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/31104 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F4 | Regular EU Blue Card minimum gross salary 2026: €50,700 a year, adjusted every year. €4,932 × 12 = €59,184, above it | official | https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/iss-en/issue-03-2026/blue-card | https://stockholm.diplo.de/resource/blob/2598496/ba3ba9dd58bc040bea17eefa2c14895e/mb-blaue-karte-18g-neu-singles--data.pdf |
| F5 | The line is set to rise in January 2027 (it is 50 % of the pension contribution ceiling; the 2027 ceiling is €106,200) | official | https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/bundeskabinett-beschliesst-sozialversicherungsrechengroessen-2027.html | https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/261008-bundeskabinett-sv-rechengroessen-2027.html |
| F6 | 8,174 active technical jobs and 311 jobs with visa sponsorship on englishjobsgermany.com | db | state/data/2026-12-23.json | top_categories + jobs_visa_sponsorship_total (latest.json, generated 2026-12-23) |
