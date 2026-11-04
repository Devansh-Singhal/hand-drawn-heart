const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const Eq = require('../core');

function recipient({ playFails = false, search = '?t=Receiver&f=Sender&n=For+you' } = {}) {
  const nodes = new Map(), events = {}, calls = [];
  let sceneOptions;
  const music = { plays: 0, paused: true, muted: false, currentTime: 0, volume: 1,
    play() { this.plays++; if (playFails) return Promise.reject(new Error('blocked')); this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; }, addEventListener(name, fn) { this[name] = fn; } };
  function element(id) {
    if (id === 'bgm') return music;
    if (!nodes.has(id)) nodes.set(id, { hidden: id === 'experience' || id === 'message', textContent: '', attributes: {}, classList: { add() {}, remove() {} },
      addEventListener(name, fn) { this[name] = fn; }, setAttribute(k, v) { this.attributes[k] = v; }, focus() {} });
    return nodes.get(id);
  }
  const document = { title: '', hidden: false, getElementById: element, addEventListener(name, fn) { events[name] = fn; } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../receive.js'), 'utf8'), {
    document, location: { search }, URLSearchParams, setTimeout: fn => fn(), clearTimeout() {},
    matchMedia: () => ({ matches: false }), Eq,
    makeScene: (canvas, options) => { sceneOptions = options; return { set: (g, p) => calls.push(['set', g, p]), still: v => calls.push(['still', v]), play: () => calls.push(['play']) }; },
    window: { addEventListener(name, fn) { events[name] = fn; } }
  });
  return { element, music, calls, document, events, scene: () => sceneOptions };
}

test('nothing moves or plays until the recipient taps', () => {
  const page = recipient();
  assert.equal(page.element('gate-name').textContent, 'Receiver');
  assert.equal(page.element('experience').hidden, true);
  assert.deepEqual(page.calls.map(c => c[0]), ['set', 'still']);
  assert.equal(page.calls[1][1], 0);
  assert.equal(page.music.plays, 0);
  page.element('reveal').click();
  assert.deepEqual(page.calls.map(c => c[0]), ['set', 'still', 'play']);
  assert.equal(page.music.plays, 1);
  assert.equal(page.element('experience').hidden, false);
  assert.equal(page.element('message').hidden, true);
  page.scene().onDone();
  assert.equal(page.element('message').hidden, false);
});

test('a second tap on the gate does not restart anything', () => {
  const page = recipient();
  page.element('reveal').click(); page.element('reveal').click();
  assert.equal(page.music.plays, 1);
  assert.equal(page.calls.filter(c => c[0] === 'play').length, 1);
});

test('replay, mute, background and track end behave like the other gifts', async () => {
  const page = recipient();
  page.element('reveal').click(); await Promise.resolve();
  page.music.currentTime = 5; page.element('replay').click();
  assert.equal(page.music.currentTime, 0); assert.equal(page.music.plays, 2);
  page.element('sound').click(); assert.equal(page.music.muted, true);
  page.element('sound').click(); assert.equal(page.music.muted, false);
  page.document.hidden = true; page.events.visibilitychange(); assert.equal(page.music.paused, true);
  page.document.hidden = false; page.events.visibilitychange(); assert.equal(page.music.paused, false);
  page.music.ended();
  assert.equal(page.calls.filter(c => c[0] === 'play').length, 3);
});

test('blocked audio leaves the gift playing and offers sound', async () => {
  const page = recipient({ playFails: true });
  page.element('reveal').click(); await Promise.resolve(); await Promise.resolve();
  assert.equal(page.calls.filter(c => c[0] === 'play').length, 1);
  assert.equal(page.element('sound').textContent, 'Turn sound on');
});

test('a drawn heart is passed to the scene; a missing one uses the textbook heart', () => {
  const code = Eq.encodeHeart(Eq.classicHeart().map(p => ({ x: p.x * 300 + 200, y: p.y * 300 + 200 })));
  let page = recipient({ search: '?t=R&h=' + code });
  assert.equal(page.calls[0][2].length, Eq.N);
  assert.equal(page.calls[0][1].handDrawn, true);
  assert.equal(page.element('sender').textContent, 'Someone drew this for you.');
  page = recipient({ search: '?t=R' });
  assert.equal(page.calls[0][2], null);
  assert.equal(page.calls[0][1].handDrawn, false);
  assert.equal(page.element('sender').textContent, 'Someone made this for you.');
});
