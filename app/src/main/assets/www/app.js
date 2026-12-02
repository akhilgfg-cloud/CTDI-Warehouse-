/* CTDI Warehouse — receiving scanner. Screens + logic. Data is stored only on this phone (localStorage). */
(() => {
'use strict';
const N = window.Native || null;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const KEY = 'ctdi-warehouse-v1';

/* ---------------- icons ---------------- */
const IC = {
  menu: 'M4 7h16M4 12h16M4 17h10', back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6 6 18', chev: 'M9 6l6 6-6 6',
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', log: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10',
  people: 'M9 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 19c.8-3.2 3.2-5 6-5s5.2 1.8 6 5M16 5.2a3 3 0 0 1 0 5.6M18 14.3c1.5.7 2.6 2.4 3 4.7',
  grid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', sets: 'M12 3 3 8l9 5 9-5zM3 13l9 5 9-5',
  mail: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3.5 6.5l8.5 6.5 8.5-6.5',
  tpl: 'M4 4h16v12H8l-4 4zM8 9h8M8 12h5', plus: 'M12 5v14M5 12h14', exp: 'M12 4v11m0 0-4-4m4 4 4-4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2',
  box: 'M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10', truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01', scale: 'M6 8h12l2 12H4zM9 8a3 3 0 0 1 6 0', check: 'M5 12.5l4.5 4.5L19 7.5',
  dup: 'M8 8h12v12H8zM16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  cal: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3', alert: 'M12 8v5M12 16.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  img: 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8.5 11a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM21 16l-5-5-9 9',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z', sOn: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12', sOff: 'M4 9h4l5-4v14l-5-4H4zM17 9.5l5 5m0-5-5 5',
  share: 'M12 15V3m0 0-4 4m4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6', phone: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2'
};
const ic = (n, s = 22, c = 'currentColor', w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

/* ---------------- colours ---------------- */
const CO = { 'Canpar': ['#DDF4F2', '#0B6B66', '#14A39A'], 'Purolator': ['#E4EBFF', '#1D48C8', '#2F6BFF'], 'UPS': ['#FDF0D2', '#7F5200', '#F2A10C'], 'FedEx': ['#FCE3EC', '#AE2457', '#E8457C'],
  'Canada Post': ['#DFF3E7', '#146E3F', '#1E9E5A'], 'Amazon': ['#FFE8DD', '#9A3412', '#F2551D'], 'DHL': ['#FDF0D2', '#7F5200', '#E0A800'], 'Intelcom': ['#DDF4F2', '#0B6B66', '#0FA3A3'], 'Excel': ['#ECEDF1', '#3B3F4A', '#6B7080'] };
const PAL = [['#FFE8DD', '#9A3412', '#F2551D'], ['#E4EBFF', '#1D48C8', '#2F6BFF'], ['#DDF4F2', '#0B6B66', '#14A39A'], ['#FCE3EC', '#AE2457', '#E8457C'], ['#DFF3E7', '#146E3F', '#1E9E5A'], ['#FDF0D2', '#7F5200', '#F2A10C']];
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const coC = n => CO[n] || (n ? PAL[hash(n) % PAL.length] : ['#ECEDF1', '#3B3F4A', '#6B7080']);
const avC = n => PAL[hash(n) % PAL.length];
const cchip = (n, extra = '') => { const c = coC(n); return `<span class="chip" style="background:${c[0]};color:${c[1]}">${esc(n || 'Courier?')}${extra}</span>`; };
const ini = n => String(n || '?').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const avatar = (n, s = 44) => { const c = avC(n); return `<span class="av" style="width:${s}px;height:${s}px;background:${c[0]};color:${c[1]}">${esc(ini(n))}</span>`; };

/* ---------------- text helpers ---------------- */
const tc = s => String(s || '').replace(/\S+/g, w => /\d/.test(w) ? w.toUpperCase() : w.toLowerCase().replace(/(^|[\-\/'(.&])([a-z])/g, (m, a, b) => a + b.toUpperCase())).replace(/\bMc([a-z])/g, (m, a) => 'Mc' + a.toUpperCase());
const COMMON = new Set(['ST', 'RD', 'AVE', 'CO', 'OF', 'THE', 'AND', 'INC', 'LTD', 'LLC', 'DR', 'BOX', 'NEW', 'BAY', 'WAY', 'ONE', 'TWO', 'ALL', 'FOR', 'BIG', 'TOP', 'RED', 'SUN']);
const code = s => { s = String(s || ''); if (/^[A-Z0-9]{2,4}$/.test(s)) return s; return s.split(/(\s+)/).map(w => /^[A-Z]{2,3}$/.test(w) && !COMMON.has(w) ? w : tc(w)).join(''); };
const tcAddr = s => String(s || '').split(/(\s+|,)/).map(w => (RX.REGIONS.has(w.toUpperCase()) && w === w.toUpperCase()) || /\d/.test(w) ? w.toUpperCase() : tc(w)).join('');
const pkey = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const plural = (n, w, ws) => n + ' ' + (n === 1 ? w : (ws || w + 's'));

/* ---------------- dates ---------------- */
const dk = ts => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const fromDk = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = fromDk(k); d.setDate(d.getDate() + n); return dk(d); };
const todayK = () => dk(Date.now());
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MOL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayLabel = k => { const d = fromDk(k); return WD[d.getDay()] + ', ' + MO[d.getMonth()] + ' ' + d.getDate(); };
const shortLabel = k => { const d = fromDk(k); return MO[d.getMonth()] + ' ' + d.getDate(); };
const relLabel = k => k === todayK() ? 'Today' : k === addDays(todayK(), -1) ? 'Yesterday' : '';
const fmtTime = ts => { const d = new Date(ts), h = d.getHours(); return ((h % 12) || 12) + ':' + pad(d.getMinutes()) + ' ' + (h < 12 ? 'AM' : 'PM'); };
const fmtDT = ts => dayLabel(dk(ts)) + ', ' + fromDk(dk(ts)).getFullYear() + ' · ' + fmtTime(ts);
const isoLabel = iso => { if (!iso) return ''; const d = fromDk(iso); return MO[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };

/* ---------------- templates (defaults) ---------------- */
const TPL0 = [
  { id: 't1', name: 'Pickup notice', subject: 'Package received notice', body: 'Hello {First name}, I have received {Box count} number of packages for you.\n\nFrom {From address}\n\nPlease pick it up from warehouse at your convenience' },
  { id: 't2', name: 'Partial delivery', subject: 'Part of your delivery has arrived', body: 'Hello {First name}, {Box count} of your packages arrived on {Date received}.\n\nFrom {From address}\n\nStill to come: {Missing pieces}\n\nYou can pick up what has arrived from the warehouse at your convenience' },
  { id: 't4', name: 'Package details', subject: 'Package received notice', body: 'Hello {Full name},\n\nI have received {Box count} number of packages for you.\n\n{Box details}\n\nTotal weight: {Total weight}\n\nPlease pick it up from warehouse at your convenience' },
  { id: 't3', name: 'Pickup reminder', subject: 'Reminder: packages waiting for you', body: 'Hello {First name}, a reminder that {Box count} number of packages are still waiting for you in the warehouse.\n\nFrom {From address}\n\nPlease pick them up at your convenience' }];
const FIELDS = [['First name', '#FFE8DD', '#9A3412'], ['Full name', '#FFE8DD', '#9A3412'], ['Box details', '#E4EBFF', '#1D48C8'], ['Total weight', '#EDECE6', '#45443F'], ['Box count', '#E4EBFF', '#1D48C8'], ['From address', '#DDF4F2', '#0B6B66'], ['Date received', '#FDF0D2', '#7F5200'], ['Missing pieces', '#FCE3EC', '#AE2457']];
const fillTpl = (t, ctx) => String(t || '').replace(/\{(First name|Full name|Box details|Total weight|Box count|From address|Date received|Missing pieces)\}/g, (m, k) => ctx[k] == null ? m : ctx[k]);

/* ---------------- storage ---------------- */
const blank = () => ({ v: 1, review: [], camMode: 'photo', pieces: [], sets: [], cur: null, people: {}, templates: TPL0.map(t => Object.assign({}, t)), defaultTpl: 't1', sound: true, seq: 1 });
function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.pieces)) return Object.assign(blank(), s); } catch (e) {} return blank(); }
let DB = load();
if (!Array.isArray(DB.review)) DB.review = [];
if (!DB.camMode) DB.camMode = 'photo';
/* AI "nothing here" answers saved as text ("null", "N/A") are not real values */
const NOTHING = /^(null|none|n\/?a|unknown|undefined|not printed|not visible|-+|\?)$/i;
DB.pieces.forEach(p => { ['company', 'fromName', 'fromCompany', 'fromAddress', 'toAddress', 'courier', 'weight'].forEach(k => { if (p[k] && NOTHING.test(String(p[k]).trim())) p[k] = ''; }); });
DB.pieces.slice().sort((a, b) => a.receivedAt - b.receivedAt).forEach((p, i, arr) => assignShip(p, arr.slice(0, i)));
if (!DB.tplV2) { DB.tplV2 = 1; if (!DB.templates.some(t => t.id === 't4')) { const t4 = TPL0.find(t => t.id === 't4'); if (t4) DB.templates.push(Object.assign({}, t4)); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { toast('Could not save — phone storage is full', 'bad'); } }
const uid = p => p + Date.now().toString(36) + (DB.seq++).toString(36);

/* ---------------- model ---------------- */
const who = p => p.person || p.company || 'Unknown';
const personKey = p => pkey(who(p));
const pname = k => (DB.people[k] && DB.people[k].name) || tc(k);
const pemail = k => (DB.people[k] && DB.people[k].email) || '';
const pieceTxt = p => p.piece ? 'Piece ' + p.piece + (p.of ? ' of ' + p.of : '') : p.of > 1 ? '1 of ' + p.of + ' boxes' : '1 box';
/* one shipment = all its pieces. Purolator prints a different PIN on each piece (520954738271, 520954738263…),
   so pieces for the same person, with the same piece count, whose numbers differ only at the end, are one shipment */
const sk = p => p.ship || p.tracking || '';
const nearTrk = (a, b) => !!a && !!b && a.length === b.length && a.length >= 10 && /^\d+$/.test(a + b) && a.slice(0, a.length - 3) === b.slice(0, b.length - 3);
function assignShip(p, pool) {
  if (!p.tracking) { p.ship = ''; return p; }
  const sib = (p.of || 0) > 1 && pool.find(x => x !== p && x.id !== p.id && (x.of || 0) === p.of && personKey(x) === personKey(p) && Math.abs((x.receivedAt || 0) - (p.receivedAt || 0)) < 3 * 864e5 && x.tracking !== p.tracking && nearTrk(x.tracking, p.tracking));
  p.ship = sib ? sk(sib) : p.tracking; return p;
}
const shipKey = p => sk(p) ? 'T|' + sk(p) : 'X|' + p.id;
const dupKey = p => p.tracking ? 'T|' + p.tracking + '|' + (p.piece || 1) : 'N|' + p.setId + '|' + personKey(p) + '|' + (p.piece || 0);
const curSet = () => DB.sets.find(s => s.id === DB.cur && s.status === 'open') || null;
const setById = id => DB.sets.find(s => s.id === id);
const setPieces = id => DB.pieces.filter(p => p.setId === id);
const setCouriers = s => { const m = {}; setPieces(s.id).forEach(p => { if (p.courier) m[p.courier] = (m[p.courier] || 0) + 1; }); return Object.keys(m).sort((a, b) => m[b] - m[a]); };
const setCourier = s => { const m = {}; setPieces(s.id).forEach(p => { if (p.courier) m[p.courier] = (m[p.courier] || 0) + 1; }); const k = Object.keys(m).sort((a, b) => m[b] - m[a]); return k.length > 1 ? k[0] + ' + ' + (k.length - 1) : (k[0] || 'Delivery'); };
const missingOf = trk => { if (!trk) return { of: 0, miss: [] }; const key = (DB.pieces.find(p => p.tracking === trk || p.ship === trk) || {}).ship || trk; const ps = DB.pieces.filter(p => sk(p) === key || p.tracking === key); const of = Math.max(0, ...ps.map(p => p.of || 0)); const got = new Set(ps.map(p => p.piece)); const miss = []; if (of > 1) for (let i = 1; i <= of; i++) if (!got.has(i)) miss.push(i); return { of, miss }; };
const rangeTxt = m => { const out = []; let i = 0; while (i < m.length) { let j = i; while (j + 1 < m.length && m[j + 1] === m[j] + 1) j++; out.push(j > i + 1 ? m[i] + '–' + m[j] : j === i + 1 ? m[i] + ', ' + m[j] : String(m[i])); i = j + 1; } return out.join(', '); };
function newSet(expected) { const s = { id: uid('s'), n: DB.sets.length + 1, startedAt: Date.now(), finishedAt: null, expected: expected || null, status: 'open' }; DB.sets.push(s); DB.cur = s.id; save(); return s; }
const ensureSet = () => curSet() || newSet(null);
function ensurePerson(p) { const k = personKey(p); if (!DB.people[k]) DB.people[k] = { name: who(p), email: '', company: p.company || '' }; else if (!DB.people[k].company && p.company) DB.people[k].company = p.company; return k; }
/* photo fingerprint: the words and numbers printed on the label, plus a picture hash */
const FP_STOP = new Set('THE AND FOR FROM PUROLATOR EXPRESS CANPAR FEDEX UPS DHL DATE PIECES PIECE WEIGHT POIDS NOTE REF SHIP SHIPPER SERVICE TERMS CONDITIONS APPLY VOIR SEE WWW COM PUBLISHED MODALITES SERVER ESHIP GROUND ENVELOPE ENVELOPPE COUVRIR PAS'.split(' '));
function fpOf(raw, hash) {
  const t = [...new Set(String(raw || '').toUpperCase().replace(/§BLK/g, ' ').split(/[^A-Z0-9]+/).filter(w => (w.length >= 3 && !/^\d+$/.test(w) && !FP_STOP.has(w)) || /^\d{4,}$/.test(w)))].slice(0, 120);
  return t.length || hash ? { t, h: hash || '' } : null;
}
const longNums = fp => fp.t.filter(w => /^\d{8,}$/.test(w));
const hamFrac = (a, b) => { if (!a || !b || a.length !== b.length) return 1; let d = 0; for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } } return d / (a.length * 4); };
function samePhoto(f, p) {
  const a = f.fp, b = p.fp; if (!a || !b) return false;
  if (f.tracking && p.tracking && f.tracking !== p.tracking) return false;          // different tracking = different box
  if ((f.piece || 0) !== (p.piece || 0) && f.piece && p.piece) return false;          // different piece of a shipment
  if ((f.of || 1) > 1 && (!f.piece || !p.piece)) return false;                        // multi-piece without piece numbers: can't tell
  const la = longNums(a), lb = longNums(b); if (la.length && lb.length && !la.some(x => lb.includes(x))) return false;
  const B = new Set(b.t), common = a.t.filter(w => B.has(w)).length, sim = common / Math.max(1, Math.min(a.t.length, b.t.length));
  const hd = hamFrac(a.h, b.h);
  return (sim >= 0.85 && common >= 8) || (sim >= 0.7 && common >= 5 && hd <= 0.22) || (hd <= 0.08 && sim >= 0.4);
}
function findDup(f, setId, exceptId) {
  if (f.fp) { const since = Date.now() - 3 * 864e5; const m = DB.pieces.find(p => p.id !== exceptId && p.receivedAt > since && samePhoto(f, p)); if (m) return m; } const g = Object.assign({}, f, { setId }), k = dupKey(g);
  // same box photographed twice where only one photo showed the tracking number: same delivery, person and piece
  const loose = p => !(g.fp && p.fp) && (!p.tracking || !g.tracking) && p.setId === setId && personKey(p) === personKey(g) && (p.piece || 1) === (g.piece || 1) && (p.of || 0) === (g.of || 0);
  return DB.pieces.find(p => p.id !== exceptId && ((dupKey(p) === k && (k[0] === 'T' || !(g.fp && p.fp))) || loose(p))) || null; }
function trkLabel(raw, trk) { const u = String(raw || '').toUpperCase(); if (/WAY ?BILL/.test(u)) return 'Way Bill'; if (/\bPIN\b/.test(u)) return 'PIN'; if (/SHIPMENT/.test(u)) return 'Shipment'; if (/^1Z/.test(trk || '')) return 'Tracking'; return 'Tracking'; }
/* a lone sender line is treated as the sender company */
const JUNK_NAME = /\b(PAS|COUVRIR|COUVR|COVER|FRAGILE|HANDLE|CARE|SIDE|URGENT|PRIORITY|PRIORITAIRE|ENVELOPE|ENVELOPPE|PAK|EXPRESS|EXPEDITED|NOTE|REF|DATE|PIECES?|WEIGHT|POIDS|SIGNATURE|DELIVERY|LIVRAISON|PACKING|SLIP|INSIDE|KEEP|DRY|THIS|DO|NOT|NE|LE|LA|DE|DES|POUR|AVEC)\b/i;
const HEAD_RE = /^\s*(?:T[O0]\s*[\/|I1lJ]?\s*[AÀ]\b|T[O0]IA|SHIP\s*T[O0]|FR[O0]M\s*[\/|I1l]?\s*DE|FR[O0]MIDE|SHIP\s*FR[O0]M|T[O0]|FR[O0]M)\b[\s:.\-]*/i;
const unhead = v => String(v || '').replace(HEAD_RE, '').trim();
/* the sender can never be the receiver: drop sender details that repeat the receiver's name or street */
function cleanSender(o) {
  ['person', 'company', 'fromName', 'fromCompany'].forEach(k => { if (o[k]) o[k] = unhead(o[k]); });
  const nm = pkey(o.person || ''), street = (String(o.toAddress || '').split(',')[0] || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const fromTxt = (o.fromName + ' ' + o.fromCompany + ' ' + o.fromAddress).toUpperCase();
  const hasName = nm && nm.split(' ').length >= 2 && pkey(fromTxt).includes(nm);
  if (hasName || (street.length > 6 && fromTxt.replace(/\s+/g, ' ').includes(street))) { o.fromName = ''; o.fromCompany = ''; o.fromAddress = ''; o.fromPhone = ''; o.senderDropped = true; }
  return o;
}
function fromParse(f) {
  const o = fromParse0(f);
  Object.keys(o).forEach(k => { if (typeof o[k] === 'string' && NOTHING.test(o[k].trim())) o[k] = ''; });
  ['person', 'company', 'fromName', 'fromCompany'].forEach(k => { if (o[k]) o[k] = unhead(o[k]).replace(/^[JI\/|]A\s+(?=\S)/i, ''); });
  if (o.person && JUNK_NAME.test(o.person)) o.person = '';
  const fromTxt = (o.fromName + ' ' + o.fromCompany + ' ' + o.fromAddress).toUpperCase(), street = (o.toAddress.split(',')[0] || '').toUpperCase();
  if ((o.person && fromTxt.includes(o.person.toUpperCase())) || (street.length > 6 && fromTxt.includes(street))) { o.fromName = ''; o.fromCompany = ''; o.fromAddress = ''; o.fromPhone = ''; }
  return o;
}
function fromParse0(f) {
  return { courier: f.courier || '', tracking: f.tracking || '', trkLabel: trkLabel(f.raw, f.tracking), piece: f.piece || null, of: f.of || null,
    person: tc(f.toPerson), company: code(f.toCompany), toAddress: tcAddr(f.toAddress), toPhone: f.toPhone || '',
    fromName: f.fromCompany ? tc(f.fromName) : '', fromCompany: code(f.fromCompany || f.fromName), fromAddress: tcAddr(f.fromAddress), fromPhone: f.fromPhone || '',
    weight: f.weight ? f.weight + (f.weightUnit ? ' ' + f.weightUnit : '') : '', labelDate: f.labelDate || '', raw: String(f.raw || '').slice(0, 3000) };
}
const fromLine = p => [p.fromCompany, p.fromName].filter(Boolean).join(' / ') + (p.fromAddress ? ', ' + p.fromAddress : '');

/* ---------------- sounds ---------------- */
let AC = null;
function webTone(seq) { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); let t = AC.currentTime + 0.01;
  seq.forEach(([f, d, type, v, gap]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.setValueAtTime(v, t + d - 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d + (gap || 0); }); } catch (e) {} }
const beep = () => { if (!DB.sound) { N && N.haptic && N.haptic(); return; } if (N) N.beep(); else webTone([[2380, 0.12, 'sine', 0.5]]); };
const buzz = () => { if (!DB.sound) { N && N.haptic && N.haptic(); return; } if (N) N.buzz(); else webTone([[165, 0.14, 'sawtooth', 0.3, 0.07], [165, 0.14, 'sawtooth', 0.3]]); };

/* ---------------- UI state ---------------- */
const UI = { tab: 'home', pages: [], sheet: null, drawer: false, logDay: null, q: '', pplQ: '', calMonth: null,
  ex: { period: 'day', off: 0, group: 'date', only: null }, armed: {}, mailTpl: null };
const CAM = { ai: '', mode: DB.camMode || 'photo', queue: 0, recent: [], canCapture: false, capturing: false, lastCap: 0, streak: 0, flash: 0, open: false, started: false, error: null, hasTorch: false, torch: false, frames: 0, ms: 0, pauseUntil: 0, last: null, result: null, resT: null, pausedBySystem: false, status: '' };
const top = () => UI.pages[UI.pages.length - 1] || null;
function push(name, params) { UI.pages.push(Object.assign({ name }, params || {})); UI.drawer = false; UI.sheet = null; render(); }
function pop() { UI.pages.pop(); render(); }
function openSheet(name, params) { UI.sheet = Object.assign({ name }, params || {}); UI.armed = {}; render(); }
function closeSheet() { UI.sheet = null; UI.armed = {}; render(); }

/* ---------------- toast ---------------- */
let toastT = null, toastAct = null;
function toast(msg, kind, action) {
  const el = $('#toast'); toastAct = action || null; clearTimeout(toastT);
  el.innerHTML = `<i class="d" style="background:${kind === 'bad' ? '#E8457C' : kind === 'warn' ? '#F2A10C' : '#46C983'}"></i><span class="t">${esc(msg)}</span>${action ? `<button data-a="toastAct">${esc(action.label)}</button>` : ''}`;
  el.hidden = false; el.style.bottom = (CAM.open || top()) ? '24px' : '100px';
  toastT = setTimeout(() => { el.hidden = true; }, action ? 6000 : 3800);
}

/* ======================================================================
   LOGGING
   ====================================================================== */
function commit(f, source, opt) {
  opt = opt || {};
  if (!f.person) { needsReview(f, source); return null; }                 // never an "Unknown recipient" entry
  const set = (opt.setId && setById(opt.setId) && setById(opt.setId).status === 'open') ? setById(opt.setId) : ensureSet();
  const ex = findDup(f, set.id);
  if (ex) { buzz(); showDup(ex); return null; }
  const p = Object.assign({ id: uid('p'), setId: set.id, receivedAt: opt.receivedAt || Date.now(), source, photoId: opt.photoId || null }, f);
  assignShip(p, DB.pieces);
  // pieces of one shipment share the same sender: fill gaps both ways
  if (p.tracking) { const sib = DB.pieces.filter(x => sk(x) === sk(p));
    const src = sib.find(x => x.fromCompany || x.fromAddress);
    if (!p.fromCompany && !p.fromAddress && src) ['fromName', 'fromCompany', 'fromAddress', 'fromPhone'].forEach(k => { p[k] = src[k] || ''; });
    if (p.fromCompany || p.fromAddress) sib.forEach(x => { if (!x.fromCompany && !x.fromAddress) ['fromName', 'fromCompany', 'fromAddress', 'fromPhone'].forEach(k => { x[k] = p[k] || ''; }); }); }
  DB.pieces.push(p); ensurePerson(p); save();
  beep();                                                                  // the scanner beep, right in the success path
  if (CAM.open && CAM.mode !== 'photo') camResult('ok', p);
  if (opt.onLogged) opt.onLogged(p);
  if (!(CAM.open && CAM.mode === 'photo')) toast('Logged ' + who(p) + ' · ' + pieceTxt(p), 'ok', { label: 'Undo', fn: () => { DB.pieces = DB.pieces.filter(x => x.id !== p.id); save(); render(); toast('Removed', 'bad'); } });
  render();
  return p;
}
function showDup(ex) { if (CAM.open && CAM.mode === 'photo') return; if (CAM.open) camResult('dup', ex); toast('Already logged: ' + who(ex) + ' · ' + pieceTxt(ex) + ' at ' + fmtTime(ex.receivedAt), 'warn'); }
function needsReview(f, source) {
  if (source === 'camera') { CAM.status = 'Needs review — no TO person name read'; updateCam(); return; }
  openSheet('review', { draft: f });
}

/* ---------------- live scanning ---------------- */
const pend = new Map(); let lastCand = null, lastLogged = null; const dupQuiet = {};
function mergeF(a, b) { const o = Object.assign({}, b, a); for (const k of Object.keys(o)) if (o[k] == null && b[k] != null) o[k] = b[k]; for (const k of Object.keys(b)) { const v = b[k]; if (v !== '' && v != null && (o[k] === '' || o[k] == null)) o[k] = v; } o.raw = b.raw || a.raw; return o; }
function cropToView(frame) {
  const v = document.querySelector('#cam .view'); const L = (frame && frame.lines) || [];
  if (!v || !frame.w || !frame.h || !L.length || L[0].ux == null) return frame;
  const r = v.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, s = Math.max(W / frame.w, H / frame.h);
  const mx = r.width * 0.04, my = r.height * 0.04;
  const keep = L.filter(x => { const sx = (x.ux - frame.w / 2) * s + W / 2, sy = (x.uy - frame.h / 2) * s + H / 2; return sx >= r.left - mx && sx <= r.right + mx && sy >= r.top - my && sy <= r.bottom + my; });
  return keep.length >= 3 ? Object.assign({}, frame, { lines: keep }) : frame;
}
const meanConf = frame => { const L = (frame && frame.lines) || []; const c = L.filter(x => typeof x.c === 'number'); return c.length ? c.reduce((a, x) => a + x.c, 0) / c.length : 0; };
let lastShot = { k: '', t: 0 };
function onFrame(frame, ms) {
  if (!CAM.open || !CAM.started) return;
  CAM.frames++; CAM.ms = ms || 0;
  const now = Date.now();
  if (now < CAM.pauseUntil) return;
  frame = cropToView(frame);
  const text = RX.layout(frame), conf = meanConf(frame);
  const r = RX.parse(text, 0); r.raw = text;
  const f = fromParse(r);
  CAM.last = f;
  for (const [k, c] of pend) if (now - c.t > 8000) pend.delete(k);
  // Live scan never logs from the video. When a label is steady in the frame it takes a photo automatically,
  // and the photo is read the same way as Photo mode (all angles, zoomed in, and the on-phone AI).
  const looks = !!(f.tracking || f.person || (frame.lines && frame.lines.length >= 4 && /\b(TO|FROM|SHIP|PIECE|PCS|WAY ?BILL|TRACKING|SHIPMENT|PIN)\b/i.test(text)));
  if (f.tracking) {   // a tracking number we already logged: buzz straight away, no photo needed
    const set = curSet(), ex = findDup(f, set ? set.id : '-');
    if (ex && (ex.of || 1) === 1) { const kk = dupKey(ex); if (!(dupQuiet[kk] && now - dupQuiet[kk] < 8000) && !(lastShot.k === 'T' + f.tracking && now - lastShot.t < 20000)) { dupQuiet[kk] = now; buzz(); photoDone('Already logged: ' + who(ex) + ' · ' + pieceTxt(ex), 'dup'); } return; }
  }
  CAM.streak = looks ? CAM.streak + 1 : 0;
  const key = f.tracking ? 'T' + f.tracking : f.person ? 'P' + pkey(f.person) : 'X';
  if (looks && CAM.streak >= 2 && now - lastShot.t > 3000 && !(key !== 'X' && key === lastShot.k && now - lastShot.t < 20000)) {
    lastShot = { k: key, t: now }; CAM.streak = 0; takePhoto(); return;
  }
  CAM.status = looks ? 'Label found — hold steady' : (text.trim() ? 'Reading… hold the label in the frame' : 'Point at a shipping label'); updateCam();
}
function onStill(frame) {
  CAM.capturing = false;
  if (!CAM.open) return;
  const now = Date.now();
  frame = cropToView(frame);
  const text = RX.layout(frame), r = RX.parse(text, 0); r.raw = text;
  const f = fromParse(r); CAM.last = f;
  if (!f.person && !f.tracking) { CAM.status = 'Couldn’t read that photo — point at the label and press again'; updateCam(); return; }
  if (!f.person) { lastCand = { m: f, t: now, hits: 1 }; CAM.status = 'Needs review — no TO person name read'; updateCam(); return; }
  const set = curSet(), ex = findDup(f, set ? set.id : '-');
  if (ex) { const k = dupKey(ex);
    if (lastLogged && lastLogged.k === k && now - lastLogged.t < 15000) { CAM.status = 'Already logged — move to the next box'; updateCam(); return; }
    buzz(); showDup(ex); CAM.pauseUntil = now + 1200; return; }
  if (!f.tracking && !f.toAddress) { lastCand = { m: f, t: now, hits: 1 }; CAM.status = 'Needs review — no tracking number read'; updateCam(); return; }
  const multiKnown = f.tracking && DB.pieces.some(p => p.tracking === f.tracking && (p.of || 0) > 1);
  if (!f.piece && !f.of && (multiKnown || /\b\d{1,3}\s*(OF|0F)\s*\d{1,3}\b/i.test(text))) { lastCand = { m: f, t: now, hits: 1 }; CAM.status = 'Piece number not clear — press again or tap Review'; updateCam(); return; }
  pend.clear(); lastCand = null;
  const p = commit(f, 'camera');
  if (p) { lastLogged = { k: dupKey(p), t: now }; CAM.pauseUntil = now + 1500; CAM.lastCap = now + 1500; }
}
/* ---------------- photo mode: click, next, read in the background ---------------- */
const PH = {};
function takePhoto() {
  if (!CAM.open || !CAM.started || !N || !N.takePhoto) return;
  const v = document.querySelector('#cam .view'); if (!v) return;
  const r = v.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
  const set = ensureSet();
  const id = N.takePhoto(r.left / W, r.top / H, r.right / W, r.bottom / H);
  PH[id] = { takenAt: Date.now(), setId: set.id };
  CAM.queue++; CAM.flash = Date.now(); N.haptic && N.haptic();
  CAM.status = CAM.mode === 'live' ? 'Photo taken automatically — reading' : 'Photo taken — point at the next box'; updateCam();
  setTimeout(() => { if (CAM.open) updateCam(); }, 160);
}
function photoDone(line, kind, id) { CAM.queue = Math.max(0, CAM.queue - 1); CAM.recent.unshift({ line, kind, id: id || '', t: Date.now() }); CAM.recent = CAM.recent.slice(0, 5); if (CAM.open) updateCam(); }
/* Gemini Nano on the phone: its reading of the receiver and sender fills or corrects the text reading */
const NOT_PERSON = /\b(PAS|COUVRIR|COVER|FRAGILE|HANDLE|ENVELOPE|ENVELOPPE|PAK|NOTE|LTD|LIMITED|INC|CORP|CORPORATION|COMPANY|CO\.|COMMUNICATIONS?|WAREHOUSE|RECEIVING|SHIPPING|DEPT|DEPARTMENT|LOGISTICS|SOLUTIONS|SERVICES|GROUP|NETWORK|CANADA|STREET|ST\.?|RD|ROAD|AVE|PL|PLACE|DR|DRIVE|BLVD|UNIT|SUITE|PUROLATOR|CANPAR|FEDEX|UPS|DHL|EXPRESS|GROUND)\b/i;
const looksPerson = n => { n = String(n || '').trim(); const w = n.split(/\s+/).filter(Boolean);
  return w.length >= 1 && w.length <= 4 && n.length >= 3 && !/\d/.test(n) && /^[A-Za-zÀ-ÿ'\-. ]+$/.test(n) && !NOT_PERSON.test(n); };
const inText = (n, raw) => { const R = String(raw || '').toUpperCase(); const w = String(n).toUpperCase().split(/\s+/).filter(x => x.length >= 3); return w.length > 0 && w.filter(x => R.includes(x)).length >= Math.ceil(w.length / 2); };
function mergeAI(f, a) {
  if (!a || typeof a !== 'object') return cleanSender(Object.assign({}, f));
  a = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, NOTHING.test(String(v == null ? '' : v).trim()) ? '' : v]));
  f = Object.assign({}, f); f.flags = (f.flags || []).slice();
  const nm = String(a.to_name || '').trim(), known = nm && Object.values(DB.people).some(p => pkey(p.name) === pkey(tc(nm)));
  if (looksPerson(nm)) {
    const seen = inText(nm, f.raw) || known;
    if (!f.person) { f.person = tc(nm); f.ai = true; if (!seen) f.flags.push('Name read by the on-phone AI — check it'); }
    else if (pkey(f.person) !== pkey(tc(nm)) && seen) { f.person = tc(nm); f.ai = true; }   // AI saw the name in the right block
  }
  const fill = (k, v, fmt) => { v = String(v || '').trim(); if (!f[k] && v) { f[k] = fmt ? fmt(v) : v; f.ai = true; } };
  fill('company', a.to_company, code); fill('toAddress', a.to_address, tcAddr);
  const aiFromTxt = pkey([a.from_name, a.from_company, a.from_address].join(' ')), rk = pkey(f.person || a.to_name || '');
  const aiStreet = (String(a.to_address || f.toAddress || '').split(',')[0] || '').toUpperCase().trim();
  const senderIsReceiver = (rk && rk.split(' ').length >= 2 && aiFromTxt.includes(rk)) || (aiStreet.length > 6 && String(a.from_address || '').toUpperCase().includes(aiStreet));
  if (senderIsReceiver) { a = Object.assign({}, a, { from_name: '', from_company: '', from_address: '' }); }
  fill('fromCompany', unhead(a.from_company || a.from_name), code); if (a.from_company) fill('fromName', looksPerson(a.from_name) ? a.from_name : '', tc);
  fill('fromAddress', a.from_address, tcAddr);
  if (!f.courier && a.courier) { const c = String(a.courier).trim(); if (/^[A-Za-z .&-]{2,20}$/.test(c)) f.courier = tc(c); }
  const tk = String(a.tracking || '').replace(/\s+/g, ''); if (!f.tracking && /^[A-Z0-9-]{6,30}$/i.test(tk) && /\d{4}/.test(tk) && String(f.raw || '').replace(/\s+/g, '').toUpperCase().includes(tk.toUpperCase())) f.tracking = tk.toUpperCase();
  const wt = String(a.weight || '').toUpperCase().match(/(\d+(?:\.\d+)?)\s*(LBS?|KG|KGS)\b/); if (!f.weight && wt) f.weight = wt[1] + ' ' + (wt[2].startsWith('K') ? 'KG' : 'LB');
  const pc = parseInt(a.piece, 10), of = parseInt(a.of, 10);
  if (!f.of && of >= 1 && of <= 999) { f.of = of; if (!f.piece && pc >= 1 && pc <= of) f.piece = pc; }
  return cleanSender(f);
}
function onPhotoText(id, frame, ms, ai, hash) {
  const meta = PH[id] || { takenAt: Date.now(), setId: null }; delete PH[id];
  // the phone sends several readings (turned, zoomed in); keep the one that gives the most of what a box needs
  const frames = Array.isArray(frame) ? frame : (frame ? [frame] : []);
  let f = null, fs = -1;
  for (const fr of frames) { const text = RX.layout(fr); const r = RX.parse(text, 0); r.raw = text; const c = fromParse(r);
    const sc = (c.person ? 8 : 0) + (c.toAddress ? 4 : 0) + ((c.fromCompany || c.fromName) ? 3 : 0) + (c.fromAddress ? 2 : 0) + (c.tracking ? 2 : 0) + (c.of ? 1 : 0) + (c.courier ? 1 : 0);
    if (sc > fs) { f = c; fs = sc; } }
  if (!f) { const r = RX.parse('', 0); r.raw = ''; f = fromParse(r); }
  f = mergeAI(f, ai);
  f.fp = fpOf(frames.map(fr => (fr.lines || []).map(l => l.t).join(' ')).join(' '), hash);
  { const since = Date.now() - 3 * 864e5, again = f.fp && DB.pieces.find(p => p.receivedAt > since && samePhoto(f, p));
    if (again) { buzz(); photoDone('Already logged (same label): ' + who(again) + ' · ' + pieceTxt(again), 'dup'); if (!CAM.open) toast('Already logged: ' + who(again), 'warn'); return; } }
  const toReview = reason => { DB.review.push({ id: uid('r'), photoId: id, takenAt: meta.takenAt, setId: meta.setId, f, reason }); save(); N && N.haptic && N.haptic();
    photoDone((f.person || 'Photo') + ' — needs review: ' + reason.charAt(0).toLowerCase() + reason.slice(1), 'warn');
    if (!CAM.open) toast('A photo needs review: ' + reason, 'warn', { label: 'Review', fn: () => push('review') }); render(); };
  if (!f.person && !f.tracking && !f.toAddress) return toReview('Couldn’t read the label');
  if (!f.person && f.company && (f.toAddress || f.tracking)) {
    const comp = unhead(f.company); if (comp && !JUNK_NAME.test(comp)) { f.person = tc(comp); f.companyOnly = true; f.flags = (f.flags || []).concat(['Addressed to a company — no person named on the label']); }
  }
  if (!f.companyOnly && f.person && f.person.trim().split(/\s+/).length < 2) {
    const w = pkey(f.person), comp = unhead(f.company || '');
    const isCompany = (comp && pkey(comp).split(' ').includes(w)) || /^(ROGERS|CTDI|BELL|TELUS|SHAW|FIDO|VIDEOTRON|PCA|RECEIVING|WAREHOUSE|SHIPPING)$/.test(w);
    if (isCompany) { f.person = tc(comp && pkey(comp).split(' ').length <= 3 ? comp : f.person); f.company = f.company ? unhead(f.company) : ''; f.companyOnly = true; f.flags = (f.flags || []).concat(['Addressed to a company — no person named on the label']); }
  }
  if (!f.companyOnly && f.person && f.person.trim().split(/\s+/).length < 2) {
    const w = pkey(f.person), m = Object.values(DB.people).filter(p => pkey(p.name).split(' ').includes(w));
    if (m.length === 1) f.person = m[0].name; else return toReview('Only one name read — add the first and last name');
  }
  if (!f.person) return toReview('No TO person name read');
  if (!f.tracking && !f.toAddress) return toReview('No tracking number read');
  const multiKnown = f.tracking && DB.pieces.some(p => p.tracking === f.tracking && (p.of || 0) > 1 && p.piece);
  if (!f.piece && !f.of && multiKnown) return toReview('Piece number not clear');
  let logged = null;
  commit(f, 'photo', { receivedAt: meta.takenAt, setId: meta.setId, photoId: id, onLogged: p => { logged = p; } });
  if (logged) { const mo = missingOf(sk(logged));
    photoDone('Logged ' + who(logged) + ' · ' + pieceTxt(logged) + (mo.miss.length ? ' · ' + mo.miss.length + ' more to scan (box ' + rangeTxt(mo.miss) + ' of ' + mo.of + ')' : (mo.of > 1 ? ' · all ' + mo.of + ' scanned' : '')) + ((logged.fromCompany || logged.fromName) ? ' · from ' + (logged.fromCompany || logged.fromName) : ''), mo.miss.length ? 'warn' : 'ok', logged.id); }
  else { const ex = findDup(f, meta.setId || '-'); photoDone('Already logged: ' + who(f) + (ex ? ' · ' + pieceTxt(ex) : ''), 'dup'); }
}
function camResult(kind, p) { CAM.result = { kind, name: who(p), sub: kind === 'ok' ? pieceTxt(p) + (p.courier ? ' · ' + p.courier : '') : pieceTxt(p) + ' · logged at ' + fmtTime(p.receivedAt) }; clearTimeout(CAM.resT); CAM.resT = setTimeout(() => { CAM.result = null; updateCam(); }, 1800); updateCam(); }
function openCamera() {
  CAM.open = true; CAM.capturing = false; CAM.streak = 0; CAM.lastCap = 0; CAM.started = false; CAM.error = null; CAM.result = null; CAM.frames = 0; CAM.last = null; CAM.status = 'Starting camera…'; CAM.torch = false; pend.clear(); lastCand = null;
  UI.drawer = false; UI.sheet = null; document.documentElement.classList.add('cam'); N && N.setChrome && N.setChrome('#111214', false); renderCam();
  CAM.mode = DB.camMode || 'photo';
  if (N) N.startCamera(CAM.mode); else { CAM.error = 'nocam'; renderCam(); }
}
/* boxes still missing in the open delivery (e.g. 3 of 5 scanned for one person) */
function openMissing() { const s = curSet(); if (!s) return []; const ps = setPieces(s.id);
  return Array.from(new Set(ps.map(sk).filter(Boolean))).map(t => ({ m: missingOf(t), p: ps.find(x => sk(x) === t) })).filter(x => x.m.miss.length); }
function missingWarn() {
  const miss = openMissing(); if (!miss.length) return false;
  N && N.buzz && DB.sound && N.buzz();
  const o = document.createElement('div'); o.id = 'lpMenu';
  o.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(15,15,16,.55);display:flex;align-items:flex-end';
  o.innerHTML = `<div style="width:100%;background:#fff;border-radius:24px 24px 0 0;padding:20px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px">
    <div class="row" style="gap:10px">${ic('alert', 26, '#B42318', 2.2)}<b style="font-size:18px">Boxes still missing</b></div>
    ${miss.map(x => `<div style="padding:10px 12px;border-radius:14px;background:#FEE4E2;color:#7A1A12;font-size:15px;font-weight:700">${esc(who(x.p))}: box ${rangeTxt(x.m.miss)} of ${x.m.of} not scanned <span style="font-weight:600;opacity:.8">· ${esc(x.p.courier || '')}</span></div>`).join('')}
    <button class="btn pri" style="height:56px;font-size:16px" data-mw="scan">Keep scanning</button>
    <button class="btn" style="height:52px" data-mw="close">Close camera anyway</button></div>`;
  o.addEventListener('click', e => { const b = e.target.closest('[data-mw]'); if (!b) return; o.remove(); if (b.dataset.mw === 'close') closeCamera(); });
  document.body.appendChild(o); return true;
}
function closeCamera() { CAM.open = false; CAM.started = false; CAM.pausedBySystem = false; if (N) { N.stopCamera(); N.setChrome && N.setChrome('#F5F4F0', true); } document.documentElement.classList.remove('cam'); $('#cam').hidden = true; render(); }

/* bridge callbacks from the Android side */
window.RXN = {
  onText: (frame, ms) => onFrame(frame, ms),
  onShutter: () => { CAM.capturing = true; CAM.flash = Date.now(); CAM.status = 'Taking a sharp photo…'; updateCam(); },
  onStill: (frame, ms) => { CAM.ms = ms || 0; onStill(frame); },
  onStillError: m => { CAM.capturing = false; CAM.status = m === 'unavailable' ? 'This phone can’t take photos while scanning — live reading only' : 'Photo not readable — press the volume button to try again'; updateCam(); },
  volumeShutter: () => takePhoto(),
  onPhotoSaved: () => {},
  onPhotoText: (id, frame, ms, ai, hash) => onPhotoText(id, frame, ms, ai, hash),
  onAiStatus: st => { CAM.ai = st; if (CAM.open) renderCam(); },
  onPhotoError: (id, m) => { delete PH[id]; photoDone('Photo failed: ' + m, 'warn'); },
  onCameraStarted: (hasTorch, canCapture, mode) => { if (mode) CAM.mode = mode; CAM.canCapture = canCapture !== false && !!(N && N.capture) && CAM.mode === 'live'; CAM.started = true; CAM.hasTorch = !!hasTorch; CAM.error = null; CAM.status = 'Point at a shipping label'; renderCam(); },
  onCameraError: code => { CAM.started = false; CAM.error = String(code || 'error'); renderCam(); },
  onCameraPaused: () => { if (CAM.open) { CAM.started = false; CAM.pausedBySystem = true; } },
  onResume: () => { if (CAM.open && CAM.pausedBySystem && N) { CAM.pausedBySystem = false; CAM.status = 'Starting camera…'; renderCam(); N.startCamera(CAM.mode); } },
  onGalleryPhoto: id => { PH[id] = { takenAt: Date.now(), setId: ensureSet().id }; CAM.queue++; if (CAM.open) { CAM.status = 'Reading the gallery photo…'; updateCam(); } else toast('Reading the photo…', 'ok'); },
  onImageText: (frame, ms) => { const text = RX.layout(frame); const r = RX.parse(text, 0); r.raw = text; const f = fromParse(r);
    if (!f.person && !f.tracking) { openSheet('review', { draft: f, nothing: true }); return; } commit(f, 'photo'); },
  onImageCancelled: () => {}, onImageError: m => toast('Could not read that photo: ' + m, 'bad'),
  toast: m => toast(m, 'warn'),
  onBack: () => {
    if (UI.sheet) { closeSheet(); return true; }
    if (UI.drawer) { UI.drawer = false; render(); return true; }
    { const m = document.getElementById('lpMenu'); if (m) { m.remove(); return true; } }
    if (CAM.open) { if (!missingWarn()) closeCamera(); return true; }
    if (top() && top().name === 'signoff') { UI.pages = []; UI.tab = 'home'; render(); return true; }
    if (UI.pages.length) { pop(); return true; }
    if (UI.tab !== 'home') { UI.tab = 'home'; render(); return true; }
    return false;
  },
  _feed: (text) => { const r = RX.parse(text, 0); r.raw = text; return fromParse(r); }   // used by tests
};

/* ======================================================================
   RENDERING
   ====================================================================== */
const hdr = () => { const today = DB.pieces.filter(p => dk(p.receivedAt) === todayK()).length;
  return `<div class="hdr"><button class="ib" data-a="drawer" aria-label="Open menu">${ic('menu', 22, '#15161A', 2.2)}</button>
  <button class="ttl" data-a="home"><b>CTDI Warehouse</b><span>Receiving</span></button>
  <div class="cnt-pill">${ic('box', 17, '#9A3412')}<b>${today}</b><span>today</span></div>
  <button class="ib ${DB.sound ? '' : 'off'}" data-a="sound" aria-label="${DB.sound ? 'Sound on, tap to mute' : 'Sound off, tap to turn on'}">${ic(DB.sound ? 'sOn' : 'sOff', 22, DB.sound ? '#15161A' : '#8A8982')}</button></div>`; };

function tabs() { const today = DB.pieces.filter(p => dk(p.receivedAt) === todayK()).length;
  const t = (k, l, i, badge) => { const on = UI.tab === k && !UI.drawer; return `<button class="tab ${on ? 'on' : ''}" data-a="tab" data-x="${k}">${ic(i, 25, on ? '#F2551D' : '#6B6A64')}${l}${badge ? `<span class="bd">${badge}</span>` : ''}</button>`; };
  return `<nav class="tabs">${t('home', 'Home', 'home')}${t('log', 'Log', 'log', today || '')}
  <div class="tab scan"><button class="scanbtn" data-a="scan" aria-label="Scan a label">${ic('scan', 32, '#fff', 2.3)}</button>Scan</div>
  ${t('people', 'People', 'people')}<button class="tab ${UI.drawer ? 'on' : ''}" data-a="drawer">${ic('grid', 25, UI.drawer ? '#F2551D' : '#6B6A64')}Menu</button></nav>`; }

/* ---------- home ---------- */
/* dashboard: last 7 days, couriers, who received most, things to sort out */
function dashHtml() {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d; });
  const counts = days.map(d => DB.pieces.filter(p => dk(p.receivedAt) === dk(d.getTime())).length);
  const max = Math.max(1, ...counts), week = DB.pieces.filter(p => p.receivedAt >= days[0].getTime());
  const W = 320, H = 132, bw = 30, gap = (W - 7 * bw) / 6;
  const bars = counts.map((c, i) => { const h = Math.round((c / max) * 88), x = Math.round(i * (bw + gap)), y = 104 - h, isT = i === 6;
    return `<rect x="${x}" y="${c ? y : 102}" width="${bw}" height="${c ? h : 2}" rx="7" fill="${isT ? '#F2551D' : '#2F6BFF'}" opacity="${isT ? 1 : .85}"/>${c ? `<text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#2A2B30">${c}</text>` : ''}<text x="${x + bw / 2}" y="124" text-anchor="middle" font-size="11.5" font-weight="700" fill="${isT ? '#F2551D' : '#77756E'}">${isT ? 'Today' : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][days[i].getDay()]}</text>`; }).join('');
  const cour = {}; week.forEach(p => { const c = p.courier || 'Other'; cour[c] = (cour[c] || 0) + 1; });
  const cl = Object.entries(cour).sort((a, b) => b[1] - a[1]).slice(0, 5), cmax = Math.max(1, ...cl.map(x => x[1]));
  const ppl = {}; week.forEach(p => { const k = personKey(p); ppl[k] = (ppl[k] || 0) + 1; });
  const top = Object.entries(ppl).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const missing = Array.from(new Set(week.map(sk).filter(Boolean))).map(t => missingOf(t)).reduce((a, m) => a + m.miss.length, 0);
  const noEmail = Object.keys(ppl).filter(k => !pemail(k)).length, avg = (week.length / 7).toFixed(1);
  const kpi = (n, l, c) => `<div style="flex:1;min-width:0;padding:12px;border-radius:16px;background:${c[0]}"><div style="font-size:24px;font-weight:900;color:${c[1]};line-height:1.1">${n}</div><div style="font-size:12px;font-weight:700;color:${c[1]};opacity:.85;margin-top:2px">${l}</div></div>`;
  return `<div class="card pad" style="border-radius:24px;display:flex;flex-direction:column;gap:14px">
    <div class="row" style="justify-content:space-between"><div class="h3" style="font-size:18px">Dashboard</div><span class="sub" style="font-weight:700">Last 7 days</span></div>
    <div class="row" style="gap:8px">${kpi(week.length, 'Boxes', ['#E4EBFF', '#1D48C8'])}${kpi(avg, 'Per day', ['#EDECE6', '#2A2B30'])}${kpi(Object.keys(ppl).length, 'People', ['#DDF4F2', '#0B6B66'])}</div>
    <svg viewBox="0 -4 ${W} ${H}" width="100%" role="img" aria-label="Boxes received each day, last 7 days">${bars}</svg>
    ${cl.length ? `<div><div class="lbl" style="margin-bottom:8px">By courier</div>${cl.map(([c, n]) => `<div class="row" style="gap:10px;margin-bottom:8px"><span style="width:92px;font-size:13.5px;font-weight:700" class="ell">${esc(c)}</span><span class="grow" style="height:10px;border-radius:6px;background:#EFEDE8;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(n / cmax * 100)}%;background:${coC(c)[2]};border-radius:6px"></i></span><b style="width:28px;text-align:right;font-size:13.5px">${n}</b></div>`).join('')}</div>` : ''}
    ${top.length ? `<div><div class="lbl" style="margin-bottom:6px">Most boxes this week</div>${top.map(([k, n]) => `<div class="row" style="gap:10px;padding:7px 0;border-top:1px solid #F0EEE9">${avatar(pname(k), 34)}<span class="grow ell" style="font-weight:700;font-size:14.5px">${esc(pname(k))}</span><span class="chip" style="height:26px;background:#FFE8DD;color:#9A3412">${plural(n, 'box', 'boxes')}</span><button class="btn sm" style="height:36px;border:0;background:#DDF4F2;color:#0B6B66" data-a="mail" data-x="${esc(k)}" data-y="${todayK()}">${ic('mail', 16)}</button></div>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <span class="chip" style="height:30px;background:${missing ? '#FEE4E2' : '#DFF3E7'};color:${missing ? '#B42318' : '#146E3F'}">${missing ? plural(missing, 'piece') + ' missing' : 'No missing pieces'}</span>
      <span class="chip" style="height:30px;background:${DB.review.length ? '#FCE3EC' : '#EDECE6'};color:${DB.review.length ? '#AE2457' : '#55544F'}">${plural(DB.review.length, 'photo')} to review</span>
      <span class="chip" style="height:30px;background:${noEmail ? '#FFF4E5' : '#EDECE6'};color:${noEmail ? '#8A4B00' : '#55544F'}">${noEmail ? plural(noEmail, 'person', 'people') + ' without email' : 'Everyone has an email'}</span></div></div>`;
}
function vHome() {
  const s = curSet(); const today = DB.pieces.filter(p => dk(p.receivedAt) === todayK());
  let setCard;
  if (s) {
    const ps = setPieces(s.id), n = ps.length, exp = s.expected || 0, people = new Set(ps.map(personKey)).size;
    const miss = Array.from(new Set(ps.map(sk).filter(Boolean))).map(t => ({ t, m: missingOf(t), p: ps.find(x => sk(x) === t) })).filter(x => x.m.miss.length);
    const segs = exp ? Array.from({ length: Math.max(exp, n) }, (_, i) => `<i style="background:${i < n ? '#2F6BFF' : '#E4EBFF'}"></i>`).join('') : '';
    setCard = `<div class="card pad" style="display:flex;flex-direction:column;gap:14px;border-radius:24px">
      <div class="row" style="gap:8px"><span class="chip" style="background:#DFF3E7;color:#146E3F;height:28px"><i style="width:7px;height:7px;border-radius:50%;background:#1E9E5A;display:block"></i>Delivery in progress</span><span class="sub" style="margin-left:auto">Started ${fmtTime(s.startedAt)}</span></div>
      <div class="row" style="align-items:flex-end;gap:12px"><div class="big" style="font-size:58px">${n}</div><div style="padding-bottom:4px"><div style="font-size:16px;font-weight:800">${exp ? 'of ' + exp + ' boxes' : plural(n, 'box', 'boxes') + ' scanned'}</div>
        <div class="row" style="gap:6px;margin-top:4px">${n ? cchip(setCourier(s)) : ''}<span class="sub">${plural(people, 'person', 'people')}</span></div></div></div>
      ${segs ? `<div class="segs">${segs}</div>` : `<button class="btn soft sm" data-a="setExpected" style="align-self:flex-start">${ic('plus', 18)} Set expected boxes</button>`}
      ${miss.length ? `<div class="alert pink">${ic('alert', 18, '#9F1F4D')}<span>${miss.slice(0, 2).map(x => esc(who(x.p)) + ': piece ' + rangeTxt(x.m.miss) + ' of ' + x.m.of + ' not scanned').join('<br>')}${miss.length > 2 ? '<br>+' + (miss.length - 2) + ' more' : ''}</span></div>` : ''}
      <div class="grid2"><button class="btn pri" data-a="finish">Finish delivery</button><button class="btn" data-a="openSet" data-x="${s.id}">Set details</button></div></div>`;
  } else {
    const last = DB.sets.filter(x => x.status !== 'open').slice(-1)[0];
    setCard = `<div class="card pad row" style="border-radius:24px"><span class="tile" style="width:52px;height:52px;border-radius:17px;background:#E4EBFF">${ic('sets', 26, '#1D48C8')}</span>
      <div class="grow"><div class="h3" style="font-size:16px">No delivery in progress</div><div class="sub">${last ? esc(setCourier(last)) + ' signed off · ' + plural(setPieces(last.id).length, 'box', 'boxes') : 'Start one when a courier arrives — or just scan'}</div></div>
      <button class="btn dark sm" data-a="newSet">New delivery</button></div>`;
  }
  const recent = DB.pieces.slice().sort((a, b) => b.receivedAt - a.receivedAt).slice(0, 5);
  const h = new Date().getHours();
  return `<div class="wrap">
    <div><div class="sub" style="font-weight:700">${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()]}, ${MOL[new Date().getMonth()]} ${new Date().getDate()}</div><div class="h1">${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}</div></div>
    ${DB.review.length ? `<button class="alert pink" style="border:0;text-align:left;width:100%;font-size:15px" data-a="menu" data-x="review">${ic('alert', 20, '#9F1F4D')}<span class="grow">${plural(DB.review.length, 'photo needs', 'photos need')} review</span>${ic('chev', 20, '#9F1F4D', 2.2)}</button>` : ''}
    ${setCard}
    <div class="grid3">${[[today.length, 'Boxes today', '#FFE8DD', '#9A3412', 'box'], [new Set(today.map(personKey)).size, 'People', '#DDF4F2', '#0B6B66', 'people'], [new Set(today.map(p => p.courier).filter(Boolean)).size, 'Couriers', '#E4EBFF', '#1D48C8', 'truck']]
      .map(([n, l, bg, fg, i]) => `<div class="card stat" style="padding:14px 12px;border-radius:20px"><span class="tile" style="width:38px;height:38px;background:${bg}">${ic(i, 20, fg)}</span><div class="n">${n}</div><div class="l">${l}</div></div>`).join('')}</div>
    ${dashHtml()}
    <div class="row" style="justify-content:space-between"><div class="h3" style="font-size:18px">Recent scans</div><button class="btn sm" style="border:0;background:#FFE8DD;color:#9A3412" data-a="logToday">Open log</button></div>
    ${recent.length ? `<div class="card list" style="overflow:hidden">${recent.map(rowPiece).join('')}</div>` : `<div class="empty"><b>No boxes yet</b><span>Tap the orange Scan button and hold a label in the frame. It logs and beeps by itself.</span></div>`}
    <div class="alert grey">${ic('scan', 20, '#55544F')}<span>Tap <b>Scan</b> and the camera opens straight away. It reads printed text only — the TO / Ship To block, shipment number or Way Bill. Barcodes are never used.</span></div></div>`;
}
const rowPiece = p => `<button class="li" data-a="box" data-x="${p.id}">${avatar(who(p), 42)}<span class="grow"><span class="nm ell" style="display:block">${esc(who(p))} ${p.flags && p.flags.length ? '<span class="flag">Check</span>' : ''}</span><span class="row" style="gap:6px;margin-top:3px">${cchip(p.courier)}<span class="m" style="font-size:12.5px;color:#55544F">${esc(pieceTxt(p))}</span></span></span><span class="rt">${dk(p.receivedAt) === todayK() ? fmtTime(p.receivedAt) : (relLabel(dk(p.receivedAt)) || shortLabel(dk(p.receivedAt)))}</span></button>`;

/* ---------- log ---------- */
function splitOf(list) { const m = {}; list.forEach(p => { const c = p.courier || 'Unknown courier'; m[c] = (m[c] || 0) + 1; }); return Object.keys(m).sort((a, b) => m[b] - m[a]).map(c => ({ name: c, n: m[c], w: Math.round(m[c] / list.length * 100) })); }
const splitChips = sp => sp.map(s => cchip(s.name, `<b>${s.n}</b>`)).join('');
function groupsHtml(list, mailDayK) {
  const g = {}; list.forEach(p => { (g[personKey(p)] = g[personKey(p)] || []).push(p); });
  return Object.keys(g).sort((a, b) => g[b].length - g[a].length || pname(a).localeCompare(pname(b))).map(k => {
    const ps = g[k], email = pemail(k), comp = ps.find(p => p.company);
    const sh = {}; ps.forEach(p => { (sh[shipKey(p)] = sh[shipKey(p)] || []).push(p); });
    const lastK = dk(Math.max(...ps.map(p => p.receivedAt)));
    return `<div class="card" style="overflow:hidden" data-lpids="${ps.map(p => p.id).join(',')}"><div class="row" style="padding:14px">${avatar(pname(k), 46)}<span class="grow"><span class="row" style="gap:8px"><span class="h3 ell">${esc(pname(k))}</span><span class="badge">${ps.length}</span></span><span class="sub ell" style="display:block">${esc(comp ? comp.company : 'No company on label')}</span></span>
      <button class="btn sm" style="border:0;background:#DDF4F2;color:#0B6B66" data-a="mail" data-x="${esc(k)}" data-y="${mailDayK || lastK}">${ic('mail', 18)}Email</button></div>
      ${(ps.find(p => p.toAddress) || {}).toAddress ? `<div class="sub" style="padding:0 14px 12px;margin-top:-6px;line-height:1.4">${ic('pin', 14, '#77756E')} ${esc((ps.find(p => p.toAddress) || {}).toAddress)}</div>` : ''}
      ${Object.keys(sh).map(s => { const l = sh[s].sort((a, b) => (a.piece || 0) - (b.piece || 0)), a = l[0], mo = missingOf(sk(a)), of = mo.of || Math.max(0, ...l.map(p => p.of || 0));
        const sender = (l.find(p => p.fromCompany || p.fromName) || {}), fa = (l.find(p => p.fromAddress) || {}).fromAddress, w = wSum(l);
        const cell = (k, v, extra) => `<div style="min-width:0"><div style="font-size:11px;font-weight:800;color:#8A8880;text-transform:uppercase;letter-spacing:.03em">${k}</div><div style="font-size:14.5px;font-weight:700;${extra || ''}" class="ell">${v}</div></div>`;
        return `<div class="ship" data-a="box" data-x="${a.id}" data-lpids="${l.map(p => p.id).join(',')}" style="cursor:pointer">
          <div style="display:grid;grid-template-columns:1.1fr .9fr .8fr;gap:10px">
            ${cell('Carrier', esc(a.courier || '—'), 'color:' + coC(a.courier)[1])}
            ${cell('Boxes', of > 1 ? l.length + ' of ' + of : String(l.length), mo.miss.length ? 'color:#B42318' : '')}
            ${cell('Weight', esc(w || '—'))}</div>
          <div style="display:grid;grid-template-columns:1.1fr 1.7fr;gap:10px;margin-top:10px">
            ${cell('Date', esc(shortLabel(dk(a.receivedAt)) + ' · ' + fmtTime(a.receivedAt)))}
            <div style="min-width:0"><div style="font-size:11px;font-weight:800;color:#8A8880;text-transform:uppercase;letter-spacing:.03em">Sender</div><div style="font-size:14.5px;font-weight:700" class="ell">${esc(sender.fromCompany || sender.fromName || '—')}</div>${fa ? `<div class="sub" style="line-height:1.35;white-space:normal">${esc(fa)}</div>` : ''}</div></div>
          ${mo.miss.length ? `<div class="alert pink" style="margin-top:10px;padding:8px 11px;font-size:13.5px">${ic('alert', 16, '#9F1F4D')}<span>Missing box ${rangeTxt(mo.miss)} of ${mo.of} — not scanned yet</span></div>` : ''}
          ${l.some(p => p.flags && p.flags.length) ? `<div style="margin-top:8px"><span class="flag">Check</span></div>` : ''}</div>`; }).join('')}</div>`;
  }).join('');
}
function vLog() {
  if (!UI.logDay) UI.logDay = todayK();
  const tK = todayK(), yK = addDays(tK, -1);
  const days = Array.from(new Set(DB.pieces.map(p => dk(p.receivedAt)))).sort().reverse();
  const recentPast = days.filter(k => k !== tK && k !== yK).slice(0, 2);
  const chips = [['All', 'all'], ['Today', tK], ['Yesterday', yK]].concat(recentPast.map(k => [shortLabel(k), k]));
  const other = UI.logDay !== 'all' && !chips.some(c => c[1] === UI.logDay);
  return `<div class="wrap" style="gap:12px">
    <div class="chips">${chips.map(([l, k]) => `<button class="dc ${UI.logDay === k ? 'on' : ''}" data-a="logDay" data-x="${k}">${l}</button>`).join('')}
      <button class="ib" style="width:44px;height:44px;border-radius:13px;${other ? 'background:#15161A;border-color:#15161A' : ''}" data-a="calendar" aria-label="Pick a date">${ic('cal', 20, other ? '#fff' : '#15161A')}</button></div>
    <div class="search">${ic('search', 20, '#6B6A64')}<input class="in" id="logQ" data-in="logQ" value="${esc(UI.q)}" placeholder="Search name, courier or tracking" autocomplete="off"></div>
    <div id="logBody">${logBody()}</div></div>`;
}
function logBody() {
  const q = UI.q.trim().toLowerCase();
  const scope = UI.logDay === 'all' ? DB.pieces : DB.pieces.filter(p => dk(p.receivedAt) === UI.logDay);
  const found = q ? scope.filter(p => [p.person, p.company, p.courier, p.tracking, p.fromCompany, p.fromName].join(' ').toLowerCase().includes(q.replace(/\s+/g, ' ')) || (p.tracking || '').toLowerCase().includes(q.replace(/\s/g, ''))) : scope;
  let h = '';
  if (UI.logDay !== 'all' && !q) {
    const sp = splitOf(scope), ppl = new Set(scope.map(personKey)).size;
    h += `<div class="card pad" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;align-items:baseline"><div class="h2" style="font-size:20px">${dayLabel(UI.logDay)}</div><div style="font-size:13px;font-weight:800;color:#9A3412">${relLabel(UI.logDay)}</div></div>
      <div style="font-size:15px;font-weight:700;color:#45443F;margin-top:2px">${scope.length ? plural(scope.length, 'box', 'boxes') + ' · ' + plural(ppl, 'person', 'people') : 'No boxes received this day'}</div>
      ${scope.length ? `<div class="splitbar">${sp.map(s => `<i style="width:${s.w}%;background:${coC(s.name)[2]}"></i>`).join('')}</div><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:10px">${splitChips(sp)}</div>` : ''}</div>`;
  }
  if (UI.logDay === 'all' && !q) {
    const days = Array.from(new Set(DB.pieces.map(p => dk(p.receivedAt)))).sort().reverse();
    if (!days.length) return h + `<div class="empty"><b>No boxes logged yet</b><span>Scan a label to get started.</span></div>`;
    return h + `<div class="sub" style="margin:0 2px 8px">${plural(DB.pieces.length, 'box', 'boxes')} · ${plural(days.length, 'day')} with deliveries</div><div style="display:flex;flex-direction:column;gap:10px">` + days.map(k => { const l = DB.pieces.filter(p => dk(p.receivedAt) === k);
      return `<button class="card pad" style="text-align:left;width:100%" data-a="logDay" data-x="${k}"><span class="row"><span class="grow"><span class="h3" style="display:block">${dayLabel(k)}${relLabel(k) ? ' · ' + relLabel(k) : ''}</span><span class="sub" style="display:block">${plural(new Set(l.map(personKey)).size, 'person', 'people')} · tap for who got what</span></span><span class="big" style="font-size:30px">${l.length}</span>${ic('chev', 20, '#9C9A92', 2.2)}</span>
      <span class="row" style="flex-wrap:wrap;gap:6px;margin-top:10px">${splitChips(splitOf(l))}</span></button>`; }).join('') + '</div>';
  }
  if (!found.length) return h + `<div class="empty"><b>${q ? 'No matches' : 'Nothing received on ' + dayLabel(UI.logDay)}</b><span>${q ? 'Try a name, courier or tracking number.' : 'Pick another day or scan a label.'}</span></div>`;
  return h + `<div style="display:flex;flex-direction:column;gap:12px">${groupsHtml(found, UI.logDay === 'all' ? null : UI.logDay)}</div>`;
}

/* ---------- people ---------- */
function vPeople() {
  return `<div class="wrap" style="gap:12px"><div class="row"><div class="grow"><div class="h2" style="font-size:24px">People &amp; notices</div><div class="sub" id="pplLine"></div></div>
    <button class="ib" style="width:50px;height:50px;background:#F2551D;border-color:#F2551D" data-a="addPerson" aria-label="Add person">${ic('plus', 24, '#fff', 2.4)}</button></div>
    <button class="card row" style="padding:12px 14px;text-align:left" data-a="templates"><span class="tile" style="width:42px;height:42px;border-radius:14px;background:#E4EBFF">${ic('tpl', 21, '#1D48C8')}</span><span class="grow"><b style="display:block;font-size:15.5px">Email templates</b><span class="sub">${plural(DB.templates.length, 'template')} · ${esc((DB.templates.find(t => t.id === DB.defaultTpl) || DB.templates[0] || {}).name || '')} is the default</span></span>${ic('chev', 20, '#9C9A92', 2.2)}</button>
    <div class="search">${ic('search', 20, '#6B6A64')}<input class="in" data-in="pplQ" value="${esc(UI.pplQ)}" placeholder="Search people" autocomplete="off"></div>
    <div id="pplBody">${pplBody()}</div></div>`;
}
function pplBody() {
  const counts = {}; DB.pieces.forEach(p => { const k = personKey(p); counts[k] = (counts[k] || 0) + 1; });
  const keys = Array.from(new Set(Object.keys(DB.people).concat(Object.keys(counts))));
  const q = pkey(UI.pplQ);
  const list = keys.map(k => ({ k, n: counts[k] || 0, name: pname(k), email: pemail(k), company: (DB.people[k] || {}).company || '' })).filter(x => !q || pkey(x.name + ' ' + x.email + ' ' + x.company).includes(q)).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  setTimeout(() => { const el = $('#pplLine'); if (el) el.textContent = plural(keys.length, 'person', 'people') + ' · ' + keys.filter(k => !pemail(k)).length + ' without email'; });
  if (!list.length) return `<div class="empty"><b>${q ? 'No matches' : 'No people yet'}</b><span>${q ? 'Try another name.' : 'People appear here as boxes are logged. Tap + to add someone with their email ahead of time.'}</span></div>`;
  return `<div style="display:flex;flex-direction:column;gap:10px">` + list.map(x => `<div class="card pad" style="padding:14px;display:flex;flex-direction:column;gap:12px">
    <div class="row">${avatar(x.name, 46)}<span class="grow"><b class="ell" style="display:block;font-size:17px">${esc(x.name)}</b><span class="sub ell" style="display:block">${esc(x.company || 'No company on file')}</span></span><span style="text-align:right"><b class="m" style="display:block;font-size:24px;line-height:1">${x.n}</b><span class="sub" style="font-size:11.5px">all-time</span></span></div>
    <div class="row" style="gap:8px">${x.email ? `<button class="btn sm soft grow m" style="justify-content:flex-start;color:#0B6B66;font-size:12.5px;font-weight:600;border:1px solid #E1DFD8" data-a="editPerson" data-x="${esc(x.k)}"><span class="ell">${esc(x.email)}</span></button>${x.n ? `<button class="btn sm" style="border:0;background:#DDF4F2;color:#0B6B66" data-a="mail" data-x="${esc(x.k)}">${ic('mail', 18)}Email</button>` : ''}`
      : `<button class="btn sm grow" style="border:0;background:#FCE3EC;color:#9F1F4D;justify-content:flex-start" data-a="editPerson" data-x="${esc(x.k)}">No email on file · Add</button>${x.n ? `<button class="btn sm" style="border:0;background:#DDF4F2;color:#0B6B66" data-a="mail" data-x="${esc(x.k)}">${ic('mail', 18)}Email</button>` : ''}`}</div></div>`).join('') + '</div>';
}

/* ---------- box details ---------- */
function pReview() {
  if (!DB.review.length) return `<div class="wrap"><div class="empty"><b>Nothing to review</b><span>Photos the app couldn’t read fully show up here.</span></div></div>`;
  return `<div class="wrap" style="gap:12px"><div class="sub" style="margin:0 2px">${plural(DB.review.length, 'photo')} the app couldn’t read fully. Check the photo, fill in what’s missing, and log it. Photos are deleted 24 hours after they were taken.</div>` +
    DB.review.slice().reverse().map(r => { const url = N && N.photoUrl ? N.photoUrl(r.photoId) : '';
      return `<div class="card" style="overflow:hidden">${url ? `<img src="${esc(url)}" alt="Label photo" style="display:block;width:100%;max-height:300px;object-fit:contain;background:#1B1C20">` : `<div style="padding:18px;background:#EDECE6;text-align:center" class="sub">Photo deleted after 24 hours</div>`}
        <div class="pad" style="padding:14px"><div class="row" style="justify-content:space-between"><b style="font-size:15.5px">${esc(r.f.person || 'No name read')}</b><span class="sub">${esc(fmtTime(r.takenAt))}</span></div>
        <div class="alert pink" style="margin-top:8px;padding:8px 11px;font-size:13.5px">${esc(r.reason)}</div>
        <div class="sub" style="margin-top:8px">${esc([r.f.courier, r.f.tracking, r.f.of ? (r.f.piece || '?') + ' of ' + r.f.of : ''].filter(Boolean).join(' · ') || 'No details read')}</div>
        ${r.f.raw ? `<details style="margin-top:8px"><summary style="min-height:44px;display:inline-flex;align-items:center;gap:6px;padding:0 14px;border-radius:12px;background:#EDECE6;font-weight:800;font-size:14px;color:#2A2B30;cursor:pointer">Show what the app read ▾</summary><pre style="white-space:pre-wrap;font:12px/1.45 'JetBrains Mono',monospace;background:#F2F1EC;border-radius:10px;padding:10px;margin:6px 0 0;max-height:260px;overflow:auto">${esc(r.f.raw.replace(/\n?§BLK\n?/g, '\n— \n'))}</pre></details>` : ''}
        <div class="grid2" style="margin-top:12px"><button class="btn pri" style="height:52px;font-size:16px" data-a="fixReview" data-x="${r.id}">Fix and log</button><button class="btn danger" data-a="dropReview" data-x="${r.id}">Discard</button></div></div></div>`; }).join('') + '</div>';
}
function pBox(pg) {
  const p = DB.pieces.find(x => x.id === pg.id); if (!p) return '<div class="wrap"><div class="empty"><b>This box was deleted</b></div></div>';
  const mo = missingOf(p.tracking), got = new Set(DB.pieces.filter(x => sk(p) && sk(x) === sk(p)).map(x => x.piece)), c = coC(p.courier), k = personKey(p), email = pemail(k);
  const rows = [['To', [p.person, p.company].filter(Boolean).join(' · '), p.toAddress, 'pin', '#FFE8DD', '#9A3412'], ['From', [p.fromCompany, p.fromName].filter(Boolean).join(' / ') || 'Not read', p.fromAddress, 'truck', '#DDF4F2', '#0B6B66'],
    ['Received (scan time)', fmtDT(p.receivedAt), p.source === 'photo' ? 'From a gallery photo' : p.source === 'manual' ? 'Entered by hand' : '', 'clock', '#E4EBFF', '#1D48C8'],
    ['Label printed date', p.labelDate ? isoLabel(p.labelDate) : 'Not read', '', 'tag', '#FDF0D2', '#7F5200'], ['Weight', p.weight || 'Not read', '', 'scale', '#DFF3E7', '#146E3F']];
  return `<div class="wrap" style="gap:12px"><div class="card pad" style="border-radius:24px;padding:18px">
    <div class="row" style="gap:14px">${avatar(who(p), 58)}<div class="grow"><div class="h2" style="font-size:23px">${esc(who(p))}</div><div class="sub" style="font-size:14px">${esc(p.company || 'No company on label')}</div></div></div>
    <div class="row" style="gap:8px;margin-top:16px">${cchip(p.courier)}<span class="sub" style="font-weight:700">${esc(p.trkLabel || 'Tracking')} · as printed</span></div>
    <div class="m" style="font-size:22px;font-weight:700;margin-top:6px;overflow-wrap:anywhere">${esc(p.tracking || 'No tracking number read')}</div>
    <div style="margin-top:16px;padding-top:14px;border-top:1px solid #EFEDE8"><div class="row" style="justify-content:space-between"><b style="font-size:15px">${esc(pieceTxt(p))}</b><span class="sub" style="font-weight:700">${mo.of > 1 ? (mo.of - mo.miss.length) + ' of ' + mo.of + ' scanned' : ''}</span></div>
      ${mo.of > 1 ? `<div class="dots" style="margin-top:10px">${Array.from({ length: mo.of }, (_, i) => { const n = i + 1; return got.has(n) ? `<span style="background:${n === p.piece ? c[2] : c[0]};color:${n === p.piece ? '#fff' : c[1]}">${n}</span>` : `<span class="miss">${n}</span>`; }).join('')}</div>` : ''}</div>
    ${p.photoId && N && N.photoUrl && N.photoUrl(p.photoId) ? `<details style="margin-top:14px"><summary class="sub" style="min-height:40px;display:flex;align-items:center;font-weight:700">Label photo (deleted 24 h after it was taken)</summary><img src="${esc(N.photoUrl(p.photoId))}" alt="Label photo" style="display:block;width:100%;border-radius:14px;margin-top:6px"></details>` : ''}
    ${p.flags && p.flags.length ? `<div class="alert pink" style="margin-top:14px">${ic('alert', 18, '#9F1F4D')}<span>${p.flags.map(esc).join('<br>')}</span></div>` : ''}</div>
    <div class="card" style="padding:4px 16px;border-radius:24px">${rows.map(r => `<div class="kv"><span class="tile" style="width:38px;height:38px;border-radius:12px;background:${r[4]}">${ic(r[3], 19, r[5])}</span><span class="grow"><span class="k" style="display:block">${r[0]}</span><span class="v" style="display:block">${esc(r[1])}</span>${r[2] ? `<span class="v2" style="display:block">${esc(r[2])}</span>` : ''}</span></div>`).join('')}</div>
    <button class="btn pri" data-a="mail" data-x="${esc(k)}" data-y="${dk(p.receivedAt)}">${ic('mail', 20, '#fff')}Email ${esc(who(p).split(' ')[0])}</button>
    <div class="grid2"><button class="btn" data-a="editBox" data-x="${p.id}">${ic('edit', 19)}Edit</button><button class="btn danger" data-a="delBox" data-x="${p.id}">${ic('trash', 19, '#9F1F4D')}Delete</button></div>
    ${p.raw ? `<details style="font-size:13px"><summary class="sub" style="min-height:40px;display:flex;align-items:center">Text the scanner read</summary><pre class="m" style="white-space:pre-wrap;font-size:11.5px;background:#fff;border:1px solid #E6E4DE;border-radius:12px;padding:10px;max-height:240px;overflow:auto;user-select:text">${esc(p.raw)}</pre></details>` : ''}</div>`;
}

/* ---------- email ---------- */
function mailCtx(k, list) {
  const froms = Array.from(new Set(list.map(fromLine).filter(Boolean)));
  const sh = Array.from(new Set(list.map(sk).filter(Boolean))).map(t => { const m = missingOf(t), a = list.find(p => sk(p) === t); return m.miss.length ? (a.courier ? a.courier + ' ' : '') + t + ', piece' + (m.miss.length > 1 ? 's ' : ' ') + rangeTxt(m.miss) + ' of ' + m.of : ''; }).filter(Boolean);
  const lastK = list.length ? dk(Math.max(...list.map(p => p.receivedAt))) : todayK();
  const lbs = list.map(p => { const m = String(p.weight || '').toUpperCase().match(/([\d.]+)\s*(LB|KG)/); return m ? +m[1] * (m[2] === 'KG' ? 2.20462 : 1) : null; });
  const tw = lbs.some(x => x != null) ? (Math.round(lbs.reduce((a, b) => a + (b || 0), 0) * 10) / 10) + ' lb' + (lbs.some(x => x == null) ? ' (some boxes had no weight printed)' : '') : 'not printed';
  const boxes = list.slice().sort((a, b) => a.receivedAt - b.receivedAt).map((p, i) => (i + 1) + '. ' + [p.courier, p.piece && p.of ? 'box ' + p.piece + ' of ' + p.of : '', p.weight ? p.weight.toLowerCase() : 'weight not printed', p.tracking ? 'tracking ' + p.tracking : ''].filter(Boolean).join(' · ') + '\n   From ' + (fromLine(p) || 'sender not read')).join('\n');
  return { 'First name': pname(k).split(' ')[0], 'Full name': pname(k), 'Box details': boxes || '(no boxes)', 'Total weight': tw, 'Box count': String(list.length), 'From address': froms.length ? froms.join('\nFrom ') : '(sender not read)', 'Date received': dayLabel(lastK), 'Missing pieces': sh.length ? sh.join('; ') : 'nothing — everything has arrived' };
}
function mailList(pg) { return DB.pieces.filter(p => personKey(p) === pg.k && (pg.setId ? p.setId === pg.setId : dk(p.receivedAt) === pg.day)); }
const MAILAPP = () => ({ outlook: 'Outlook', gmail: 'Gmail', ask: 'Your email app' })[DB.mailApp || 'outlook'];
function pEmail(pg) {
  const k = pg.k, email = pemail(k), list = mailList(pg);
  const tp = DB.templates.find(t => t.id === UI.mailTpl) || DB.templates.find(t => t.id === DB.defaultTpl) || DB.templates[0];
  const ctx = mailCtx(k, list), body = fillTpl(tp.body, ctx), subject = fillTpl(tp.subject, ctx);
  pg._mail = { to: email, subject, body };
  return `<div class="wrap" style="gap:12px"><div class="card" style="overflow:hidden"><div class="row" style="padding:14px">${avatar(pname(k), 44)}<span class="grow"><span class="sub" style="display:block;font-weight:700">To</span><b style="display:block">${esc(pname(k))}</b><span class="m ell" style="display:block;font-size:12.5px;color:${email ? '#0B6B66' : '#AE2457'}">${esc(email || 'No email on file')}</span></span><button class="btn sm soft" data-a="editPerson" data-x="${esc(k)}">${email ? 'Change' : 'Add'}</button></div>
    <div style="padding:12px 14px;border-top:1px solid #EFEDE8"><span class="sub" style="display:block;font-weight:700">Subject</span><b style="display:block;font-size:16px;margin-top:1px">${esc(subject)}</b></div></div>
    <div class="row" style="justify-content:space-between;margin:2px 2px -4px"><span style="font-size:13px;font-weight:800;color:#45443F">Template</span><button class="btn sm" style="border:0;background:transparent;color:#9A3412" data-a="templates">Manage templates</button></div>
    <div class="pills">${DB.templates.map(t => `<button class="pill ${t.id === tp.id ? 'on' : ''}" data-a="pickTpl" data-x="${t.id}">${esc(t.name)}${t.id === DB.defaultTpl ? `<span style="font-size:10.5px;padding:2px 6px;border-radius:6px;background:${t.id === tp.id ? '#46C983' : '#DFF3E7'};color:${t.id === tp.id ? '#0E3B22' : '#146E3F'}">Default</span>` : ''}</button>`).join('')}
      <button class="pill" style="border-style:dashed;width:44px;justify-content:center" data-a="newTpl" aria-label="New template">${ic('plus', 20)}</button></div>
    <div class="card" style="overflow:hidden"><div style="padding:10px 14px;background:#F7F6F2;border-bottom:1px solid #EFEDE8;font-size:12.5px;font-weight:800;color:#45443F">Received for ${esc(pname(k))} · ${plural(list.length, 'box', 'boxes')} · ${esc(ctx['Total weight'])}</div>
      ${list.slice().sort((a, b) => a.receivedAt - b.receivedAt).map(p => `<button class="li" style="padding:10px 14px" data-a="box" data-x="${p.id}"><span class="grow"><b style="display:block;font-size:14.5px">${esc([p.courier, pieceTxt(p), p.weight || 'no weight'].filter(Boolean).join(' · '))}</b><span class="sub" style="display:block;white-space:normal;line-height:1.4">From ${esc(fromLine(p) || 'sender not read')}</span></span><span class="rt">${fmtTime(p.receivedAt)}</span></button>`).join('')}</div>
    <div class="card pad" style="padding:18px"><div class="mailbody">${esc(body)}</div><button class="btn sm soft" style="margin-top:12px" data-a="editTpl" data-x="${tp.id}">${ic('edit', 16)}Edit this template</button></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip" style="height:30px;background:#E4EBFF;color:#1D48C8">${plural(list.length, 'box', 'boxes')}</span><span class="chip" style="height:30px;background:#EDECE6;color:#45443F">${pg.setId ? 'This delivery' : dayLabel(pg.day)}</span></div>
    <div class="card pad" style="padding:14px 16px;display:flex;flex-direction:column;gap:10px">
      <div class="row" style="justify-content:space-between"><span style="font-size:13px;font-weight:800;color:#45443F">Send from</span></div>
      <div class="row" style="gap:8px"><input id="fromIn" type="email" inputmode="email" autocomplete="email" placeholder="you@company.com" style="flex:1;min-width:0;height:46px;border:1.5px solid #E2E0D9;border-radius:12px;padding:0 12px;font:inherit;font-size:15px"><button class="btn sm soft" style="height:46px" data-a="addFrom">${ic('plus', 16)}Add</button></div>
      ${(DB.fromAccounts || []).length ? `<div class="pills">${DB.fromAccounts.map(a => `<button class="pill ${a === DB.fromSel ? 'on' : ''}" data-a="pickFrom" data-x="${esc(a)}">${esc(a)}</button>`).join('')}</div>` : '<span class="sub">Add the email address you send from, e.g. your work address.</span>'}
      <div class="row" style="justify-content:space-between;margin-top:2px"><span style="font-size:13px;font-weight:800;color:#45443F">Email app</span></div>
      <div class="pills">${[['outlook', 'Outlook'], ['gmail', 'Gmail'], ['ask', 'Ask each time']].map(([v, l]) => `<button class="pill ${(DB.mailApp || 'outlook') === v ? 'on' : ''}" data-a="pickMailApp" data-x="${v}">${l}</button>`).join('')}</div></div>
    <button class="btn pri" data-a="sendMail">${ic('mail', 22, '#fff')}Send email${DB.fromSel ? ' from ' + esc(DB.fromSel.split('@')[0]) : ''}</button>
    ${DB.fromSel ? `<div class="alert" style="background:#FFF4E5;color:#8A4B00;font-size:13.5px;line-height:1.45;padding:10px 12px;border-radius:14px;display:block">${esc(({ outlook: 'Outlook', gmail: 'Gmail', ask: 'Your email app' })[DB.mailApp || 'outlook'])} sends from its default account. If the From line isn’t <b>${esc(DB.fromSel)}</b>, tap From there and switch to it.</div>` : ''}
    <div class="sub" style="text-align:center;line-height:1.45">${email ? MAILAPP() + ' opens with everything filled in. Tap Send there.' : MAILAPP() + ' opens with the subject and message filled in — type ' + esc(pname(k).split(' ')[0]) + '’s address there.'}</div>
    ${email ? '' : `<button class="btn sm soft" style="align-self:center" data-a="editPerson" data-x="${esc(k)}">${ic('plus', 16)}Save ${esc(pname(k).split(' ')[0])}’s email for next time</button>`}</div>`;
}

/* ---------- templates ---------- */
function pTemplates() {
  const cols = [['#FFE8DD', '#9A3412'], ['#FDF0D2', '#7F5200'], ['#DDF4F2', '#0B6B66'], ['#E4EBFF', '#1D48C8'], ['#FCE3EC', '#AE2457']];
  return `<div class="wrap" style="gap:10px"><div style="font-size:13.5px;font-weight:600;color:#45443F;line-height:1.45">Pick one of these when you email someone. The default is chosen first. Words in <b style="color:#9A3412">{curly brackets}</b> fill in by themselves.</div>
    ${DB.templates.map((t, i) => `<button class="card pad" style="text-align:left;width:100%;${t.id === DB.defaultTpl ? 'border-color:#9ED7B5' : ''}" data-a="editTpl" data-x="${t.id}"><span class="row" style="gap:10px"><span class="tile" style="background:${cols[i % 5][0]}">${ic('mail', 20, cols[i % 5][1])}</span><span class="grow"><b style="display:block;font-size:16.5px">${esc(t.name)}</b><span class="sub ell" style="display:block">${esc(t.subject)}</span></span>${t.id === DB.defaultTpl ? '<span class="chip" style="background:#DFF3E7;color:#146E3F">Default</span>' : ''}</span>
      <span style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin-top:12px;padding:10px 12px;border-radius:14px;background:#F7F6F2;font-size:13.5px;line-height:1.5;color:#45443F;white-space:pre-line">${esc(t.body)}</span></button>`).join('')}
    <button class="btn" style="height:58px;border:1.5px dashed #C9C6BC;background:transparent" data-a="newTpl">${ic('plus', 20, '#15161A', 2.4)}New template</button></div>`;
}
function pTplEdit(pg) {
  const d = pg.draft, isNew = !d.id, isDef = d.makeDefault != null ? d.makeDefault : (!isNew && d.id === DB.defaultTpl);
  return `<div class="wrap" style="gap:12px">
    <label class="fld"><span class="lbl">Template name</span><input class="in" id="tName" value="${esc(d.name)}" placeholder="e.g. Partial delivery" style="font-weight:700"></label>
    <label class="fld"><span class="lbl">Subject</span><input class="in" id="tSubj" data-in="tpl" value="${esc(d.subject)}" placeholder="Email subject"></label>
    <label class="fld"><span class="lbl">Message</span><textarea class="in" id="tBody" data-in="tpl" rows="8">${esc(d.body)}</textarea></label>
    <div><div class="lbl">Tap to insert where the cursor is</div><div class="row" style="flex-wrap:wrap;gap:6px">${FIELDS.map(([l, bg, fg]) => `<button class="btn sm" style="border:0;background:${bg};color:${fg};height:40px" data-a="insField" data-x="${l}">{${l}}</button>`).join('')}</div></div>
    <div class="card" style="overflow:hidden;border-radius:20px"><div style="padding:10px 14px;background:#F7F6F2;border-bottom:1px solid #EFEDE8;font-size:12.5px;font-weight:800;color:#45443F">Preview</div><div style="padding:12px 14px" id="tPrev">${tplPreview(d.subject, d.body)}</div></div>
    <button class="card row" style="height:58px;padding:0 14px;text-align:left" data-a="tplDefault"><b class="grow" style="font-size:15.5px">Use as default template</b><span class="sw ${isDef ? 'on' : ''}"><i></i></span></button>
    <button class="btn pri" data-a="saveTpl">${isNew ? 'Save template' : 'Save changes'}</button>
    ${!isNew && DB.templates.length > 1 && d.id !== DB.defaultTpl ? `<button class="btn danger ${UI.armed.delTpl ? 'armed' : ''}" data-a="delTpl">${UI.armed.delTpl ? 'Tap again to delete' : 'Delete template'}</button>` : ''}</div>`;
}
function tplPreview(subj, body) {
  const k = (() => { const ps = DB.pieces.slice().sort((a, b) => b.receivedAt - a.receivedAt); return ps.length ? personKey(ps[0]) : null; })();
  const ctx = k ? mailCtx(k, DB.pieces.filter(p => personKey(p) === k && dk(p.receivedAt) === dk(Math.max(...DB.pieces.filter(x => personKey(x) === k).map(x => x.receivedAt))))) : { 'First name': 'Alex', 'Box count': '2', 'From address': 'Sample Supply Co., 100 Main St, Kitchener ON', 'Date received': dayLabel(todayK()), 'Missing pieces': 'nothing — everything has arrived' };
  return `<div class="sub" style="margin-bottom:6px">${k ? 'Filled in for ' + esc(pname(k)) : 'Filled in with sample details'}</div><b style="font-size:15px">${esc(fillTpl(subj, ctx) || '(no subject)')}</b><div style="font-size:14.5px;line-height:1.55;white-space:pre-line;color:#2C2D31;margin-top:8px">${esc(fillTpl(body, ctx) || '(empty message)')}</div>`;
}

/* ---------- delivery sets ---------- */
const statusChip = s => s.status === 'open' ? '<span class="chip" style="background:#FFE8DD;color:#9A3412">In progress</span>' : s.status === 'partial' ? '<span class="chip" style="background:#FDF0D2;color:#7F5200">Partial</span>' : '<span class="chip" style="background:#DFF3E7;color:#146E3F">Complete</span>';
function pSets() {
  const sets = DB.sets.slice().reverse();
  if (!sets.length) return `<div class="wrap"><div class="empty"><b>No deliveries yet</b><span>A delivery set starts when you scan the first box, or tap New delivery on Home.</span></div></div>`;
  return `<div class="wrap" style="gap:10px"><div class="sub" style="margin:0 2px">${plural(sets.length, 'delivery', 'deliveries')}</div>${sets.map(s => { const n = setPieces(s.id).length;
    return `<button class="card row" style="padding:14px 16px;text-align:left;width:100%;${s.status === 'open' ? 'border-color:#F2551D' : ''}" data-a="openSet" data-x="${s.id}"><span class="grow"><span class="row" style="gap:6px;flex-wrap:wrap">${n ? cchip(setCourier(s)) : ''}${statusChip(s)}</span><b style="display:block;font-size:16px;margin-top:7px">Delivery ${s.n}</b><span class="sub">${dayLabel(dk(s.startedAt))} · ${fmtTime(s.startedAt)}</span></span>
      <span style="text-align:right"><b class="m" style="display:block;font-size:28px;line-height:1">${n}</b><span class="sub" style="font-size:12px">${s.status === 'open' && s.expected ? 'of ' + s.expected : 'boxes'}</span></span></button>`; }).join('')}</div>`;
}
function pSet(pg) {
  const s = setById(pg.id); if (!s) return '<div class="wrap"><div class="empty"><b>Not found</b></div></div>';
  const ps = setPieces(s.id), n = ps.length, open = s.status === 'open';
  const pm = {}; ps.forEach(p => { const k = personKey(p); pm[k] = (pm[k] || 0) + 1; });
  const trks = Array.from(new Set(ps.map(sk).filter(Boolean))).map(t => ({ t, m: missingOf(t), a: ps.find(p => sk(p) === t) })).filter(x => x.m.of > 1);
  return `<div class="wrap" style="gap:12px"><div class="card pad" style="border-radius:24px;padding:18px">
    <div class="row" style="gap:6px">${n ? cchip(setCourier(s)) : ''}${statusChip(s)}<span class="sub" style="margin-left:auto">${dayLabel(dk(s.startedAt))} · ${fmtTime(s.startedAt)}</span></div>
    <div class="row" style="align-items:flex-end;gap:10px;margin-top:14px"><span class="big" style="font-size:62px">${n}</span><b style="font-size:16px;padding-bottom:5px">${open ? (s.expected ? 'of ' + s.expected + ' expected' : 'scanned') : plural(n, 'box', 'boxes').replace(/^\d+ /, '') + ' received'}</b></div>
    ${open ? `<div class="row" style="gap:10px;margin-top:16px;padding:10px 12px;border-radius:16px;background:#F7F6F2"><b class="grow" style="font-size:14px">Expected total boxes</b><button class="ib" style="width:44px;height:44px;border-radius:13px;font-size:22px" data-a="exp" data-x="-1" aria-label="One fewer">−</button><b class="m" style="width:40px;text-align:center;font-size:20px">${s.expected || '—'}</b><button class="ib" style="width:44px;height:44px;border-radius:13px;font-size:22px" data-a="exp" data-x="1" aria-label="One more">+</button></div>
      <button class="btn pri wide" style="margin-top:12px" data-a="finish">Finish delivery</button>` : `<div class="grid2" style="margin-top:14px"><button class="btn" data-a="showSignoff" data-x="${s.id}">Show sign-off</button><button class="btn" data-a="reopen" data-x="${s.id}">Reopen</button></div>`}</div>
    ${n ? `<div class="h3" style="margin:6px 2px 0">By courier</div><div class="card" style="padding:6px 16px">${splitOf(ps).map(c => `<div style="padding:10px 0"><div class="row" style="justify-content:space-between;font-weight:800;font-size:15px"><span>${esc(c.name)}</span><span class="m">${c.n}</span></div><div style="height:10px;border-radius:5px;background:#EFEDE8;margin-top:7px;overflow:hidden"><i style="display:block;height:100%;width:${c.w}%;background:${coC(c.name)[2]};border-radius:5px"></i></div></div>`).join('')}</div>
    <div class="h3" style="margin:6px 2px 0">By person</div><div class="card list" style="overflow:hidden">${Object.keys(pm).sort((a, b) => pm[b] - pm[a]).map(k => `<div class="li" style="min-height:62px">${avatar(pname(k), 40)}<b class="grow ell" style="font-size:15.5px">${esc(pname(k))}</b><b class="m" style="font-size:17px">${pm[k]}</b><button class="btn sm" style="border:0;background:#DDF4F2;color:#0B6B66" data-a="mail" data-x="${esc(k)}" data-set="${s.id}">Email</button></div>`).join('')}</div>` : ''}
    ${trks.length ? `<div class="h3" style="margin:6px 2px 0">Multi-piece shipments</div>${trks.map(x => { const c = coC(x.a.courier), got = new Set(DB.pieces.filter(p => p.tracking === x.t).map(p => p.piece));
      return `<div class="card pad" style="padding:14px"><div class="row" style="justify-content:space-between"><b style="font-size:15.5px">${esc(who(x.a))}</b><b style="font-size:13px;color:${x.m.miss.length ? '#B42318' : '#146E3F'}">${x.m.miss.length ? 'Missing ' + rangeTxt(x.m.miss) : 'Complete'}</b></div><div class="m sub" style="margin-top:2px">${esc((x.a.courier ? x.a.courier + ' · ' : '') + x.t)}</div>
      <div class="dots" style="margin-top:10px">${Array.from({ length: x.m.of }, (_, i) => got.has(i + 1) ? `<span style="background:${c[0]};color:${c[1]}">${i + 1}</span>` : `<span class="miss">${i + 1}</span>`).join('')}</div></div>`; }).join('')}` : ''}</div>`;
}

/* ---------- export ---------- */
function exRange() {
  const P = UI.ex.period, off = UI.ex.off, t = fromDk(todayK());
  let a, b, title, sub;
  if (P === 'day') { a = new Date(t); a.setDate(a.getDate() - off); b = new Date(a); b.setDate(b.getDate() + 1); const k = dk(a); title = relLabel(k) || dayLabel(k); sub = dayLabel(k) + ', ' + a.getFullYear(); }
  else if (P === 'week') { a = new Date(t); const dow = (a.getDay() + 6) % 7; a.setDate(a.getDate() - dow - off * 7); b = new Date(a); b.setDate(b.getDate() + 7); const e = new Date(b); e.setDate(e.getDate() - 1);
    title = off === 0 ? 'This week' : off === 1 ? 'Last week' : 'Week of ' + shortLabel(dk(a)); sub = shortLabel(dk(a)) + ' – ' + shortLabel(dk(e)) + ', ' + e.getFullYear(); }
  else { a = new Date(t.getFullYear(), t.getMonth() - off, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 1); title = MOL[a.getMonth()] + ' ' + a.getFullYear(); sub = off === 0 ? 'This month' : off === 1 ? 'Last month' : ''; }
  const e = new Date(b); e.setDate(e.getDate() - 1);
  return { a: a.getTime(), b: b.getTime(), title, sub, fileRange: P === 'day' ? dk(a) : P === 'week' ? dk(a) + '_to_' + dk(e) : dk(a).slice(0, 7) };
}
/* total weight of a group of boxes, e.g. "38 lb"; a single printed weight is kept as printed */
function wSum(l) { const v = l.map(p => { const m = String(p.weight || '').toUpperCase().match(/([\d.]+)\s*(LBS?|KGS?)?/); return m ? { n: +m[1], u: (m[2] || 'LB').startsWith('K') ? 'kg' : 'lb' } : null; }).filter(Boolean);
  if (!v.length) return ''; const u = v[0].u; return (Math.round(v.reduce((a, x) => a + (x.u === u ? x.n : u === 'lb' ? x.n * 2.20462 : x.n / 2.20462), 0) * 10) / 10) + ' ' + u + (v.length < l.length ? ' (some not printed)' : ''); }
function exData() {
  const R = exRange(), G = UI.ex.group;
  const inP = DB.pieces.filter(p => p.receivedAt >= R.a && p.receivedAt < R.b);
  const keyOf = p => G === 'courier' ? (p.courier || 'Unknown courier') : G === 'person' ? pname(personKey(p)) : dk(p.receivedAt);
  const counts = {}; inP.forEach(p => { const k = keyOf(p); counts[k] = (counts[k] || 0) + 1; });
  const only = UI.ex.only && counts[UI.ex.only] ? UI.ex.only : null;
  const rows = only ? inP.filter(p => keyOf(p) === only) : inP;
  const keys = Array.from(new Set(rows.map(keyOf))).sort((x, y) => G === 'date' ? y.localeCompare(x) : (counts[y] - counts[x]) || x.localeCompare(y));
  let missTotal = 0; const missShips = new Set();
  const sections = keys.map(k => {
    const list = rows.filter(p => keyOf(p) === k).sort((a, b) => a.receivedAt - b.receivedAt), sh = {}, out = [];
    list.forEach(p => { (sh[shipKey(p)] = sh[shipKey(p)] || []).push(p); });
    let mc = 0;
    Object.values(sh).forEach(l => { const a = l[0], mo = missingOf(sk(a)), of = mo.of || Math.max(0, ...l.map(p => p.of || 0));
      if (mo.miss.length) { missShips.add(sk(a)); missTotal += mo.miss.length; mc += mo.miss.length; }
      out.push({ miss: mo.miss.length > 0, date: dk(a.receivedAt), time: pad(new Date(a.receivedAt).getHours()) + ':' + pad(new Date(a.receivedAt).getMinutes()),
        name: who(a), company: (l.find(p => p.company) || {}).company || '', to: (l.find(p => p.toAddress) || {}).toAddress || '',
        sender: (l.find(p => p.fromCompany || p.fromName) || {}).fromCompany || (l.find(p => p.fromName) || {}).fromName || '', fromAddr: (l.find(p => p.fromAddress) || {}).fromAddress || '',
        boxes: of > 1 ? l.length + ' of ' + of : String(l.length), boxN: l.length, w: wSum(l), courier: a.courier || '',
        status: mo.miss.length ? 'MISSING ' + rangeTxt(mo.miss) + ' of ' + mo.of : 'Complete' }); });
    return { key: k, label: G === 'date' ? dayLabel(k) + (relLabel(k) ? ' · ' + relLabel(k) : '') : k, boxes: list.length, missing: mc, rows: out };
  });
  return { R, G, inP, counts, only, rows, sections, missTotal, missShips, people: new Set(rows.map(personKey)).size, ships: new Set(rows.map(shipKey)).size };
}
function pExport() {
  const D = exData(), G = D.G;
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  D.file = 'ctdi-receiving_' + ({ day: 'daily_', week: 'weekly_', month: 'monthly_' })[UI.ex.period] + D.R.fileRange + (D.only ? '_' + slug(D.only) : '') + (G !== 'date' ? '_by-' + G : '');
  UI._ex = D;
  const tiles = [[D.rows.length, 'Boxes', ''], [D.ships, 'Shipments', ''], [D.people, 'People', ''], [D.missTotal, 'Missing', D.missTotal ? 'red' : 'ok']];
  return `<div class="wrap" style="gap:12px">
    <div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']].map(([k, l]) => `<button class="${UI.ex.period === k ? 'on' : ''}" data-a="exPeriod" data-x="${k}">${l}</button>`).join('')}</div>
    <div class="card row" style="gap:8px;padding:6px;border-radius:20px"><button class="ib" style="border:0;background:#F7F6F2;width:48px;height:48px" data-a="exOff" data-x="1" aria-label="Earlier">${ic('back', 22, '#15161A', 2.4)}</button>
      <div class="grow" style="text-align:center"><b style="display:block;font-size:16px">${esc(D.R.title)}</b><span class="sub">${esc(D.R.sub)}</span></div>
      <button class="ib" style="border:0;background:#F7F6F2;width:48px;height:48px;${UI.ex.off === 0 ? 'opacity:.35' : ''}" data-a="exOff" data-x="-1" aria-label="Later" ${UI.ex.off === 0 ? 'disabled' : ''}>${ic('chev', 22, '#15161A', 2.4)}</button></div>
    <div class="row" style="gap:10px"><b style="font-size:13px;color:#45443F;flex:none">Group by</b><div class="grid3 grow" style="gap:6px">${[['date', 'Date'], ['courier', 'Courier'], ['person', 'Person']].map(([k, l]) => `<button class="pill ${G === k ? 'on' : ''}" style="justify-content:center" data-a="exGroup" data-x="${k}">${l}</button>`).join('')}</div></div>
    ${G !== 'date' && D.inP.length ? `<div class="pills"><button class="pill ${!D.only ? 'on' : ''}" data-a="exOnly" data-x="">${G === 'courier' ? 'All couriers' : 'All people'}<b>${D.inP.length}</b></button>${Object.keys(D.counts).sort((a, b) => D.counts[b] - D.counts[a]).map(k => `<button class="pill ${D.only === k ? 'on' : ''}" data-a="exOnly" data-x="${esc(k)}">${esc(k)}<b>${D.counts[k]}</b></button>`).join('')}</div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${tiles.map(([n, l, cls]) => `<div class="mtile ${cls}"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    ${D.missTotal ? `<div class="alert red">${ic('alert', 20, '#B42318', 2.2)}<span>${plural(D.missShips.size, 'shipment is', 'shipments are')} incomplete — ${plural(D.missTotal, 'piece')} not received. They are the red rows below and in the Excel file.</span></div>` : ''}
    <div class="row" style="justify-content:space-between;margin:4px 2px 0"><b>Report</b><span class="sub">${plural(D.sections.reduce((a, s) => a + s.rows.length, 0), 'shipment')} · ${plural(D.sections.length, 'group')}</span></div>
    ${D.rows.length ? `<div class="tbl"><div class="in2"><div class="tr th"><span>Date</span><span>Receiver</span><span>Receiver company</span><span>Receiver address</span><span>Sender</span><span>Sender address</span><span>Boxes</span><span>Weight</span><span>Carrier</span><span>Status</span></div>
      ${D.sections.map(s => { const c = G === 'courier' ? coC(s.key) : G === 'person' ? avC(s.key) : ['#ECEDF1', '#3B3F4A'];
        return `<div class="tgrp ${s.missing ? 'bad' : ''}"><span class="chip" style="background:${c[0]};color:${c[1]}">${esc(s.label)}</span><span>${plural(s.boxes, 'box', 'boxes')}</span>${s.missing ? `<span style="color:#B42318">· ${s.missing} missing</span>` : ''}</div>` +
          s.rows.map(r => `<div class="tr ${r.miss ? 'missing' : ''}"><span class="mono">${esc(shortLabel(r.date))}</span><span style="font-weight:800">${esc(r.name)}</span><span>${esc(r.company || '—')}</span><span>${esc(r.to || '—')}</span><span>${esc(r.sender || '—')}</span><span>${esc(r.fromAddr || '—')}</span><span class="mono">${esc(r.boxes)}</span><span>${esc(r.w || '—')}</span><span>${esc(r.courier || '—')}</span><span style="font-weight:800${r.miss ? ';color:#B42318' : ''}">${esc(r.status)}</span></div>`).join(''); }).join('')}</div></div>
      <div class="ttot"><span>Total</span><span>${plural(D.rows.length, 'box', 'boxes')} received · ${plural(D.ships, 'shipment')} · ${plural(D.people, 'person', 'people')}</span>${D.missTotal ? `<span style="color:#B42318">${D.missTotal} missing</span>` : ''}</div>
      <div class="sub" style="margin-top:-4px">One row per shipment. Swipe sideways for every column. Red rows are shipments with boxes still missing.</div>`
      : `<div class="empty"><b>Nothing received in this period</b><span>Step back with the arrow, or pick Weekly or Monthly.</span></div>`}
    <button class="btn pri" data-a="exOpen" ${D.rows.length ? '' : 'disabled'}>${ic('edit', 22, '#fff')}Open in Excel to edit</button>
    <div class="sub" style="margin-top:-6px;text-align:center">Saved to Downloads/CTDI Warehouse and opened in Excel, ready to edit and save.</div>
    <button class="btn" data-a="exXlsx" ${D.rows.length ? '' : 'disabled'}>${ic('exp', 20)}Download Excel only</button>
    <div class="grid2"><button class="btn" data-a="exCsv" ${D.rows.length ? '' : 'disabled'}>Download CSV</button><button class="btn" data-a="exShare" ${D.rows.length ? '' : 'disabled'}>${ic('share', 19)}Share Excel</button></div>
    <div class="m" style="text-align:center;font-size:12px;color:#55544F;overflow-wrap:anywhere">${esc(D.file)}.xlsx</div>
    <div class="alert grey">${ic('phone', 18, '#45443F')}<span>Saved to Downloads › CTDI Warehouse. Excel keeps the red rows and group headings; in CSV, incomplete shipments have Status = MISSING. Everything stays on this phone.</span></div></div>`;
}
function buildXlsx(D) {
  const head = ['Date', 'Time', 'Receiver', 'Receiver company', 'Receiver address', 'Sender', 'Sender address', 'Boxes', 'Weight', 'Carrier', 'Status'];
  const rows = [{ s: 5, c: ['CTDI Warehouse — receiving report'] }, { c: [D.R.title + (D.R.sub ? ' (' + D.R.sub + ')' : '') + ' · grouped by ' + D.G + (D.only ? ' · only ' + D.only : '')] },
    { c: [plural(D.rows.length, 'box', 'boxes') + ' · ' + plural(D.ships, 'shipment') + ' · ' + plural(D.people, 'person', 'people') + ' · ' + D.missTotal + ' missing'], s: D.missTotal ? 6 : 0 }, { c: [] }, { s: 1, c: head }];
  D.sections.forEach(s => {
    rows.push({ s: 3, c: [s.label + ' — ' + plural(s.boxes, 'box', 'boxes') + (s.missing ? ' · ' + s.missing + ' missing' : '')] });
    s.rows.forEach(r => { const vals = [r.date, r.time, r.name, r.company, r.to, r.sender, r.fromAddr, r.boxes, r.w, r.courier, r.status];
      rows.push(r.miss ? { s: 2, c: vals } : { s: 0, c: vals }); });
  });
  rows.push({ s: 4, c: ['Total', '', plural(D.rows.length, 'box', 'boxes'), '', '', '', '', String(D.rows.length), '', '', D.missTotal ? D.missTotal + ' missing' : 'Nothing missing'] });
  return XLSXW.build([{ name: 'Report', cols: [12, 7, 22, 20, 36, 26, 36, 9, 12, 13, 22], freeze: 5, rows }]);
}
function buildCsv(D) {
  const q = v => { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const head = ['Date', 'Time', 'Receiver', 'Receiver company', 'Receiver address', 'Sender', 'Sender address', 'Boxes', 'Weight', 'Carrier', 'Status'];
  const lines = [head.join(',')]; D.sections.forEach(s => s.rows.forEach(r => lines.push([r.date, r.time, r.name, r.company, r.to, r.sender, r.fromAddr, r.boxes, r.w, r.courier, r.status].map(q).join(','))));
  return '\ufeff' + lines.join('\r\n');
}
function saveBytes(name, mime, b64, share) {
  if (N) { if (share) { N.shareFile(name, mime, b64); return; } const r = N.saveFile(name, mime, b64); if (String(r).startsWith('ok:')) toast('Saved to ' + String(r).slice(3), 'ok', { label: 'Share', fn: () => N.shareFile(name, mime, b64) }); else toast('Could not save: ' + String(r).slice(4), 'bad'); return; }
  const a = document.createElement('a'); a.href = 'data:' + mime + ';base64,' + b64; a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('Downloaded ' + name, 'ok');
}
const utf8b64 = s => XLSXW.toBase64(new TextEncoder().encode(s));

/* ---------- camera overlay ---------- */
function renderCam() {
  const el = $('#cam'); if (!CAM.open) { el.hidden = true; return; } el.hidden = false;
  const s = curSet(), n = s ? setPieces(s.id).length : 0;
  let msg = '';
  if (CAM.error) {
    const e = CAM.error;
    msg = e === 'nocam' ? '<b style="font-size:18px">Camera needs the Android app</b><div style="font-size:14px;color:#C9C7BF;margin-top:6px">Use Gallery to read a label photo.</div>'
      : e.startsWith('denied') ? `<div><b style="font-size:18px">Camera permission is off</b><div style="font-size:14px;color:#D9D7CF;margin-top:8px;line-height:1.5">Tap <b>Open settings</b> → <b>Permissions</b> → <b>Camera</b> → <b>Allow only while using the app</b>. Then come back and tap Scan.</div><button class="cbtn or" style="margin-top:14px" data-a="appSettings">Open settings</button>${e === 'denied' ? '<button class="cbtn" style="margin:14px 0 0 8px" data-a="camRetry">Try again</button>' : ''}</div>`
      : `<div><b style="font-size:18px">Camera is busy</b><div style="font-size:14px;color:#D9D7CF;margin-top:8px;line-height:1.5">Another app may be using the camera. Close it, then try again.</div><button class="cbtn or" style="margin-top:14px" data-a="camRetry">Try again</button></div>`;
  }
  el.className = CAM.result ? CAM.result.kind : '';
  el.innerHTML = `<div class="ctop"><button class="cib" data-a="camClose" aria-label="Close camera">${ic('x', 22, '#fff', 2.4)}</button>
    <div class="grow" style="text-align:center"><b style="display:block;font-size:15px">${s ? 'Delivery ' + s.n + (n ? ' · ' + esc(setCourier(s)) : '') : 'Scanning'}</b><span style="font-size:12.5px;font-weight:600;color:#B9B8B1">${s ? plural(n, 'box', 'boxes') + (s.expected ? ' of ' + s.expected : '') : 'A delivery starts with the first box'}</span></div>
    <button class="cib" data-a="sound" aria-label="Sound">${ic(DB.sound ? 'sOn' : 'sOff', 22, DB.sound ? '#fff' : '#77766F')}</button></div>
    <div class="view ${CAM.started ? '' : 'nocam'}"><div class="corners"><i></i><i></i><i></i><i></i></div>
      <div class="modes"><button class="${CAM.mode === 'photo' ? 'on' : ''}" data-a="camMode" data-x="photo">Photo</button><button class="${CAM.mode === 'live' ? 'on' : ''}" data-a="camMode" data-x="live">Live scan</button></div>
      ${CAM.started ? `<div class="hint" style="top:66px">${CAM.mode === 'photo' ? 'Fill the frame with the label · tap or press volume' + ({ ready: ' · AI reader on', downloading: ' · AI reader downloading…' }[CAM.ai || (N && N.aiState ? N.aiState() : '')] || '') : 'Point at a label — photos are taken by themselves' + ({ ready: ' · AI reader on', downloading: ' · AI downloading…' }[CAM.ai || (N && N.aiState ? N.aiState() : '')] || '')}</div>` : ''}
      ${msg ? `<div class="msg">${msg}</div>` : (!CAM.started ? '<div class="msg"><b style="font-size:16px">Starting camera…</b></div>' : '')}
      <div id="camRes"></div></div>
    <div class="cbot"><div class="st"><i id="camDot"></i><span id="camSt" class="grow"></span><span id="camMs" style="font-size:12px;color:#A9A8A1"></span><button class="cbtn" id="camRev" style="height:34px;padding:0 10px;font-size:12.5px" data-a="camReview" hidden>Review</button></div>
      <div class="fgrid" id="camF"></div>
      <div class="row" style="gap:10px"><button class="cbtn" data-a="gallery">${ic('img', 19, '#fff')}Gallery</button><span class="grow" style="display:flex;justify-content:center"><button class="shutter" data-a="shutter" aria-label="Take a photo of the label" ${CAM.started ? '' : 'disabled'}><i></i></button></span>
        ${CAM.hasTorch ? `<button class="cib" style="width:46px;height:46px;border-radius:15px;background:${CAM.torch ? '#F2A10C' : '#2A2B30'}" data-a="torch" aria-label="Torch">${ic('bolt', 20, CAM.torch ? '#15161A' : '#fff')}</button>` : ''}</div></div>`;
  updateCam();
}
function updateCam() {
  if (!CAM.open || !$('#camSt')) return;
  const f = CAM.last;
  const photo = true, live = CAM.mode === 'live';
  $('#camSt').textContent = photo && CAM.started ? (CAM.queue ? 'Reading ' + plural(CAM.queue, 'photo') + '… keep going' : live ? CAM.status : (CAM.recent.length ? 'Ready for the next box' : 'Point at a label and take a photo')) : CAM.result ? (CAM.result.kind === 'ok' ? 'Read and logged' : 'Duplicate — already logged, no new entry') : (CAM.started ? CAM.status : (CAM.error ? 'Camera not running' : 'Starting camera…'));
  $('#camDot').style.background = CAM.result ? (CAM.result.kind === 'ok' ? '#46C983' : '#F2B53A') : '#FF7A45';
  $('#camMs').textContent = CAM.started && CAM.ms ? (CAM.ms / 1000).toFixed(1) + ' s' : '';
  const fl = [['To', f && f.person], ['Courier', f && f.courier], [f && f.trkLabel ? f.trkLabel + ' (printed)' : 'Tracking (printed)', f && f.tracking], ['Piece', f && f.piece ? f.piece + (f.of ? ' of ' + f.of : '') : '']];
  if (photo) {
    $('#camF').style.gridTemplateColumns = '1fr';
    $('#camF').innerHTML = CAM.recent.length ? CAM.recent.map(x => `<div class="f" ${x.id && DB.pieces.some(p => p.id === x.id) ? `data-lpids="${x.id}"` : ''} style="min-height:0;padding:8px 12px;display:flex;align-items:center;gap:8px;${x.id && !DB.pieces.some(p => p.id === x.id) ? 'opacity:.45;text-decoration:line-through' : ''}"><i style="width:8px;height:8px;border-radius:50%;flex:none;background:${x.kind === 'ok' ? '#46C983' : x.kind === 'dup' ? '#F2B53A' : '#FF7A45'}"></i><b class="on" style="font-size:13.5px">${esc(x.line)}</b></div>`).join('')
      : `<div class="f" style="min-height:0;padding:10px 12px"><b class="on" style="font-size:13.5px;white-space:normal;line-height:1.4">Each photo is read in the background and beeps when logged. Photos stay inside the app and are deleted after 24 hours.</b></div>`;
    $('#camMs').textContent = '';
  } else {
    $('#camF').style.gridTemplateColumns = '';
    $('#camF').innerHTML = fl.map(([k, v], i) => `<div class="f"><span>${esc(k)}</span><b class="${v ? 'on' : ''} ${i === 2 ? 'm' : ''}">${esc(v || '—')}</b></div>`).join('');
  }
  $('#camRev').hidden = photo || !(lastCand && Date.now() - lastCand.t < 5000 && !CAM.result);
  $('#cam').className = (CAM.result && !photo ? CAM.result.kind : '') + ((CAM.capturing || Date.now() - CAM.flash < 150) ? ' snap' : '');
  const r = CAM.result;
  $('#camRes').innerHTML = r ? `<div class="res"><span class="ic" style="background:${r.kind === 'ok' ? '#1E9E5A' : '#C98A10'}">${ic(r.kind === 'ok' ? 'check' : 'dup', 26, '#fff', 2.6)}</span><span class="grow"><span style="display:block;font-size:12.5px;font-weight:800;color:${r.kind === 'ok' ? '#146E3F' : '#7F5200'}">${r.kind === 'ok' ? 'Logged' : 'Already logged — no new entry'}</span><b style="display:block;font-size:19px;letter-spacing:-.02em">${esc(r.name)}</b><span style="display:block;font-size:14px;font-weight:600;color:#45443F">${esc(r.sub)}</span></span></div>` : '';
}

/* ---------- drawer & sheets ---------- */
function drawerHtml() {
  const items = [['scan', 'Scan', '', '#FFE8DD', '#9A3412', 'scan'], ['tab:log', 'Log', DB.pieces.length, '#E4EBFF', '#1D48C8', 'log'], ['sets', 'Delivery Sets', DB.sets.length, '#DDF4F2', '#0B6B66', 'sets'],
    ['tab:people', 'People & Notices', Object.keys(DB.people).length, '#FCE3EC', '#AE2457', 'people'], ['templates', 'Email templates', DB.templates.length, '#E4EBFF', '#1D48C8', 'tpl'], ['review', 'Needs review', DB.review.length || '', '#FCE3EC', '#AE2457', 'alert'], ['export', 'Export', '', '#FDF0D2', '#7F5200', 'exp']];
  return `<button class="scrim" data-a="drawerClose" aria-label="Close menu"></button><div class="drawer">
    <div class="row" style="padding:0 4px 18px;border-bottom:1px solid #EFEDE8"><span class="tile" style="width:52px;height:52px;border-radius:17px;background:#F2551D">${ic('box', 28, '#fff')}</span><div><b style="display:block;font-size:19px;letter-spacing:-.02em">CTDI Warehouse</b><span class="sub">Receiving · v${esc((N && N.version && N.version()) || '1.0')}</span></div></div>
    <div style="display:flex;flex-direction:column;gap:2px;margin-top:12px">${items.map(([a, l, c, bg, fg, i]) => `<button class="mi" data-a="menu" data-x="${a}"><span class="tile" style="width:42px;height:42px;border-radius:14px;background:${bg}">${ic(i, 21, fg)}</span><span class="t">${l}</span><span class="c">${c === '' ? '' : c}</span></button>`).join('')}
      <button class="mi" data-a="sound"><span class="tile" style="width:42px;height:42px;border-radius:14px;background:#DFF3E7">${ic(DB.sound ? 'sOn' : 'sOff', 21, '#146E3F')}</span><span class="t">Scan sound</span><span class="sw ${DB.sound ? 'on' : ''}"><i></i></span></button></div>
    <div style="margin-top:auto;padding-top:12px;border-top:1px solid #EFEDE8">
      ${DB.pieces.length ? '' : `<button class="mi" data-a="demo"><span class="tile" style="width:42px;height:42px;border-radius:14px;background:#EDECE6">${ic('box', 21, '#45443F')}</span><span class="t">Load demo data</span></button>`}
      <button class="mi" data-a="clear" style="color:#9F1F4D"><span class="tile" style="width:42px;height:42px;border-radius:14px;background:#FCE3EC">${ic('trash', 21, '#9F1F4D')}</span><span class="t" style="font-weight:800">Clear data</span></button>
      <div class="sub" style="padding:6px 8px 0">Stored on this phone only</div></div></div>`;
}
function finishInfo(s) {
  const ps = setPieces(s.id), n = ps.length, exp = s.expected || 0;
  const multi = Array.from(new Set(ps.map(sk).filter(Boolean))).map(t => ({ t, m: missingOf(t), a: ps.find(p => sk(p) === t), got: ps.filter(p => p.tracking === t).length })).filter(x => x.m.miss.length);
  const missTotal = multi.reduce((a, x) => a + x.m.miss.length, 0);
  let line, bad = missTotal > 0;
  if (!exp) line = missTotal ? `${plural(missTotal, 'piece')} of multi-piece shipments ${missTotal === 1 ? 'has' : 'have'} not been scanned.` : `No expected total entered — ${plural(n, 'box', 'boxes')} scanned. Every multi-piece shipment is complete.`;
  else if (n === exp) line = missTotal ? `Count matches the ${exp} expected, but ${plural(missTotal, 'piece number is', 'piece numbers are')} missing — a box may belong to another delivery or was misread.` : `All ${exp} expected boxes are scanned. Every multi-piece shipment is complete.`;
  else if (n < exp) { const d = exp - n, k = Math.min(missTotal, d), u = d - k; line = `${d} short of the ${exp} expected: ` + [k ? (k === 1 ? '1 is a known missing piece' : k + ' are known missing pieces') : '', u ? u + ' not explained by any label read' : ''].filter(Boolean).join(', ') + '.'; bad = true; }
  else { line = `${n - exp} more than the ${exp} expected — recount the delivery or check for boxes from another delivery.`; bad = true; }
  return { n, exp, multi, missTotal, line, bad };
}
function sheetHtml() {
  const S = UI.sheet; if (!S) return '';
  let h = '';
  if (S.name === 'finish') { const s = curSet(); if (!s) return ''; const F = finishInfo(s);
    if (!F.n) h = `<div class="h2">Finish delivery ${s.n}?</div><div class="alert grey" style="margin-top:12px">Nothing has been scanned in this delivery yet.</div><div class="grid2" style="margin-top:14px"><button class="btn" data-a="sheetClose">Keep scanning</button><button class="btn danger" data-a="discardSet">Discard</button></div>`;
    else h = `<div class="h2">Finish this delivery?</div><div class="sub" style="font-size:14px">${esc(setCourier(s))} · started ${fmtTime(s.startedAt)} · ${F.n} scanned</div>
      <div class="alert ${F.bad ? 'pink' : 'green'}" style="margin-top:14px;font-size:15px">${esc(F.line)}</div>
      ${F.multi.map(x => `<div class="card" style="margin-top:10px;padding:12px 14px;border-radius:18px"><div class="row" style="justify-content:space-between"><b style="font-size:15.5px">${esc(who(x.a))}</b>${cchip(x.a.courier)}</div><div class="m sub" style="margin-top:2px">${esc(x.t)}</div>
        <div class="grid3" style="gap:8px;margin-top:10px"><div style="background:#F7F6F2;border-radius:12px;padding:8px 10px"><span class="sub" style="font-size:11.5px">Expected</span><b class="m" style="display:block;font-size:18px">${x.m.of}</b></div><div style="background:#F7F6F2;border-radius:12px;padding:8px 10px"><span class="sub" style="font-size:11.5px">Scanned</span><b class="m" style="display:block;font-size:18px">${x.m.of - x.m.miss.length}</b></div><div style="background:#FCE3EC;border-radius:12px;padding:8px 10px"><span class="sub" style="font-size:11.5px;color:#9F1F4D">Missing</span><b class="m" style="display:block;font-size:18px;color:#9F1F4D">${rangeTxt(x.m.miss)}</b></div></div></div>`).join('')}
      ${F.bad ? `<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px"><button class="btn pri" data-a="scanMissing">Scan missing pieces</button><button class="btn warn" data-a="markPartial">Mark as partial delivery</button><button class="btn ${UI.armed.anyway ? 'danger armed' : ''}" data-a="finishAnyway">${UI.armed.anyway ? 'Tap again to finish with gaps' : 'Finish anyway'}</button></div>`
        : `<button class="btn pri wide" style="margin-top:16px;height:60px" data-a="confirmEnd">Confirm end of delivery</button><button class="btn wide" style="margin-top:10px" data-a="sheetClose">Keep scanning</button>`}`; }
  else if (S.name === 'calendar') { const m = UI.calMonth || (UI.logDay && UI.logDay !== 'all' ? fromDk(UI.logDay) : new Date()); const y = m.getFullYear(), mo = m.getMonth(); const first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
    const has = new Set(DB.pieces.map(p => dk(p.receivedAt))), tK = todayK();
    h = `<div class="row"><button class="ib" data-a="calMove" data-x="-1" aria-label="Previous month">${ic('back', 20, '#15161A', 2.4)}</button><b class="grow" style="text-align:center;font-size:20px">${MOL[mo]} ${y}</b><button class="ib" data-a="calMove" data-x="1" aria-label="Next month">${ic('chev', 20, '#15161A', 2.4)}</button></div>
      <div class="cal" style="margin-top:14px">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<span class="wd">${d}</span>`).join('')}${'<span></span>'.repeat(first)}${Array.from({ length: days }, (_, i) => { const k = y + '-' + pad(mo + 1) + '-' + pad(i + 1); return `<button class="${has.has(k) ? 'has' : ''} ${k === tK ? 'today' : ''} ${UI.logDay === k ? 'sel' : ''}" data-a="calPick" data-x="${k}" aria-label="${dayLabel(k)}">${i + 1}<i></i></button>`; }).join('')}</div>
      <div class="row sub" style="gap:6px;margin-top:10px"><i style="width:7px;height:7px;border-radius:50%;background:#14A39A;display:block"></i>Days with boxes received</div><button class="btn wide" style="margin-top:14px" data-a="sheetClose">Close</button>`; }
  else if (S.name === 'edit' || S.name === 'review') {
    const p = S.name === 'edit' ? DB.pieces.find(x => x.id === S.id) : S.draft; if (!p) return '';
    const F = (id, l, v, extra = '') => `<label class="fld"><span class="lbl">${l}</span><input class="in" id="e_${id}" value="${esc(v || '')}" ${extra}></label>`;
    const rv = S.reviewId ? DB.review.find(y => y.id === S.reviewId) : null, rvUrl = rv && N && N.photoUrl ? N.photoUrl(rv.photoId) : '';
    h = `<div class="h2" style="margin-bottom:6px">${S.name === 'edit' ? 'Edit box' : 'Needs review'}</div>${rvUrl ? `<img src="${esc(rvUrl)}" alt="Label photo" style="display:block;width:100%;max-height:340px;object-fit:contain;background:#1B1C20;border-radius:16px;margin-bottom:12px">` : ''}${S.name === 'review' ? `<div class="alert pink" style="margin-bottom:12px">${rv ? esc(rv.reason) + ' — check the photo and fill in what’s missing.' : S.nothing ? 'No label details were found in that photo. Type them in, or try a sharper, straight-on photo.' : 'The label was read but no TO person name was found, so nothing was logged. Check the details and type the person’s name.'}</div>` : ''}
      ${F('person', 'Person (TO) — required', p.person, 'autocomplete="off"')}${F('company', 'Company', p.company)}
      <div class="lbl">Courier</div><div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${Object.keys(CO).map(n => `<button class="pill" style="height:38px" data-a="pickCourier" data-x="${n}">${n}</button>`).join('')}</div>${F('courier', 'Courier name', p.courier)}
      ${F('tracking', 'Tracking / Way Bill (as printed)', p.tracking, 'autocapitalize="characters" class="in m"')}
      <div class="grid2">${F('piece', 'Piece', p.piece || '', 'inputmode="numeric"')}${F('of', 'Of (total)', p.of || '', 'inputmode="numeric"')}</div>
      ${F('toAddress', 'TO address', p.toAddress)}${F('fromCompany', 'Sender company', p.fromCompany)}${F('fromName', 'Sender name', p.fromName)}${F('fromAddress', 'FROM address', p.fromAddress)}
      <div class="grid2">${F('labelDate', 'Label date', p.labelDate, 'type="date"')}${F('weight', 'Weight', p.weight)}</div>
      <div class="grid2" style="margin-top:6px"><button class="btn pri" data-a="saveEdit">${S.name === 'edit' ? 'Save' : 'Log box'}</button><button class="btn" data-a="sheetClose">Cancel</button></div>`; }
  else if (S.name === 'person') { const k = S.k, p = k ? (DB.people[k] || { name: pname(k), email: '' }) : { name: '', email: '' };
    h = `<div class="h2" style="margin-bottom:12px">${k ? (p.email ? 'Edit email' : 'Add email') : 'Add person'}</div>
      <label class="fld"><span class="lbl">Name</span><input class="in" id="p_name" value="${esc(p.name)}" placeholder="First and last name" autocomplete="off"></label>
      <label class="fld"><span class="lbl">Email</span><input class="in m" id="p_email" type="email" value="${esc(p.email)}" placeholder="name@company.com" autocomplete="off" autocapitalize="off"></label>
      <div class="grid2" style="margin-top:14px"><button class="btn pri" data-a="savePerson">Save</button><button class="btn" data-a="sheetClose">Cancel</button></div>`; }
  else if (S.name === 'expected') { const s = curSet() || { expected: '' };
    h = `<div class="h2" style="margin-bottom:6px">${S.newSet ? 'New delivery' : 'Expected boxes'}</div><div class="sub" style="font-size:14px;margin-bottom:12px">How many boxes is the courier delivering? Leave empty if you don't know.</div>
      <input class="in m" id="x_exp" inputmode="numeric" value="${S.newSet ? '' : esc(s.expected || '')}" placeholder="e.g. 15" style="font-size:22px;height:60px;text-align:center">
      <div class="grid2" style="margin-top:14px"><button class="btn pri" data-a="saveExpected">${S.newSet ? 'Start' : 'Save'}</button><button class="btn" data-a="sheetClose">Cancel</button></div>`; }
  else if (S.name === 'clear') { h = `<span class="tile" style="width:56px;height:56px;border-radius:18px;background:#FCE3EC">${ic('trash', 28, '#9F1F4D')}</span><div class="h2" style="margin-top:12px">Clear all data?</div>
      <div style="font-size:15px;font-weight:600;color:#45443F;margin-top:4px;line-height:1.45">This erases all ${plural(DB.pieces.length, 'box', 'boxes')}, deliveries, email addresses and your templates on this phone. It cannot be undone. Export first if you need a copy.</div>
      <button class="btn danger wide ${UI.armed.clear ? 'armed' : ''}" style="margin-top:16px;height:58px" data-a="doClear">${UI.armed.clear ? 'Tap again to erase everything' : 'Clear data'}</button><button class="btn wide" style="margin-top:10px" data-a="sheetClose">Cancel</button>`; }
  return `<button class="scrim" style="z-index:50" data-a="sheetClose" aria-label="Close"></button><div class="sheet"><i class="grab"></i>${h}</div>`;
}

/* ---------- main render ---------- */
let lastView = '';
function render() {
  const pg = top();
  const sc = $('.scroll'); const viewKey = pg ? pg.name + (pg.id || pg.k || '') : UI.tab; const keep = sc && lastView === viewKey ? sc.scrollTop : 0;
  let body;
  if (N && N.setChrome && !CAM.open) N.setChrome(pg && pg.name === 'signoff' ? '#F2551D' : '#F5F4F0', !(pg && pg.name === 'signoff'));
  if (pg && pg.name === 'signoff') {
    const s = setById(pg.id), n = s ? setPieces(s.id).length : 0;
    body = `<div class="signoff"><div class="grow" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center"><span style="min-height:40px;padding:6px 18px;border-radius:14px;background:#fff;color:#15161A;font-size:18px;font-weight:800;display:inline-flex;align-items:center;text-align:center">${esc(s ? (setCouriers(s).join(' · ') || 'Delivery') : '')}</span><div class="num">${n}</div><div style="font-size:28px;font-weight:800;letter-spacing:-.02em;margin-top:6px">${n === 1 ? 'box' : 'boxes'} received</div><div style="font-size:19px;font-weight:700;margin-top:14px">${s ? esc(fmtDT(s.finishedAt || Date.now())) : ''}</div></div><button class="btn wide" style="height:66px;border:0;font-size:20px;color:#15161A" data-a="signoffDone">Done</button></div>`;
  } else if (pg) {
    const titles = { review: 'Needs review', box: 'Box details', email: 'Email preview', sets: 'Delivery sets', set: 'Delivery set', export: 'Export', templates: 'Email templates', tpl: pg.draft && !pg.draft.id ? 'New template' : 'Edit template' };
    const v = { review: pReview, box: pBox, email: pEmail, sets: pSets, set: pSet, export: pExport, templates: pTemplates, tpl: pTplEdit }[pg.name](pg);
    body = `<div class="page"><div class="hdr"><button class="ib" data-a="back" aria-label="Back">${ic('back', 22, '#15161A', 2.4)}</button><div class="ttl"><b>${titles[pg.name]}</b></div></div><div class="scroll">${v}</div></div>`;
  } else {
    body = hdr() + `<div class="scroll">${UI.tab === 'log' ? vLog() : UI.tab === 'people' ? vPeople() : vHome()}</div>` + tabs();
  }
  $('#app').innerHTML = body + (UI.drawer ? drawerHtml() : '') + sheetHtml();
  const sc2 = $('.scroll'); if (sc2 && keep) sc2.scrollTop = keep; lastView = viewKey;
  if (CAM.open) renderCam();
}

/* ======================================================================
   ACTIONS
   ====================================================================== */
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
const A = {
  tab: x => { UI.tab = x; UI.pages = []; UI.drawer = false; if (x === 'log' && !UI.logDay) UI.logDay = todayK(); render(); },
  home: () => { UI.tab = 'home'; UI.pages = []; UI.drawer = false; render(); },
  back: () => pop(),
  drawer: () => { UI.drawer = true; render(); }, drawerClose: () => { UI.drawer = false; render(); },
  menu: x => { UI.drawer = false; if (x === 'scan') return openCamera(); if (x.startsWith('tab:')) return A.tab(x.slice(4)); UI.pages = []; push(x); },
  sound: () => { DB.sound = !DB.sound; save(); if (DB.sound) beep(); render(); },
  scan: () => openCamera(), camClose: () => { if (!missingWarn()) closeCamera(); }, camRetry: () => { CAM.error = null; CAM.status = 'Starting camera…'; renderCam(); N && N.startCamera(CAM.mode); },
  camMode: x => { if (x === CAM.mode) return; DB.camMode = x; save(); CAM.mode = x; CAM.started = false; CAM.status = 'Starting camera…'; pend.clear(); lastCand = null; renderCam(); N && N.startCamera(x); },
  appSettings: () => N && N.openAppSettings(), torch: () => { CAM.torch = !CAM.torch; N && N.torch(CAM.torch); renderCam(); },
  shutter: () => takePhoto(),
  gallery: () => { if (N) N.pickImage(); else toast('Gallery needs the Android app', 'warn'); },
  camReview: () => { if (!lastCand) return; const d = lastCand.m; closeCamera(); openSheet(d.person ? 'review' : 'review', { draft: d }); },
  logToday: () => { UI.tab = 'log'; UI.logDay = todayK(); UI.q = ''; render(); },
  logDay: x => { UI.logDay = x; UI.q = ''; render(); },
  calendar: () => { UI.calMonth = null; openSheet('calendar'); },
  calMove: x => { const m = UI.calMonth || (UI.logDay && UI.logDay !== 'all' ? fromDk(UI.logDay) : new Date()); UI.calMonth = new Date(m.getFullYear(), m.getMonth() + (+x), 1); render(); },
  calPick: x => { UI.logDay = x; UI.q = ''; UI.sheet = null; render(); },
  box: x => push('box', { id: x }),
  editBox: x => openSheet('edit', { id: x }),
  delBox: x => { const i = DB.pieces.findIndex(p => p.id === x); if (i < 0) return; const [p] = DB.pieces.splice(i, 1); save(); pop(); toast('Deleted ' + who(p) + ' · ' + pieceTxt(p), 'bad', { label: 'Undo', fn: () => { DB.pieces.splice(Math.min(i, DB.pieces.length), 0, p); save(); render(); toast('Restored', 'ok'); } }); },
  pickCourier: x => { const e = document.getElementById('e_courier'); if (e) e.value = x; },
  saveEdit: () => { const S = UI.sheet; const num = id => { const v = parseInt(val(id), 10); return v > 0 ? v : null; };
    const upd = { person: tc(val('e_person')), company: code(val('e_company')), courier: val('e_courier'), tracking: val('e_tracking').toUpperCase().replace(/\s+/g, ''), piece: num('e_piece'), of: num('e_of'), toAddress: val('e_toAddress'), fromCompany: val('e_fromCompany'), fromName: val('e_fromName'), fromAddress: val('e_fromAddress'), labelDate: val('e_labelDate'), weight: val('e_weight') };
    if (!upd.person) { toast("Type the TO person's name — boxes are logged under a person", 'warn'); return; }
    if (upd.piece && upd.of && upd.piece > upd.of) { toast('Piece number is bigger than the total', 'warn'); return; }
    if (S.name === 'review') { const d = Object.assign({}, S.draft, upd, { trkLabel: (S.draft && S.draft.trkLabel) || 'Tracking' }); UI.sheet = null;
      const r = S.reviewId ? DB.review.find(y => y.id === S.reviewId) : null;
      let ok = null; commit(d, (S.draft && S.draft.raw) ? 'photo' : 'manual', r ? { receivedAt: r.takenAt, setId: r.setId, photoId: r.photoId, onLogged: p => { ok = p; } } : { onLogged: p => { ok = p; } });
      if (ok && r) { DB.review = DB.review.filter(y => y.id !== r.id); save(); render(); } return; }
    const p = DB.pieces.find(x => x.id === S.id); if (!p) return;
    if (findDup(upd, p.setId, p.id)) { toast('Another box already has that tracking number and piece', 'warn'); return; }
    Object.assign(p, upd, { flags: [] }); ensurePerson(p); save(); UI.sheet = null; render(); toast('Saved', 'ok'); },
  mail: (x, el) => { const k = x, setId = el.dataset.set || null; let day = el.dataset.y || null;
    if (!setId && !day) { const ps = DB.pieces.filter(p => personKey(p) === k); day = ps.length ? dk(Math.max(...ps.map(p => p.receivedAt))) : todayK(); }
    UI.mailTpl = DB.defaultTpl; push('email', { k, day, setId }); },
  pickTpl: x => { UI.mailTpl = x; render(); },
  addFrom: () => { const el = document.getElementById('fromIn'), v = (el && el.value || '').trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { if (v) toast('That doesn’t look like an email address', 'warn'); return; } DB.fromAccounts = Array.from(new Set([...(DB.fromAccounts || []), v])); DB.fromSel = v; save(); render(); },
  pickFrom: x => { DB.fromSel = DB.fromSel === x ? '' : x; save(); render(); },
  pickMailApp: x => { DB.mailApp = x; save(); render(); },
  sendMail: () => { const pg = top(); const m = pg && pg._mail; if (!m) return; if (N && N.openMailWith) N.openMailWith(m.to, m.subject, m.body, DB.mailApp || 'outlook'); else if (N) N.openMail(m.to, m.subject, m.body); else location.href = 'mailto:' + m.to + '?subject=' + encodeURIComponent(m.subject) + '&body=' + encodeURIComponent(m.body); },
  editPerson: x => openSheet('person', { k: x }), addPerson: () => openSheet('person', { k: null }),
  savePerson: () => { const S = UI.sheet, name = val('p_name'), email = val('p_email');
    if (!name) { toast('Type a name', 'warn'); return; } if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('That email address does not look right', 'warn'); return; }
    const k = S.k || pkey(name); DB.people[k] = Object.assign(DB.people[k] || {}, { name, email }); save(); UI.sheet = null; render(); toast(S.k ? 'Saved' : 'Person added', 'ok'); },
  templates: () => push('templates'),
  newTpl: () => push('tpl', { draft: { id: null, name: '', subject: 'Package received notice', body: 'Hello {First name}, ' } }),
  editTpl: x => { const t = DB.templates.find(y => y.id === x); if (t) push('tpl', { draft: Object.assign({}, t) }); },
  insField: x => { const ta = document.getElementById('tBody'); if (!ta) return; const d0 = top().draft, ins = '{' + x + '}', a = d0._caret != null ? d0._caret : ta.value.length, b = d0._caretEnd != null ? d0._caretEnd : a;
    ta.value = ta.value.slice(0, a) + ins + ta.value.slice(b); ta.focus(); ta.selectionStart = ta.selectionEnd = a + ins.length; d0._caret = d0._caretEnd = a + ins.length; d0.body = ta.value; $('#tPrev').innerHTML = tplPreview(val('tSubj'), ta.value); },
  tplDefault: () => { const d = top().draft; d.name = val('tName'); d.subject = val('tSubj'); d.body = document.getElementById('tBody').value; const cur = d.makeDefault != null ? d.makeDefault : (d.id && d.id === DB.defaultTpl); d.makeDefault = !cur; render(); },
  saveTpl: () => { const pg = top(), d = pg.draft, name = val('tName'); if (!name) { toast('Give the template a name', 'warn'); return; }
    const t = { id: d.id || uid('t'), name, subject: val('tSubj') || 'Package received notice', body: document.getElementById('tBody').value };
    const i = DB.templates.findIndex(x => x.id === t.id); if (i >= 0) DB.templates[i] = t; else DB.templates.push(t);
    if (d.makeDefault === true) DB.defaultTpl = t.id; else if (d.makeDefault === false && DB.defaultTpl === t.id && DB.templates.length > 1) DB.defaultTpl = DB.templates.find(x => x.id !== t.id).id;
    save(); UI.pages.pop(); if (top() && top().name === 'email') UI.mailTpl = t.id; render(); toast(i >= 0 ? 'Changes saved' : 'Template saved', 'ok'); },
  delTpl: () => { if (!UI.armed.delTpl) { UI.armed.delTpl = true; render(); return; } const id = top().draft.id; DB.templates = DB.templates.filter(t => t.id !== id); if (UI.mailTpl === id) UI.mailTpl = DB.defaultTpl; UI.armed = {}; save(); UI.pages.pop(); render(); toast('Template deleted', 'bad'); },
  sets: () => push('sets'), openSet: x => push('set', { id: x }),
  newSet: () => openSheet('expected', { newSet: true }), setExpected: () => openSheet('expected', {}),
  saveExpected: () => { const v = parseInt(val('x_exp'), 10) || null; if (UI.sheet.newSet) { const c = curSet(); if (c) { c.expected = v; save(); } else newSet(v); toast('New delivery started', 'ok'); } else { const s = curSet() || newSet(null); s.expected = v; save(); } UI.sheet = null; render(); },
  exp: x => { const s = setById(top().id); if (!s) return; s.expected = Math.max(1, (s.expected || setPieces(s.id).length || 1) + (+x)); save(); render(); },
  finish: () => { if (!curSet()) { toast('No delivery in progress', 'warn'); return; } openSheet('finish'); },
  scanMissing: () => { UI.sheet = null; render(); openCamera(); },
  markPartial: () => endSet('partial'), confirmEnd: () => endSet('complete'),
  finishAnyway: () => { if (!UI.armed.anyway) { UI.armed.anyway = true; render(); return; } endSet('complete'); },
  discardSet: () => { const s = curSet(); if (s) { DB.sets = DB.sets.filter(x => x.id !== s.id); DB.cur = null; save(); } closeSheet(); },
  signoffDone: () => { UI.pages = []; UI.tab = 'home'; render(); },
  showSignoff: x => push('signoff', { id: x }),
  reopen: x => { if (curSet()) { toast('Finish the delivery in progress first', 'warn'); return; } const s = setById(x); s.status = 'open'; s.finishedAt = null; DB.cur = s.id; save(); UI.pages = []; UI.tab = 'home'; render(); toast('Delivery ' + s.n + ' reopened', 'ok'); },
  export: () => push('export'),
  exPeriod: x => { UI.ex.period = x; UI.ex.off = 0; render(); }, exOff: x => { UI.ex.off = Math.max(0, UI.ex.off + (+x)); render(); },
  exGroup: x => { UI.ex.group = x; UI.ex.only = null; render(); }, exOnly: x => { UI.ex.only = x || null; render(); },
  exOpen: () => { const D = UI._ex, b64 = XLSXW.toBase64(buildXlsx(D)), mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; if (N && N.openFile) { const r = N.openFile(D.file + '.xlsx', mime, b64); if (String(r).startsWith('err')) toast(String(r).slice(4), 'bad'); } else saveBytes(D.file + '.xlsx', mime, b64); },
  exXlsx: () => { const D = UI._ex; saveBytes(D.file + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', XLSXW.toBase64(buildXlsx(D))); },
  exShare: () => { const D = UI._ex; saveBytes(D.file + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', XLSXW.toBase64(buildXlsx(D)), true); },
  exCsv: () => { const D = UI._ex; saveBytes(D.file + '.csv', 'text/csv', utf8b64(buildCsv(D))); },
  clear: () => { UI.drawer = false; openSheet('clear'); },
  doClear: () => { if (!UI.armed.clear) { UI.armed.clear = true; render(); return; } DB = blank(); save(); N && N.deleteAllPhotos && N.deleteAllPhotos(); UI.sheet = null; UI.pages = []; UI.tab = 'home'; render(); toast('All data cleared', 'bad'); },
  demo: () => { loadDemo(); UI.drawer = false; render(); toast('Demo data loaded — use Clear data to remove it', 'ok'); },
  fixReview: x => { const r = DB.review.find(y => y.id === x); if (r) openSheet('review', { draft: r.f, reviewId: r.id }); },
  dropReview: x => { const r = DB.review.find(y => y.id === x); DB.review = DB.review.filter(y => y.id !== x); save(); if (r && N && N.deletePhoto && !DB.pieces.some(p => p.photoId === r.photoId)) N.deletePhoto(r.photoId); render(); toast('Discarded', 'bad'); },
  sheetClose: () => closeSheet(),
  toastAct: () => { $('#toast').hidden = true; if (toastAct) toastAct.fn(); }
};
function endSet(status) { const s = curSet(); if (!s) return; s.status = status; s.finishedAt = Date.now(); DB.cur = null; save(); UI.sheet = null; UI.armed = {}; UI.pages = [{ name: 'signoff', id: s.id }]; render(); }

document.addEventListener('click', e => { if (CAM.open && CAM.started && N && N.focus && e.target.closest('#cam .view') && !e.target.closest('button')) { N.focus(e.clientX / window.innerWidth, e.clientY / window.innerHeight); CAM.status = 'Focusing…'; updateCam(); } }, true);
/* long-press a logged box (log, people, delivery lists) → delete it */
let LP = null, lpFired = 0;
function boxMenu(ids) {
  ids = (Array.isArray(ids) ? ids : [ids]).filter(id => DB.pieces.some(x => x.id === id)); if (!ids.length) return;
  N && N.haptic && N.haptic();
  const old = document.getElementById('lpMenu'); if (old) old.remove();
  const o = document.createElement('div'); o.id = 'lpMenu';
  o.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(15,15,16,.45);display:flex;align-items:flex-end';
  const ps = ids.map(id => DB.pieces.find(x => x.id === id)).sort((a, b) => (a.piece || 0) - (b.piece || 0) || a.receivedAt - b.receivedAt);
  const one = ps.length === 1, p0 = ps[0];
  o.innerHTML = `<div style="width:100%;max-height:80vh;overflow:auto;background:#fff;border-radius:24px 24px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px">
    <b style="font-size:17px">${esc(who(p0))}</b><span class="sub">${one ? esc([p0.courier, pieceTxt(p0), fmtTime(p0.receivedAt)].filter(Boolean).join(' · ')) : plural(ps.length, 'box', 'boxes') + ' — edit or delete'}</span>
    ${one ? `<button class="btn danger" style="height:56px;font-size:16px" data-lp="del" data-id="${p0.id}">${ic('trash', 20, '#9F1F4D')}Delete this box</button><button class="btn pri" style="height:56px;font-size:16px" data-lp="edit" data-id="${p0.id}">${ic('edit', 20, '#fff')}Edit this box</button><button class="btn" style="height:52px" data-lp="open" data-id="${p0.id}">Open details</button>`
      : ps.map(p => `<div class="row" style="gap:8px;padding:8px 10px;border:1px solid #E6E4DE;border-radius:14px"><span class="grow"><b style="display:block;font-size:14.5px">${esc([p.courier, pieceTxt(p)].filter(Boolean).join(' · '))}</b><span class="sub" style="display:block">${esc(fmtTime(p.receivedAt) + (p.tracking ? ' · ' + p.tracking : ''))}</span></span><button class="btn sm soft" style="height:44px" data-lp="edit" data-id="${p.id}">${ic('edit', 17)}Edit</button><button class="btn sm danger" style="height:44px" data-lp="del" data-id="${p.id}">${ic('trash', 17, '#9F1F4D')}Delete</button></div>`).join('')}
    <button class="btn" style="height:52px;border:0;background:transparent" data-lp="x">Cancel</button></div>`;
  o.addEventListener('click', e => { const b = e.target.closest('[data-lp]'); if (!b && e.target !== o) return; o.remove();
    if (!b) return;
    const id = b.dataset.id;
    if (b.dataset.lp === 'open') A.box(id);
    if (b.dataset.lp === 'edit') openSheet('edit', { id });
    if (b.dataset.lp === 'del') { const i = DB.pieces.findIndex(x => x.id === id); if (i < 0) return; const [q] = DB.pieces.splice(i, 1); save(); render(); if (CAM.open) updateCam();
      toast('Deleted ' + who(q) + ' · ' + pieceTxt(q), 'bad', { label: 'Undo', fn: () => { DB.pieces.splice(Math.min(i, DB.pieces.length), 0, q); save(); render(); if (CAM.open) updateCam(); toast('Restored', 'ok'); } }); } });
  document.body.appendChild(o);
}
const LP_SEL = '[data-a="box"],[data-lpids]';
document.addEventListener('pointerdown', e => { const el = e.target.closest(LP_SEL); if (!el || e.target.closest('[data-a]:not([data-a="box"])')) return; const x0 = e.clientX, y0 = e.clientY;
  clearTimeout(LP && LP.t); LP = { x0, y0, t: setTimeout(() => { lpFired = Date.now(); LP = null; boxMenu(el.dataset.lpids ? el.dataset.lpids.split(',') : el.dataset.x); }, 550) }; });
document.addEventListener('pointermove', e => { if (LP && Math.hypot(e.clientX - LP.x0, e.clientY - LP.y0) > 12) { clearTimeout(LP.t); LP = null; } });
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (LP) { clearTimeout(LP.t); LP = null; } }));
document.addEventListener('contextmenu', e => { if (e.target.closest(LP_SEL)) e.preventDefault(); });
document.addEventListener('click', e => { if (Date.now() - lpFired < 700 && e.target.closest(LP_SEL)) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (f) { e.preventDefault(); f(el.dataset.x, el); } });
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.in; if (!k) return;
  if (k === 'logQ') { UI.q = e.target.value; const b = $('#logBody'); if (b) b.innerHTML = logBody(); }
  if (k === 'pplQ') { UI.pplQ = e.target.value; const b = $('#pplBody'); if (b) b.innerHTML = pplBody(); }
  if (k === 'tpl') { const d = top() && top().draft; if (d) { d.subject = val('tSubj'); d.body = document.getElementById('tBody').value; $('#tPrev').innerHTML = tplPreview(d.subject, d.body); } } });

const trackCaret = e => { if (e.target && e.target.id === 'tBody' && top() && top().draft) { top().draft._caret = e.target.selectionStart; top().draft._caretEnd = e.target.selectionEnd; } };
['keyup', 'click', 'select', 'input', 'touchend'].forEach(ev => document.addEventListener(ev, trackCaret, true));

/* ---------------- demo data (made-up names, for trying the app) ---------------- */
function loadDemo() {
  const now = new Date(), at = (dOff, h, m) => { const d = new Date(now); d.setDate(d.getDate() - dOff); d.setHours(h, m, 0, 0); return d.getTime(); };
  const TO = '100 Sample Way, Kitchener ON N2A 1A1';
  const ships = [
    [4, 'UPS', '1Z4F892E0311872290', 'Tracking', 1, [1], 'Marcus Bell', 'Northline Supply', 'Northline Supply Co.', '220 King St W, Toronto ON M5H 1K4', '3 LB', [[11, 2]]],
    [2, 'Excel', 'R1000001', 'Way Bill', null, [null], 'Tyler Brooks', '', 'YM1 / Example Network', '857 Example Road, North York ON M3B 1Z1', '', [[10, 15]]],
    [2, 'Amazon', 'TBA318264790001', 'Tracking', 1, [1], 'Alex Morgan', '', 'Amazon.ca', '2750 Peddie Rd, Milton ON L9T 6Y9', '1.4 LB', [[14, 20]]],
    [1, 'FedEx', '771234567890', 'Tracking', 2, [1, 2], 'Jordan Lee', 'Acme Retail', 'Meridian Tech', '4400 Dixie Rd, Mississauga ON L4W 1V2', '7.5 LB', [[10, 32], [10, 33]]],
    [1, 'Canada Post', '7023210844139856', 'Tracking', 1, [1], 'Sarah Chen', 'Acme Retail', 'Lumen Books', '88 Queen St N, Kitchener ON N2H 2H3', '2.1 LB', [[13, 5]]],
    [0, 'Canpar', '42000001', 'Shipment', 10, [7, 8], 'Ryan Parker', 'Acme Retail', 'Sample Basket Company', '1360 Example St, Vancouver BC', '13.0 LB', [[8, 6], [8, 7]]],
    [0, 'UPS', '1Z999AA10123456784', 'Tracking', 1, [1], 'Maya Patel', 'Acme Retail', 'Northline Supply Co.', '220 King St W, Toronto ON M5H 1K4', '4.2 LB', [[8, 41]]],
    [0, 'Purolator', '520100000001', 'PIN', 2, [1], 'Daniel Ford', 'PCA', 'Oakville Depot', '395 Example Rd E, Oakville ON', '19 LB', [[9, 14]]],
    [0, 'Purolator', '520100000002', 'PIN', 5, [1, 2, 3, 4, 5], 'Priya Nair', 'Acme Retail', 'Harbour Networks', '5100 Orbitor Dr, Mississauga ON L4W 4Z4', '8 LB', [[9, 15], [9, 15], [9, 16], [9, 16], [9, 17]]],
    [0, 'Purolator', '520100000003', 'PIN', 4, [1, 2, 3, 4], 'Marcus Bell', 'Northline Supply', 'Fieldline Distribution', '1 Fieldline Way, Brampton ON L6T 5V7', '11 LB', [[9, 18], [9, 19], [9, 19], [9, 20]]]];
  const sets = {};
  ships.forEach(([d, courier, trk, lab, of, pcs, person, company, fc, fa, w, times]) => {
    const key = d + courier; let s = sets[key];
    if (!s) { s = { id: uid('s'), n: DB.sets.length + 1, startedAt: at(d, times[0][0], times[0][1] - 2), finishedAt: null, expected: null, status: d === 0 && courier === 'Purolator' ? 'open' : (courier === 'Canpar' ? 'partial' : 'complete') }; DB.sets.push(s); sets[key] = s; if (s.status !== 'open') s.finishedAt = at(d, times[0][0], times[0][1] + 5); }
    pcs.forEach((pc, i) => { const p = { id: uid('p'), setId: s.id, receivedAt: at(d, times[i][0], times[i][1]), source: 'camera', courier, tracking: trk, trkLabel: lab, piece: pc, of, person, company, toAddress: TO, toPhone: '', fromName: '', fromCompany: fc, fromAddress: fa, fromPhone: '', weight: w, labelDate: '', raw: '' }; DB.pieces.push(p); ensurePerson(p); });
  });
  const open = DB.sets.find(s => s.status === 'open'); if (open) { open.expected = 12; DB.cur = open.id; }
  DB.people[pkey('Ryan Parker')].email = 'ryan.parker@example.com'; DB.people[pkey('Priya Nair')].email = 'priya.nair@example.com'; DB.people[pkey('Maya Patel')].email = 'maya.patel@example.com';
  save();
}

render();
})();
