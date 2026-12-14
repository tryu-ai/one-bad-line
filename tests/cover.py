"""Optional cover renderer. Uses only the local demo and Chromium."""

import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
cli = argparse.ArgumentParser()
cli.add_argument("--channel", default=None)
args = cli.parse_args()
css = """
body{padding:44px 64px;display:grid;grid-template-columns:1.16fr 1fr;gap:60px;
  height:630px;background:var(--paper)}
h1,:lang(zh) h1{font-size:76px;line-height:1.05;letter-spacing:-.05em;margin:36px 0 28px}
header{display:none}
.lede{font-size:28px;font-weight:580;max-width:100%;line-height:1.34}
.logo{font-size:28px;font-weight:680;letter-spacing:-.045em}
.mark{zoom:1.3}
.label{color:var(--teal);font:680 24px var(--mono);margin-top:36px}
.ticket{padding:30px;width:474px;transform:rotate(2deg)}
.invoice i{height:22px}.invoice span{font-size:18px}
.text,.ticket{align-self:center}
.line{display:flex;justify-content:space-between;padding-top:16px;border-top:2px dashed #a9b9b0;margin-top:19px}
.badge{font-size:23px;min-height:46px;padding-inline:18px}
.tickethead,.legend{font-size:18px}
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(channel=args.channel)
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    for zh in [False, True]:
        pg.goto((root / ("zh/index.html" if zh else "index.html")).as_uri())
        pg.locator("#spread").click()
        pg.evaluate(
            """zh=>{
         const $=s=>document.querySelector(s);
         const a=$('.ticket');
         $('.slide').remove();
         const logo=$('.logo');logo.removeAttribute('href');
         const t=(a,b)=>zh?a:b;
         const text=document.createElement("div");
         text.className='text';text.append(logo);
         const h1=document.createElement('h1');
         h1.innerHTML=t("行准确率 99.9%<br>订单过关吗？","99.9% clean<br>lines. Good<br>enough?");
         const desc=document.createElement("div");desc.className="lede";
         desc.innerHTML=t("同样十个错误，<br>从一单挪到十单会怎样？","Move the same ten errors<br>from one order to ten.");
         const lab=document.createElement("div");lab.className='label';lab.textContent=t("tryu-ai  /  订单目标 99.5%","tryu-ai  /  Order target 99.5%");
         text.append(h1,desc,lab);
         const score=document.createElement('div');score.className='line';
         score.innerHTML='<span class="badge pass">1 · 99.9% ✓</span><span class="badge fail">10 · 99.0% ×</span>';
         a.append(score);document.body.replaceChildren(text,a);
        }""",
            zh,
        )
        pg.add_style_tag(content=css)
        assert pg.evaluate("document.documentElement.scrollHeight<=630")
        pg.screenshot(path=root / ("preview-zh.png" if zh else "preview.png"))
    b.close()
