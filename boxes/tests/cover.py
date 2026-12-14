"""Create two original social link covers from the local layout."""

import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--channel", default=None)
args = parser.parse_args()
style = """
body{padding:40px 56px;display:flex;flex-direction:column;gap:28px;justify-content:center;height:630px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:24px}
h1,:lang(zh) h1{font-size:55px;font-weight:740;letter-spacing:-.05em;line-height:1.12}
.thumb{background:#142e33;color:white;padding:22px 26px;border-radius:20px;box-shadow:0 6px 0 #c9d7ce}
.thumb section,aside{display:flex;align-items:center;justify-content:space-between;gap:12px;font:670 24px var(--mono)}
.thumb section+section{border-top:1px solid #65887b;padding-top:16px}
.thumb span{color:#132b31;padding:7px 16px;border-radius:40px;background:#ffc17d}
.thumb+.thumb span{background:#c7efd2}
aside{font-size:22px;color:#335953}
aside:first-child{color:#096450}
svg{height:183px;display:block;width:100%}
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(channel=args.channel)
    page = b.new_page(viewport={"width": 1200, "height": 630})
    for zh in [True, False]:
        page.goto((base / ("zh/index.html" if zh else "index.html")).as_uri())
        page.evaluate(
            """zh=>{
            const $=k=>document.querySelector('#'+k);
            const t=(a,b)=>zh?a:b;
            const boxes=['thin','thick'].map(key=>{
                $(key).click();
                return '<div class="thumb"><section>'+ $('inchLabel').textContent+'<span>'+$('delta').textContent+'</span></section>'+$('shape').outerHTML.replace('id="shape"','')+'<section>'+$('before').textContent+' → '+$('after').textContent+'</section></div>';
            }).join('');
            document.body.innerHTML='<aside>ONE BAD LINE / 02 <b>2026.12.21</b></aside><h1>'+t('为什么大一号的箱子，反而没多计？','Why does only the smaller box gain?')+'</h1><div class="cards">'+boxes+'</div><aside>'+t('实重 12 磅 · 除数 139 · 只改尺寸计费下限','12 lb · divisor 139 · floor change only')+'<b>40 → 50 lb</b></aside>';
        }""",
            zh,
        )
        page.add_style_tag(content=style)
        assert page.evaluate("document.documentElement.scrollHeight<=630")
        page.screenshot(path=base / ("preview-zh.png" if zh else "preview.png"))
    b.close()
