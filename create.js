(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  // a hand-drawn heart, already turned into its link code, for the preview before they draw their own
  const SAMPLE = 'aeoIRuMUljaYq2IxidgvmP9FPxz-k_LPjTw85w9snPOwVLVmnfmZI2qDwfd3nNruYaFOJHdO1y1EhLFxQz4E2ALgCYEeClhY8kLNCUQhWKYj3BR8Z';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let heartCode = '', textbook = false, current = '', plain = false, timer, captionTimer, drewOnce = false;

  const scene = makeScene($('scene'), {
    loop: true,
    labels: { from: 'Sender', to: 'Receiver' },
    onCaption(text) {
      const cap = $('cap');
      clearTimeout(captionTimer);
      cap.classList.add('out');
      captionTimer = setTimeout(() => { cap.textContent = text; cap.classList.remove('out'); }, reducedMotion.matches ? 0 : 250);
    }
  });
  const gift = () => ({
    to: Eq.clean($('to').value, 40), from: Eq.clean($('from').value, 40), parallel: Eq.clean($('parallel').value, 24),
    date: Eq.readDate($('date').value), note: Eq.clean($('note').value, 140), handDrawn: !textbook
  });
  scene.set(gift(), Eq.decodeHeart(SAMPLE));
  scene.play();

  function toast(text) { $('status').textContent = text; $('status').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('status').classList.remove('on'), 3000); }
  function setStatus(text, warn) { $('padstatus').textContent = text; $('padstatus').classList.toggle('warn', !!warn); }
  function staleResult() { $('result').hidden = true; current = ''; }

  ['to', 'from', 'parallel', 'date', 'note'].forEach(id => $(id).addEventListener('input', () => {
    const max = { to: 40, from: 40, parallel: 24, note: 140 }[id];
    if (max && Array.from($(id).value).length > max) $(id).value = Array.from($(id).value).slice(0, max).join('');
    $('count').textContent = Array.from($('note').value).length + ' / 140';
    if (gift().to) { $('error-to').hidden = true; $('to').removeAttribute('aria-invalid'); }
    scene.set(gift());
    staleResult();
  }));

  const pad = makePad($('pad'), (points, size) => {
    const problem = Eq.checkStroke(points, size);
    if (problem) {
      heartCode = ''; textbook = false;
      $('eqtext').hidden = true;
      setStatus({ small: 'Draw it a little bigger.', flat: 'That looks like a line. Try a heart shape.', short: 'Keep going: draw the whole heart in one stroke.' }[problem], true);
      return;
    }
    heartCode = Eq.encodeHeart(points);
    textbook = false;
    const pts = Eq.decodeHeart(heartCode);
    const terms = Eq.fourier(pts);
    // show the equation's version of their drawing, in the same place they drew it
    const rs = Eq.resample(points);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    rs.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const s = Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const curve = [];
    for (let i = 0; i < 240; i++) { const p = Eq.evaluate(terms, i / 240); curve.push({ x: cx + p.x * s, y: cy + p.y * s }); }
    pad.showEquation(curve);
    setStatus(`Your heart is now an equation: ${terms.length} circles.`);
    $('eqtext').textContent = Eq.equationText(terms);
    $('eqtext').hidden = false;
    $('error-heart').hidden = true;
    scene.set(gift(), pts);
    staleResult();
    if (!drewOnce) { drewOnce = true; if (window.va) window.va('pageview', { route: '/drew', path: '/drew' }); }
  });

  $('clear').addEventListener('click', () => {
    pad.clear(); heartCode = ''; textbook = false;
    setStatus(''); $('eqtext').hidden = true;
    scene.set(gift(), Eq.decodeHeart(SAMPLE));
    staleResult();
  });
  $('textbook').addEventListener('click', () => {
    pad.clear(); heartCode = ''; textbook = true;
    const pts = Eq.classicHeart();
    setStatus('Using the textbook heart. You can still draw your own.');
    $('eqtext').textContent = Eq.equationText(Eq.fourier(pts));
    $('eqtext').hidden = false; $('error-heart').hidden = true;
    scene.set(gift(), pts);
    staleResult();
  });

  $('create').addEventListener('submit', event => {
    event.preventDefault();
    const data = gift();
    if (!data.to) { $('error-to').hidden = false; $('to').setAttribute('aria-invalid', 'true'); $('to').focus(); return; }
    if (!heartCode && !textbook) {
      $('error-heart').hidden = false;
      $('pad').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
      return;
    }
    current = Eq.linkFor(location.origin, Object.assign({}, data, { heart: heartCode }));
    $('link').value = current; $('open').href = current;
    $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent('I drew something for you, ' + data.to + '. ' + current);
    $('share').hidden = !navigator.share; $('qrbox').hidden = true; $('makeqr').hidden = false; $('result').hidden = false;
    $('ready').focus({ preventScroll: true });
    $('result').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
    try { history.replaceState(null, '', '/made'); } catch {}
    if (window.va) window.va('pageview', { route: '/made', path: '/made' });
  });

  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(current); toast('Link copied. Send it their way.'); }
    catch { $('link').focus(); $('link').select(); toast('Press Copy to copy your link.'); }
  });
  $('share').addEventListener('click', async () => {
    try { await navigator.share({ title: 'A hand-drawn heart for ' + gift().to, url: current }); }
    catch (error) { if (error.name !== 'AbortError') toast('Try Copy link or WhatsApp instead.'); }
  });
  function drawQR() { (plain ? window.drawPlainQR : window.drawHeartQR)($('qr'), current); $('qrstyle').textContent = plain ? 'Use a heart QR' : 'Use a plain QR'; }
  $('makeqr').addEventListener('click', () => { if (!current || !window.drawHeartQR) return; plain = false; drawQR(); $('qrbox').hidden = false; $('makeqr').hidden = true; });
  $('qrstyle').addEventListener('click', () => { plain = !plain; drawQR(); });
  $('saveqr').addEventListener('click', () => {
    $('qr').toBlob(blob => {
      if (!blob) { toast('Could not save. Please try again.'); return; }
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'an-equation-for-you.png';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    }, 'image/png');
  });
})();
