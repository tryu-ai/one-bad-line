"""Offline checks. Install Playwright and a browser separately."""

from pathlib import Path
import argparse
import csv
import io
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--channel", default=None)
args = parser.parse_args()
with sync_playwright() as p:
    b = p.chromium.launch(channel=args.channel)
    page = b.new_page(accept_downloads=True)
    page.set_default_timeout(2400)
    errors = []
    requests = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "request",
        lambda r: (
            requests.append(r.url)
            if not r.url.startswith(("file:", "data:", "blob:"))
            else None
        ),
    )

    def val(k):
        return page.locator("#" + k).inner_text()

    def fill(k, x):
        page.locator("#" + k).fill(str(x))

    def select(k, v):
        page.locator("#" + k).select_option(v)

    def click(k):
        page.locator("#" + k).click()

    def visible(k):
        return page.locator("#" + k).is_visible()

    def download(k):
        with page.expect_download() as dl:
            click(k)
        return list(csv.reader(io.StringIO(dl.value.path().read_text())))

    def bounds():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    for lang, loc in [("zh", "zh/index.html"), ("en", "index.html")]:
        for w in (320, 375, 412, 768, 900, 1280, 1536):
            page.set_viewport_size({"width": w, "height": 845})
            page.goto((root / loc).as_uri())
            bounds()
            assert val("affected") == "1 – 83" and val("gap") == "−$456,232.00"
            assert "$12,673.12" in val("lever") and "$69.71" in val("outcomes")
            page.evaluate(
                "document.querySelectorAll('details').forEach(d=>d.open=true)"
            )
            bounds()
            for k in range(1, 11):
                page.locator("#separate").fill(str(k))
                assert page.locator(".grid i.bad").count() == 10
                assert page.locator(".invoice.hit").count() == k
                assert val("demoPercent") == f"{100 - 0.1 * k:.1f}%"
                assert ("pass" if k <= 5 else "fail") in page.locator(
                    "#rollup"
                ).get_attribute("class")
            click("stack")
            assert val("demoCount") == "1 / 1,000"
            click("flip")
            assert val("demoCount") == "6 / 1,000"
            click("spread")
            assert val("demoCount") == "10 / 1,000"
            select("mode", "shown")
            assert val("affected") == "1 – 124"
            select("mode", "count")
            assert val("affected") == "1 – 83"
            select("cut", "short")
            assert "pass" in page.locator("#decision").get_attribute("class")
            select("sample", "own")
            fill("hist", "lines_per_order,orders\n10,1000")
            assert visible("error") and not visible("result")
            fill("errors", 10)
            assert val("affected") == "1 – 10" and "$150.00" in val("creditResult")
            fill("dedup", 5)
            assert "pass" in page.locator("#decision").get_attribute("class")
            assert val("creditResult").endswith("$0.00")
            fill("dedup", 6)
            assert "fail" in page.locator("#decision").get_attribute("class")
            assert val("creditResult").endswith("$30.00")
            fill("dedup", 11)
            assert visible("error") and not visible("result")
            fill("hist", "x,123\n1,100")
            assert (
                visible("error")
                and not visible("result")
                and page.locator("#dedup").input_value() == ""
            )
            fill("hist", "1,20")
            select("mode", "shown")
            fill("errors", "99.9")
            assert visible("error")
            fill("errors", "100")
            assert visible("result") and val("affected") == "0"
            select("sample", "tiny")
            select("mode", "count")
            assert page.locator("#errors").input_value() == "10"
            click("cashHigh")
            assert val("gap") == "+$47,768.00"
            click("allPeak")
            assert "$13.95" in val("outcomes")
            fill("d-months", 0)
            assert visible("cashError") and not visible("cashResult")
            click("reset")
            fill("d-scope", 0)
            assert visible("cashResult")
            fill("d-scope", 101)
            assert visible("cashError")
            click("reset")
            fill("d-rLabor", "24673.11")
            assert val("gap") == "−$0.04"
            fill("d-rLabor", "24673.12")
            assert val("gap") == "+$0.32"
            bounds()
        click("reset")
        layouts = download("save")
        assert layouts[0] == [
            "pattern",
            "lines_per_order",
            "bad_lines_per_order",
            "orders",
        ]
        assert [r[0] for r in layouts[1:]] == [
            "concentrated",
            "concentrated",
            "dispersed",
            "dispersed",
        ]
        data = download("cashFile")
        assert [
            "comparison",
            "lease_minus_best_alternative",
            "-456232.00",
            "USD",
        ] in data
        assert [
            "lease",
            "expected_prevented",
            "17971.200000000000000000",
            "orders",
        ] in data
        assert [
            "comparison",
            "lease_total_labor_threshold",
            "24673.12",
            "USD_per_month",
        ] in data
        assert not page.evaluate("localStorage.length+sessionStorage.length")
        print(lang, "OK", flush=True)
    assert not requests and not errors, (requests, errors)
    print(
        "Both languages, 7 widths, boundary checks and four downloads verified offline"
    )
    b.close()
