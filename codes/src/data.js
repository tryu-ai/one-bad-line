// Local-only import helpers. Blank record lines are ignored. Keep raw identifiers.
export const MAX = {
  bytes: 32 * 1024 * 1024,
  rows: 360001,
  width: 256,
  cells: 3900000,
  field: 16384,
  id: 160,
};
export function fail(code, ...args) {
  const err = new Error(code);
  err.detail = [code, ...args];
  throw err;
}
export const invisible = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u;
export function label(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu, "·")
    .slice(0, 90);
}
export function collect() {
  const rows = [],
    lines = [];
  let total = 0,
    header = null;
  function push(row, rec) {
    if (rows.length >= MAX.rows || row.length > MAX.width) fail("extent");
    if (row.some((v) => typeof v === "string" && v.length > MAX.field)) fail("extent");
    if (row.every((v) => v === "" || v == null)) return;
    if (!header) {
      while (row.length && (row.at(-1) == null || row.at(-1) === "")) row.pop();
      if (row.some((v) => v != null && typeof v !== "string")) fail("header");
      header = Array.from(row, (v) => label(v));
      if (header.some((x) => !x.trim()) || header.length < 2) fail("header");
    } else {
      if (row.length > header.length && row.slice(header.length).some((v) => v != null && v !== ""))
        fail("width", rec);
      total += header.length;
      if (total > MAX.cells) fail("extent");
      rows.push(row);
      lines.push(rec);
    }
  }
  return {
    push,
    done(extra = {}) {
      if (!rows.length || !header) fail("empty");
      return { rows, lines, header, ...extra };
    },
  };
}
export function decode(bytes, encoding = "auto") {
  const [x, y] = bytes;
  const enc =
    encoding === "auto"
      ? x === 0xff && y === 0xfe
        ? "utf-16le"
        : x === 0xfe && y === 0xff
          ? "utf-16be"
          : "utf-8"
      : encoding;
  if (!["utf-8", "utf-16le", "utf-16be", "gb18030", "windows-1252"].includes(enc)) fail("encoding");
  let text;
  try {
    text = new TextDecoder(enc, { fatal: true }).decode(bytes);
  } catch {
    fail("encoding");
  }
  if (text.includes("\0") || text.includes("\uFFFD")) fail("encoding");
  return { text, enc };
}
export function delim(s) {
  const counts = new Map([
    [",", 0],
    ["\t", 0],
    [";", 0],
    ["|", 0],
  ]);
  let quote = false;
  for (let i = 0; i < Math.min(s.length, 65536); i++) {
    const ch = s[i];
    if (ch === '"') quote = !quote;
    else if (!quote) {
      if (ch === "\n" || ch === "\r") {
        if (Math.max(...counts.values())) break;
      } else if (counts.has(ch)) counts.set(ch, counts.get(ch) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}
export function parseCSV(s, sep = null) {
  s = s.replace(/^\ufeff/, "");
  if (!sep) sep = delim(s);
  const out = collect();
  let quote = false,
    closed = false,
    row = [],
    cell = "",
    record = 1;
  function cut() {
    if (row.length >= MAX.width) fail("extent");
    row.push(cell);
    cell = "";
    closed = false;
  }
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (cell.length > MAX.field) fail("extent");
    if (quote) {
      if (c !== '"') cell += c;
      else if (s[k + 1] === '"') {
        cell += '"';
        k++;
      } else {
        quote = false;
        closed = true;
      }
    } else if (c === sep) cut();
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[k + 1] === "\n") k++;
      cut();
      out.push(row, record++);
      row = [];
    } else if (c === '"' && !cell && !closed) quote = true;
    else if (c === '"' || closed) fail("csv", record);
    else cell += c;
  }
  if (quote) fail("csv", record);
  if (cell || row.length || closed) {
    cut();
    out.push(row, record);
  }
  return out.done({ sep });
}
export function inspect(table) {
  const {
    rows,
    header,
    sheets = [],
    sheet = 0,
    enc = "",
    sep = "",
    numeric = [],
    hidden = 0,
    formulas = 0,
  } = table;
  return {
    header,
    n: rows.length,
    sheets,
    sheet,
    enc,
    sep,
    numeric,
    hidden,
    formulas,
    examples: rows
      .slice(0, 2)
      .map((r) => header.map((v, i) => (typeof r[i] === "object" ? "⚠" : label(r[i]).slice(0, 38)))),
  };
}
export function syntaxDate(value, format = "ymd") {
  let yyyy, m, d;
  if (format === "serial") {
    if (!/^\d{4,5}(\.\d+)?$/.test(value)) return null;
    return new Date((Math.floor(Number(value)) - 25569) * 86400000).toISOString().slice(0, 10);
  }
  const mx =
    /^(\d{1,4})([-/])(\d{1,2})\2(\d{1,4})(?:[ T](?:[0-1]?\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?)?$/.exec(
      value,
    );
  if (!mx) return null;
  const [p, q, r] = [mx[1], mx[3], mx[4]];
  if (format === "dmy") [d, m, yyyy] = [p, q, r];
  else if (format === "mdy") [m, d, yyyy] = [p, q, r];
  else [yyyy, m, d] = [p, q, r];
  if (yyyy.length !== 4 || +yyyy < 1900 || +yyyy > 2199 || d.length > 2) return null;
  const dt = yyyy + "-" + m.padStart(2, "0") + "-" + d.padStart(2, "0");
  const date = new Date(dt + "T00:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === dt ? dt : null;
}
