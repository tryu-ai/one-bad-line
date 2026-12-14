"""Check both local pages, unit conversions and private batch processing."""

from pathlib import Path
import argparse
import csv
import io
from playwright.sync_api import sync_playwright

base = Path(__file__).resolve().parents[1]
p = argparse.ArgumentParser()
p.add_argument("--channel", default=None)
arg = p.parse_args()

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=arg.channel)
    errors = []
    logs = []
    page = b.new_page(accept_downloads=True)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on(
        "request",
        lambda r: (
            logs.append(r.url)
            if not r.url.startswith(("file:", "blob:", "data:"))
            else None
        ),
    )
    page.set_default_timeout(4000)

    def text(k):
        return page.inner_text("#" + k)

    def width_ok():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

    def dims():
        assert page.evaluate(
            """()=>{const r=document.getElementById("shape").getBBox();return r.x>=0&&r.y>=0&&r.x+r.width<=520&&r.y+r.height<=230}"""
        )

    for lang in ("en", "zh"):
        loc = "zh/index.html" if lang == "zh" else "index.html"
        for w in [320, 390, 460, 768, 890, 1280, 1600]:
            page.set_viewport_size({"width": w, "height": 866})
            page.goto((base.parent / loc).as_uri())
            page.locator('nav a[href*="boxes/"]').click()
            assert page.url == (base / loc).as_uri()
            width_ok()
            assert text("reprice") == "76 / 164" and "745.00" in text("diff")
            assert [text(k) for k in ("effect", "rest", "net")] == [
                "265.00",
                "480.00",
                "745.00",
            ]
            for order, first, count in [
                ("money", "3", 3),
                ("missing", "5", 1),
                ("weight", "2", 8),
            ]:
                page.select_option("#ranking", order)
                assert page.locator("#lines tr:first-child th").inner_text() == first
                assert page.locator("#lines tr").count() == count
                width_ok()
            assert "2027-01-18" in page.inner_text("body")
            assert text("delta") == "+10 lb"
            dims()
            for k, cur, next in [
                ("thin", 43, 50),
                ("thick", 51, 51),
                ("flat", 49, 50),
                ("big", None, None),
            ]:
                page.click("#" + k)
                dims()
                assert text("before") == ("—" if cur is None else f"{cur} lb")
                assert text("after") == ("—" if next is None else f"{next} lb")
                width_ok()
            page.click("#thick")
            page.fill("#divisor", "166")
            assert text("delta") == "+7 lb"
            page.fill("#divisor", "0")
            assert page.is_visible("#singleError") and text("before") == "—"
            page.click("#thin")
            page.select_option("#units", "metric")
            for k, v in zip(
                ["len", "wid", "hgt", "mass"], ["124.46", "27.94", "27.94", "4.5359237"]
            ):
                page.fill("#" + k, v)
            assert text("before") == "43 lb" and text("after") == "50 lb"
            page.fill("#sheet", "49,12,12,5,10,60,67\n50,7,8,10,50")
            assert text("reprice") == "50 / 60"
            page.fill("#bulkDiv", "166")
            assert text("reprice") == "60 / 60" and "70.00" in text("diff")
            page.fill("#sheet", "23,12,4,1,1,2,")
            assert page.is_visible("#bulkError") and not page.is_visible("#export")
            page.click("#clear")
            assert not page.is_visible("#tableBlock")
            page.click("#example")
            assert text("reprice") == "76 / 164"
            width_ok()
        with page.expect_file_chooser() as opened:
            page.click("#choose")
        opened.value.set_files(
            dict(name="invalid.csv", mimeType="text/csv", buffer=b"\xff\x00\xff")
        )
        page.wait_for_selector("#bulkError")
        assert not page.is_visible("#export")
        with page.expect_file_chooser() as opened:
            page.click("#choose")
        opened.value.set_files(
            dict(
                name="test.csv",
                mimeType="text/csv",
                buffer=b"1,1,1,1,2\n" * 9810 + b"49,10,8,12,12,8.00,2.55\n",
            )
        )
        page.wait_for_selector("#tableBlock")
        assert text("reprice") == "12 / 19,632" and "-65.40" in text("diff")
        assert page.locator("#lines tr").count() == 60
        assert page.locator("#lines tr:first-child th").inner_text() == "9811"
        with page.expect_download() as d:
            page.click("#export")
        data = list(csv.DictReader(io.StringIO(d.value.path().read_text())))
        assert len(data) == 9811 and data[-1]["change_rows_delta_usd"] == "-65.40"
        assert data[-1]["dimension_flags"] == "L"
        assert data[-1]["other_delta_usd"] == "" and data[-1]["floor_delta_usd"] == ""
        page.fill("#sheet", "49,11,11,9,11,65.00,70.00,68.50\n49,10,8,12,5,,,")
        assert [text(k) for k in ("effect", "rest", "net")] == [
            "16.50",
            "38.50",
            "55.00",
        ]
        page.select_option("#ranking", "missing")
        assert page.locator("#lines tr").count() == 1
        with page.expect_download() as d:
            page.click("#export")
        data = list(csv.DictReader(io.StringIO(d.value.path().read_text())))
        assert (
            len(data) == 2
            and data[0]["floor_delta_usd"] == "16.50"
            and data[0]["other_delta_usd"] == "38.50"
        )
        page.fill("#sheet", "49,10,8,12,5,,,11")
        assert page.is_visible("#bulkError") and not page.is_visible("#export")
        assert not page.evaluate("localStorage.length+sessionStorage.length")
        page.click(".logo")
        assert page.url == (base.parent / loc).as_uri()
        print(lang, "roundtrip, 7 widths, geometry and 9811-row export OK")
    assert not logs and not errors, (logs, errors)
    b.close()
