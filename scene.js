// The gift itself: two parallel lines, one changes slope, they meet, and from that point
// a chain of circles (the Fourier series of the sender's drawing) redraws their heart.
'use strict';
window.makeScene = function (canvas, options = {}) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const VW = 600, VH = 640;                              // virtual drawing space
  const X0 = 44, X1 = 556, YS = 474, YR = 552;           // the two lines
  const T = { lines: 0.2, turn: 5.6, turned: 8.2, heart: 9.4, drawn: 15.4, end: 16.6 };
  const SAMPLES = 420;
  const RED = '#ff304a', INK = '#efe7da', MUTED = 'rgba(239,231,218,.62)', GRID = 'rgba(120,28,44,.28)';
  const SERIF = '"Cormorant Garamond", Georgia, serif', MONO = 'ui-monospace, Menlo, Consolas, monospace';
  const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const lerp = (a, b, f) => a + (b - a) * f;

  let gift = { from: '', to: '', parallel: '', date: '' };
  let heart = null;           // { terms, s0, tip, scale, P, box }
  let time = 0, last = 0, frame = 0, playing = false, captionIndex = -1;
  const loop = !!options.loop;
  const labels = options.labels || { from: 'someone', to: 'you' };

  function captions() {
    const date = Eq.formatDate(gift.date);
    return [
      [0.3, gift.parallel ? `Parallel for ${gift.parallel}.` : 'Two lines, side by side.'],
      [3.0, 'Parallel lines never meet…'],
      [5.0, 'unless one of them changes.'],
      [8.3, date ? `Until ${date}.` : 'Until one day, they did.'],
      [9.8, gift.handDrawn === false ? 'A heart, written as an equation.' : gift.from ? `${gift.from}'s heart, drawn by hand.` : 'A heart, drawn by hand.'],
      [12.6, gift.handDrawn === false ? 'Drawn by math, just for you.' : 'Redrawn by math, just for you.'],
      [15.6, gift.to ? `For ${gift.to}.` : 'For you.']
    ];
  }

  function setHeart(points) {
    const pts = points && points.length ? points : Eq.classicHeart();
    const terms = Eq.fourier(pts);
    const tipI = Eq.tipIndex(pts);
    const s0 = tipI / pts.length;
    const tip = Eq.evaluate(terms, s0);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 200; i++) {
      const p = Eq.evaluate(terms, i / 200);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    const scale = Math.min(330 / Math.max(tip.y - y0, 0.2), 470 / Math.max(x1 - x0, 0.2));
    // the crossing point sits under the heart's tip, with the heart centred on the page
    const Px = Math.max(150, Math.min(VW - 70, VW / 2 + (tip.x - (x0 + x1) / 2) * scale));
    const map = p => ({ x: Px + (p.x - tip.x) * scale, y: YS + (p.y - tip.y) * scale });
    const centre = map({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 - (y1 - y0) * 0.06 });
    heart = { terms, s0, scale, P: { x: Px, y: YS }, map, centre, width: (x1 - x0) * scale };
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    }
    const k = Math.min(w / VW, h / VH);
    ctx.setTransform(ratio * k, 0, 0, ratio * k, ratio * (w - VW * k) / 2, ratio * (h - VH * k) / 2);
    return { w, h, ratio };
  }

  function text(str, x, y, font, color, align = 'left') {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }
  function fitText(str, max, sizePx, style) {
    let s = sizePx;
    ctx.font = `${style} ${s}px ${SERIF}`;
    while (s > 14 && ctx.measureText(str).width > max) { s -= 2; ctx.font = `${style} ${s}px ${SERIF}`; }
    return `${style} ${s}px ${SERIF}`;
  }

  function paint() {
    if (!heart) setHeart(null);
    const { w, h, ratio } = size();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w * ratio, h * ratio); ctx.restore();
    const t = time;
    const P = heart.P;

    // faint graph paper
    const gridA = ease(t / 1.2) * (1 - ease((t - 14) / 1.8));
    if (gridA > 0) {
      ctx.strokeStyle = GRID; ctx.globalAlpha = gridA; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 20; x <= VW - 20; x += 40) { ctx.moveTo(x, 40); ctx.lineTo(x, VH - 40); }
      for (let y = 40; y <= VH - 40; y += 40) { ctx.moveTo(20, y); ctx.lineTo(VW - 20, y); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }

    // the two lines
    const lineA = 1 - ease((t - 13) / 2);
    const drawS = ease((t - T.lines) / 1.6), drawR = ease((t - T.lines - 0.4) / 1.6);
    const turn = ease((t - T.turn) / (T.turned - T.turn));
    const theta = Math.atan2(YR - YS, P.x - X0) * turn;
    const lenR = (X1 - X0) * drawR;
    const end = { x: X0 + lenR * Math.cos(theta), y: YR - lenR * Math.sin(theta) };
    if (lineA > 0) {
      ctx.globalAlpha = lineA; ctx.lineCap = 'round'; ctx.lineWidth = 3.2;
      ctx.shadowColor = 'rgba(255,48,74,.55)'; ctx.shadowBlur = 10;
      if (drawS > 0) { ctx.strokeStyle = '#ff98a6'; ctx.beginPath(); ctx.moveTo(X0, YS); ctx.lineTo(lerp(X0, X1, drawS), YS); ctx.stroke(); }
      if (drawR > 0) { ctx.strokeStyle = RED; ctx.beginPath(); ctx.moveTo(X0, YR); ctx.lineTo(end.x, end.y); ctx.stroke(); }
      ctx.shadowBlur = 0;
      const labelA = lineA * ease((t - 0.6) / 0.8) * (1 - ease((t - 9.2) / 0.8));
      if (labelA > 0) {
        ctx.globalAlpha = labelA;
        text(gift.from || labels.from, X0, YS - 14, fitText(gift.from || labels.from, 300, 26, 'italic 500'), '#ff98a6');
        text(gift.to || labels.to, X0, YR + 32, fitText(gift.to || labels.to, 300, 26, 'italic 500'), '#ff6b7f');
      }
      const slopeA = lineA * ease((t - 5.2) / 0.5) * (1 - ease((t - 9.0) / 0.6));
      if (slopeA > 0) {
        ctx.globalAlpha = slopeA;
        text(`m = ${Math.tan(theta).toFixed(2)}`, VW - X0, YR + 32, `15px ${MONO}`, MUTED, 'right');
      }
      ctx.globalAlpha = 1;
    }

    // where they meet
    if (turn >= 0.999) {
      const pop = ease((t - T.turned) / 0.35);
      const fadeDot = 1 - ease((t - T.drawn - 0.4) / 0.8);
      ctx.globalAlpha = fadeDot;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x, P.y, 6.5 * pop, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      const date = Eq.formatDate(gift.date);
      const dateA = ease((t - T.turned - 0.1) / 0.5);
      if (date && dateA > 0) {
        ctx.globalAlpha = dateA;
        const right = P.x < VW / 2 + 60;
        text(`(${date})`, P.x + (right ? 16 : -16), P.y + 30, `16px ${MONO}`, INK, right ? 'left' : 'right');
        ctx.globalAlpha = 1;
      }
    }

    // the heart, redrawn by circles from the meeting point
    const hp = Math.max(0, Math.min(1, (t - T.heart) / (T.drawn - T.heart)));
    if (hp > 0) {
      const prog = hp < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * hp) : 1;
      const steps = Math.max(2, Math.round(SAMPLES * prog));
      const glowUp = ease((t - T.drawn) / 0.5) * (1 - ease((t - T.drawn - 0.6) / 0.9));
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = RED; ctx.lineWidth = 4.2 + 2.5 * glowUp;
      ctx.shadowColor = 'rgba(255,48,74,.8)'; ctx.shadowBlur = 14 + 16 * glowUp;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const p = heart.map(Eq.evaluate(heart.terms, heart.s0 + (prog * i) / steps));
        if (!i) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;

      const circlesA = (1 - ease((t - T.drawn) / 0.6)) * ease((t - T.heart) / 0.4);
      if (circlesA > 0) {
        const s = heart.s0 + prog;
        let x = 0, y = 0;
        const tip0 = heart.map({ x: 0, y: 0 });
        let px = tip0.x, py = tip0.y;
        ctx.lineWidth = 1;
        for (const term of heart.terms) {
          const a = 2 * Math.PI * term.k * s;
          x += term.re * Math.cos(a) - term.im * Math.sin(a);
          y += term.re * Math.sin(a) + term.im * Math.cos(a);
          const q = heart.map({ x, y });
          const r = term.r * heart.scale;
          if (r > 1.2 && term.k !== 0) {
            ctx.strokeStyle = `rgba(239,231,218,${0.16 * circlesA})`;
            ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
          }
          if (r > 0.4) {
            ctx.strokeStyle = `rgba(239,231,218,${0.5 * circlesA})`;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
          px = q.x; py = q.y;
        }
        ctx.fillStyle = `rgba(255,255,255,${circlesA})`;
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // their name inside the finished heart
    const nameA = ease((t - T.drawn - 0.2) / 0.8);
    if (nameA > 0) {
      ctx.globalAlpha = nameA;
      const name = gift.to || labels.to;
      text(name, heart.centre.x, heart.centre.y + 12, fitText(name, heart.width * 0.62, 50, 'italic 500'), INK, 'center');
      ctx.globalAlpha = 1;
    }
  }

  function emitCaptions(force) {
    const list = captions();
    let index = -1;
    list.forEach(([at], i) => { if (time >= at) index = i; });
    if (index !== captionIndex || force) {
      captionIndex = index;
      if (options.onCaption) options.onCaption(index >= 0 ? list[index][1] : '', index);
    }
  }

  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;   // a hidden tab pauses instead of jumping ahead
    last = now;
    time += dt;
    if (time >= T.end) {
      if (loop) { if (time >= T.end + 2.6) { time = 0; captionIndex = -1; } }
      else { time = T.end; playing = false; paint(); emitCaptions(); if (options.onDone) options.onDone(); return; }
    }
    paint(); emitCaptions();
    frame = requestAnimationFrame(tick);
  }

  const api = {
    set(data, points) {
      gift = Object.assign({ from: '', to: '', parallel: '', date: '' }, data);
      if (points !== undefined) setHeart(points);
      paint(); emitCaptions(true);
    },
    play() {
      cancelAnimationFrame(frame); last = 0; captionIndex = -1;
      if (reduced.matches) { api.still(1); if (!loop && options.onDone) options.onDone(); return; }
      time = 0; playing = true; paint(); emitCaptions(true);
      frame = requestAnimationFrame(tick);
    },
    still(amount = 0) {
      cancelAnimationFrame(frame); playing = false; last = 0;
      time = amount >= 1 ? T.end : amount * T.end;
      captionIndex = -1; paint(); emitCaptions(true);
    },
    get playing() { return playing; },
    get time() { return time; },
    duration: T.end
  };
  new ResizeObserver(() => paint()).observe(canvas);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => paint());
  return api;
};
