# Factsheet — eg031-role-spotlight-financial-controller

Salary data: Federal Employment Agency (Bundesagentur für Arbeit), Entgeltatlas, occupation code KldB 72234
(group 722 "Rechnungswesen, Controlling und Revision", subgroup Controlling, level 4 "Experte" = highly complex tasks,
normally a university degree). BERUFENET files "Controller/in" (id 51002) under KldB 72234. Median gross monthly pay of
full-time employees subject to social insurance, latest data (68,307 employees, Germany). Source 1 = the Entgeltatlas
data service (the API behind the official Entgeltatlas), source 2 = the official Entgeltatlas page where the same table
is shown.
Script rounds: €6,611 → "about 6,600", €5,234 → "about 5,200", München €7,584 → "about 7,600", Frankfurt am Main
€7,275 → "about 7,300", Berlin €6,153 → "about 6,200".
Chart axis on screen: €4,500 to €8,500 a month (scale only, not a fact).

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F0 | Controller/in belongs to occupation code KldB 72234 | official | https://rest.arbeitsagentur.de/infosysbub/bnet/pc/v1/berufe/51002 | https://web.arbeitsagentur.de/berufenet/beruf/51002 |
| F1 | Controlling, expert level, Germany: median gross pay €6,611 a month (full time) — "about 6,600" | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/72234 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F2 | Same group: lower quartile €5,234, upper quartile €7,964 a month — a quarter under about 5,200 | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/72234 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F3 | Median by city (same group): München €7,584 (about 7,600), Frankfurt am Main €7,275 (about 7,300), Berlin €6,153 (about 6,200) | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/72234 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F4 | Regular EU Blue Card minimum gross salary 2026: €50,700 a year, adjusted every year. €5,234 × 12 = €62,808, above it | official | https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/iss-en/issue-03-2026/blue-card | https://stockholm.diplo.de/resource/blob/2598496/ba3ba9dd58bc040bea17eefa2c14895e/mb-blaue-karte-18g-neu-singles--data.pdf |
| F5 | The line is set to rise to €53,100 a year in January 2027 (50 % of the 2027 pension contribution ceiling of €106,200); €62,808 is above it too | official | https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/bundeskabinett-beschliesst-sozialversicherungsrechengroessen-2027.html | https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/261008-bundeskabinett-sv-rechengroessen-2027.html |
| F6 | 18,363 active jobs ("over 18,000") and 307 jobs with visa sponsorship on englishjobsgermany.com (snapshot 24 Dec 2026) | db | state/data/2026-12-24.json | jobs_active_total + jobs_visa_sponsorship_total (latest.json, generated 2026-12-24) |
