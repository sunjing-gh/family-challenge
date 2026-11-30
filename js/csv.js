// Tiny CSV reader/writer (RFC 4180 style: commas, quotes, CRLF or LF).

export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', i = 0, inQuotes = false;
  text = String(text || '').replace(/^﻿/, '');
  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"') { inQuotes = true; i++; continue; }
    if (c === ',') { row.push(field); field = ''; i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
    field += c; i++;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const nonEmpty = rows.filter(r => !(r.length === 1 && r[0] === ''));
  if (!nonEmpty.length) return { header: [], rows: [] };
  const header = nonEmpty[0].map(h => h.trim());
  const out = nonEmpty.slice(1).map(r => {
    const o = {};
    header.forEach((h, idx) => { o[h] = r[idx] ?? ''; });
    return o;
  });
  return { header, rows: out };
}

function cell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCSV(header, rows) {
  const lines = [header.map(cell).join(',')];
  for (const r of rows) lines.push(header.map(h => cell(r[h])).join(','));
  return lines.join('\n') + '\n';
}
