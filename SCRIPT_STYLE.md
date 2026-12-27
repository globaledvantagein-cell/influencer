# SCRIPT_STYLE.md — how scripts must sound

Our viewer: an English speaker who wants to work, study or already lives in Germany. Often stressed about
visas, German bureaucracy, or finding a job without fluent German. We're the calm friend who already figured it out.

## Voice

- Talk to **"you"**. Contractions always ("you're", "it's", "don't").
- Sentences of **5–12 words**. One idea per sentence. A long sentence gets split.
- Plain words. German terms are said once in German, then explained: "the Anmeldung — your address registration."
- No hype words: *insane, crazy, game-changer, secret, hack, you won't believe, guaranteed*.
- Numbers the way people say them: "about four thousand euros a month", not "€4,012.50/mo".
  Keep the exact number in `factsheet.md`; the script may round it ("about", "just over").
- One reaction word per section: "Here's the thing.", "Honestly?", "Good news.", "Careful here."

## Shape of a Short (30–38 s target, 25–58 s allowed, 80–100 words)

**Shorter is a test (Mind, 27 Dec 2026):** ours ran 37–47 s, the winners in our niche are mostly ≤ 36 s. Our voice speaks about
2.7 words a second, so 80–100 words = 30–38 s. Cut a point, never a source, the official page or the CTA. Research judges it
on avg % viewed (goal ≥ 50 %).

**Frame 1 is the thumbnail in the Shorts feed:** the hook words are already on screen at frame 0 (the kit does
this for the first scene). No intro, no logo sting, no "welcome". The first spoken words carry the search phrase
when it fits ("Jobs in Germany without German…").

| Section | Seconds | Job |
|---|---|---|
| `[HOOK]` | 0–3 | A problem, a surprising number or an open loop ("Here's what nobody tells you about…"). Never "Hi guys" / "In this video". |
| `[PROBLEM]` | 3–12 | Why this is hard for people like you. |
| `[ANSWER]` | 12–30 | The steps, the numbers, the jobs. 2–4 concrete points. |
| `[CTA]` | last 5–8 | One action: "Find English-speaking jobs at English Jobs Germany dot com." |
| `[LOOP]` | final line | A question for the comments that also leads back to the hook. |

Emotion arc: **worry → curiosity → relief → confidence → question**.

**Hook style to rotate in (test from W50, Career Tuesday + Living):** the *relatable moment* hook: one real,
everyday situation a newcomer in Germany recognises, said in the first 3 seconds ("Your German boss says your
work is 'okay'. That's praise."). Then the rule/steps as usual. Only true, sourced facts, and our own scene,
never another creator's joke or line.

## Shape of the Sunday product video (2–4 min, 300–560 words)

`[HOOK]` → `[THIS WEEK]` (the week's numbers from our DB) → `[NEW ON THE SITE]` (onboarded services / features,
one section each) → `[HOW TO USE IT]` (a short walk-through) → `[CTA]` → `[LOOP]`.
Honest: say what the site doesn't do yet. Never invent features or numbers.

## Slot notes

- `jobs-week`: real roles only, from `state/data/latest.json`. Say city + role + one detail. No recruiter names.
- `news`: what happened, when, who decided, **what it means for you**, where to check. Rules can change — say it.
- `role-spotlight`: salary ranges from official sources, the open-job count from our DB.
- `career-guide` (test from W52): the **don't say / say instead** format for interview and salary-talk topics: one real interview question, the weak answer (the `compare` card marked ✕), then a better answer in our own words (✓) and why it works in Germany. Advice must come from the 2 sources, not from another creator's script.
- `study`: name the university and programme exactly as the university writes it.
- `living`: steps in order, with the office name and what to bring.

## Before / after

Before: "Today we're going to talk about the incredibly important Anmeldung process which every expat must complete."

After: "[HOOK] You moved to Germany. Now you can't even open a bank account. [PROBLEM] Here's the thing. Almost
everything needs your Anmeldung — your address registration. ..."

## Name the official page (owner, 2026-12-23)

Never just say "check the official page" — viewers don't know which one. In visa/tax/legal videos (`sensitive: true`):
- The script **names the official site** the viewer should check, as spoken words: "Check make it in germany dot com
  before you apply." Only government/official sites are said out loud (the list in `CLAUDE.md` §2 + `meta/check_package.py`).
- The same scene **shows the domain on screen** (e.g. a `cta`/`quote` line or a chip: `make-it-in-germany.com`).
- The description's "Rules can change" line **links the exact official page**.
- **Third-party sources** (Handbook Germany, news sites, blogs) are never said in the script: they go in the
  description's Sources list, each with its link. Every source in the description gets its full link.
`check_package.py` fails a package that breaks this.
