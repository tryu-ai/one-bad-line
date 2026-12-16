import { MAX, fail, inspect, parseCSV, decode } from "./data.js";
import { workbook, catalog } from "./books.js";
import { form, evaluate, exportRows, loadBook } from "./engine.js";
let left = null,
  right = null,
  ctx = null,
  book = null;
async function table(file, sheet, enc) {
  if (!file?.size || file.size > MAX.bytes) fail("size");
  const bytes = new Uint8Array(file.bytes);
  if (/\.xlsx$/i.test(file.name)) {
    let list;
    try {
      list = catalog(bytes);
      return workbook(bytes, sheet, list);
    } catch (e) {
      if (!e.detail) e.detail = ["xlsx"];
      if (list?.length > 1) {
        e.sheets = list.map((v) => v.name);
        e.sheet = sheet;
      }
      throw e;
    }
  }
  if (!/\.(csv|tsv|txt)$/i.test(file.name)) fail("type");
  const info = decode(bytes, enc);
  return { ...parseCSV(info.text), enc: info.enc };
}
self.onmessage = async ({ data: m }) => {
  try {
    if (m.op === "load") {
      ctx = null;
      if (m.side === "L") left = null;
      else right = null;
      const t = await table(m.file, m.sheet, m.enc);
      if (m.side === "L") left = t;
      else right = t;
      self.postMessage({ table: inspect(t) });
    } else if (m.op === "demo") {
      ctx = null;
      book = null;
      left = parseCSV(m.a);
      right = parseCSV(m.b);
      self.postMessage({ a: inspect(left), b: inspect(right) });
    } else if (m.op === "book") {
      ctx = null;
      book = null;
      if (!m.file?.size || m.file.size > 1e6) fail("badBook");
      try {
        book = loadBook(new TextDecoder("utf-8", { fatal: true }).decode(m.file.bytes));
      } catch {
        fail("badBook");
      }
      self.postMessage({ n: book.pairs.length, style: book.style, dot: book.dot, trim: book.trim });
    } else if (m.op === "run") {
      ctx = null;
      if (!left || !right) fail("choose");
      ctx = form(left, right, m.ca, m.cb, m.opt, book);
      self.postMessage({
        pairs: ctx.pairs,
        selected: ctx.defaulted,
        facts: ctx.facts,
        stats: evaluate(ctx, ctx.defaulted),
      });
    } else if (m.op === "refresh") {
      self.postMessage({ stats: evaluate(ctx, m.active, m.trace) });
    } else if (m.op === "export") {
      const { text, type } = exportRows(ctx, m.active, m.kind, m.trace, m.zh);
      const download = new TextEncoder().encode(text).buffer;
      self.postMessage({ download, type }, [download]);
    } else fail("problem");
  } catch (e) {
    self.postMessage({ error: e.detail || ["problem"], sheets: e.sheets, sheet: e.sheet });
  }
};
