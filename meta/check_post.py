#!/usr/bin/env python3
"""Instagram post checker. Must print PASS before a post folder is pushed.

  python meta/check_post.py posts/<post-id>
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_package import EMAIL, PHONE, check_factsheet, errors, numbers_in, report, warns  # noqa: E402

ID_RE = re.compile(r"^ig\d{8}-[a-z0-9]+(?:-[a-z0-9]+)*$")
SLIDE_TYPES = {"cover", "job", "checklist", "stat", "salary", "mythfact", "news", "numbers", "cta"}
ROOT = Path(__file__).resolve().parents[1]


def main():
    pkg = Path(sys.argv[1]).resolve()
    if not ID_RE.match(pkg.name):
        errors.append(f"folder name '{pkg.name}' must look like ig20261207-jobs")
    for f in ("spec.json", "caption.md"):
        if not (pkg / f).is_file():
            errors.append(f"missing {f}")
    if errors:
        return report()
    spec = json.loads((pkg / "spec.json").read_text())
    slides = spec.get("slides") or []
    if not 1 <= len(slides) <= 10:
        errors.append(f"{len(slides)} slides, need 1–10")
    for i, sl in enumerate(slides):
        if sl.get("type") not in SLIDE_TYPES:
            errors.append(f"slide {i + 1}: unknown type '{sl.get('type')}'")
    if len(slides) > 1 and slides[-1].get("type") != "cta":
        warns.append("carousel doesn't end on a cta slide")
    caption = (pkg / "caption.md").read_text().strip()
    if len(caption) > 2200:
        errors.append(f"caption is {len(caption)} chars (Instagram max 2200)")
    tags = re.findall(r"#\w+", caption)
    if not 3 <= len(tags) <= 8:
        errors.append(f"caption has {len(tags)} hashtags, need 3–8")
    if "englishjobsgermany" not in caption.lower().replace(" ", ""):
        errors.append("caption must name englishjobsgermany.com (link in bio)")
    if "?" not in caption:
        warns.append("no question in the caption (comments drive reach)")
    text = json.dumps(spec, ensure_ascii=False)
    if EMAIL.search(text) or PHONE.search(text) or EMAIL.search(caption):
        errors.append("personal data (email/phone) in the post")
    # every number on a slide must be in the factsheet or the DB snapshot
    allowed = set()
    if (pkg / "factsheet.md").is_file():
        allowed |= numbers_in(check_factsheet(pkg))
    for snap in (ROOT / "state" / "data").glob("*.json"):
        allowed |= numbers_in(snap.read_text())
    shown = numbers_in(json.dumps([{k: v for k, v in sl.items() if k not in ("type",)} for sl in slides], ensure_ascii=False))
    for num in sorted(shown - allowed - {"0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"}):
        errors.append(f"number {num} on a slide is not in factsheet.md or state/data/")
    return report()


if __name__ == "__main__":
    sys.exit(main())
