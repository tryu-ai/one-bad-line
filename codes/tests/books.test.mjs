import test from "node:test";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { workbook } from "../src/books.js";
import { form } from "../src/engine.js";
function input(value, calendar = "", extra = "", addition = {}) {
  const sheet =
    '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>code</t></is></c><c r="C1" t="s"><v>1</v></c></row><row r="3" hidden="1"><c r="A3" t="s"><v>2</v></c>' +
    value +
    '<c r="C3"><v>2</v></c></row></sheetData>' +
    extra +
    "</worksheet>";
  return zipSync({
    "xl/workbook.xml": strToU8(
      "<workbook>" +
        calendar +
        '<sheets><sheet name="hidden" r:id="r2" state="hidden"/><sheet name="main" r:id="r1"/><sheet name="main2" r:id="r2"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      '<Relationships><Relationship Type="office/worksheet" Id="r1" Target="worksheets/a.xml"/><Relationship Type="office/worksheet" Id="r2" Target="/xl/worksheets/b.xml"/></Relationships>',
    ),
    "xl/sharedStrings.xml": strToU8(
      "<sst><si><t>batch</t></si><si><t>qty</t></si><si><r><t>A&amp;</t></r><r><t>B</t></r></si></sst>",
    ),
    "xl/worksheets/a.xml": strToU8(sheet),
    "xl/worksheets/b.xml": strToU8(sheet.replace(">2</v></c></row>", ">7</v></c></row>")),
    ...addition,
  });
}
const bad = (key) => (e) => e.detail?.[0] === key;
test("reads inline text, rich strings, sparse rows and numeric quantities", () => {
  const t = workbook(input('<c r="B3" t="inlineStr"><is><t>00918</t></is></c>'));
  assert.deepEqual(t.rows, [["A&B", "00918", "2"]]);
  assert.deepEqual(t.lines, [3]);
  assert.equal(t.hidden, 1);
  assert.deepEqual(t.numeric, [2]);
  assert.deepEqual(t.sheets, ["main", "main2"]);
  assert.deepEqual(t.header, ["batch", "code", "qty"]);
});
test("ignores hidden sheets and supports absolute worksheet relationship paths", () => {
  const t = workbook(input(""), 1);
  assert.equal(t.sheet, 1);
  assert.equal(t.rows[0][2], "7");
  assert.equal(t.rows[0][1], undefined);
  assert.throws(() => workbook(input(""), 2), bad("xlsx"));
});
test("never reads a cached formula answer as a real code", () => {
  const t = workbook(input('<c r="B3"><f>1+1</f><v>2</v></c>'));
  const map = { batch: 0, qty: 2, code: 1 };
  assert.throws(() => form(t, t, map, map, { mode: "hash" }), bad("formula"));
});
test("declines merged sheets, 1904 dates and macro books", () => {
  assert.throws(
    () => workbook(input("", "", '<mergeCells><mergeCell ref="A2:C2"/></mergeCells>')),
    bad("merged"),
  );
  assert.throws(() => workbook(input("", '<workbookPr date1904="1"/>')), bad("base1904"));
  assert.throws(
    () => workbook(input("", "", "", { "xl/vbaProject.bin": strToU8("placeholder") })),
    bad("xlsx"),
  );
});
test("declines wrong cell coordinates and out-of-range shared strings", () => {
  for (const r of ['<c r="B4"><v>1</v></c>', '<c r="B3" t="s"><v>9</v></c>']) {
    assert.throws(() => workbook(input(r)), bad("xlsx"));
  }
});
