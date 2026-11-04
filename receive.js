(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const gift = Eq.readGift(new URLSearchParams(location.search));
  const points = gift.heart ? Eq.decodeHeart(gift.heart) : null;
  gift.handDrawn = !!points;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  $('gate-name').textContent = gift.to || 'for you';
  $('sender').textContent = gift.from ? `${gift.from} ${points ? 'drew' : 'made'} this for you.` : `Someone ${points ? 'drew' : 'made'} this for you.`;
  $('note').textContent = gift.note || 'Every point on this curve was heading to you.';
  $('signature').textContent = gift.from ? 'With love, ' + gift.from : 'Made just for you.';
  $('eqtext').textContent = Eq.equationText(Eq.fourier(points || Eq.classicHeart()));
  document.title = gift.to ? 'A hand-drawn heart for ' + gift.to : 'A hand-drawn heart for you';

  let captionTimer;
  const caption = $('caption');
  const scene = makeScene($('scene'), {
    labels: { from: 'someone', to: 'you' },
    onCaption(text) {
      clearTimeout(captionTimer);
      if (reducedMotion.matches) { caption.textContent = text; return; }
      caption.classList.add('out');
      captionTimer = setTimeout(() => { caption.textContent = text; caption.classList.remove('out'); }, 300);
    },
    onDone() { $('message').hidden = false; }
  });
  scene.set(gift, points);
  scene.still(0);

  const bgm = $('bgm');
  const sound = $('sound');
  let started = false, resumeOnReturn = false;
  bgm.volume = 0.85;
  function soundState(blocked = false) {
    sound.textContent = blocked ? 'Turn sound on' : bgm.muted ? 'Sound off' : 'Sound on';
    sound.setAttribute('aria-label', blocked || bgm.muted ? 'Turn sound on' : 'Mute sound');
    sound.setAttribute('aria-pressed', String(!blocked && !bgm.muted));
  }
  function startMusic(restart) {
    if (restart) { try { bgm.currentTime = 0; } catch {} }
    const playing = bgm.play();
    if (playing && playing.then) playing.then(() => soundState()).catch(() => soundState(true));
  }
  function replay() {
    $('message').hidden = true;
    startMusic(true);
    scene.play();
  }
  $('reveal').addEventListener('click', () => {
    if (started) return;
    started = true;
    $('reveal').classList.add('leaving');
    setTimeout(() => { $('reveal').hidden = true; }, 750);
    $('experience').hidden = false; $('replay').hidden = false; sound.hidden = false;
    replay();
    $('replay').focus({ preventScroll: true });
  });
  $('replay').addEventListener('click', replay);
  sound.addEventListener('click', () => {
    if (bgm.paused) { bgm.muted = false; startMusic(false); }
    else { bgm.muted = !bgm.muted; soundState(); }
  });
  bgm.addEventListener('ended', () => { if (!document.hidden) replay(); });
  bgm.addEventListener('error', () => soundState(true));
  function onHide() { if (!bgm.paused) { resumeOnReturn = true; bgm.pause(); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onHide();
    else if (resumeOnReturn) { resumeOnReturn = false; if (!bgm.muted) startMusic(false); }
  });
  window.addEventListener('pagehide', onHide);
})();
