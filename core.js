// Shared by the creator, the recipient page and the link-preview function.
// A hand-drawn heart travels inside the link: 48 points, 7 bits per coordinate, 112 URL-safe characters.
(function (root) {
  'use strict';
  const N = 48;
  const LEVELS = 127;
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const CODE_LENGTH = 1 + (N * 2 * 7) / 6; // version letter + 112
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const clean = (value, max) => Array.from(String(value || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim()).slice(0, max).join('');

  // ---- dates: stored as YYYYMMDD, shown as "14 Feb 2024" the same way on server and phone ----
  function readDate(value) {
    const m = String(value || '').match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
    if (!m) return '';
    const y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1) return '';
    const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    if (d > days) return '';
    return m[1] + m[2] + m[3];
  }
  function formatDate(compact) {
    const c = readDate(compact);
    return c ? `${+c.slice(6, 8)} ${MONTHS[+c.slice(4, 6) - 1]} ${c.slice(0, 4)}` : '';
  }
  const isoDate = compact => { const c = readDate(compact); return c ? `${c.slice(0, 4)}-${c.slice(4, 6)}-${c.slice(6, 8)}` : ''; };

  // ---- the drawn heart ----
  // Resample a closed stroke to n points spaced evenly along its length.
  function resample(points, n = N) {
    const pts = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    if (pts.length < 2) return [];
    const loop = pts.concat([pts[0]]);
    const acc = [0];
    for (let i = 1; i < loop.length; i++) acc.push(acc[i - 1] + Math.hypot(loop[i].x - loop[i - 1].x, loop[i].y - loop[i - 1].y));
    const total = acc[acc.length - 1];
    if (!(total > 0)) return [];
    const out = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
      const target = (total * k) / n;
      while (j < acc.length - 2 && acc[j + 1] < target) j++;
      const span = acc[j + 1] - acc[j] || 1;
      const f = (target - acc[j]) / span;
      out.push({ x: loop[j].x + (loop[j + 1].x - loop[j].x) * f, y: loop[j].y + (loop[j + 1].y - loop[j].y) * f });
    }
    return out;
  }
  // Centre on the bounding box and scale the longer side to 1, so coordinates sit in [-0.5, 0.5].
  function normalize(points) {
    if (!points.length) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of points) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const s = Math.max(x1 - x0, y1 - y0) || 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return points.map(p => ({ x: (p.x - cx) / s, y: (p.y - cy) / s }));
  }
  // Is this stroke big and long enough to be a heart? `size` is the drawing pad's shorter side.
  function checkStroke(points, size) {
    if (!points || points.length < 12) return 'short';
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, length = 0;
    points.forEach((p, i) => {
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      if (i) length += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    });
    const w = x1 - x0, h = y1 - y0;
    if (Math.max(w, h) < size * 0.3) return 'small';
    if (Math.min(w, h) < size * 0.12) return 'flat';
    if (length < Math.max(w, h) * 2.2) return 'short';
    return '';
  }
  function encodeHeart(points) {
    const pts = normalize(resample(points));
    if (pts.length !== N) return '';
    let bits = '';
    for (const p of pts) for (const v of [p.x, p.y]) bits += Math.max(0, Math.min(LEVELS, Math.round((v + 0.5) * LEVELS))).toString(2).padStart(7, '0');
    let code = 'a';
    for (let i = 0; i < bits.length; i += 6) code += ALPHABET[parseInt(bits.slice(i, i + 6), 2)];
    return code;
  }
  function decodeHeart(code) {
    if (typeof code !== 'string' || code.length !== CODE_LENGTH || code[0] !== 'a') return null;
    let bits = '';
    for (const ch of code.slice(1)) {
      const v = ALPHABET.indexOf(ch);
      if (v < 0) return null;
      bits += v.toString(2).padStart(6, '0');
    }
    const pts = [];
    for (let i = 0; i < N; i++) {
      const x = parseInt(bits.slice(i * 14, i * 14 + 7), 2) / LEVELS - 0.5;
      const y = parseInt(bits.slice(i * 14 + 7, i * 14 + 14), 2) / LEVELS - 0.5;
      pts.push({ x, y });
    }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    if (x1 - x0 < 0.1 || y1 - y0 < 0.1) return null;
    return pts;
  }
  // The textbook heart, for gifts made without a drawing.
  function classicHeart(n = N) {
    const raw = [];
    for (let i = 0; i < 400; i++) {
      const t = (i / 400) * 2 * Math.PI;
      raw.push({ x: 16 * Math.sin(t) ** 3, y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) });
    }
    return normalize(resample(raw, n));
  }
  // The heart's bottom tip: the lowest point (largest y), nearest the middle if several tie.
  function tipIndex(points) {
    let best = 0;
    points.forEach((p, i) => {
      const b = points[best];
      if (p.y > b.y + 1e-9 || (Math.abs(p.y - b.y) <= 1e-9 && Math.abs(p.x) < Math.abs(b.x))) best = i;
    });
    return best;
  }
  // Discrete Fourier transform: each term is one circle (radius, speed k, starting angle).
  function fourier(points) {
    const n = points.length, terms = [];
    for (let k = -Math.floor(n / 2); k < Math.ceil(n / 2); k++) {
      let re = 0, im = 0;
      points.forEach((p, j) => {
        const a = (-2 * Math.PI * k * j) / n;
        re += p.x * Math.cos(a) - p.y * Math.sin(a);
        im += p.x * Math.sin(a) + p.y * Math.cos(a);
      });
      re /= n; im /= n;
      terms.push({ k, re, im, r: Math.hypot(re, im), phase: Math.atan2(im, re) });
    }
    return terms.sort((a, b) => b.r - a.r);
  }
  // Position at s in [0, 1) along the curve, using the first `count` circles.
  function evaluate(terms, s, count = terms.length) {
    let x = 0, y = 0;
    for (let i = 0; i < count && i < terms.length; i++) {
      const t = terms[i], a = 2 * Math.PI * t.k * s;
      x += t.re * Math.cos(a) - t.im * Math.sin(a);
      y += t.re * Math.sin(a) + t.im * Math.cos(a);
    }
    return { x, y };
  }
  // A short, readable version of the equation: the three biggest moving circles.
  function equationText(terms, shown = 3) {
    const moving = terms.filter(t => t.k !== 0 && t.r > 1e-4).slice(0, shown);
    const term = t => `${(t.r * 10).toFixed(2)}·e^(i(${t.k === 1 ? '' : t.k === -1 ? '−' : String(t.k).replace('-', '−')}t ${t.phase < 0 ? '−' : '+'} ${Math.abs(t.phase).toFixed(2)}))`;
    return 'f(t) = ' + moving.map(term).join(' + ') + ` + … (${terms.length} circles)`;
  }

  // ---- gifts and links ----
  function readGift(params) {
    const heartCode = params.get('h') || '';
    return {
      to: clean(params.get('t') || params.get('to'), 40),
      from: clean(params.get('f') || params.get('from'), 40),
      parallel: clean(params.get('p'), 24),
      date: readDate(params.get('d')),
      note: clean(params.get('n') || params.get('note'), 140),
      heart: decodeHeart(heartCode) ? heartCode : ''
    };
  }
  function linkFor(origin, gift) {
    const params = new URLSearchParams({ t: clean(gift.to, 40) });
    if (clean(gift.from, 40)) params.set('f', clean(gift.from, 40));
    if (clean(gift.parallel, 24)) params.set('p', clean(gift.parallel, 24));
    if (readDate(gift.date)) params.set('d', readDate(gift.date));
    if (clean(gift.note, 140)) params.set('n', clean(gift.note, 140));
    if (decodeHeart(gift.heart)) params.set('h', gift.heart);
    return origin + '/f?' + params;
  }

  const api = { N, clean, readDate, formatDate, isoDate, resample, normalize, checkStroke, encodeHeart, decodeHeart, classicHeart, tipIndex, fourier, evaluate, equationText, readGift, linkFor };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Eq = api;
})(typeof window !== 'undefined' ? window : globalThis);
