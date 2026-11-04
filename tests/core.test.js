const test = require('node:test');
const assert = require('node:assert/strict');
const Eq = require('../core');

function drawn(wobble = 0.5) {
  const pts = [];
  for (let i = 0; i < 300; i++) {
    const t = (i / 300) * 2 * Math.PI;
    pts.push({ x: 200 + 10 * (16 * Math.sin(t) ** 3 + wobble * Math.sin(9 * t)), y: 200 - 10 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) });
  }
  return pts;
}

test('a drawing packs into 113 URL-safe characters and comes back within quantisation error', () => {
  const pts = drawn();
  const code = Eq.encodeHeart(pts);
  assert.equal(code.length, 113);
  assert.match(code, /^a[A-Za-z0-9_-]+$/);
  const back = Eq.decodeHeart(code);
  assert.equal(back.length, Eq.N);
  const original = Eq.normalize(Eq.resample(pts));
  back.forEach((p, i) => assert.ok(Math.hypot(p.x - original[i].x, p.y - original[i].y) < 0.01));
});

test('the Fourier series passes through every point of the drawing', () => {
  const pts = Eq.decodeHeart(Eq.encodeHeart(drawn()));
  const terms = Eq.fourier(pts);
  assert.equal(terms.length, Eq.N);
  pts.forEach((p, i) => { const q = Eq.evaluate(terms, i / pts.length); assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 1e-9); });
  assert.match(Eq.equationText(terms), /^f\(t\) = .+ \(48 circles\)$/);
});

test('broken, foreign or flat heart codes are rejected', () => {
  for (const bad of ['', 'abc', 'b' + 'A'.repeat(112), 'a' + 'A'.repeat(111) + '!', 'a' + 'A'.repeat(112), null, 42]) assert.equal(Eq.decodeHeart(bad), null, String(bad));
  assert.equal(Eq.readGift(new URLSearchParams('t=X&h=nonsense')).heart, '');
});

test('the heart tip is its lowest point', () => {
  const pts = Eq.classicHeart();
  const tip = pts[Eq.tipIndex(pts)];
  assert.ok(pts.every(p => p.y <= tip.y + 1e-12));
  assert.ok(Math.abs(tip.x) < 0.02);
});

test('strokes that are too small, flat or short are refused', () => {
  assert.equal(Eq.checkStroke(drawn(), 400), '');
  assert.equal(Eq.checkStroke(drawn().map(p => ({ x: p.x / 6, y: p.y / 6 })), 400), 'small');
  assert.equal(Eq.checkStroke(Array.from({ length: 40 }, (_, i) => ({ x: i * 8, y: 100 + (i % 2) })), 400), 'flat');
  assert.equal(Eq.checkStroke([{ x: 0, y: 0 }], 400), 'short');
});

test('dates are validated and shown the same way everywhere', () => {
  assert.equal(Eq.readDate('2024-02-14'), '20240214');
  assert.equal(Eq.readDate('20240229'), '20240229');
  assert.equal(Eq.readDate('20230229'), '');
  assert.equal(Eq.readDate('2024-13-01'), '');
  assert.equal(Eq.readDate('<script>'), '');
  assert.equal(Eq.formatDate('20240214'), '14 Feb 2024');
  assert.equal(Eq.isoDate('20240214'), '2024-02-14');
});

test('links round-trip Unicode, punctuation and literal HTML as text', () => {
  const code = Eq.encodeHeart(drawn());
  const data = { to: 'प्रेम & <3', from: 'D + S $&', parallel: '3 years, 2 months', date: '2024-02-14', note: 'You? Always. #1 ❤️', heart: code };
  const link = Eq.linkFor('https://example.com', data);
  assert.equal(new URL(link).pathname, '/f');
  assert.deepEqual(Eq.readGift(new URL(link).searchParams), { to: data.to, from: data.from, parallel: data.parallel, date: '20240214', note: data.note, heart: code });
});

test('fields are trimmed and bounded', () => {
  const g = Eq.readGift(new URLSearchParams('t=' + 'x'.repeat(60) + '&p=' + 'y'.repeat(40) + '&n=' + 'z'.repeat(200)));
  assert.equal(g.to.length, 40); assert.equal(g.parallel.length, 24); assert.equal(g.note.length, 140);
  assert.equal(Eq.clean('  A\n B\u0000 ', 40), 'A B');
  assert.ok(!Eq.linkFor('https://e.com', { to: 'A', date: 'nope' }).includes('d='));
});
