// The drawing pad: one stroke, drawn with a finger or a mouse, on faint graph paper.
'use strict';
window.makePad = function (canvas, onStroke) {
  const ctx = canvas.getContext('2d');
  let points = [], drawing = false, overlay = null, id = null;

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { w, h };
  }
  function paint() {
    const { w, h } = size();
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,28,44,.32)'; ctx.lineWidth = 1; ctx.beginPath();
    const step = Math.max(18, Math.round(w / 12));
    for (let x = step / 2; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = step / 2; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    if (overlay && overlay.length > 1) {          // the equation's version, in red, under the ink
      ctx.strokeStyle = '#ff304a'; ctx.lineWidth = 3; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255,48,74,.7)'; ctx.shadowBlur = 10;
      ctx.beginPath(); overlay.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h))); ctx.closePath(); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (points.length > 1) {
      ctx.strokeStyle = overlay ? 'rgba(239,231,218,.35)' : '#efe7da'; ctx.lineWidth = 3.5; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h))); ctx.stroke();
    } else if (!overlay) {
      ctx.fillStyle = 'rgba(239,231,218,.45)'; ctx.textAlign = 'center'; ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('draw your heart here', w / 2, h / 2 + 7);
    }
  }
  // points are kept as fractions of the pad, so a resize or rotation does not distort them
  function at(event) {
    const r = canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) / r.width, y: (event.clientY - r.top) / r.height };
  }
  function add(event) {
    const list = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
    (list.length ? list : [event]).forEach(e => {
      const p = at(e), q = points[points.length - 1];
      if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 0.002) points.push(p);
    });
  }
  canvas.addEventListener('pointerdown', event => {
    if (drawing || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    drawing = true; id = event.pointerId; points = [at(event)]; overlay = null;
    try { canvas.setPointerCapture(id); } catch {}
    paint();
  });
  canvas.addEventListener('pointermove', event => {
    if (!drawing || event.pointerId !== id) return;
    event.preventDefault(); add(event); paint();
  });
  function finish(event) {
    if (!drawing || event.pointerId !== id) return;
    drawing = false; id = null;
    const r = canvas.getBoundingClientRect();
    const px = points.map(p => ({ x: p.x * r.width, y: p.y * r.height }));
    onStroke(px, Math.min(r.width, r.height));
  }
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  new ResizeObserver(paint).observe(canvas);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
  return {
    clear() { points = []; overlay = null; paint(); },
    // show the equation's reconstruction (in pad pixels) beneath the drawing
    showEquation(curve) { const r = canvas.getBoundingClientRect(); overlay = curve.map(p => ({ x: p.x / r.width, y: p.y / r.height })); paint(); },
    hasInk: () => points.length > 1
  };
};
