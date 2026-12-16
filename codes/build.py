"""Build two standalone pages. No network or personal data."""

import base64
import hashlib
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
HOME = "https://tryu-ai.github.io/one-bad-line/codes/"
REPO = "https://github.com/tryu-ai/one-bad-line"


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def h(s):
    return base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()


def js(value):
    return json.dumps(value, separators=(",", ":"), ensure_ascii=False).replace(
        "<", r"\u003c"
    )


def build(zh):
    sheet = read("src/look.css")
    notices = "\n\n".join(
        x + "\n" + read("lib/" + x + ".txt").strip()
        for x in ("fflate", "saxes", "xmlchars")
    )
    trial = json.loads(read("study/story.json"))
    seed = {k: read("examples/" + k + ".csv") for k in ["orders", "picks"]}
    code = (
        read("src/ui.js")
        .replace("$STORY", js(trial))
        .replace("$DEMO", js(seed))
        .replace("$MONTHS", js(json.loads(read("study/months.json"))))
        .replace("$WORKER", js(read("lib/worker.min.js")))
    )
    assert "</script" not in code.lower()
    page = read("src/page.html")
    panel = read("src/panel.html")
    boxes = []
    for k, title in [
        ("L", "[[订单或原系统|Orders or source]]"),
        ("R", "[[拣货或新系统|Picks or destination]]"),
    ]:
        boxes.append(
            panel.replace("@side", k).replace("@number", k).replace("@title", title)
        )
    page = page.replace("$PANELS", "".join(boxes))
    page = re.sub(r"\[\[([^|\]]+)\|([^\]]+)]]", lambda m: m[1 if zh else 2], page)
    assert "[[" not in page
    for k, v in dict(
        LANG="zh-Hans" if zh else "en",
        CSS=h(sheet),
        JS=h(code),
        HERE=HOME + ("zh/" if zh else ""),
        HOME=HOME,
        OTHER=HOME + ("" if zh else "zh/"),
        COVER=HOME + ("cover-zh.png" if zh else "cover.png"),
        BACK=HOME.removesuffix("codes/") + ("zh/" if zh else ""),
        REPO=REPO,
        ART=read("src/pair.svg"),
        LICENSES=html.escape(notices),
        STYLE=sheet,
        SCRIPT=code,
    ).items():
        page = page.replace("$" + k, v)
    target = ROOT / ("zh/index.html" if zh else "index.html")
    target.parent.mkdir(exist_ok=True)
    target.write_bytes(page.encode("utf-8"))
    print(target.name, len(page.encode("utf-8")))


if __name__ == "__main__":
    for lang in (False, True):
        build(lang)
