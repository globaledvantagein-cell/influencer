# Content calendar (locked)

The machine-readable copy is `config/calendar.json`. Change both together, and only when the owner asks.
Times are Europe/Berlin.

| Day | Slot id | Format | What it is | Main source |
|---|---|---|---|---|
| Mon | `jobs-week` | Short 35–55 s | "English-speaking jobs this week": 3–5 real roles from our DB (city, role, salary if listed) | `state/data/` snapshot |
| Tue | `career-guide` | Short 35–55 s | One practical career tip for Germany: German-style CV, cover letter, interview, salary talk, notice periods | 2 sources |
| Wed | `news` | Short 35–55 s | The most important Germany job/visa/immigration news of the week, and what it means for you | 2 sources, 1 official |
| Thu | `role-spotlight` | Short 35–55 s | One role: what it pays, where the jobs are, which skills, how many open on our site | official salary data + DB |
| Fri | `study` | Short 35–55 s | Studying in Germany: English-taught programmes, top universities for a field, student-job rules | university / DAAD + 1 more |
| Sat | `living` | Short 35–55 s | Moving and living: Anmeldung, Blue Card, Chancenkarte, tax class, health insurance, housing | 2 sources, 1 official |
| Sun | `product` | **Long 2–4 min, 16:9** + a 30–55 s vertical teaser Short | englishjobsgermany.com: newly onboarded services, new features, how to use the site, the week's numbers | DB snapshot + site |

## Event rule: new service onboarded

When `data/fetch.py` finds a new service in the database:

1. It is the lead story of the next Sunday product video.
2. Instagram gets a single-image "New on englishjobsgermany.com" post the same day (if the approval phase is over).
3. No extra YouTube Short — one Short a day is the cap.

## Rotation inside a slot

Each slot keeps a topic list in `state/topics.json`. Never repeat a topic within 8 weeks
(`state/videos.json` is checked). News beats the rotation: on Wednesday always pick the week's real news.

## Instagram (on top of the Reels)

Every Short is also posted as a Reel. Plus image posts — see `INSTAGRAM_POSTS.md`:

| Day | Post |
|---|---|
| Mon | Carousel: "Jobs this week" (from the DB snapshot) |
| Wed | Single image or carousel: news explained |
| Fri | Carousel: tips / checklist (save-worthy) |
| any | "New on the site" post when a service is onboarded |
