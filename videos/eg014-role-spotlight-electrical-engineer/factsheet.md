# Factsheet — eg014-role-spotlight-electrical-engineer

Salary data: Federal Employment Agency (Bundesagentur für Arbeit), Entgeltatlas, occupation code KldB 26304
(group 263 "Elektrotechnik", without specialisation, level 4 "Experte" = highly complex tasks, normally a university
degree = "degree-level"), median gross monthly pay of full-time employees subject to social insurance, latest data
(40,493 employees, Germany). Source 1 = the Entgeltatlas data service (the API behind the official Entgeltatlas),
source 2 = the official Entgeltatlas page where the same table is shown. The upper quartile for Germany is above the
contribution ceiling (€8,050) and not published as a number, so the video uses only the lower quartile and the median.
Script rounds: €7,238 → "about 7,200", €5,871 → "about 5,900", Hamburg €7,918 → "about 7,900",
München (city) €7,836 → "about 7,800", Berlin €6,598 → "about 6,600".
Chart axis on screen: €4,000 to €8,000 a month (scale only, not a fact).

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | Electrical engineering, expert/degree level, Germany: median gross pay €7,238 a month (full time) — "about 7,200" | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/26304 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F2 | Same group: lower quartile €5,871 a month — a quarter earn under about 5,900 | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/26304 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F3 | Median by region (same group): Hamburg €7,918 (about 7,900), München city €7,836 (about 7,800), Berlin €6,598 (about 6,600) | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/26304 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F4 | Regular EU Blue Card minimum gross salary 2026: €50,700 a year, adjusted every year. €5,871 × 12 = €70,452, above it | official | https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/iss-en/issue-03-2026/blue-card | https://stockholm.diplo.de/resource/blob/2598496/ba3ba9dd58bc040bea17eefa2c14895e/mb-blaue-karte-18g-neu-singles--data.pdf |
| F5 | The line is set to rise in January 2027 (it is 50 % of the pension contribution ceiling; the 2027 ceiling is €106,200) | official | https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/bundeskabinett-beschliesst-sozialversicherungsrechengroessen-2027.html | https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/261008-bundeskabinett-sv-rechengroessen-2027.html |
| F6 | 3,389 active technical jobs and 335 jobs with visa sponsorship on englishjobsgermany.com | db | state/data/2026-12-16.json | top_categories + jobs_visa_sponsorship_total (latest.json, generated 2026-12-16) |
