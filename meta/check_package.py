#!/usr/bin/env python3
"""Script-package checker. Must print PASS before a package is pushed.

  python meta/check_package.py videos/<id> [--allow-repeat]

Errors (FAIL) block the package; warnings are printed but don't block.
"""
import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
from textutil import ROOT, norm_words, narration, parse_script, sentences, load_pron, apply_pron  # noqa: E402

ID_RE = re.compile(r"^eg\d{3}-[a-z0-9]+(?:-[a-z0-9]+)*$")
OFFICIAL = ("make-it-in-germany.com", "bamf.de", "auswaertiges-amt.de", "arbeitsagentur.de", "destatis.de",
            "bundesregierung.de", "daad.de", "bmas.de", "bmi.bund.de", "bundesfinanzministerium.de",
            "europa.eu", "gesetze-im-internet.de", "berlin.de", "service.berlin.de", "anabin.kmk.org",
            "uni-assist.de", "hochschulkompass.de", "bund.de", "deutsche-rentenversicherung.de", "elster.de",
            "bzst.de", "gov.de")
HYPE = ("insane", "crazy", "game-changer", "game changer", "secret", "hack", "you won't believe", "guaranteed",
        "mind-blowing", "unbelievable", "shocking", "100% sure")
SECTIONS = {"short": ["HOOK", "PROBLEM", "ANSWER", "CTA", "LOOP"],
            "long": ["HOOK", "THIS WEEK", "HOW TO USE IT", "CTA", "LOOP"]}
OPTIONAL = {"long": ["NEW ON THE SITE"]}
SCENE_TYPES = {"hook", "stat", "list", "steps", "jobs", "compare", "bars", "salary", "image", "quote", "cta"}
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", re.I)
PHONE = re.compile(r"(?:\+|00)\d[\d \-/()]{7,}\d")
NUM = re.compile(r"\d[\d,.]*")

errors, warns = [], []


def err(m):
    errors.append(m)


def warn(m):
    warns.append(m)


def domain(u):
    try:
        h = urlparse(u if "://" in u else "https://" + u).hostname or ""
    except ValueError:
        return ""
    return h[4:] if h.startswith("www.") else h


def is_official(d):
    return any(d == o or d.endswith("." + o) for o in OFFICIAL) or d.endswith(".gov") or \
        re.search(r"(^|\.)(uni-[\w-]+|tu-[\w-]+|[\w-]*hochschule[\w-]*|[\w-]+-university)\.de$", d) or \
        re.search(r"(^|\.)(tum|lmu|kit|rwth-aachen|fu-berlin|hu-berlin|tu-berlin)\.de$", d)


def numbers_in(text):
    out = set()
    text = re.sub(r"(\d+)\s?[kK]\b", lambda m: str(int(m.group(1)) * 1000), text)  # 60k -> 60000
    for m in NUM.findall(text):
        m = m.rstrip(".,")
        v = m.replace(",", "")
        if v and v.replace(".", "").isdigit():
            out.add(v)
    return out


def check_script(pkg, fmt, limits):
    p = pkg / "script.md"
    secs = parse_script(p)
    names = [s for s, _ in secs]
    need = SECTIONS[fmt]
    for s in need:
        if s not in names:
            err(f"script.md: missing section [{s}]")
    allowed = set(need) | set(OPTIONAL.get(fmt, []))
    for s in names:
        if s not in allowed:
            err(f"script.md: unknown section [{s}] (allowed: {', '.join(sorted(allowed))})")
    order = [s for s in names if s in need]
    if order != [s for s in need if s in order]:
        err(f"script.md: sections out of order: {order}")
    for s, t in secs:
        if not t.strip():
            err(f"script.md: section [{s}] is empty")

    text = " ".join(t for _, t in secs)
    n = len(norm_words(narration(p)))
    if not limits["min_words"] <= n <= limits["max_words"]:
        err(f"script.md: {n} spoken words, need {limits['min_words']}–{limits['max_words']} for {fmt}")
    for sent in sentences(text):
        w = len(sent.split())
        if w > 16:
            warn(f"long sentence ({w} words): {sent[:70]}…")
    low = text.lower()
    for h in HYPE:
        if re.search(rf"\b{re.escape(h)}\b", low):
            err(f"script.md: hype word '{h}'")
    if not re.search(r"\b(you|your|you're|you'll)\b", low):
        err("script.md: never talks to 'you'")
    if len(re.findall(r"\b\w+'(?:s|re|ll|t|ve|d|m)\b|\b\w+’(?:s|re|ll|t|ve|d|m)\b", text)) < 2:
        warn("script.md: few contractions — sounds stiff")
    first = secs[0][1].lower() if secs else ""
    if re.match(r"\s*(hi|hello|hey|welcome|in this video|today we)", first):
        err("script.md: weak hook — don't start with a greeting or 'in this video'")
    cta = dict(secs).get("CTA", "")
    if "englishjobsgermany" not in cta.lower().replace(" ", "") and "english jobs germany" not in cta.lower():
        err("script.md: [CTA] must name englishjobsgermany.com")
    loop = dict(secs).get("LOOP", "")
    if "?" not in loop:
        err("script.md: [LOOP] must ask the viewer a question")
    return text


DOMAIN_RE = re.compile(r"\b((?:[a-z0-9-]+\.)+(?:de|com|eu|org|gov|net))\b")


def spoken_domains(text):
    """Domains written in a text ("bamf.de")."""
    return {d.removeprefix("www.") for d in DOMAIN_RE.findall(text.lower())}


def official_named(text):
    """Official sites a script names, written ("make-it-in-germany.com") or spoken ("make it in germany dot com")."""
    flat = re.sub(r"[\s-]+", "", re.sub(r"\s+dot\s+", ".", text.lower()))
    found = {o for o in OFFICIAL if o.replace("-", "") in flat}
    return found | {d for d in spoken_domains(text) if is_official(d)}


def check_official_pointer(pkg, m, script_text):
    """Visa/tax/legal videos: don't just say "check the official page" — name it (owner, 2026-12-23).
    The script says the official site by name, the video shows it on screen, and the description's
    "Rules can change" line links it. Third-party sources are listed only in the description."""
    named = spoken_domains(script_text)
    official_said = official_named(script_text)
    if m["sensitive"]:
        if not official_said:
            err("script.md: sensitive video must name the official site to check, e.g. 'check make-it-in-germany.com' "
                "(only government/official sites are said in the script)")
        cues = (pkg / "cues.json").read_text().lower()
        if official_said and not any(d in cues or d.replace("-", "") in cues.replace("-", "") for d in official_said):
            err(f"cues.json: show the official site on screen too ({', '.join(sorted(official_said))})")
        line = next((x for x in m["description"].splitlines() if "rules can change" in x.lower()), "")
        if not any(is_official(d) for d in spoken_domains(line)):
            err("metadata.json: the 'Rules can change' line must link the official page, e.g. "
                "'Rules can change — check the official page before you apply: https://www.make-it-in-germany.com/…'")
    for d in sorted(named - official_said - {"englishjobsgermany.com"}):
        err(f"script.md: '{d}' is not an official site — put third-party sources in the description only")


def check_factsheet(pkg):
    p = pkg / "factsheet.md"
    rows, text = [], p.read_text()
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 4 and re.fullmatch(r"F\d+", cells[0]):
            rows.append(cells + [""] * (5 - len(cells)))
    if not rows:
        err("factsheet.md: no fact rows (| F1 | fact | type | source 1 | source 2 |)")
    for fid, fact, typ, s1, s2, *_ in rows:
        typ = typ.lower()
        if typ == "db":
            if "state/data/" not in s1:
                err(f"factsheet {fid}: db fact needs source 1 = state/data/<date>.json")
            continue
        if typ not in ("general", "official"):
            err(f"factsheet {fid}: type must be general, official or db (got '{typ}')")
            continue
        d1, d2 = domain(s1), domain(s2)
        if not s1.startswith("http") or not s2.startswith("http"):
            err(f"factsheet {fid}: needs 2 source URLs")
        elif d1 == d2:
            err(f"factsheet {fid}: both sources are {d1} — need 2 different sites")
        if typ == "official" and not (is_official(d1) or is_official(d2)):
            err(f"factsheet {fid}: 'official' fact but neither source is an official site ({d1}, {d2})")
    return text


BASIC_TRANSITIONS = {"lift", "push", "slide", "zoom", "wipe", "flap"}


def check_motion(scenes, fmt):
    """Owner, 24 Dec: every video uses the kit's VFX and seamless transitions, not just the basics.
    Names must exist in render/remotion/kit_names.json (made by render/remotion/tools/listNames.tsx)."""
    names = json.loads((ROOT / "render" / "remotion" / "kit_names.json").read_text())
    vfx_ok = {n for group in names["vfx"].values() for n in group} | {"none"}
    for i, s in enumerate(scenes):
        if s.get("vfx") and s["vfx"] not in vfx_ok:
            err(f"cues.json scene {i}: unknown vfx '{s['vfx']}' (see render/remotion/kit_names.json)")
        if s.get("transition_in") and s["transition_in"] not in names["transitions"]:
            err(f"cues.json scene {i}: unknown transition_in '{s['transition_in']}'")
        if s.get("icon") and s["icon"] not in names["objects"]:
            warn(f"cues.json scene {i}: icon '{s['icon']}' has no object (falls back to a pictogram)")
    with_vfx = [s for s in scenes if s.get("vfx") and s["vfx"] != "none"]
    seamless = [s for s in scenes[1:] if s.get("transition_in") and s["transition_in"] not in BASIC_TRANSITIONS]
    need_vfx, need_tr = (2, 2) if fmt == "short" else (4, 4)
    if scenes and not (scenes[0].get("vfx") and scenes[0]["vfx"] != "none"):
        err("cues.json: the hook needs a 'vfx' (AGENTS.md → Job: video → motion pass)")
    if len(with_vfx) < need_vfx:
        err(f"cues.json: {len(with_vfx)} scenes with 'vfx', need ≥ {need_vfx} for {fmt} (motion pass)")
    if len(seamless) < need_tr:
        err(f"cues.json: {len(seamless)} seamless 'transition_in', need ≥ {need_tr} for {fmt} "
            f"(any name in kit_names.json except {', '.join(sorted(BASIC_TRANSITIONS))})")


def check_cues(pkg, fmt, script_text, fact_text):
    c = json.loads((pkg / "cues.json").read_text())
    if c.get("format") != fmt:
        err(f"cues.json: format '{c.get('format')}' != metadata format '{fmt}'")
    spoken = norm_words(apply_pron(script_text, load_pron()))
    pos, shown = 0, []

    def find(phrase, start):
        ws = norm_words(apply_pron(phrase, load_pron()))
        if not ws:
            return -1
        for i in range(start, len(spoken) - len(ws) + 1):
            if spoken[i:i + len(ws)] == ws:
                return i
        return -1

    scenes = c.get("scenes") or []
    check_motion(scenes, fmt)
    if len(scenes) < 4:
        err(f"cues.json: only {len(scenes)} scenes, need ≥ 4")
    if scenes and scenes[0].get("type") != "hook":
        err("cues.json: first scene must be a hook")
    if not any(s.get("type") == "cta" for s in scenes):
        err("cues.json: needs a cta scene")
    for i, s in enumerate(scenes):
        t = s.get("type")
        if t not in SCENE_TYPES:
            err(f"cues.json scene {i}: unknown type '{t}'")
        on = s.get("on", "")
        at = find(on, pos)
        if at < 0:
            err(f"cues.json scene {i} ({t}): 'on' phrase \"{on}\" not found in the script after the previous scene")
        else:
            pos = at
        for it in s.get("items", []) + s.get("jobs", []) + s.get("bars", []):
            if it.get("on") and find(it["on"], pos) < 0:
                err(f"cues.json scene {i}: item 'on' \"{it['on']}\" not found after the scene start")
        shown.append(json.dumps(s, ensure_ascii=False))
        if t == "image":
            src = pkg / s.get("src", "")
            if not src.is_file():
                err(f"cues.json scene {i}: image {s.get('src')} not found")
    # numbers on screen must be in the factsheet
    facts = numbers_in(fact_text)
    scr = numbers_in(" ".join(shown).replace('"on":', ""))
    for n in sorted(scr):
        if n not in facts and n not in {"0", "1", "2", "3", "4", "5"}:
            err(f"cues.json: on-screen number {n} is not in factsheet.md")
    nums = len(numbers_in(" ".join(json.dumps({k: v for k, v in s.items() if k != "on"}) for s in scenes)))
    if fmt == "short" and nums < 3:
        warn(f"cues.json: only {nums} numbers on screen (aim ≥ 3)")
    th = c.get("thumbnail") or {}
    if not th.get("words") or len(th["words"].split()) > 4:
        err("cues.json: thumbnail.words needs 1–4 words")
    return c


def check_meta(pkg, vid):
    m = json.loads((pkg / "metadata.json").read_text())
    for k in ("id", "slot", "format", "sensitive", "title", "description", "tags", "category_id",
              "pinned_comment", "instagram", "link"):
        if k not in m:
            err(f"metadata.json: missing '{k}'")
    if errors:
        return m
    if m["id"] != vid:
        err(f"metadata.json: id '{m['id']}' != folder '{vid}'")
    cal = json.loads((ROOT / "config" / "calendar.json").read_text())
    slots = {s["id"] for s in cal["slots"].values()} | {s["id"] for s in cal.get("special_slots", {}).values()}
    if m["slot"] not in slots:
        err(f"metadata.json: slot '{m['slot']}' not in the locked calendar {sorted(slots)}")
    if m["slot"] not in vid:
        err(f"metadata.json: slot '{m['slot']}' should be in the id ({vid})")
    if m["format"] not in ("short", "long"):
        err("metadata.json: format must be short or long")
    if m["category_id"] != "27":
        err("metadata.json: category_id is locked to 27 (Education)")
    t = m["title"]
    limit = 60 if m["format"] == "short" else 70
    if not 20 <= len(t) <= limit:
        err(f"metadata.json: title is {len(t)} chars, need 20–{limit}")
    caps = [w for w in re.findall(r"[A-Za-z]{2,}", t) if w.isupper() and w not in ("EU", "IT", "CV", "UX", "AI", "USA", "UK", "DAAD", "BAMF", "ID")]
    if len(caps) > 1:
        err(f"metadata.json: more than one CAPS word in title: {caps}")
    if "#shorts" in t.lower():
        err("metadata.json: no #shorts in the title")
    for h in HYPE:
        if h in t.lower():
            err(f"metadata.json: hype word '{h}' in title")
    tags = m["tags"]
    # YouTube's own count (limit 500): commas between tags + quotes around multi-word tags. Use it fully.
    chars = sum(len(x) + (2 if " " in x else 0) for x in tags) + max(len(tags) - 1, 0)
    if not 450 <= chars <= 500:
        err(f"metadata.json: tags are {chars} characters as YouTube counts them, need 450–500 "
            "(pick more from state/data/tags.json → your slot)")
    if len({x.strip().lower() for x in tags}) != len(tags):
        err("metadata.json: duplicate tags")
    if any(len(x) > 60 or "#" in x or "," in x for x in tags):
        err("metadata.json: a tag is over 60 characters or contains # or ,")
    d = m["description"]
    if "utm_campaign=" + vid not in d or "utm_campaign=" + vid not in m["link"]:
        err("metadata.json: description and link need the tracked link (python meta/utm.py <id> youtube)")
    if m["sensitive"]:
        if "rules can change" not in d.lower():
            err("metadata.json: sensitive video — description needs 'Rules can change …'")
        if "not legal" not in d.lower():
            err("metadata.json: sensitive video — description needs 'Not legal or tax advice.'")
    if not m["pinned_comment"].strip().endswith("?"):
        err("metadata.json: pinned_comment must be a question")
    loc = (m.get("localizations") or {}).get("hi")
    if loc is None:
        warn("metadata.json: no localizations.hi (Hindi title/description) — India is our biggest audience")
    elif not loc.get("title") or len(loc["title"]) > 100:
        err("metadata.json: localizations.hi.title must be 1–100 characters")
    ig = m["instagram"]
    if not ig.get("caption"):
        err("metadata.json: instagram.caption is empty")
    if not 3 <= len(ig.get("hashtags", [])) <= 8:
        err("metadata.json: instagram.hashtags needs 3–8")
    return m


def check_privacy(pkg):
    for f in pkg.rglob("*"):
        if f.suffix in (".md", ".json") and f.is_file():
            txt = f.read_text(errors="ignore")
            for e in EMAIL.findall(txt):
                if not e.endswith(("noreply.github.com", ".example")):
                    err(f"{f.name}: contains an email address — no personal data")
            if PHONE.search(txt):
                err(f"{f.name}: contains a phone number — no personal data")


def check_repeat(vid, slot):
    vids = json.loads((ROOT / "state" / "videos.json").read_text()).get("videos", [])
    slug = vid.split("-", 1)[1]
    for v in vids:
        if v.get("id") != vid and v.get("id", "").split("-", 1)[-1] == slug:
            err(f"repeat: {v['id']} already used this topic")
        if v.get("id") == vid and v.get("status") == "live":
            err(f"{vid} is already live")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--allow-repeat", action="store_true")
    a = ap.parse_args()
    pkg = Path(a.pkg).resolve()
    # the Sunday teaser lives in videos/<id>/teaser/ and its id is <id>-teaser
    vid = pkg.parent.name + "-teaser" if pkg.name == "teaser" else pkg.name
    if not ID_RE.match(vid):
        err(f"folder name '{vid}' must look like eg014-living-anmeldung")
    for f in ("script.md", "factsheet.md", "cues.json", "metadata.json", "assets_sources.md"):
        if not (pkg / f).is_file():
            err(f"missing {f}")
    if errors:
        return report()
    ch = json.loads((ROOT / "config" / "channel.json").read_text())
    try:
        m = check_meta(pkg, vid)
        fmt = m.get("format", "short")
        if fmt not in ch["formats"]:
            fmt = "short"
        script_text = check_script(pkg, fmt, ch["formats"][fmt])
        check_official_pointer(pkg, m, script_text)
        fact_text = check_factsheet(pkg)
        check_cues(pkg, fmt, script_text, fact_text)
        check_privacy(pkg)
        if not a.allow_repeat:
            check_repeat(vid, m.get("slot"))
        if fmt == "long":
            if not (pkg / "teaser").is_dir():
                err("long video needs a teaser/ Short package")
    except json.JSONDecodeError as e:
        err(f"bad JSON: {e}")
    return report()


def report():
    for w in warns:
        print("warn:", w)
    for e in errors:
        print("FAIL:", e)
    print("PASS" if not errors else f"FAIL ({len(errors)} errors)")
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
