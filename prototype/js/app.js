// Choufer showroom prototype. Spec: ../DESIGN.md
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';
import { CARS, WHATSAPP_NUMBER } from './cars.js';
import { makePlateTexture } from './plate.js';

const $ = (s) => document.querySelector(s);
const DEG = Math.PI / 180;
const N = CARS.length;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);

// ---------- Small motion helpers ----------
// Critically damped spring (Apple damping 1.0); response in seconds.
class Spring {
  constructor(x, response) { this.x = x; this.t = x; this.v = 0; this.w = (2 * Math.PI) / response; }
  set response(r) { this.w = (2 * Math.PI) / r; }
  step(dt) {
    const x0 = this.x - this.t, v0 = this.v, w = this.w, e = Math.exp(-w * dt), k = v0 + w * x0;
    this.x = this.t + (x0 + k * dt) * e;
    this.v = (v0 - k * w * dt) * e;
    if (Math.abs(this.x - this.t) < 1e-4 && Math.abs(this.v) < 1e-3) { this.x = this.t; this.v = 0; }
  }
  get idle() { return this.x === this.t && this.v === 0; }
  snap(x) { this.x = this.t = x; this.v = 0; }
}
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const easeInOut = (t) => { // cubic-bezier(.77,0,.175,1) approximated by a quint in-out
  return t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrapDist = (d) => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
const mod = (i) => ((i % N) + N) % N;

class Tween { // value 0..1 over time toward a target
  constructor(v = 0) { this.v = v; this.from = v; this.to = v; this.t0 = 0; this.dur = 1; this.delay = 0; this.ease = easeOut; }
  go(to, dur, ease = easeOut, delay = 0) {
    this.from = this.v; this.to = to; this.t0 = performance.now(); this.dur = Math.max(1, dur); this.ease = ease; this.delay = delay;
  }
  update(now) {
    if (this.v === this.to) return false;
    const p = clamp((now - this.t0 - this.delay) / this.dur, 0, 1);
    this.v = lerp(this.from, this.to, this.ease(p));
    if (p >= 1) this.v = this.to;
    return true;
  }
}

// ---------- DOM ----------
const frameEl = $('#frame'), stageEl = $('#stage'), canvas = $('#gl');
const statusEl = $('#status'), statusLabel = $('#status-label'), statusPct = $('#status-pct'), statusBar = $('#status-bar');
const statusSlow = $('#status-slow'), retryBtn = $('#retry'), ghostEl = $('#ghost'), hintEl = $('#hint');
const live = $('#live'), barEl = $('#bar'), dotsEl = $('#dots'), dotInd = dotsEl.querySelector('.dot-ind');
const modeEl = $('.mode'), themeEl = $('.theme'), themeIconBtn = $('#theme-icon');

// UI entrance once fonts are in (cap 800 ms)
document.body.classList.add('enter');
Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]).then(() => {
  document.body.classList.replace('enter', 'entered');
});

// ---------- State ----------
const S = {
  theme: document.documentElement.dataset.theme === 'night' ? 'night' : 'day',
  lights: false, lightsTouched: false, lightsAuto: false,
  index: 0, lastCompany: 0,
  hintShown: false,
};
const pos = new Spring(0, 0.55);
const themeT = new Tween(S.theme === 'night' ? 1 : 0);
const lightE = new Tween(0), lightP = new Tween(0); // emissive, pools
const exposureT = new Tween(0.6);

// ---------- Dots ----------
CARS.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'dot' + (c.mine ? ' mine' : '');
  b.setAttribute('aria-label', c.name);
  b.addEventListener('click', () => goTo(i));
  dotsEl.appendChild(b);
});
const dots = [...dotsEl.querySelectorAll('.dot')];

// ---------- Bar content ----------
function statHTML(s) {
  return `<div class="stat"><dt>${s.label}</dt><dd><b>${s.value}</b>${s.unit ? `<small>${s.unit}</small>` : ''}</dd></div>`;
}
function creditHTML(c) {
  if (!c.credit) return 'Your car, shown as a clay model.';
  const k = c.credit;
  return `3D: <a href="${k.url}" target="_blank" rel="noopener">“${k.title}”</a> by ${k.author} · <a href="${k.licenseUrl}" target="_blank" rel="noopener">${k.license}</a>`;
}
function waLink(c) {
  const msg = c.mine
    ? "Hi Choufer! I'd like to book a driver for my own car. Where from, where to and when: "
    : `Hi Choufer! I'd like to book a ride with the ${c.name}. Where from, where to and when: `;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}
function fillBar(i) {
  const c = CARS[i];
  $('#car-name').textContent = c.name;
  $('#car-sub').textContent = c.sub;
  $('#stats').innerHTML = c.stats.map(statHTML).join('');
  $('#price').innerHTML = c.price;
  $('#credits').innerHTML = creditHTML(c);
  $('#cta').href = waLink(c);
  barEl.setAttribute('aria-label', `${i + 1} of ${N}: ${c.name}`);
}
let swapToken = 0;
function swapBar(i, dir) {
  const els = [...barEl.querySelectorAll('.swap')];
  const token = ++swapToken;
  els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  if (reduceMotion.matches) {
    fillBar(i);
    els.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease' }));
    return;
  }
  const ease = 'cubic-bezier(0.23, 1, 0.32, 1)';
  els.map((el) => el.animate(
    [{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: `translateX(${-dir * 8}px)`, filter: 'blur(2px)' }],
    { duration: 120, easing: ease, fill: 'forwards' }));
  // new text starts before the old has fully gone, so the card never sits empty
  setTimeout(() => {
    if (token !== swapToken) return;
    fillBar(i);
    els.forEach((el, k) => {
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [{ opacity: 0, transform: `translateX(${dir * 8}px)`, filter: 'blur(2px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 240, delay: k * 40, easing: ease, fill: 'backwards' });
    });
  }, 80);
}
function setIndex(i, dir) {
  if (i === S.index) return;
  S.index = i;
  if (!CARS[i].mine) S.lastCompany = i;
  swapBar(i, dir || 1);
  dots.forEach((d, k) => d.toggleAttribute('aria-current', k === i));
  dots.forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
  dotInd.style.transform = `translateX(calc(${i} * var(--dot-w, 28px)))`;
  const mine = !!CARS[i].mine;
  modeEl.dataset.state = mine ? 'mine' : 'company';
  modeEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mode === 'mine') === mine)));
  placeModeThumb();
  ensureLoaded(i);
  updateStatusForIndex();
}
fillBar(0);
dots[0].setAttribute('aria-current', 'true');
modeEl.dataset.state = 'company';

function placeModeThumb() {
  const b = modeEl.querySelector('[aria-pressed="true"]');
  modeEl.style.setProperty('--thumb-w', b.offsetWidth + 'px');
  modeEl.style.setProperty('--thumb-x', (b.offsetLeft - 4) + 'px');
}
document.fonts.ready.then(placeModeThumb);

let announceTimer;
function announce() {
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { live.textContent = `${CARS[S.index].name}, ${S.index + 1} of ${N}`; }, 350);
}

// ---------- Navigation ----------
function step(delta) {
  pos.t = Math.round(pos.t) + delta;
  if (reduceMotion.matches) pos.snap(pos.t);
  kick(); announce();
}
function goTo(i) {
  const base = Math.round(pos.t);
  pos.t = base + wrapDist(i - base);
  if (reduceMotion.matches) pos.snap(pos.t);
  kick(); announce();
}
document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => step(+b.dataset.step)));
modeEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const mineIdx = CARS.findIndex((c) => c.mine);
  goTo(b.dataset.mode === 'mine' ? mineIdx : S.lastCompany);
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const d = e.key === 'ArrowLeft' ? -1 : 1;
    if (e.shiftKey && document.activeElement === stageEl) { turnBy(d * 15 * DEG); }
    else step(d);
    e.preventDefault();
  } else if (document.activeElement === stageEl && (e.key === 'Enter' || e.key === ' ' || e.key === 'l' || e.key === 'L')) { toggleLights(); e.preventDefault(); }
  else if (e.key === 'Home') { goTo(0); e.preventDefault(); }
  else if (e.key === 'End') { goTo(N - 1); e.preventDefault(); }
});

// Trackpad / shift-wheel horizontal scrub: 1:1, then snap (max one car per gesture)
let wheel = null;
frameEl.addEventListener('wheel', (e) => {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault(); // also stops swipe-back navigation over the stage
  const w = stageEl.clientWidth * 0.9;
  const now = performance.now();
  if (!wheel) wheel = { start: Math.round(pos.x), hist: [] };
  let raw = pos.x + e.deltaX / w;
  // rubber-band past one slot from where the gesture began
  const lo = wheel.start - 1, hi = wheel.start + 1;
  if (raw > hi) raw = hi + rubber(raw - hi); else if (raw < lo) raw = lo - rubber(lo - raw);
  pos.x = pos.t = raw; pos.v = 0;
  wheel.hist.push([now, raw]); if (wheel.hist.length > 6) wheel.hist.shift();
  clearTimeout(wheel.timer);
  wheel.timer = setTimeout(endWheel, 120);
  kick();
}, { passive: false });
function rubber(over) { const d = 1; return (over * d * 0.55) / (d + 0.55 * Math.abs(over)); }
function endWheel() {
  const h = wheel.hist; let v = 0;
  if (h.length > 1) { const [t0, x0] = h[0], [t1, x1] = h[h.length - 1]; v = (x1 - x0) / Math.max(16, t1 - t0) * 1000; }
  const proj = (v / 1000) * 0.99 / (1 - 0.99); // Apple's projection, snappy rate
  const target = clamp(Math.round(pos.x + proj), wheel.start - 1, wheel.start + 1);
  pos.t = target; pos.v = v;
  if (reduceMotion.matches) pos.snap(target);
  wheel = null; kick(); announce();
}

// Card swipe (touch and mouse): scrub one slot per card width
let swipe = null, suppressClick = false;
barEl.addEventListener('pointerdown', (e) => {
  if (swipe || e.button !== 0) return;
  swipe = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: pos.x, base: Math.round(pos.t), locked: null, hist: [[performance.now(), e.clientX]] };
});
barEl.addEventListener('pointermove', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x0, dy = e.clientY - swipe.y0;
  if (!swipe.locked) {
    if (Math.hypot(dx, dy) < 10) return;
    swipe.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (swipe.locked === 'x') barEl.setPointerCapture(e.pointerId);
  }
  if (swipe.locked !== 'x') return;
  let raw = swipe.p0 - dx / barEl.clientWidth;
  const lo = swipe.base - 1, hi = swipe.base + 1;
  if (raw > hi) raw = hi + rubber(raw - hi); else if (raw < lo) raw = lo - rubber(lo - raw);
  pos.x = pos.t = raw; pos.v = 0;
  swipe.hist.push([performance.now(), e.clientX]); if (swipe.hist.length > 6) swipe.hist.shift();
  kick();
});
function endSwipe(e) {
  if (!swipe || e.pointerId !== swipe.id) return;
  const s = swipe; swipe = null;
  if (s.locked !== 'x') return;
  suppressClick = true; setTimeout(() => (suppressClick = false), 0);
  const [t0, x0] = s.hist[0], [t1, x1] = s.hist[s.hist.length - 1];
  const vpx = (x1 - x0) / Math.max(16, t1 - t0); // px/ms
  const dx = x1 - s.x0;
  let target = s.base;
  if (Math.abs(dx) > barEl.clientWidth * 0.3 || Math.abs(vpx) > 0.11) target = s.base - Math.sign(dx || -vpx);
  pos.t = target; pos.v = -vpx * 1000 / barEl.clientWidth;
  if (reduceMotion.matches) pos.snap(target);
  kick(); announce();
}
barEl.addEventListener('pointerup', endSwipe);
barEl.addEventListener('pointercancel', endSwipe);
barEl.addEventListener('click', (e) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);

// ---------- Lights ----------
function setLights(on, { auto = false } = {}) {
  S.lights = on; S.lightsAuto = on && auto;
  const rm = reduceMotion.matches;
  if (on) { lightE.go(1, rm ? 120 : 140); lightP.go(1, rm ? 120 : 420, easeOut, rm ? 0 : 60); }
  else { lightE.go(0, rm ? 120 : 200); lightP.go(0, rm ? 120 : 200); }
  kick();
}
// Mihai, 2026-12-04: no Lights button; clicking or tapping the car (or Enter / Space / L on the stage) toggles them
function toggleLights() {
  S.lightsTouched = true; setLights(!S.lights); hideHint();
  live.textContent = S.lights ? 'Headlights on' : 'Headlights off';
}

// ---------- Day / Night ----------
function setTheme(t) {
  if (t === S.theme) return;
  S.theme = t;
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('choufer-theme', t); } catch (e) {}
  document.querySelector('meta[name="theme-color"]').content = t === 'night' ? '#090d0a' : '#e6ebe7';
  themeEl.dataset.state = t;
  themeEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === t)));
  themeIconBtn.setAttribute('aria-pressed', String(t === 'night'));
  const rm = reduceMotion.matches;
  themeT.go(t === 'night' ? 1 : 0, rm ? 300 : 900, rm ? (x) => x : easeInOut);
  if (t === 'night' && !S.lightsTouched && !S.lights) setTimeout(() => S.theme === 'night' && setLights(true, { auto: true }), rm ? 0 : 400);
  if (t === 'day' && S.lightsAuto) setLights(false);
  kick();
}
themeEl.dataset.state = S.theme;
themeEl.querySelectorAll('button').forEach((b) => {
  b.setAttribute('aria-pressed', String(b.dataset.themeSet === S.theme));
  b.addEventListener('click', () => setTheme(b.dataset.themeSet));
});
themeIconBtn.setAttribute('aria-pressed', String(S.theme === 'night'));
themeIconBtn.addEventListener('click', () => setTheme(S.theme === 'night' ? 'day' : 'night'));
if (S.theme === 'night' && !S.lightsTouched) { S.lights = true; S.lightsAuto = true; lightE.v = lightE.to = 1; lightP.v = lightP.to = 1; }

// ---------- Renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  showError("Your browser can't show the 3D cars here. You can still book a ride below.", false);
  throw err;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.6;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); showError("Your browser can't show the 3D cars here. You can still book a ride below.", false); });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 1200);
const EYE = 1.35;

// Reference car size for the camera (Lexus NX); other cars keep their true relative size.
const REF = { L: 4.66, W: 1.86, H: 1.66 };
const REST_YAW = { desk: -35 * DEG, phone: -28 * DEG };
let restYaw = REST_YAW.desk, slotW = 14, layout = 'desk';

// ---------- Sky: one sphere mixing the HDR photo with a night gradient ----------
const SKY_YAW = 2.2; // radians; turns the photo so the clouds frame the car
const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    tSky: { value: null }, uMix: { value: themeT.v }, uIntensity: { value: 1 }, uYaw: { value: SKY_YAW },
    cTop: { value: new THREE.Color('#081822') }, cMid: { value: new THREE.Color('#132a34') }, cHor: { value: new THREE.Color('#65452a') },
    cGround: { value: new THREE.Color('#0d171b') }, cHaze: { value: new THREE.Color('#d9e1e8') },
  },
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main() {
      vDir = (modelMatrix * vec4(position, 0.0)).xyz;
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_Position = p.xyww;
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tSky; uniform float uMix, uIntensity, uYaw;
    uniform vec3 cTop, cMid, cHor, cGround, cHaze;
    varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      float c = cos(uYaw), s = sin(uYaw);
      vec3 r = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
      vec2 uv = vec2(atan(r.z, r.x) * 0.15915494 + 0.5, asin(clamp(r.y, -1.0, 1.0)) * 0.31830989 + 0.5);
      float h = d.y;
      vec3 day = texture2D(tSky, uv).rgb * uIntensity;
      // below the horizon: a plain haze, not the photo's mirror ground (the floor disc's edge sits on it)
      day = mix(day, cHaze, 1.0 - smoothstep(-0.006, 0.02, h));
      float l = dot(day, vec3(0.2126, 0.7152, 0.0722));
      day = max(mix(vec3(l), day, 1.2), 0.0); // the photo reads washed out: a touch more colour
      day *= mix(vec3(1.0), vec3(0.78, 0.87, 1.02), smoothstep(0.03, 0.32, h)); // deeper blue overhead, bright haze at the horizon
      vec3 night = mix(cMid, cTop, smoothstep(0.03, 0.3, h));
      night = mix(night, cGround, 1.0 - smoothstep(-0.02, 0.0, h));
      night = mix(night, cHor, 0.85 * exp(-abs(h) / 0.03)); // soft warm glow on the horizon: town lights at dusk, no hard edges
      gl_FragColor = vec4(mix(day, night, uMix), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.BackSide, depthWrite: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 64, 32), skyMat);
sky.frustumCulled = false; sky.renderOrder = -10;
scene.add(sky);
scene.environmentRotation.y = -SKY_YAW;

// ---------- Floor: mirror under a tinted, radially faded veil ----------
const FLOOR_R = 24; // edge reads as a soft curve under the horizon, as in the reference
let reflector;
const floorVeilMat = new THREE.MeshBasicMaterial({ color: 0x0e100e, transparent: true, depthWrite: false, alphaMap: radialAlpha() });
function radialAlpha() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), grd = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  // white = opaque veil; grazing angles (far floor) mirror more, like a real polished floor
  grd.addColorStop(0.0, '#d8d8d8'); grd.addColorStop(0.2, '#c4c4c4'); grd.addColorStop(0.7, '#9a9a9a'); grd.addColorStop(1, '#7a7a7a');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); return t;
}
// Day: pale polished stone with a faint reflection, cooling toward the edge so it meets the horizon haze cleanly
function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), grd = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  stops.forEach(([k, col]) => grd.addColorStop(k, col));
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  return new THREE.CanvasTexture(c);
}
const stoneTex = radialTex([[0, '#ebe7e0'], [0.25, '#e6e2db'], [0.75, '#dcdcda'], [1, '#d4d9dd']]);
stoneTex.colorSpace = THREE.SRGBColorSpace;
const dayVeilMat = new THREE.MeshBasicMaterial({ map: stoneTex, alphaMap: radialTex([[0, '#e8e8e8'], [0.3, '#e0e0e0'], [1, '#cccccc']]), transparent: true, depthWrite: false });
const dayVeil = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_R, 128), dayVeilMat);
dayVeil.rotation.x = -Math.PI / 2; dayVeil.position.y = 0.0015; dayVeil.renderOrder = 1;
scene.add(dayVeil);
const floorVeil = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_R, 128), floorVeilMat);
floorVeil.rotation.x = -Math.PI / 2; floorVeil.position.y = 0.002; floorVeil.renderOrder = 1.5;
scene.add(floorVeil);
const ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.035, 160), new THREE.MeshBasicMaterial({ color: 0x3a403c, transparent: true, opacity: 0.55, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004; ring.renderOrder = 2;
scene.add(ring);

// ---------- Lights ----------
const nightSpot = new THREE.SpotLight(0xfff6ec, 0, 30, 0.55, 0.8, 1.2);
nightSpot.position.set(1.5, 9, 4); nightSpot.target.position.set(0, 0.4, 0);
scene.add(nightSpot, nightSpot.target);
const rim = new THREE.DirectionalLight(0x9fc4ff, 0);
rim.position.set(-4, 3, -6);
scene.add(rim);
const sun = new THREE.DirectionalLight(0xfff4e6, 2.2); // Day key light: front-left and high, so the white paint has form
sun.position.set(-6, 10, 7);
scene.add(sun);
// Two headlight spots, shared, re-parented to the current car (constant light count = no shader recompiles)
const headSpots = [0, 1].map(() => {
  const s = new THREE.SpotLight(0xf4f7ff, 0, 16, 0.42, 0.55, 1.4);
  s.target = new THREE.Object3D();
  return s;
});
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.18, 'rgba(235,242,255,0.55)'); grd.addColorStop(0.5, 'rgba(200,220,255,0.12)'); grd.addColorStop(1, 'rgba(200,220,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

const poolTex = (() => { // soft elongated pool, brightest near the lamp end
  const c = document.createElement('canvas'); c.width = c.height = 128; // a circle; the plane's aspect makes it an ellipse
  const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,0.85)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.32)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

// ---------- Cars ----------
const loader = new GLTFLoader();
const slots = CARS.map((c, i) => ({ i, c, state: 'idle', pivot: null, enter: new Spring(0, 0.9), yaw: new Spring(0, 0.4), inertia: 0, mats: { head: [], tail: [] }, glows: [], pools: [], lamps: [], progress: 0 }));
let current = null; // slot shown at rest

function prepareModel(slot, gltf) {
  const { c } = slot;
  const model = gltf.scene;
  if (c.hide) model.traverse((o) => { if (c.hide.includes(o.name)) o.visible = false; });
  const visBox = () => { // bounds of visible meshes only (Tesla ships a 7.8 m shadow plane)
    model.updateMatrixWorld(true);
    const b = new THREE.Box3();
    model.traverseVisible((o) => { if (o.isMesh) b.expandByObject(o); });
    return b;
  };
  const box = visBox();
  const size = box.getSize(new THREE.Vector3());
  const s = c.length / size.z;
  model.scale.multiplyScalar(s);
  box.copy(visBox());
  const ctr = box.getCenter(new THREE.Vector3());
  model.position.x -= ctr.x; model.position.z -= ctr.z; model.position.y -= box.min.y;
  const dims = visBox().getSize(new THREE.Vector3());
  slot.dims = dims;

  const paint = new THREE.Color(c.paintColor || '#ecebe8');
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.visible) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (m.userData.done) return; m.userData.done = true;
      if (m.transmission > 0) { // transmission costs a full extra pass
        m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 0.32); m.depthWrite = false;
        m.color.multiplyScalar(0.35); m.roughness = Math.min(m.roughness, 0.08);
      }
      if (m.transparent && /glass|glas/i.test(m.name) && !/light|red|orange|led|met/i.test(m.name)) { // tinted windows, not a see-through cabin
        m.opacity = Math.max(m.opacity, 0.62); m.color.multiplyScalar(0.22); m.depthWrite = false;
      }
      if (c.paint.includes(m.name)) {
        m.color.copy(paint); m.map = null;
        if ('clearcoat' in m) { m.clearcoat = Math.max(m.clearcoat, 0.8); m.clearcoatRoughness = 0.06; }
        m.roughness = Math.min(m.roughness, 0.32); m.metalness = Math.min(m.metalness, 0.25);
        m.needsUpdate = true;
      }
      if (c.tail?.includes(m.name)) slot.mats.tail.push({ m, base: m.emissiveIntensity || 1 });
    });
    // Headlights: drive emissive on named materials (or on cloned materials of named meshes)
    const headMat = mats.find((m) => c.head.materials?.includes(m.name));
    if (headMat && !slot.mats.head.some((h) => h.m === headMat)) {
      if (headMat.emissive.getHex() === 0) { headMat.emissive.set(0xeef3ff); headMat.emissiveMap = headMat.map || null; }
      slot.mats.head.push({ m: headMat, base: Math.max(headMat.emissiveIntensity || 1, c.head.strength || 1) });
    }
    if (c.head.meshes?.includes(o.name)) {
      const m = o.material.clone(); m.emissive = new THREE.Color(0xeef3ff); m.emissiveMap = null;
      o.material = m; slot.mats.head.push({ m, base: c.head.strength || 3 });
    }
    if (headMat || c.head.meshes?.includes(o.name)) slot.lamps.push(o);
  });
  slot.mats.head.forEach((h) => (h.m.emissiveIntensity = 0));
  slot.mats.tail.forEach((h) => (h.m.emissiveIntensity = 0));

  const pivot = new THREE.Group();
  pivot.add(model);
  slot.pivot = pivot; slot.model = model;

  // Lamp positions: bounds of the headlight meshes, split left/right
  const lb = new THREE.Box3();
  slot.lamps.forEach((o) => lb.expandByObject(o));
  if (lb.isEmpty()) lb.set(new THREE.Vector3(-dims.x * 0.38, dims.y * 0.42, dims.z * 0.46), new THREE.Vector3(dims.x * 0.38, dims.y * 0.5, dims.z * 0.5));
  const ly = (lb.min.y + lb.max.y) / 2, lz = lb.max.z, lx = Math.max(Math.abs(lb.min.x), Math.abs(lb.max.x)) * 0.8;
  slot.lampPos = [new THREE.Vector3(-lx, ly, lz), new THREE.Vector3(lx, ly, lz)];
  slot.glows = slot.lampPos.map((p) => {
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false }));
    g.position.set(p.x * 0.85, p.y, p.z + 0.03); g.scale.setScalar(0.3);
    pivot.add(g); return g;
  });
  slot.pools = makePools(pivot, slot.lampPos);

  if (c.plate) addPlates(slot);
  bakeShadow(slot);
}

// Light pools on the floor ahead of each lamp (the veil is unlit, so the spots alone can't show them)
function makePools(pivot, lampPos) {
  return lampPos.map((p) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xfff6e8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    m.position.set(p.x * 1.1, 0.012, p.z + 1.45); m.rotation.y = -Math.sign(p.x) * 0.12; m.renderOrder = 4;
    pivot.add(m); return m;
  });
}

function makeClay(slot, from) {
  const pivot = new THREE.Group();
  const model = from.model.clone(true);
  const clay = new THREE.MeshStandardMaterial({ color: new THREE.Color('#cbd3cd'), roughness: 0.7, metalness: 0 });
  model.traverse((o) => { if (o.isMesh) { o.material = clay; if (o.userData.plate) o.visible = false; } });
  pivot.add(model);
  slot.pivot = pivot; slot.model = model; slot.dims = from.dims.clone();
  slot.lampPos = from.lampPos.map((p) => p.clone());
  slot.mats = { head: [], tail: [] }; slot.glows = []; slot.pools = makePools(pivot, slot.lampPos);
  slot.shadow = from.shadow.clone(); slot.shadow.material = from.shadow.material.clone();
  pivot.add(slot.shadow);
}

// Moldovan plates (Mihai, 2026-12-04): on the model's own plate mount when it has one (Tesla),
// else on the frontmost surface across the plate footprint, so it sits proud of grille slats.
function addPlates(slot) {
  const { c, model, dims } = slot;
  model.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const solids = [];
  model.traverse((o) => { if (o.isMesh && o.visible && !o.material.transparent) solids.push(o); });
  const geo = new THREE.PlaneGeometry(0.52, 0.112);
  const mat = new THREE.MeshStandardMaterial({ map: makePlateTexture(c.plate, renderer.capabilities.getMaxAnisotropy()), roughness: 0.42, metalness: 0, envMapIntensity: 0.7 });
  [['front', 1], ['rear', -1]].forEach(([k, dir]) => {
    const cfg = c.plates[k]; if (!cfg) return;
    const back = new THREE.Vector3(0, 0, -dir), n = new THREE.Vector3(0, 0, dir);
    let p;
    const src = cfg.from && model.getObjectByName(cfg.from);
    if (src) { // raycasting ignores visibility, so the hidden original plate still gives position and tilt
      const ctr = new THREE.Box3().setFromObject(src).getCenter(new THREE.Vector3());
      ray.set(new THREE.Vector3(ctr.x, ctr.y, dir * (dims.z / 2 + 1)), back);
      const hit = ray.intersectObject(src, false)[0];
      p = hit ? hit.point.clone() : ctr;
      if (hit) { n.copy(hit.face.normal).transformDirection(src.matrixWorld); if (n.z * dir < 0) n.negate(); }
    } else {
      let z = -Infinity;
      for (let x = -0.26; x <= 0.261; x += 0.065) for (let dy = -0.056; dy <= 0.057; dy += 0.014) {
        ray.set(new THREE.Vector3(x, cfg.y + dy, dir * (dims.z / 2 + 1)), back);
        const h = ray.intersectObjects(solids, false)[0];
        if (h) z = Math.max(z, h.point.z * dir);
      }
      p = new THREE.Vector3(0, cfg.y, (Number.isFinite(z) ? z : dims.z / 2) * dir);
    }
    p.addScaledVector(n, 0.008 + (cfg.out || 0));
    const plate = new THREE.Mesh(geo, mat);
    plate.position.copy(p);
    plate.lookAt(p.clone().add(n));
    plate.userData.plate = true;
    plate.name = 'plate-' + k;
    // move into model space (model is scaled and offset)
    model.worldToLocal(plate.position);
    const q = new THREE.Quaternion(); model.getWorldQuaternion(q);
    plate.quaternion.premultiply(q.invert());
    plate.scale.divide(model.scale);
    model.add(plate);
  });
}

// Contact shadow, baked once per car from below (three's contact-shadow example), parented to the car
function bakeShadow(slot) {
  const { pivot, dims } = slot;
  const PW = dims.x + 1.0, PL = dims.z + 1.0, RES = 512;
  const rt = new THREE.WebGLRenderTarget(RES, RES), rtB = new THREE.WebGLRenderTarget(RES, RES);
  rt.texture.generateMipmaps = false; rtB.texture.generateMipmaps = false;
  const group = new THREE.Group();
  const cam = new THREE.OrthographicCamera(-PW / 2, PW / 2, PL / 2, -PL / 2, 0, 0.9);
  cam.rotation.x = Math.PI / 2; group.add(cam);
  const planeGeo = new THREE.PlaneGeometry(PW, PL).rotateX(Math.PI / 2);
  const blurPlane = new THREE.Mesh(planeGeo); blurPlane.visible = false; group.add(blurPlane);
  const depthMat = new THREE.MeshDepthMaterial();
  depthMat.userData.darkness = { value: 1.6 };
  depthMat.onBeforeCompile = (sh) => {
    sh.uniforms.darkness = depthMat.userData.darkness;
    sh.fragmentShader = `uniform float darkness;\n${sh.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );')}`;
  };
  depthMat.depthTest = false; depthMat.depthWrite = false;
  const tmp = new THREE.Scene(); tmp.add(pivot); tmp.add(group); tmp.overrideMaterial = depthMat;
  const glows = [...slot.glows, ...slot.pools]; glows.forEach((g) => (g.visible = false));
  const prevClear = renderer.getClearAlpha(), prevTM = renderer.toneMapping;
  renderer.setClearAlpha(0); renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(tmp, cam);
  tmp.overrideMaterial = null;
  const hMat = new THREE.ShaderMaterial(HorizontalBlurShader), vMat = new THREE.ShaderMaterial(VerticalBlurShader);
  hMat.depthTest = vMat.depthTest = false;
  const blur = (amount) => {
    blurPlane.visible = true;
    blurPlane.material = hMat; hMat.uniforms.tDiffuse.value = rt.texture; hMat.uniforms.h.value = amount / 256;
    renderer.setRenderTarget(rtB); renderer.render(blurPlane, cam);
    blurPlane.material = vMat; vMat.uniforms.tDiffuse.value = rtB.texture; vMat.uniforms.v.value = amount / 256;
    renderer.setRenderTarget(rt); renderer.render(blurPlane, cam);
    blurPlane.visible = false;
  };
  blur(2.2); blur(0.9);
  renderer.setRenderTarget(null); renderer.setClearAlpha(prevClear); renderer.toneMapping = prevTM;
  glows.forEach((g) => (g.visible = true));
  tmp.remove(pivot);
  const shadow = new THREE.Mesh(planeGeo.clone(), new THREE.MeshBasicMaterial({ map: rt.texture, transparent: true, depthWrite: false, opacity: 0.95 }));
  shadow.scale.y = -1; shadow.position.y = 0.006; shadow.renderOrder = 3;
  pivot.add(shadow);
  slot.shadow = shadow;
  rtB.dispose(); hMat.dispose(); vMat.dispose(); depthMat.dispose();
}

function ensureLoaded(i) {
  const slot = slots[i];
  if (slot.state !== 'idle' && slot.state !== 'error') return;
  if (slot.c.clayOf != null) {
    const src = slots[CARS.findIndex((c) => c.id === slot.c.clayOf)];
    if (src.state === 'ready') { makeClay(slot, src); finishLoad(slot); }
    else { slot.state = 'waiting'; ensureLoaded(src.i); }
    return;
  }
  slot.state = 'loading'; slot.progress = 0; slot.t0 = performance.now();
  updateStatusForIndex();
  loader.load(slot.c.file, async (gltf) => {
    slot.state = 'parsing'; updateStatusForIndex();
    await new Promise((r) => setTimeout(r, 30));
    try {
      prepareModel(slot, gltf);
      slot.pivot.visible = false; scene.add(slot.pivot);
      await renderer.compileAsync(scene, camera);
      slot.model.traverse((o) => { if (o.isMesh) [o.material].flat().forEach((m) => ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'clearcoatNormalMap'].forEach((k) => m[k] && renderer.initTexture(m[k]))); });
      finishLoad(slot);
      slots.forEach((s) => { if (s.state === 'waiting' && s.c.clayOf === slot.c.id) ensureLoaded(s.i); });
    } catch (err) { console.error(err); slot.state = 'error'; updateStatusForIndex(); }
  }, (xhr) => {
    slot.progress = xhr.total ? xhr.loaded / xhr.total : -1;
    if (slot.i === S.index) updateStatusForIndex();
  }, (err) => { console.error(err); slot.state = 'error'; updateStatusForIndex(); });
}

function finishLoad(slot) {
  if (!slot.pivot.parent) scene.add(slot.pivot);
  slot.pivot.visible = true;
  slot.state = 'ready';
  // Drive in from the next slot if this car is the one being looked at; otherwise just be in place
  const atRest = Math.abs(wrapDist(slot.i - pos.x)) < 0.5;
  if (atRest && !reduceMotion.matches) { slot.enter.snap(1); slot.enter.t = 0; }
  else slot.enter.snap(0);
  if (slot.i === 0 && !firstArrival) {
    firstArrival = true;
    exposureT.v = reduceMotion.matches ? 1 : 0.6; exposureT.go(1, reduceMotion.matches ? 1 : 900);
    setTimeout(queueRest, 1500);
  }
  updateStatusForIndex();
  kick();
}
let firstArrival = false;
function queueRest() { // lazy-load the other cars one after another while idle
  const next = slots.find((s) => s.state === 'idle' && s.c.file);
  if (!next) { slots.forEach((s) => s.state === 'idle' && ensureLoaded(s.i)); return; }
  const go = () => { ensureLoaded(next.i); const wait = () => (next.state === 'ready' || next.state === 'error') ? setTimeout(queueRest, 300) : setTimeout(wait, 400); wait(); };
  (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(go, { timeout: 2000 });
}

// ---------- Status (loading / error) ----------
let slowTimer;
function updateStatusForIndex() {
  const slot = slots[S.index];
  const st = slot.state === 'waiting' ? 'loading' : slot.state;
  statusEl.classList.remove('error');
  retryBtn.hidden = true;
  if (st === 'ready') {
    statusEl.classList.add('done'); ghostEl.classList.add('done'); statusEl.setAttribute('aria-busy', 'false');
    statusSlow.hidden = true; clearTimeout(slowTimer); return;
  }
  statusEl.classList.remove('done'); ghostEl.classList.remove('done'); statusEl.setAttribute('aria-busy', 'true');
  if (st === 'error') {
    statusEl.classList.add('error'); statusLabel.textContent = "This car didn't load."; retryBtn.hidden = false; statusSlow.hidden = true;
    ghostEl.classList.add('done'); return;
  }
  const src = slot.c.clayOf != null ? slots[CARS.findIndex((c) => c.id === slot.c.clayOf)] : slot;
  const p = src.progress;
  if (st === 'parsing' || src.state === 'parsing' || p >= 1) {
    statusLabel.textContent = 'Almost ready'; statusPct.textContent = '100%';
    statusBar.parentElement.classList.remove('indeterminate'); statusBar.style.transform = 'scaleX(1)';
  } else {
    statusLabel.textContent = 'Bringing the car around';
    if (p < 0) { statusBar.parentElement.classList.add('indeterminate'); statusPct.textContent = ''; }
    else {
      statusBar.parentElement.classList.remove('indeterminate');
      statusPct.textContent = Math.floor(p * 100) + '%'; statusBar.style.transform = `scaleX(${p})`;
      const q = Math.floor(p * 4); if (q !== src.lastQ) { src.lastQ = q; if (q > 0 && q < 4) live.textContent = `Loading the ${slot.c.name}, ${q * 25}%`; }
    }
  }
  clearTimeout(slowTimer);
  const elapsed = performance.now() - (src.t0 || performance.now());
  statusSlow.hidden = elapsed < 8000;
  if (elapsed < 8000) slowTimer = setTimeout(() => { if (slots[S.index].state !== 'ready') statusSlow.hidden = false; }, 8000 - elapsed);
}
retryBtn.addEventListener('click', () => { const s = slots[S.index]; s.state = 'idle'; ensureLoaded(s.i); });
function showError(msg, retry) {
  statusEl.classList.remove('done'); statusEl.classList.add('error');
  statusLabel.textContent = msg; retryBtn.hidden = !retry; ghostEl.classList.add('done');
}

// ---------- Drag to turn ----------
let drag = null;
stageEl.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag || e.target !== canvas && e.target !== stageEl) return;
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), locked: null, hist: [[performance.now(), e.clientX]] };
});
// Is the pointer over the car in view? Ray against the car's own box, in car space (cheap, no 900k-triangle raycast)
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), invM = new THREE.Matrix4(), carBox = new THREE.Box3();
function overCar(x, y) {
  if (!current || current.state !== 'ready' || !current.pivot.visible) return false;
  const r = canvas.getBoundingClientRect(), d = current.dims;
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  ray.ray.applyMatrix4(invM.copy(current.pivot.matrixWorld).invert());
  carBox.min.set(-d.x * 0.46, 0.05, -d.z * 0.48); carBox.max.set(d.x * 0.46, d.y * 0.97, d.z * 0.48);
  return ray.ray.intersectsBox(carBox);
}
stageEl.addEventListener('pointerout', () => stageEl.classList.remove('on-car'));
stageEl.addEventListener('pointermove', (e) => {
  if (!drag && e.pointerType === 'mouse') stageEl.classList.toggle('on-car', overCar(e.clientX, e.clientY));
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.locked) {
    if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 10 : 6)) return; // under 6 px it is still a click on the car
    drag.locked = e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
    if (drag.locked === 'x') {
      stageEl.setPointerCapture(e.pointerId); stageEl.classList.add('dragging');
      drag.slot = current; if (!drag.slot) { drag = null; return; }
      drag.yaw0 = drag.slot.yaw.x; drag.slot.inertia = 0; hideHint();
    }
  }
  if (drag.locked !== 'x') return;
  const perPx = (2 * Math.PI) / (stageEl.clientWidth * 1.1);
  drag.slot.yaw.snap(drag.yaw0 + dx * perPx);
  drag.hist.push([performance.now(), e.clientX]); if (drag.hist.length > 6) drag.hist.shift();
  kick();
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; stageEl.classList.remove('dragging');
  if (!d.locked && e.type === 'pointerup' && performance.now() - d.t0 < 300 && overCar(e.clientX, e.clientY)) { toggleLights(); return; }
  if (d.locked !== 'x' || !d.slot) return;
  const [t0, x0] = d.hist[0], [t1, x1] = d.hist[d.hist.length - 1];
  const perPx = (2 * Math.PI) / (stageEl.clientWidth * 1.1);
  if (!reduceMotion.matches && t1 - t0 > 0 && performance.now() - t1 < 80) d.slot.inertia = ((x1 - x0) / (t1 - t0)) * 1000 * perPx; // rad/s
  kick();
}
stageEl.addEventListener('pointerup', endDrag);
stageEl.addEventListener('pointercancel', endDrag);
function turnBy(a) { if (!current) return; current.yaw.t = current.yaw.x + a; if (reduceMotion.matches) current.yaw.snap(current.yaw.t); kick(); }

function hideHint() { hintEl.classList.remove('show'); clearTimeout(hintTimer); }
let hintTimer;
function maybeShowHint() {
  if (S.hintShown) return; S.hintShown = true;
  try { if (sessionStorage.getItem('choufer-hint')) return; sessionStorage.setItem('choufer-hint', '1'); } catch (e) {}
  hintEl.classList.add('show'); hintTimer = setTimeout(hideHint, 6000);
}

// ---------- Layout and camera ----------
const v3 = new THREE.Vector3();
let W = 1, H = 1;
function resize() {
  W = stageEl.clientWidth; H = stageEl.clientHeight;
  const phone = W < 600 || (matchMedia('(max-height: 500px) and (orientation: landscape)').matches);
  layout = W < 600 ? 'phone' : (H <= 500 && W > H ? 'land' : 'desk');
  restYaw = layout === 'desk' ? REST_YAW.desk : REST_YAW.phone;
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 2 : 1.75));
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  // Target: car centre and width fraction from the band (the car's space in the UI grid)
  const band = document.querySelector('.band').getBoundingClientRect(), fr = stageEl.getBoundingClientRect();
  let fx = 0.5, fy, frac;
  if (layout === 'desk') { fy = clamp((band.top + band.height * 0.5 - fr.top) / H, 0.5, 0.6); frac = W >= 1024 ? 0.5 : 0.68; }
  else if (layout === 'phone') { fy = (band.top + band.height * 0.58 - fr.top) / H; frac = H < 700 ? 0.78 : 0.9; }
  else { fx = (band.left + band.width / 2 - fr.left) / W; fy = (band.top + band.height * 0.55 - fr.top) / H; frac = (band.width / W) * 0.86; }
  const tanV = Math.tan((camera.fov / 2) * DEG), tanH = tanV * camera.aspect;
  const wx = REF.L * Math.abs(Math.sin(restYaw)) + REF.W * Math.abs(Math.cos(restYaw));
  // Mihai, 2026-12-04: lift the car so tyres, contact shadow and a little reflection clear the UI below it
  // (bar, dots, or the mode pill on short phones). Worst case: the car turned head-on, nose toward the camera.
  const carX = fr.left + W * 0.5;
  const tops = [...document.querySelectorAll('.bar, .dots, .mode')].map((el) => el.getBoundingClientRect())
    .filter((r) => r.height && r.top - fr.top > H * 0.4 && r.left < carX + W * 0.2 && r.right > carX - W * 0.2)
    .map((r) => r.top - fr.top);
  const limit = tops.length ? Math.min(...tops) - Math.max(18, H * 0.05) : Infinity;
  // ...but never under the headline's text: the roof corners at rest must stay off every text line
  const range = document.createRange(), walk = document.createTreeWalker(document.querySelector('.copy'), NodeFilter.SHOW_TEXT), rects = [];
  while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); rects.push(...range.getClientRects()); } // text line boxes only, not the block boxes
  const lines = rects.map((r) => ({ l: r.left - fr.left - 8, r: r.right - fr.left + 8, t: r.top - fr.top - 8, b: r.bottom - fr.top + 12 }));
  const cs = Math.cos(restYaw), sn = Math.sin(restYaw);
  // an SUV silhouette, not its box: roof over the cabin, hood front, tailgate top ([x, y, z] as fractions of W, H, L)
  const roof = [[-0.42, 0.97, -0.38], [0.42, 0.97, -0.38], [-0.42, 0.97, 0.12], [0.42, 0.97, 0.12], [-0.45, 0.62, 0.5], [0.45, 0.62, 0.5], [-0.45, 0.8, -0.5], [0.45, 0.8, -0.5]]
    .map(([a, y, b]) => [a * REF.W * cs + b * REF.L * sn, y * REF.H, -a * REF.W * sn + b * REF.L * cs]);
  let d = wx / (2 * tanH * frac), offX = 0, offY = 0;
  const place = () => {
    camera.position.set(0, EYE, d);
    camera.lookAt(0, EYE, 0);
    camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // Lens shift: put the car centre (0, 0.8, 0) at (fx, fy) without tilting the camera
    const y0 = 0.5 - ((0.8 - EYE) / (d * tanV)) / 2;
    offX = -(fx - 0.5) * W; offY = -(fy - y0) * H;
    camera.setViewOffset(W, H, offX, offY, W, H); camera.updateProjectionMatrix();
    v3.set(0, 0, REF.L * 0.53).project(camera);
    const ground = (1 - v3.y) / 2 * H;
    if (ground > limit) { offY += ground - limit; camera.setViewOffset(W, H, offX, offY, W, H); camera.updateProjectionMatrix(); }
    return roof.some(([x, y, z]) => {
      v3.set(x, y, z).project(camera);
      const px = (v3.x + 1) / 2 * W, py = (1 - v3.y) / 2 * H;
      return lines.some((r) => px > r.l && px < r.r && py > r.t && py < r.b);
    });
  };
  // where a short viewport can't fit both, the car first slides right (desktop), then gets a little smaller,
  // rather than run under the text
  for (let k = 0; layout === 'desk' && k < 6 && place(); k++) fx += 0.02;
  for (let k = 0; place() && k < 8; k++) d *= 1.05;
  slotW = 2 * d * tanH * Math.max(fx, 1 - fx) + REF.L * 0.62; // neighbours just past the far frame edge at rest, both cars in view mid-switch
  if (reflector) {
    const k = phone ? 0.38 : 0.5;
    reflector.getRenderTarget().setSize(Math.round(W * renderer.getPixelRatio() * k), Math.round(H * renderer.getPixelRatio() * k));
  }
  // UI anchors: car centre and below-car point
  v3.set(0, 0.8, 0).project(camera);
  const cx = (v3.x + 1) / 2 * 100, cy = (1 - v3.y) / 2 * 100;
  frameEl.style.setProperty('--car-x', cx + '%');
  frameEl.style.setProperty('--car-y', cy + '%');
  // arrows follow the car but never sit on the lede (short desktops, where the car is lifted)
  const copyBottom = document.querySelector('.copy').getBoundingClientRect().bottom - fr.top;
  frameEl.style.setProperty('--arrow-y', Math.max(cy * H / 100, copyBottom + 40) + 'px');
  v3.set(0, 0, REF.W * 0.9).project(camera);
  frameEl.style.setProperty('--hint-y', ((1 - v3.y) / 2 * 100 + 2) + '%');
  frameEl.style.setProperty('--ghost-w', (frac * (layout === 'land' ? 0.9 : 0.95) * (layout === 'land' ? 1 : 1) * 100) + '%');
  placeModeThumb();
  kick();
}
new ResizeObserver(resize).observe(stageEl);

// ---------- Environment ----------
new RGBELoader().load('assets/sky_day.hdr', (tex) => {
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  skyMat.uniforms.tSky.value = tex;
  reflector = new Reflector(new THREE.CircleGeometry(FLOOR_R, 128), { clipBias: 0.003, textureWidth: 1024, textureHeight: 1024, color: 0x8a8a8a });
  reflector.rotation.x = -Math.PI / 2; reflector.position.y = 0;
  scene.add(reflector);
  resize();
  renderer.render(scene, camera);
  canvas.classList.add('ready');
  kick();
}, undefined, (err) => { console.error(err); canvas.classList.add('ready'); });

ensureLoaded(0);

// ---------- Frame loop: render only while something moves ----------
let last = performance.now(), activeUntil = 0;
function kick() { activeUntil = performance.now() + 120; }
const tmpQ = new THREE.Vector3(), camDir = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let moving = false;
  if (!wheel && !swipe) { if (!pos.idle) { pos.step(dt); moving = true; } }
  else moving = true;
  for (const t of [themeT, lightE, lightP, exposureT]) if (t.update(now)) moving = true;

  // Current slot = nearest to pos
  const idx = mod(Math.round(pos.x));
  if (idx !== S.index) setIndex(idx, Math.sign(pos.v || (pos.t - pos.x)) || 1);
  const nearest = slots[idx];
  if (current !== nearest) {
    current = nearest;
    if (current.pivot && current.state === 'ready') attachHeadSpots(current);
  }

  slots.forEach((s) => {
    if (!s.pivot || s.state !== 'ready') return;
    if (s !== current && s.yaw.t !== 0) s.yaw.t = 0;
    if (s.inertia) {
      s.yaw.snap(s.yaw.x + s.inertia * dt);
      s.inertia *= Math.pow(0.95, dt * 60);
      if (Math.abs(s.inertia) < 0.01 || drag) s.inertia = 0;
      moving = true;
    }
    if (!s.yaw.idle) { s.yaw.step(dt); moving = true; }
    if (!s.enter.idle) { s.enter.step(dt); moving = true; if (s === current && s.enter.idle && s.i === 0) setTimeout(maybeShowHint, 400); }
    const o = wrapDist(s.i - pos.x) + s.enter.x;
    s.pivot.visible = Math.abs(o) < 1.2;
    s.pivot.position.x = o * slotW;
    s.pivot.rotation.y = restYaw - o * 16 * DEG + s.yaw.x;
    // lamp glows face the camera only from the front
    if (s.glows.length || s.pools.length) {
      camDir.copy(camera.position).sub(s.pivot.position).normalize();
      tmpQ.set(Math.sin(s.pivot.rotation.y), 0, Math.cos(s.pivot.rotation.y));
      const facing = clamp(tmpQ.dot(camDir) * 1.4, 0, 1);
      s.glows.forEach((g) => (g.material.opacity = lightE.v * facing * 0.9));
      const near = clamp(1 - Math.abs(o) * 2, 0, 1); // pools only under the car in view: at grazing angles off-frame they read as streaks
      s.pools.forEach((m) => (m.material.opacity = lightP.v * near * lerp(0.18, 0.95, themeT.v)));
    }
    if (s.shadow) s.shadow.material.opacity = lerp(0.72, 0.95, themeT.v); // softer on Day's pale stone
    s.mats.head.forEach((h) => (h.m.emissiveIntensity = h.base * lightE.v));
    s.mats.tail.forEach((h) => (h.m.emissiveIntensity = h.base * lightE.v));
  });
  if (current && current.state === 'ready' && !headSpots[0].parent) attachHeadSpots(current);

  // Theme blend
  const n = themeT.v;
  skyMat.uniforms.uMix.value = n;
  scene.environmentIntensity = lerp(0.85, 0.14, n);
  sun.intensity = lerp(2.2, 0, n);
  nightSpot.intensity = lerp(0, 45, n);
  rim.intensity = lerp(0, 1.2, n);
  floorVeilMat.color.setRGB(0.0026, 0.0032, 0.0026); // night --floor
  floorVeilMat.opacity = 0.78 * n; dayVeilMat.opacity = 1 - n;
  ring.material.color.setHex(n > 0.5 ? 0x2a302d : 0xb4ada2);
  ring.material.opacity = lerp(0.22, 0.55, n); // day: a faint engraved line, not a decal
  if (reflector) reflector.material.uniforms.color.value.setRGB(lerp(0.54, 0.62, n), lerp(0.54, 0.62, n), lerp(0.54, 0.62, n));
  renderer.toneMappingExposure = exposureT.v * lerp(1, 0.85, n);
  headSpots.forEach((s) => (s.intensity = lightP.v * lerp(18, 26, n)));

  if (moving) kick();
  if (now < activeUntil || moving) renderer.render(scene, camera);
}
function attachHeadSpots(slot) {
  if (!slot.pivot) return;
  headSpots.forEach((s, k) => {
    slot.pivot.add(s); slot.pivot.add(s.target);
    s.position.copy(slot.lampPos[k]);
    s.target.position.copy(slot.lampPos[k]).add(new THREE.Vector3(k ? 0.9 : -0.9, -slot.lampPos[k].y, 6));
  });
}
requestAnimationFrame(frame);
reduceMotion.addEventListener('change', kick);
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// Dev hooks for verification screenshots (no effect unless called)
window.__show = { themeT, lightE, lightP, pos, slots, setTheme, setLights, goTo, step, camera, kick, S, THREE, scene, renderer };
if (params.has('probe')) import('./probe.js').then((m) => m.probe(window.__show, { THREE, scene, camera, renderer, params }));
