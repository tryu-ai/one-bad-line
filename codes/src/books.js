// Read plain XLSX value tables in the worker. No style guessing, formulas or macros.
import { unzipSync } from "fflate";
import { SaxesParser } from "saxes";
import { collect, decode, fail, MAX, label } from "./data.js";
function parse(bytes, onopen, ontxt = () => {}, onclose = () => {}) {
  if (!bytes) fail("xlsx");
  const parser = new SaxesParser();
  parser.on("doctype", () => fail("xlsx"));
  parser.on("error", () => fail("xlsx"));
  const tag = (x) => x.name.slice(x.name.lastIndexOf(":") + 1);
  parser.on("opentag", (n) => onopen(tag(n), n.attributes));
  parser.on("text", ontxt);
  parser.on("cdata", ontxt);
  parser.on("closetag", (n) => onclose(tag(n)));
  const dec = new TextDecoder("utf-8", { fatal: true });
  for (let i = 0; i < bytes.length; i += 65536)
    parser.write(dec.decode(bytes.subarray(i, i + 65536), { stream: true }));
  parser.write(dec.decode()).close();
}
function unpack(bytes, test) {
  let count = 0,
    size = 0;
  const lens = new Map();
  const data = unzipSync(bytes, {
    filter(entry) {
      if (++count > 3500) fail("extent");
      if (/vbaproject\.bin$/i.test(entry.name)) fail("xlsx");
      if (!test(entry.name)) return false;
      if (lens.has(entry.name) || entry.originalSize > 72 * 1024 * 1024) fail("xlsx");
      size += entry.originalSize;
      if (size > 96 * 1024 * 1024) fail("extent");
      lens.set(entry.name, entry.originalSize);
      return true;
    },
  });
  for (const [k, n] of lens) if (data[k]?.length !== n) fail("xlsx");
  return data;
}
export function catalog(bytes) {
  const meta = unpack(bytes, (s) => ["xl/workbook.xml", "xl/_rels/workbook.xml.rels"].includes(s));
  const files = new Map(),
    sheets = [];
  parse(meta["xl/_rels/workbook.xml.rels"], (name, a) => {
    if (name === "Relationship" && a.Type?.endsWith("/worksheet") && a.TargetMode !== "External") {
      const filename = a.Target.startsWith("/xl/") ? a.Target.slice(1) : "xl/" + a.Target;
      if (/^xl\/worksheets\/[A-Za-z0-9_ .-]+\.xml$/.test(filename)) files.set(a.Id, filename);
    }
  });
  parse(meta["xl/workbook.xml"], (name, a) => {
    if (name === "workbookPr" && ["1", "true"].includes(a.date1904)) fail("base1904");
    if (name === "sheet" && (!a.state || a.state === "visible") && files.has(a["r:id"])) {
      sheets.push({ name: label(a.name), file: files.get(a["r:id"]) });
    }
  });
  if (sheets.length === 0) fail("xlsx");
  return sheets;
}
function unescape(s) {
  return s.replace(/_x([a-fA-F0-9]{4})_/g, (_, t) => String.fromCharCode(parseInt(t, 16)));
}
function strings(data) {
  const ss = [];
  if (!data) return ss;
  let txt = "",
    taking = false,
    skip = false;
  parse(
    data,
    (name) => {
      if (name === "si") txt = "";
      if (name === "rPh") skip = true;
      if (name === "t" && !skip) taking = true;
    },
    (v) => {
      if (taking) txt += v;
    },
    (name) => {
      if (name === "rPh") skip = false;
      if (name === "t") taking = false;
      if (name === "si") {
        if (ss.length >= MAX.cells || txt.length > MAX.field) fail("extent");
        ss.push(unescape(txt));
      }
    },
  );
  return ss;
}
export function workbook(bytes, sheet = 0, list = catalog(bytes)) {
  if (!Number.isInteger(sheet) || !list[sheet]) fail("xlsx");
  const filename = list[sheet].file;
  const content = unpack(bytes, (n) => n === "xl/sharedStrings.xml" || n === filename);
  const ss = strings(content["xl/sharedStrings.xml"]);
  const result = collect(),
    numeric = new Set();
  let row,
    idx,
    number = 0,
    type,
    active = "",
    raw = "",
    formula = false,
    inside = false,
    skip = false;
  let hidden = 0,
    formulas = 0;
  parse(
    content[filename],
    (name, a) => {
      if (name === "mergeCell") fail("merged");
      if (name === "row") {
        const current = Number(a.r ?? number + 1);
        if (!Number.isSafeInteger(current) || current <= number || current > 1048576) fail("xlsx");
        if (a.hidden === "true" || a.hidden === "1") hidden++;
        row = [];
        number = current;
      } else if (name === "c") {
        if (!row) fail("xlsx");
        const coord = /^([A-Z]{1,3})([0-9]+)$/.exec(a.r ?? "");
        idx = row.length;
        if (coord) {
          idx = 0;
          for (const c of coord[1]) idx = idx * 26 + c.charCodeAt(0) - 64;
          idx--;
          if (+coord[2] !== number) fail("xlsx");
        } else if (a.r) fail("xlsx");
        if (idx >= MAX.width || idx < row.length) fail("extent");
        raw = "";
        formula = false;
        inside = true;
        type = a.t || "n";
      } else if (name === "rPh") skip = true;
      else if (inside && name === "f") formula = true;
      else if (inside && !skip && (name === "v" || (name === "t" && type === "inlineStr")))
        active = name;
    },
    (v) => {
      if (active) {
        raw += v;
        if (raw.length > MAX.field) fail("extent");
      }
    },
    (name) => {
      if (name === active) active = "";
      if (name === "rPh") skip = false;
      if (name === "c") {
        inside = false;
        let v = raw;
        if (formula || type === "e") {
          v = { issue: formula ? "formula" : "badCell" };
          formulas++;
        } else if (type === "s") {
          if (!/^\d+$/.test(raw) || ss[+raw] === undefined) fail("xlsx");
          v = ss[+raw];
        } else if (type === "n" && raw) {
          numeric.add(idx);
          if (!/^-?\d+(\.\d+)?$/.test(raw)) v = { issue: "number" };
        } else if (type === "inlineStr" || type === "str") v = unescape(raw);
        else if (type === "b") v = raw === "1" ? "TRUE" : "FALSE";
        else if (type !== "n" && type !== "d") fail("xlsx");
        row[idx] = v;
      }
      if (name === "row") {
        result.push(row, number);
        row = null;
      }
    },
  );
  return result.done({
    sheets: list.map((q) => q.name),
    sheet,
    numeric: [...numeric],
    hidden,
    formulas,
  });
}
