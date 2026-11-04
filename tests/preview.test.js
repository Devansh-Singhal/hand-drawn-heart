const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/for');

function render(url) {
  const headers = {}; let html;
  handler({ url, headers: { host: 'example.com' } }, { setHeader(k, v) { headers[k] = v; }, end(v) { html = v; } });
  return { html, headers };
}

test('link previews escape names and keep notes private', () => {
  const { html, headers } = render('/f?t=%22%3E%3Cscript%3E&f=Sender&n=private-note');
  assert.match(html, /A hand-drawn heart for &quot;&gt;&lt;script&gt;/);
  assert.match(html, /From Sender/);
  assert.doesNotMatch(html, /private-note/);
  assert.match(html, /https:\/\/example.com\/og.png/);
  assert.equal(headers['Content-Type'], 'text/html; charset=utf-8');
  assert.equal(headers['Cache-Control'], 'private, no-store');
});

test('the recipient name is in the first HTML response, including $ replacement patterns', () => {
  const { html } = render('/f?t=Receiver%20%24%26%20%3C3');
  assert.match(html, /id="gate-name">Receiver \$&amp; &lt;3<\/span>/);
});

test('a link without a name still opens', () => {
  const { html } = render('/f');
  assert.match(html, /<title>A hand-drawn heart for you<\/title>/);
  assert.match(html, /id="gate-name">for you<\/span>/);
});
