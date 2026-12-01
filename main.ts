import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input', O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const N = (v) => ({ t: 'n', v: v === 0 ? 0 : v }), S = (v) => ({ t: 's', v }), B = (v) => ({ t: 'b', v }), E = (v) => ({ t: 'e', v }), Z = { t: 'z' };
const DIV = E('#DIV/0!'), VAL = E('#VALUE!'), REF = E('#REF!'), NAME = E('#NAME?'), NA = E('#N/A'), NUM = E('#NUM!'), CIRC = E('#CIRC!');
const isE = (v) => v.t === 'e';
function toNum(v) {
  if (isE(v) || v.t === 'n') return v;
  if (v.t === 'b') return N(v.v ? 1 : 0);
  if (v.t === 'z') return N(0);
  const m = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)(%)?$/.exec(v.v.trim());
  if (!m) return VAL;
  const n = Number(m[1]);
  return N(m[2] ? n / 100 : n);
}
function toText(v) {
  if (isE(v) || v.t === 's') return v;
  if (v.t === 'z') return S('');
  if (v.t === 'b') return S(v.v ? 'TRUE' : 'FALSE');
  return S(v.v === 0 ? '0' : String(Number(v.v.toPrecision(15))));
}
function toBool(v) {
  if (isE(v) || v.t === 'b') return v;
  if (v.t === 'n') return B(v.v !== 0);
  if (v.t === 'z') return B(false);
  const s = v.v.toLowerCase();
  return s === 'true' ? B(true) : s === 'false' ? B(false) : VAL;
}
function toInt(v) { const n = toNum(v); return isE(n) ? n : N(Math.trunc(n.v)); }
function rank(v) { return v.t === 'n' ? 0 : v.t === 's' ? 1 : 2; }
function zeroLike(v) { return v.t === 'n' ? N(0) : v.t === 's' ? S('') : B(false); }
function cmp(a, b) {
  if (a.t === 'z' && b.t === 'z') return 0;
  if (a.t === 'z') a = zeroLike(b);
  if (b.t === 'z') b = zeroLike(a);
  const d = rank(a) - rank(b);
  if (d) return d < 0 ? -1 : 1;
  if (a.t === 'n') return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
  if (a.t === 's') { const x = a.v.toLowerCase(), y = b.v.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
  return a.v === b.v ? 0 : a.v ? 1 : -1;
}
function refName(c, r) { return String.fromCharCode(65 + c) + r; }
function parseFormula(src) {
  let i = 0; const n = src.length;
  function sk() { while (i < n && src[i] === ' ') i++; }
  function parseRef() {
    sk(); const m = /^\$?([A-Za-z])\$?(\d+)/.exec(src.slice(i));
    if (!m) return null;
    i += m[0].length;
    const c = m[1].toUpperCase().charCodeAt(0) - 65, r = +m[2];
    return { k: 'ref', c, r, ref: refName(c, r) };
  }
  function parsePrim() {
    sk(); if (i >= n) return { k: 'name' };
    const ch = src[i];
    if (ch === '(') { i++; const x = parseCmp(); sk(); if (src[i] === ')') i++; return x; }
    if (ch === '"') {
      i++; let s = '';
      while (i < n) { const c = src[i++]; if (c === '"') { if (src[i] === '"') { s += '"'; i++; } else break; } else s += c; }
      return { k: 's', v: s };
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^\d+(?:\.\d*)?|^\.\d+/.exec(src.slice(i)); i += m[0].length; return { k: 'n', v: +m[0] };
    }
    if (ch === '$' || /[A-Za-z]/.test(ch)) {
      const save = i, r = parseRef();
      if (r) {
        sk();
        if (src[i] === ':') { i++; const r2 = parseRef(); return { k: 'range', c1: Math.min(r.c, r2.c), r1: Math.min(r.r, r2.r), c2: Math.max(r.c, r2.c), r2: Math.max(r.r, r2.r) }; }
        return r;
      }
      i = save;
      const m = /^[A-Za-z][A-Za-z0-9_.]*/.exec(src.slice(i)), name = m ? m[0] : '';
      i += name.length; sk();
      if (src[i] === '(') {
        i++; const a = []; sk();
        if (src[i] === ')') i++;
        else while (true) { a.push(parseCmp()); sk(); if (src[i] === ',') { i++; continue; } if (src[i] === ')') i++; break; }
        return { k: 'call', f: name.toUpperCase(), a };
      }
      const up = name.toUpperCase();
      return up === 'TRUE' ? { k: 'b', v: true } : up === 'FALSE' ? { k: 'b', v: false } : { k: 'name' };
    }
    i++; return { k: 'name' };
  }
  function parseSign() { sk(); if (src[i] === '-') { i++; return { k: 'neg', x: parseSign() }; } if (src[i] === '+') { i++; return { k: 'plus', x: parseSign() }; } return parsePrim(); }
  function parsePct() { let x = parseSign(); sk(); while (src[i] === '%') { i++; x = { k: 'pct', x }; sk(); } return x; }
  function parsePow() { let x = parsePct(); sk(); while (src[i] === '^') { i++; const r = parsePct(); x = { k: 'bin', o: '^', l: x, r }; sk(); } return x; }
  function parseMul() { let x = parsePow(); sk(); while (src[i] === '*' || src[i] === '/') { const o = src[i++], r = parsePow(); x = { k: 'bin', o, l: x, r }; sk(); } return x; }
  function parseAdd() { let x = parseMul(); sk(); while (src[i] === '+' || src[i] === '-') { const o = src[i++], r = parseMul(); x = { k: 'bin', o, l: x, r }; sk(); } return x; }
  function parseCat() { let x = parseAdd(); sk(); while (src[i] === '&') { i++; const r = parseAdd(); x = { k: 'bin', o: '&', l: x, r }; sk(); } return x; }
  function parseCmp() {
    let x = parseCat(); sk();
    while (true) {
      let o = null;
      if (src.startsWith('<>', i)) o = '<>'; else if (src.startsWith('<=', i)) o = '<='; else if (src.startsWith('>=', i)) o = '>=';
      else if (src[i] === '=' || src[i] === '<' || src[i] === '>') o = src[i]; else break;
      i += o.length; const r = parseCat(); x = { k: 'bin', o, l: x, r }; sk();
    }
    return x;
  }
  return parseCmp();
}
let cells = new Map(), forms = [], memo = new Map(), cyc = new Set(), vis = new Set();
function collect(node, out) {
  if (!node) return;
  if (node.k === 'ref') out.add(node.ref);
  else if (node.k === 'range') for (let r = node.r1; r <= node.r2; r++) for (let c = node.c1; c <= node.c2; c++) out.add(refName(c, r));
  else if (node.k === 'neg' || node.k === 'plus' || node.k === 'pct') collect(node.x, out);
  else if (node.k === 'bin') { collect(node.l, out); collect(node.r, out); }
  else if (node.k === 'call') for (const a of node.a) collect(a, out);
}
function getCell(ref) {
  if (memo.has(ref)) return memo.get(ref);
  const cell = cells.get(ref);
  if (!cell) return Z;
  if (!cell.ast) return cell.v;
  if (cyc.has(ref) || vis.has(ref)) return CIRC;
  vis.add(ref); const v = ev(cell.ast); vis.delete(ref); memo.set(ref, v); return v;
}
function isRef(node) { return node.k === 'ref' || node.k === 'range'; }
function refInfo(node) {
  if (node.k === 'ref') { const v = getCell(node.ref); return { w: 1, h: 1, vals: [v], at: () => v }; }
  const vals = [], w = node.c2 - node.c1 + 1, h = node.r2 - node.r1 + 1;
  for (let r = node.r1; r <= node.r2; r++) for (let c = node.c1; c <= node.c2; c++) vals.push(getCell(refName(c, r)));
  return { w, h, vals, at: (r, c) => vals[r * w + c] };
}
function lookup(val, vals, type) {
  let cand = -1;
  for (let i = 0; i < vals.length; i++) {
    const c = vals[i];
    if (c.t === 'z' || isE(c) || c.t !== val.t) continue;
    const d = cmp(c, val);
    if (type === 0) { if (d === 0) return i; }
    else if (type === 1) { if (d <= 0) cand = i; else break; }
    else { if (d >= 0) cand = i; else break; }
  }
  return cand;
}
function dfc(y, m, d) {
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor((y >= 0 ? y : y - 399) / 400), yoe = y - era * 400, mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function cfd(z) {
  z += 719468;
  const era = Math.floor((z >= 0 ? z : z - 146096) / 146097), doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  let y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp < 10 ? mp + 3 : mp - 9;
  if (m <= 2) y++;
  return [y, m, d];
}
const BASE = dfc(1899, 12, 30);
function ev(node) {
  switch (node.k) {
    case 'n': return N(node.v);
    case 's': return S(node.v);
    case 'b': return B(node.v);
    case 'name': return NAME;
    case 'ref': return getCell(node.ref);
    case 'range': return VAL;
    case 'plus': return ev(node.x);
    case 'neg': { const x = ev(node.x); if (isE(x)) return x; const n = toNum(x); if (isE(n)) return n; const r = -n.v; return Number.isFinite(r) ? N(r) : NUM; }
    case 'pct': { const x = ev(node.x); if (isE(x)) return x; const n = toNum(x); if (isE(n)) return n; const r = n.v / 100; return Number.isFinite(r) ? N(r) : NUM; }
    case 'bin': return evBin(node);
    case 'call': return evCall(node);
  }
  return VAL;
}
function evBin(node) {
  const o = node.o, l = ev(node.l);
  if (isE(l)) return l;
  const r = ev(node.r);
  if (isE(r)) return r;
  if (o === '&') return S(toText(l).v + toText(r).v);
  if (o === '=' || o === '<>' || o === '<' || o === '>' || o === '<=' || o === '>=') {
    const d = cmp(l, r);
    return B(o === '=' ? d === 0 : o === '<>' ? d !== 0 : o === '<' ? d < 0 : o === '>' ? d > 0 : o === '<=' ? d <= 0 : d >= 0);
  }
  const a = toNum(l); if (isE(a)) return a;
  const b = toNum(r); if (isE(b)) return b;
  const x = a.v, y = b.v; let z;
  if (o === '+') z = x + y;
  else if (o === '-') z = x - y;
  else if (o === '*') z = x * y;
  else if (o === '/') { if (y === 0) return DIV; z = x / y; }
  else { if (x === 0 && y === 0) return NUM; if (x === 0 && y < 0) return DIV; z = Math.pow(x, y); }
  return Number.isFinite(z) ? N(z) : NUM;
}
function evCall(node) {
  const f = node.f, a = node.a;
  if (f === 'SUM' || f === 'AVERAGE' || f === 'MIN' || f === 'MAX') {
    if (a.length < 1) return VAL;
    const ns = [];
    for (const arg of a) {
      if (isRef(arg)) { for (const v of refInfo(arg).vals) { if (isE(v)) return v; if (v.t === 'n') ns.push(v.v); } }
      else { const v = ev(arg); if (isE(v)) return v; const n = toNum(v); if (isE(n)) return n; ns.push(n.v); }
    }
    if (f === 'MIN' || f === 'MAX') { const r = ns.length ? (f === 'MIN' ? Math.min(...ns) : Math.max(...ns)) : 0; return Number.isFinite(r) ? N(r) : NUM; }
    let s = 0; for (const x of ns) { s += x; if (!Number.isFinite(s)) return NUM; }
    return f === 'SUM' ? N(s) : ns.length ? N(s / ns.length) : DIV;
  }
  if (f === 'COUNT') {
    if (a.length < 1) return VAL;
    let c = 0;
    for (const arg of a) {
      if (isRef(arg)) { for (const v of refInfo(arg).vals) if (v.t === 'n') c++; }
      else { const v = ev(arg); if (isE(v)) continue; if (v.t === 'n' || v.t === 'b' || (v.t === 's' && !isE(toNum(v)))) c++; }
    }
    return N(c);
  }
  if (f === 'IF') {
    if (a.length < 2 || a.length > 3) return VAL;
    const c = ev(a[0]); if (isE(c)) return c;
    const b = toBool(c); if (isE(b)) return b;
    return b.v ? ev(a[1]) : a.length === 3 ? ev(a[2]) : B(false);
  }
  if (f === 'VLOOKUP') {
    if (a.length < 3 || a.length > 4) return VAL;
    const val = ev(a[0]); if (isE(val)) return val; if (val.t === 'z') return NA;
    if (!isRef(a[1])) return VAL;
    const cv = ev(a[2]); if (isE(cv)) return cv;
    const ci = toInt(cv); if (isE(ci)) return ci;
    let approx = true;
    if (a[3]) { const av = ev(a[3]); if (isE(av)) return av; const ab = toBool(av); if (isE(ab)) return ab; approx = ab.v; }
    const info = refInfo(a[1]), col = ci.v;
    if (col < 1) return VAL;
    if (col > info.w) return REF;
    const first = []; for (let r = 0; r < info.h; r++) first.push(info.at(r, 0));
    const idx = lookup(val, first, approx ? 1 : 0);
    return idx < 0 ? NA : info.at(idx, col - 1);
  }
  if (f === 'INDEX') {
    if (a.length < 2 || a.length > 3) return VAL;
    if (!isRef(a[0])) return VAL;
    const info = refInfo(a[0]); let row, col;
    if (a.length === 2) {
      const v = ev(a[1]); if (isE(v)) return v;
      const n = toInt(v); if (isE(n)) return n;
      if (info.h === 1 && info.w > 1) { row = 1; col = n.v; } else { row = n.v; col = 1; }
    } else {
      const rv = ev(a[1]); if (isE(rv)) return rv;
      const rn = toInt(rv); if (isE(rn)) return rn;
      const cv = ev(a[2]); if (isE(cv)) return cv;
      const cn = toInt(cv); if (isE(cn)) return cn;
      row = rn.v; col = cn.v;
    }
    if (row < 1 || col < 1) return VAL;
    if (row > info.h || col > info.w) return REF;
    return info.at(row - 1, col - 1);
  }
  if (f === 'MATCH') {
    if (a.length < 2 || a.length > 3) return VAL;
    const val = ev(a[0]); if (isE(val)) return val; if (val.t === 'z') return NA;
    if (!isRef(a[1])) return VAL;
    let type = 1;
    if (a[2]) { const tv = ev(a[2]); if (isE(tv)) return tv; const tn = toInt(tv); if (isE(tn)) return tn; type = Math.sign(tn.v); }
    const info = refInfo(a[1]);
    if (info.w > 1 && info.h > 1) return NA;
    const idx = lookup(val, info.vals, type);
    return idx < 0 ? NA : N(idx + 1);
  }
  if (f === 'CONCAT') {
    if (a.length < 1) return VAL;
    let s = '';
    for (const arg of a) {
      if (isRef(arg)) { for (const v of refInfo(arg).vals) { if (isE(v)) return v; s += toText(v).v; } }
      else { const v = ev(arg); if (isE(v)) return v; s += toText(v).v; }
    }
    return S(s);
  }
  if (f === 'LEFT' || f === 'RIGHT') {
    if (a.length < 1 || a.length > 2) return VAL;
    const v = ev(a[0]); if (isE(v)) return v;
    const t = toText(v).v; let n = 1;
    if (a[1]) { const nv = ev(a[1]); if (isE(nv)) return nv; const ni = toInt(nv); if (isE(ni)) return ni; n = ni.v; }
    if (n < 0) return VAL;
    return S(f === 'LEFT' ? t.slice(0, n) : n >= t.length ? t : t.slice(t.length - n));
  }
  if (f === 'LEN') { if (a.length !== 1) return VAL; const v = ev(a[0]); return isE(v) ? v : N(toText(v).v.length); }
  if (f === 'DATE') {
    if (a.length !== 3) return VAL;
    const p = [];
    for (const arg of a) { const v = ev(arg); if (isE(v)) return v; const n = toInt(v); if (isE(n)) return n; p.push(n.v); }
    if (p[0] < 1900 || p[0] > 9999) return NUM;
    const total = p[0] * 12 + (p[1] - 1), ny = Math.floor(total / 12), nm = total - ny * 12 + 1;
    const serial = dfc(ny, nm, 1) - BASE + (p[2] - 1);
    return serial < 61 || serial > 2958465 ? NUM : N(serial);
  }
  if (f === 'YEAR' || f === 'MONTH' || f === 'DAY') {
    if (a.length !== 1) return VAL;
    const v = ev(a[0]); if (isE(v)) return v;
    const n = toNum(v); if (isE(n)) return n;
    const s = Math.floor(n.v);
    if (s < 61 || s > 2958465) return NUM;
    const d = cfd(BASE + s);
    return N(f === 'YEAR' ? d[0] : f === 'MONTH' ? d[1] : d[2]);
  }
  return NAME;
}
function fmt(v) { return v.t === 'z' ? '0' : v.t === 'n' ? (v.v === 0 ? '0' : String(v.v)) : v.t === 's' ? JSON.stringify(v.v) : v.t === 'b' ? (v.v ? 'TRUE' : 'FALSE') : v.v; }
function parseCell(content) {
  if (content.startsWith('=')) return { ast: parseFormula(content.slice(1)) };
  if (content.startsWith("'")) return { v: S(content.slice(1)) };
  if (content === 'TRUE') return { v: B(true) };
  if (content === 'FALSE') return { v: B(false) };
  if (/^-?\d+(?:\.\d+)?$/.test(content)) return { v: N(+content) };
  return { v: S(content) };
}
for (const id of readdirSync(I).sort()) {
  const txt = readFileSync(join(I, id, 'workbook.txt'), 'utf8');
  cells = new Map(); forms = []; memo = new Map(); cyc = new Set(); vis = new Set();
  for (const line of txt.split('\n')) {
    if (!line) continue;
    const t = line.indexOf('\t'); if (t < 0) continue;
    const ref = line.slice(0, t), cell = parseCell(line.slice(t + 1));
    cells.set(ref, cell); if (cell.ast) forms.push(ref);
  }
  const adj = new Map();
  for (const ref of forms) { const out = new Set(); collect(cells.get(ref).ast, out); adj.set(ref, [...out].filter((x) => cells.get(x)?.ast)); }
  for (const ref of forms) {
    const seen = new Set(), stack = [...(adj.get(ref) || [])];
    while (stack.length) { const x = stack.pop(); if (x === ref) { cyc.add(ref); break; } if (seen.has(x)) continue; seen.add(x); for (const y of adj.get(x) || []) stack.push(y); }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'values.txt'), forms.map((ref) => `${ref}\t${fmt(getCell(ref))}\n`).join(''));
}
