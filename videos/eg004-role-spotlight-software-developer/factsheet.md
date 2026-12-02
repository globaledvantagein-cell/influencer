# Factsheet — eg004-role-spotlight-software-developer

Salary data: Federal Employment Agency (Bundesagentur für Arbeit), Entgeltatlas, occupation code KldB 43414
"Berufe in der Softwareentwicklung — Experte" (highly complex tasks, normally a university degree = "degree-level"),
median gross monthly pay of full-time employees subject to social insurance, latest data (202,128 employees, Germany).
Source 1 = the Entgeltatlas data service (the API behind the official Entgeltatlas), source 2 = the official
Entgeltatlas page where the same table is shown. Private salary sites quote other numbers (different methods);
we use the official figure only. Script rounds: €6,301 → "about 6,300", €5,034 → "about 5,000", €7,723 → "7,700",
München €7,284 → "about 7,300", Berlin €6,913 → "about 6,900".
Chart axis on screen: €2,000 to €10,000 a month (scale only, not a fact).

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F1 | Software development, expert/degree level, Germany: median gross pay €6,301 a month (full time) — "about 6,300" | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/43414 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F2 | Same group: lower quartile €5,034, upper quartile €7,723 a month — half earn between about 5,000 and 7,700 | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/43414 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F3 | Median by city (same group): München €7,284 (about 7,300), Berlin €6,913 (about 6,900) | official | https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/43414 | https://web.arbeitsagentur.de/entgeltatlas/ |
| F4 | EU Blue Card lower salary line 2026 for shortage occupations incl. IT specialists: €45,934.20 a year (on screen €45,934; script "about 45,900"). The range in F2 (€60,408–€92,676 a year = ×12) is above it | official | https://stockholm.diplo.de/resource/blob/2598496/ba3ba9dd58bc040bea17eefa2c14895e/mb-blaue-karte-18g-neu-singles--data.pdf | https://www.gesetze-im-internet.de/aufenthg_2004/__18g.html |
| F5 | The line is set to rise in January 2027 (to €48,108.60, 45.3 % of the 2027 pension ceiling €106,200) | official | https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/bundeskabinett-beschliesst-sozialversicherungsrechengroessen-2027.html | https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/261008-bundeskabinett-sv-rechengroessen-2027.html |
| F6 | 4,904 active technical jobs on englishjobsgermany.com | db | state/data/2026-12-01.json | top_categories |
