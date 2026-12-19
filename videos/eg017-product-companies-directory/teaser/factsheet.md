# Factsheet — eg017-product-companies-directory

Snapshot: `state/data/2026-12-19.json` (= latest.json, generated 2026-12-19 09:58 UTC; englishjobsgermany.com database,
public job-ad fields only). All numbers are "on englishjobsgermany.com", never "in Germany". Window = 7 days.
Munich = "Munich, Germany" (317) + "München, Germany" (110) in top_cities_new: the same city spelled two ways.
Hamburg 142 is third ("Germany" with no city, 139, is not a city).
Company examples: `jobs_new_sample` (the 300 newest jobs, all created 2026-12-19, i.e. Saturday up to 09:58 UTC), so the
per-company counts are lower bounds ("at least"). Reflex Aerospace 13 (Berlin 11, München 2), ABOUT YOU 12 (Hamburg,
Berlin, Hamburg or Berlin), Döhler 6 (Darmstadt). All three are employers, not recruitment agencies.
Feature facts: the live page englishjobsgermany.com/directory and its code in the website repo (read-only):
app/directory/page.tsx, page-components/CompanyDirectory.tsx, components/layout/navLinks.ts.
Not said: the number of companies on the page (live count, not in our snapshot).

| id | fact | type | source 1 | source 2 |
|---|---|---|---|---|
| F11 | Reflex Aerospace added at least 13 jobs on Saturday 19 Dec, 11 in Berlin, 2 in Munich | db | state/data/2026-12-19.json | |
| F12 | ABOUT YOU added at least 12 jobs on Saturday 19 Dec, in Hamburg and Berlin | db | state/data/2026-12-19.json | |
| F14 | The Companies page (/directory, "Companies" in the menu) lists companies with open roles where German is not required; every company has open roles that we checked: the job ad does not ask for German | general | https://englishjobsgermany.com/directory | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/app/directory/page.tsx |
| F15 | Each company card shows its number of open roles and its cities; click a card to see its jobs | general | https://englishjobsgermany.com/directory | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/CompanyDirectory.tsx |
| F16 | City chips (Berlin, Munich, Hamburg, Frankfurt, Cologne, Stuttgart, Düsseldorf) each with a company count; sort "Most roles" or "A–Z"; "Search companies" box | general | https://englishjobsgermany.com/directory | https://github.com/globaledvantagein-cell/englishjobsgermany/blob/main/packages/frontend/src/page-components/CompanyDirectory.tsx |
