'use strict';

/* ══════════════════════════════════════════════════════════
   DESIGN CONSTANTS
══════════════════════════════════════════════════════════ */
const PALETTE = {
  ivory:       '#FAF7F2',
  champagne:   '#C9A84C',
  champagneL:  '#E8D5A3',
  blush:       '#E8C4B8',
  rose:        '#D4A0A0',
  dustyRose:   '#C4878A',
  sage:        '#B5C4A0',
  ink:         '#2C2420',
  inkSoft:     '#5C4E48',
};

/* Wedding datetime in PKT (UTC+5) */
const WEDDING_DATE = new Date('2027-01-11T16:00:00+05:00');

/* ══════════════════════════════════════════════════════════
   UTILITY
══════════════════════════════════════════════════════════ */
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const randInt = (lo, hi) => Math.floor(rand(lo, hi + 1));
const TAU = Math.PI * 2;

function setupCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    const { offsetWidth: w, offsetHeight: h } = canvas;
    canvas.width  = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });
  return canvas.getContext('2d');
}

/* ══════════════════════════════════════════════════════════
   FLORAL BLOOM — drawing primitives
══════════════════════════════════════════════════════════ */
class FloralBlossom {
  constructor(x, y, maxR, petalCount, colorA, colorB, startDelay = 0) {
    this.x = x;
    this.y = y;
    this.maxR = maxR;
    this.petalCount = petalCount;
    this.colorA = colorA;
    this.colorB = colorB;
    this.progress = 0;        // 0 → 1
    this.openSpeed = rand(0.004, 0.009);
    this.rotOffset = rand(0, TAU);
    this.sway = rand(0, TAU);
    this.swayAmt = rand(0.3, 1.2);
    this.delay = startDelay;
    this.alive = true;
    this.alpha = 0;
    this.stemLength = maxR * rand(1.4, 2.2);
    this.stemAngle = -Math.PI / 2 + rand(-0.4, 0.4);
    this.leaves = Array.from({ length: 2 }, (_, i) => ({
      side: i === 0 ? 1 : -1,
      t: rand(0.3, 0.7),
      angle: rand(0.4, 0.9),
      size: rand(maxR * 0.5, maxR * 0.9),
    }));
    this.dotCount = randInt(5, 10);
    this.dots = Array.from({ length: this.dotCount }, () => ({
      angle: rand(0, TAU),
      dist: rand(0.6, 1.1) * maxR,
      r: rand(1.5, 4),
      color: Math.random() > 0.5 ? PALETTE.blush : PALETTE.champagneL,
    }));
  }

  update(dt) {
    if (this.delay > 0) { this.delay -= dt; return; }
    if (this.progress < 1) {
      this.progress = Math.min(1, this.progress + this.openSpeed);
      this.alpha = Math.min(1, this.alpha + 0.03);
    }
    this.sway += 0.012;
  }

  _ease(t) { return t < 0.5 ? 2*t*t : -1+(4-2*t)*t; }

  draw(ctx) {
    if (this.alpha <= 0) return;
    const e = this._ease(this.progress);
    const r = this.maxR * e;
    if (r < 0.5) return;

    ctx.save();
    ctx.globalAlpha = this.alpha;

    // stem
    const stemX = this.x + Math.cos(this.stemAngle) * this.stemLength;
    const stemY = this.y + Math.sin(this.stemAngle) * this.stemLength;
    ctx.beginPath();
    ctx.moveTo(stemX, stemY);
    ctx.quadraticCurveTo(
      this.x + Math.cos(this.stemAngle + 0.3) * this.stemLength * 0.5 + Math.sin(this.sway) * 8,
      this.y + Math.sin(this.stemAngle + 0.3) * this.stemLength * 0.5,
      this.x, this.y
    );
    ctx.strokeStyle = PALETTE.sage;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // leaves along stem
    this.leaves.forEach(leaf => {
      const lx = lerp(stemX, this.x, leaf.t);
      const ly = lerp(stemY, this.y, leaf.t);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(this.stemAngle + leaf.side * leaf.angle + Math.sin(this.sway * 0.7) * 0.08);
      const ls = leaf.size * e;
      ctx.beginPath();
      ctx.ellipse(ls * 0.5, 0, ls, ls * 0.35, 0, 0, TAU);
      ctx.fillStyle = PALETTE.sage;
      ctx.globalAlpha = this.alpha * 0.75;
      ctx.fill();
      ctx.restore();
    });

    ctx.globalAlpha = this.alpha;

    // petals
    for (let i = 0; i < this.petalCount; i++) {
      const angle = this.rotOffset + (TAU / this.petalCount) * i + Math.sin(this.sway * 0.5) * 0.06;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(angle);

      // petal shape: elongated ellipse off-center
      const petalL = r * 1.05;
      const petalW = r * 0.44;
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.42, petalW, petalL * 0.6, 0, 0, TAU);

      // gradient per petal
      const grad = ctx.createRadialGradient(0, -r * 0.6, 0, 0, -r * 0.4, petalL);
      grad.addColorStop(0, this.colorA);
      grad.addColorStop(1, this.colorB);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }

    // centre
    const centreGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 0.28);
    centreGrad.addColorStop(0, PALETTE.champagneL);
    centreGrad.addColorStop(1, PALETTE.champagne);
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 0.28, 0, TAU);
    ctx.fillStyle = centreGrad;
    ctx.fill();

    // pollen dots
    this.dots.forEach(d => {
      const dx = this.x + Math.cos(d.angle + this.sway * 0.3) * d.dist * e * 0.28;
      const dy = this.y + Math.sin(d.angle + this.sway * 0.3) * d.dist * e * 0.28;
      ctx.beginPath();
      ctx.arc(dx, dy, d.r * e, 0, TAU);
      ctx.fillStyle = d.color;
      ctx.globalAlpha = this.alpha * 0.65;
      ctx.fill();
    });

    ctx.restore();
  }
}

class FallingPetal {
  constructor(cw, ch) { this.reset(cw, ch, true); }

  reset(cw, ch, initial = false) {
    this.x = rand(0, cw);
    this.y = initial ? rand(-200, ch * 0.3) : rand(-80, -20);
    this.r = rand(5, 13);
    this.vx = rand(-0.6, 0.6);
    this.vy = rand(0.6, 1.8);
    this.rot = rand(0, TAU);
    this.rotV = rand(-0.04, 0.04);
    this.sway = rand(0, TAU);
    this.swayAmt = rand(0.3, 1.1);
    this.swaySpeed = rand(0.015, 0.04);
    this.alpha = rand(0.4, 0.85);
    this.color = [PALETTE.blush, PALETTE.rose, PALETTE.champagneL, '#F5D5C8'][randInt(0, 3)];
    this.ch = ch;
    this.cw = cw;
  }

  update() {
    this.sway += this.swaySpeed;
    this.x += this.vx + Math.sin(this.sway) * this.swayAmt;
    this.y += this.vy;
    this.rot += this.rotV;
    if (this.y > this.ch + 40) this.reset(this.cw, this.ch);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.globalAlpha = this.alpha;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.r, this.r * 0.55, 0, 0, TAU);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }
}

/* ══════════════════════════════════════════════════════════
   PRELOADER SCENE
══════════════════════════════════════════════════════════ */
(function initPreloader() {
  const canvas = document.getElementById('floral-canvas');
  if (!canvas) return;
  const ctx = setupCanvas(canvas);

  const W = () => canvas.offsetWidth;
  const H = () => canvas.offsetHeight;

  // Corner blossoms
  const makeBlossoms = () => {
    const w = W(), h = H();
    const configs = [
      // top-left corner cluster
      { x: w * 0.03, y: h * 0.08, r: 55, p: 6, cA: PALETTE.blush,   cB: PALETTE.dustyRose, d: 0 },
      { x: w * 0.10, y: h * 0.04, r: 38, p: 5, cA: PALETTE.rose,    cB: PALETTE.blush,     d: 200 },
      { x: w * 0.17, y: h * 0.12, r: 28, p: 7, cA: PALETTE.champagneL, cB: PALETTE.champagne, d: 400 },
      // top-right corner cluster
      { x: w * 0.97, y: h * 0.07, r: 50, p: 6, cA: PALETTE.rose,    cB: PALETTE.dustyRose, d: 100 },
      { x: w * 0.90, y: h * 0.03, r: 36, p: 5, cA: PALETTE.blush,   cB: PALETTE.rose,      d: 300 },
      { x: w * 0.84, y: h * 0.14, r: 30, p: 7, cA: PALETTE.champagneL, cB: PALETTE.blush,  d: 500 },
      // bottom-left
      { x: w * 0.04, y: h * 0.92, r: 48, p: 6, cA: PALETTE.blush,   cB: PALETTE.rose,      d: 150 },
      { x: w * 0.12, y: h * 0.97, r: 32, p: 5, cA: PALETTE.rose,    cB: PALETTE.dustyRose, d: 350 },
      // bottom-right
      { x: w * 0.96, y: h * 0.91, r: 46, p: 6, cA: PALETTE.rose,    cB: PALETTE.blush,     d: 250 },
      { x: w * 0.88, y: h * 0.97, r: 34, p: 5, cA: PALETTE.blush,   cB: PALETTE.champagneL, d: 450 },
      // mid-screen accents
      { x: w * 0.5,  y: h * 0.01, r: 22, p: 5, cA: PALETTE.champagneL, cB: PALETTE.blush,  d: 600 },
      { x: w * 0.5,  y: h * 0.99, r: 20, p: 5, cA: PALETTE.rose,    cB: PALETTE.dustyRose, d: 700 },
    ];
    return configs.map(c => new FloralBlossom(c.x, c.y, c.r, c.p, c.cA, c.cB, c.d));
  };

  let blossoms = makeBlossoms();

  // Petals for preloader
  const makePetals = () => {
    const w = W(), h = H();
    return Array.from({ length: 18 }, () => new FallingPetal(w, h));
  };
  let petals = makePetals();

  window.addEventListener('resize', () => {
    blossoms = makeBlossoms();
    petals = makePetals();
  }, { passive: true });

  let last = 0;
  let rafId;

  function loop(ts) {
    if (!document.getElementById('preloader').classList.contains('fade-out')) {
      rafId = requestAnimationFrame(loop);
    }
    const dt = Math.min(ts - last, 50);
    last = ts;

    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);

    // soft vignette
    const vg = ctx.createRadialGradient(w/2, h/2, h*0.2, w/2, h/2, h*0.85);
    vg.addColorStop(0, 'rgba(250,247,242,0)');
    vg.addColorStop(1, 'rgba(243,238,230,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    blossoms.forEach(b => { b.update(dt); b.draw(ctx); });
    petals.forEach(p => { p.update(); p.draw(ctx); });
  }

  rafId = requestAnimationFrame(ts => { last = ts; loop(ts); });
})();

/* ══════════════════════════════════════════════════════════
   INVITATION OPEN
══════════════════════════════════════════════════════════ */
document.getElementById('open-btn').addEventListener('click', () => {
  const preloader  = document.getElementById('preloader');
  const invitation = document.getElementById('invitation');

  preloader.classList.add('fade-out');

  setTimeout(() => {
    preloader.setAttribute('aria-hidden', 'true');
    preloader.style.display = 'none';

    invitation.removeAttribute('aria-hidden');
    invitation.classList.add('visible');

    initHeroCanvas();
    initCountdownCanvas();
    initClosingCanvas();
    initFloatingPetals();
    initScrollReveal();
    startCountdown();
  }, 950);
});

/* ══════════════════════════════════════════════════════════
   HERO CANVAS — gentle ambient petals + corner blooms
══════════════════════════════════════════════════════════ */
function initHeroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = setupCanvas(canvas);
  const W = () => canvas.offsetWidth;
  const H = () => canvas.offsetHeight;

  const makeScene = () => {
    const w = W(), h = H();
    const blossoms = [
      new FloralBlossom(w * 0.0,  h * 0.0,  60, 7, PALETTE.blush, PALETTE.dustyRose, 0),
      new FloralBlossom(w * 1.0,  h * 0.0,  55, 6, PALETTE.rose,  PALETTE.blush,     100),
      new FloralBlossom(w * 0.0,  h * 1.0,  50, 7, PALETTE.champagneL, PALETTE.blush, 200),
      new FloralBlossom(w * 1.0,  h * 1.0,  55, 6, PALETTE.blush, PALETTE.rose,       300),
      new FloralBlossom(w * 0.08, h * 0.5,  28, 5, PALETTE.rose,  PALETTE.dustyRose,  500),
      new FloralBlossom(w * 0.92, h * 0.5,  28, 5, PALETTE.blush, PALETTE.champagneL, 600),
    ];
    const petals = Array.from({ length: 12 }, () => new FallingPetal(w, h));
    return { blossoms, petals };
  };

  let scene = makeScene();
  window.addEventListener('resize', () => { scene = makeScene(); }, { passive: true });

  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(ts - last, 50);
    last = ts;
    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);
    scene.blossoms.forEach(b => { b.update(dt); b.draw(ctx); });
    scene.petals.forEach(p => { p.update(); p.draw(ctx); });
  }
  requestAnimationFrame(ts => { last = ts; loop(ts); });
}

/* ══════════════════════════════════════════════════════════
   COUNTDOWN CANVAS — slow drifting particles on dark bg
══════════════════════════════════════════════════════════ */
function initCountdownCanvas() {
  const canvas = document.getElementById('countdown-canvas');
  if (!canvas) return;
  const ctx = setupCanvas(canvas);
  const W = () => canvas.offsetWidth;
  const H = () => canvas.offsetHeight;

  class Star {
    constructor(cw, ch) {
      this.x = rand(0, cw);
      this.y = rand(0, ch);
      this.r = rand(0.5, 2.5);
      this.alpha = rand(0.1, 0.6);
      this.vx = rand(-0.08, 0.08);
      this.vy = rand(-0.06, 0.04);
      this.pulse = rand(0, TAU);
      this.pulseSpeed = rand(0.01, 0.03);
      this.cw = cw;
      this.ch = ch;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.pulse += this.pulseSpeed;
      if (this.x < 0) this.x = this.cw;
      if (this.x > this.cw) this.x = 0;
      if (this.y < 0) this.y = this.ch;
      if (this.y > this.ch) this.y = 0;
    }
    draw(ctx) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, TAU);
      ctx.fillStyle = PALETTE.champagneL;
      ctx.globalAlpha = this.alpha * (0.6 + 0.4 * Math.sin(this.pulse));
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  const makeStars = () => {
    const w = W(), h = H();
    return Array.from({ length: 80 }, () => new Star(w, h));
  };
  let stars = makeStars();
  window.addEventListener('resize', () => { stars = makeStars(); }, { passive: true });

  // A few gold blossoms
  const makeBlossoms = () => {
    const w = W(), h = H();
    return [
      new FloralBlossom(w * 0.05, h * 0.1,  40, 6, '#E8D5A3', '#C9A84C', 0),
      new FloralBlossom(w * 0.95, h * 0.9,  36, 6, '#C9A84C', '#E8D5A3', 200),
      new FloralBlossom(w * 0.95, h * 0.1,  30, 5, '#E8D5A3', '#C9A84C', 400),
      new FloralBlossom(w * 0.05, h * 0.9,  30, 5, '#C9A84C', '#E8D5A3', 600),
    ];
  };
  let blossoms = makeBlossoms();
  window.addEventListener('resize', () => { blossoms = makeBlossoms(); }, { passive: true });

  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(ts - last, 50);
    last = ts;
    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);
    stars.forEach(s => { s.update(); s.draw(ctx); });
    blossoms.forEach(b => { b.update(dt); b.draw(ctx); });
  }
  requestAnimationFrame(ts => { last = ts; loop(ts); });
}

/* ══════════════════════════════════════════════════════════
   CLOSING CANVAS — large ambient blossom cluster
══════════════════════════════════════════════════════════ */
function initClosingCanvas() {
  const canvas = document.getElementById('closing-canvas');
  if (!canvas) return;
  const ctx = setupCanvas(canvas);
  const W = () => canvas.offsetWidth;
  const H = () => canvas.offsetHeight;

  const makeScene = () => {
    const w = W(), h = H();
    return {
      blossoms: [
        new FloralBlossom(w*0.1,  h*0.1,  70, 8, PALETTE.blush, PALETTE.dustyRose, 0),
        new FloralBlossom(w*0.9,  h*0.1,  65, 7, PALETTE.rose,  PALETTE.blush,     200),
        new FloralBlossom(w*0.1,  h*0.9,  60, 7, PALETTE.champagneL, PALETTE.blush, 400),
        new FloralBlossom(w*0.9,  h*0.9,  65, 8, PALETTE.blush, PALETTE.rose,       600),
        new FloralBlossom(w*0.5,  h*0.05, 35, 6, PALETTE.rose,  PALETTE.dustyRose,  300),
        new FloralBlossom(w*0.5,  h*0.95, 35, 6, PALETTE.blush, PALETTE.champagneL, 500),
        new FloralBlossom(w*0.0,  h*0.5,  28, 5, PALETTE.champagneL, PALETTE.rose,  700),
        new FloralBlossom(w*1.0,  h*0.5,  28, 5, PALETTE.rose, PALETTE.champagneL,  800),
      ],
      petals: Array.from({ length: 20 }, () => new FallingPetal(w, h)),
    };
  };

  let scene = makeScene();
  window.addEventListener('resize', () => { scene = makeScene(); }, { passive: true });

  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    const dt = Math.min(ts - last, 50);
    last = ts;
    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);
    scene.blossoms.forEach(b => { b.update(dt); b.draw(ctx); });
    scene.petals.forEach(p => { p.update(); p.draw(ctx); });
  }
  requestAnimationFrame(ts => { last = ts; loop(ts); });
}

/* ══════════════════════════════════════════════════════════
   DOM FLOATING PETALS (CSS-animated, layered on top)
══════════════════════════════════════════════════════════ */
function initFloatingPetals() {
  const field = document.getElementById('petal-field');
  if (!field) return;
  const colors = [PALETTE.blush, PALETTE.rose, PALETTE.champagneL, '#F5D5C8', '#EAD8D8'];
  const count = window.matchMedia('(max-width: 640px)').matches ? 10 : 18;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'petal';
    const size = rand(8, 18);
    const duration = rand(8, 18);
    const delay = rand(0, 12);
    const left = rand(0, 100);
    const drift = `${rand(-120, 120)}px`;
    const spin = `${rand(180, 540)}deg`;
    const color = colors[randInt(0, colors.length - 1)];

    Object.assign(el.style, {
      left: `${left}%`,
      width: `${size}px`,
      height: `${size * 0.6}px`,
      background: color,
      animationDuration: `${duration}s`,
      animationDelay: `${delay}s`,
      '--drift': drift,
      '--spin': spin,
    });

    field.appendChild(el);
  }
}

/* ══════════════════════════════════════════════════════════
   SCROLL REVEAL (IntersectionObserver)
══════════════════════════════════════════════════════════ */
function initScrollReveal() {
  const selectors = '.reveal-word, .reveal-fade, .reveal-up';
  const els = document.querySelectorAll(selectors);

  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('in'));
    return;
  }

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => obs.observe(el));
}

/* ══════════════════════════════════════════════════════════
   COUNTDOWN — PKT (UTC+5)
══════════════════════════════════════════════════════════ */
function startCountdown() {
  const daysEl  = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl  = document.getElementById('cd-mins');
  const secsEl  = document.getElementById('cd-secs');
  if (!daysEl) return;

  function pad(n) { return String(n).padStart(2, '0'); }

  function tick() {
    const now  = Date.now();
    let diff   = WEDDING_DATE.getTime() - now;

    if (diff <= 0) {
      daysEl.textContent = hoursEl.textContent = minsEl.textContent = secsEl.textContent = '00';
      return;
    }

    const d = Math.floor(diff / 86400000); diff %= 86400000;
    const h = Math.floor(diff / 3600000);  diff %= 3600000;
    const m = Math.floor(diff / 60000);    diff %= 60000;
    const s = Math.floor(diff / 1000);

    // Tick animation on seconds
    secsEl.classList.remove('tick');
    void secsEl.offsetWidth; // reflow
    secsEl.classList.add('tick');
    setTimeout(() => secsEl.classList.remove('tick'), 200);

    daysEl.textContent  = pad(d);
    hoursEl.textContent = pad(h);
    minsEl.textContent  = pad(m);
    secsEl.textContent  = pad(s);
  }

  tick();
  setInterval(tick, 1000);
}

/* ══════════════════════════════════════════════════════════
   RSVP FORM
══════════════════════════════════════════════════════════ */
(function initRSVP() {
  const form    = document.getElementById('rsvp-form');
  const modal   = document.getElementById('rsvp-modal');
  const mTitle  = document.getElementById('modal-title');
  const mBody   = document.getElementById('modal-body');
  const mClose  = document.getElementById('modal-close');

  if (!form || !modal) return;

  function openModal(title, body) {
    mTitle.textContent = title;
    mBody.textContent  = body;
    modal.removeAttribute('hidden');
    mClose.focus();
  }

  function closeModal() {
    modal.setAttribute('hidden', '');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name       = document.getElementById('guest-name').value.trim();
    const count      = document.getElementById('guest-count').value;
    const attending  = form.querySelector('input[name="attending"]:checked');

    // Validation
    if (!name) {
      document.getElementById('guest-name').focus();
      return;
    }
    if (!count) {
      document.getElementById('guest-count').focus();
      return;
    }
    if (!attending) {
      form.querySelector('.choice-pill').focus();
      return;
    }

    if (attending.value === 'yes') {
      const guestWord = count === '1' ? 'guest' : 'guests';
      openModal(
        'We\'re Delighted!',
        `Thank you, ${name}! We joyfully await your presence — ${count} ${guestWord} — at Event Gardens on 11th January 2027. See you there, inshAllah.`
      );
    } else {
      openModal(
        'We Understand',
        `Dear ${name}, we are sorry you cannot join us on this special day. Your warmest wishes will be felt. Thank you for letting us know.`
      );
    }

    form.reset();
  });

  mClose.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hasAttribute('hidden')) closeModal();
  });
})();

/* ══════════════════════════════════════════════════════════
   NAV — smooth active state on scroll
══════════════════════════════════════════════════════════ */
(function initNav() {
  const links    = document.querySelectorAll('.nav a');
  const sections = Array.from(links).map(l => document.querySelector(l.getAttribute('href')));

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(l => l.removeAttribute('aria-current'));
        const link = document.querySelector(`.nav a[href="#${entry.target.id}"]`);
        if (link) link.setAttribute('aria-current', 'page');
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });

  sections.filter(Boolean).forEach(s => obs.observe(s));
})();
