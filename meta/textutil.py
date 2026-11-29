"""Shared text helpers: script parsing, spoken form, word normalisation for alignment and cue matching."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SECTION = re.compile(r"^\s*\[([A-Z][A-Z ]+)\]\s*$")

_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " \
        "seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def int_words(n: int) -> str:
    if n < 20:
        return _ONES[n]
    if n < 100:
        return _TENS[n // 10] + ("" if n % 10 == 0 else " " + _ONES[n % 10])
    if n < 1000:
        return _ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + int_words(n % 100))
    for size, name in ((10**9, "billion"), (10**6, "million"), (1000, "thousand")):
        if n >= size:
            rest = n % size
            return int_words(n // size) + " " + name + ("" if rest == 0 else " " + int_words(rest))
    return str(n)


def number_words(tok: str) -> str:
    """'60,000' -> 'sixty thousand', '2026' -> 'twenty twenty six', '3.5' -> 'three point five'."""
    t = tok.replace(",", "")
    if re.fullmatch(r"\d+", t):
        n = int(t)
        if 1100 <= n <= 2099 and len(t) == 4 and n % 100 != 0 and n // 100 != 20:
            return int_words(n // 100) + " " + int_words(n % 100)
        if 2001 <= n <= 2099:
            return "twenty " + (int_words(n % 100) if n % 100 >= 10 else "oh " + int_words(n % 100))
        return int_words(n)
    if re.fullmatch(r"\d+\.\d+", t):
        a, b = t.split(".")
        return int_words(int(a)) + " point " + " ".join(_ONES[int(c)] for c in b)
    return tok


def load_pron(voice: str = "chatterbox") -> dict:
    p = json.loads((ROOT / "config" / "pronunciations.json").read_text())
    out = dict(p.get("all", {}))
    if voice == "kokoro":
        out.update(p.get("kokoro", {}))
    return out


def money(text: str) -> str:
    """'€60k' -> '60 thousand euros', '€500' -> '500 euros' (the way people say it)."""
    text = re.sub(r"€\s?([\d.,]+)\s?[kK]\b", r"\1 thousand euros", text)
    text = re.sub(r"€\s?([\d.,]*\d)", r"\1 euros", text)
    text = re.sub(r"\b(\d+)\s?[kK]\b", r"\1 thousand", text)
    return text


def apply_pron(text: str, pron: dict) -> str:
    text = money(text)
    for k in sorted(pron, key=len, reverse=True):
        if k.isalnum() or "." in k and k[0].isalnum():
            text = re.sub(rf"(?<![\w.]){re.escape(k)}(?![\w])", pron[k], text)
        else:
            text = text.replace(k, pron[k])
    return text


def parse_script(path) -> list:
    """Returns [(section, text)] from script.md. Lines starting with '#' or '>' are notes, not narration."""
    sections, cur, buf = [], None, []
    for line in Path(path).read_text().splitlines():
        m = SECTION.match(line)
        if m:
            if cur is not None:
                sections.append((cur, " ".join(buf).strip()))
            cur, buf = m.group(1).strip(), []
        elif line.strip() and not line.lstrip().startswith(("#", ">", "<!--")):
            buf.append(line.strip())
    if cur is not None:
        sections.append((cur, " ".join(buf).strip()))
    return sections


def narration(path, voice: str = "chatterbox") -> str:
    text = " ".join(t for _, t in parse_script(path))
    return apply_pron(text, load_pron(voice))


def sentences(text: str) -> list:
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"'“(])", text.strip())
    return [p.strip() for p in parts if p.strip()]


def norm_words(text: str) -> list:
    """Lowercase alphanumeric tokens with numbers spelled out, for matching."""
    text = money(text).replace("€", " euros ").replace("%", " percent ").replace("&", " and ")
    text = re.sub(r"(\d)[–-](\d)", r"\1 to \2", text)
    out = []
    for tok in re.findall(r"[\w’'.,]+", text):
        tok = tok.strip(".,'’")
        if not tok:
            continue
        if re.fullmatch(r"[\d,]+(\.\d+)?", tok):
            out.extend(number_words(tok).split())
            continue
        tok = re.sub(r"[’']", "", tok.lower())
        for piece in re.split(r"[.,]", tok):
            if piece:
                out.append(piece)
    return out


def spoken_word_count(path) -> int:
    return len(norm_words(narration(path)))
