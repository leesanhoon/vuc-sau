'use strict';
// PROTOTYPE - NOT FOR PRODUCTION
// Question: Một game 3D lặn biển tối tìm xác tàu, gói trong một trang web, có giữ được cảm giác điện ảnh không?
// Date: 2026-12-01
// core.js: tuning, random, screens (3D + interface), input (keys, touch) and sound.

// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }); // live: tune.x is CONFIG.x.value
const STEP = 1 / 60;
const SERIF = "'Playfair Display', Georgia, serif";      // titles and story lines (embedded, Vietnamese-capable)
const BODY = "'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif"; // HUD, hints, numbers (embedded)
// Language: 'both' (Vietnamese + English underneath), 'en', 'vi'. L cycles; remembered between visits.
let LANG = params.get('lang') || (() => { try { return localStorage.getItem('vucsau.lang'); } catch (e) { return null; } })() || 'both';
function setLang(l) { LANG = l; try { localStorage.setItem('vucsau.lang', l); } catch (e) { /* private mode */ } relabelTouch(); }
function cycleLang() { setLang({ both: 'en', en: 'vi', vi: 'both' }[LANG] || 'both'); }
const T = (vi, en) => (LANG === 'en' ? en : vi);                       // the main line
const T2 = (vi, en) => (LANG === 'both' ? en : '');                    // the English line under it, bilingual only
const TL = (vi, en) => (LANG === 'both' ? `${vi} · ${en}` : T(vi, en)); // short labels: both on one line
const LANG_NAME = () => ({ both: 'Tiếng Việt + English', en: 'English', vi: 'Tiếng Việt' }[LANG]);
let fontsReady = false;
if (document.fonts && document.fonts.load) {
  Promise.all(['700 40px "Playfair Display"', '400 40px "Playfair Display"', 'italic 400 40px "Playfair Display"',
    '400 16px "Be Vietnam Pro"', '600 16px "Be Vietnam Pro"', 'italic 400 16px "Be Vietnam Pro"']
    .map(f => document.fonts.load(f, 'Vực Sâu ăâđêôơư ẠỰ'))).then(() => { fontsReady = true; }, () => { fontsReady = true; });
} else fontsReady = true;
const TITLE = 'Vực Sâu';
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 };
const CHEAP = params.get('render') === 'cheap';
let seed = 1;
function rng() { // mulberry32; every gameplay random call reads this, never Math.random
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const events = [];
function vhash(x, y) { // fixed hash: terrain shape and looks
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function angDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ---- Screens: the 3D canvas underneath, the interface canvas on top ----------------------
const glCanvas = document.getElementById('gl');
const hud = document.getElementById('hud');
const ctx = hud.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: !CHEAP, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene3 = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
let VW = 0, VH = 0, DPR = 1, U = 1;
function fit() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  hud.width = Math.round(VW * DPR); hud.height = Math.round(VH * DPR);
  hud.style.width = VW + 'px'; hud.style.height = VH + 'px';
  renderer.setPixelRatio(CHEAP ? 0.5 : Math.min(DPR, 1.5));
  renderer.setSize(VW, VH, false);
  glCanvas.style.width = VW + 'px'; glCanvas.style.height = VH + 'px';
  camera.aspect = VW / VH; camera.updateProjectionMatrix();
  U = clamp(Math.min(VW / 1200, VH / 680), 0.62, 1.8);
}
addEventListener('resize', fit); fit();
function screenSpace() { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
function text(s, x, y, size, color, align = 'center', style = '', font = BODY, shadow = true) {
  if (!s) return;
  size = Math.round(size);
  ctx.font = `${style} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = size * 0.35; }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.shadowBlur = 0;
}
function spaced(s, x, y, size, color, gap, align = 'left', style = '') { // letter-spaced title text
  s = s.normalize('NFC'); size = Math.round(size);
  if ('letterSpacing' in ctx) { // native spacing keeps each letter and its accents in one glyph run
    ctx.letterSpacing = `${gap}px`; ctx.font = `${style} ${size}px ${SERIF}`;
    const tw = ctx.measureText(s).width - gap;
    text(s, align === 'center' ? x - tw / 2 : x, y, size, color, 'left', style, SERIF);
    ctx.letterSpacing = '0px'; return tw;
  }
  ctx.font = `${style} ${size}px ${SERIF}`;
  const ws = [...s].map(c => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  let cx = align === 'center' ? x - total / 2 : x;
  [...s].forEach((c, i) => { text(c, cx, y, size, color, 'left', style, SERIF); cx += ws[i] + gap; });
  return total;
}
function textW(s, size, style = '', font = SERIF) { ctx.font = `${style} ${Math.round(size)}px ${font}`; return ctx.measureText(s).width; }
function rrect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function panel(x, y, w, h, alpha = 0.6) { ctx.fillStyle = `rgba(4,12,20,${alpha})`; rrect(ctx, x, y, w, h, 4 * U); ctx.fill(); }

// ---- Input: keys by position (event.code) --------------------------------------------------
const down = new Set(), hit = new Set();
const ACTIONS = {
  fwd: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  up: ['Space'], dive: ['ShiftLeft', 'ShiftRight'], lamp: ['KeyF'], sonar: ['KeyQ'], use: ['KeyE'],
  map: ['KeyC', 'Tab'], lang: ['KeyL'], ok: ['Enter', 'NumpadEnter'], pause: ['Escape', 'KeyP'], mute: ['KeyM'], retry: ['KeyR'],
};
const held = a => ACTIONS[a].some(c => down.has(c));
const tapped = a => ACTIONS[a].some(c => hit.has(c));
const stick = { x: 0, y: 0, m: 0 };
addEventListener('keydown', e => {
  startAudio();
  if (!e.repeat) { down.add(e.code); hit.add(e.code); }
  if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => down.delete(e.code));
addEventListener('blur', () => down.clear());
addEventListener('contextmenu', e => e.preventDefault());
const pointerUI = []; // clickable boxes on the interface canvas: {x,y,w,h,fn}
glCanvas.addEventListener('pointerdown', e => {
  startAudio();
  for (const b of pointerUI) if (e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h) { b.fn(); return; }
  if (scene !== 'play') hit.add('Enter');
});

// Touch: a stick on the left (up = forward, sideways = turn), buttons on the right
const touchUI = document.getElementById('touch');
let touchOn = false;
function showTouch() { touchOn = true; touchUI.style.display = 'block'; }
addEventListener('touchstart', showTouch, { passive: true });
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) showTouch();
const stickZone = document.getElementById('stickzone'), stickBase = document.getElementById('stickbase'), knob = document.getElementById('knob');
let stickId = null, sx0 = 0, sy0 = 0;
function moveStick(e) {
  let dx = (e.clientX - sx0) / 50, dy = (e.clientY - sy0) / 50;
  const m = Math.hypot(dx, dy);
  if (m > 1) { dx /= m; dy /= m; }
  stick.x = dx; stick.y = dy; stick.m = Math.min(1, m);
  knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
}
stickZone.addEventListener('pointerdown', e => {
  e.preventDefault(); startAudio();
  if (scene !== 'play') { hit.add('Enter'); return; }
  stickId = e.pointerId; stickZone.setPointerCapture(e.pointerId);
  sx0 = e.clientX; sy0 = e.clientY;
  stickBase.style.left = sx0 - 60 + 'px'; stickBase.style.top = sy0 - 60 + 'px'; stickBase.style.display = 'block';
  moveStick(e);
});
stickZone.addEventListener('pointermove', e => { if (e.pointerId === stickId) moveStick(e); });
const endStick = e => {
  if (e.pointerId !== stickId) return;
  stickId = null; stick.x = stick.y = stick.m = 0; stickBase.style.display = 'none'; knob.style.transform = '';
};
stickZone.addEventListener('pointerup', endStick); stickZone.addEventListener('pointercancel', endStick);
for (const b of document.querySelectorAll('#touch [data-code]')) {
  const code = b.dataset.code;
  const off = () => { down.delete(code); b.classList.remove('on'); };
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); startAudio(); b.setPointerCapture(e.pointerId);
    if (scene !== 'play' && code !== 'Escape') { hit.add('Enter'); return; }
    down.add(code); hit.add(code); b.classList.add('on');
  });
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  b.addEventListener('lostpointercapture', off);
}
function relabelTouch() { // data-vi / data-en on each button
  for (const b of document.querySelectorAll('#touch [data-en]')) b.textContent = LANG === 'en' ? b.dataset.en : b.dataset.vi;
}
relabelTouch();

// ---- Sound: synthesised; started on first input; M mutes -----------------------------------
let audio = null, muted = false, sfxN = 0;
function startAudio() {
  if (!audio) {
    const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume; out.connect(ac.destination);
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = vhash(i, 7) * 2 - 1;
    audio = { ac, out, noise: nb };
    // held sounds: the deep rumble of the sea, and the motor hum
    const ws = ac.createBufferSource(); ws.buffer = nb; ws.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const rg = ac.createGain(); rg.gain.value = 0; ws.connect(lp); lp.connect(rg); rg.connect(out); ws.start();
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52;
    const mlp = ac.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 220;
    const mg = ac.createGain(); mg.gain.value = 0; o.connect(mlp); mlp.connect(mg); mg.connect(out); o.start();
    audio.rumble = rg; audio.rumbleF = lp.frequency; audio.motor = mg; audio.motorF = o.frequency;
  }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
function setMuted(m) { muted = m; if (audio) audio.out.gain.setTargetAtTime(m ? 0 : tune.volume, audio.ac.currentTime, 0.02); }
addEventListener('tune', () => setMuted(muted));
function level(param, v, tc = 0.1) { if (audio) param.setTargetAtTime(v, audio.ac.currentTime, tc); }
function tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slide = 0) {
  if (!audio || muted || vol < 0.003) return;
  const ac = audio.ac, t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(audio.out); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.3, freq = 1200, delay = 0, type = 'lowpass') {
  if (!audio || muted || vol < 0.003) return;
  const ac = audio.ac, t = ac.currentTime + delay, s = ac.createBufferSource();
  s.buffer = audio.noise;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(audio.out);
  s.start(t, vhash(sfxN++, 3) * 1.5); s.stop(t + dur + 0.02);
}
const sfx = {
  ping: () => { tone(1180, 1.6, 'sine', 0.3); tone(1180, 1.2, 'sine', 0.09, 0.5); tone(1180, 0.9, 'sine', 0.04, 1.0); },
  echo: d => tone(1180, 0.7, 'sine', 0.12 * clamp(1 - d / 300, 0.2, 1), clamp(d / 160, 0.15, 1.6)),
  lamp: on => { tone(on ? 900 : 600, 0.05, 'square', 0.08); noise(0.04, 0.12, 3000); },
  bubbles: () => { for (let i = 0; i < 6; i++) tone(500 + vhash(sfxN++, 9) * 900, 0.07, 'sine', 0.06, i * 0.05, 300); },
  collect: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, i * 0.12)),
  bump: () => { noise(0.25, 0.4, 400); tone(60, 0.3, 'sine', 0.4, 0, -20); },
  creak: () => { tone(110, 0.9, 'sawtooth', 0.07, 0, -40); noise(0.4, 0.15, 300); },
  zap: () => { noise(0.25, 0.45, 5000, 0, 'highpass'); tone(1800, 0.2, 'square', 0.1, 0, -1400); },
  charge: () => tone(400, 0.8, 'sine', 0.07, 0, 900),
  screech: () => { tone(900, 0.9, 'sawtooth', 0.11, 0, -500); tone(1340, 0.8, 'sawtooth', 0.06, 0.05, -700); },
  bite: () => { noise(0.3, 0.6, 700); tone(80, 0.35, 'sine', 0.5, 0, -30); },
  alarm: () => [880, 660].forEach((f, i) => tone(f, 0.18, 'square', 0.07, i * 0.2)),
  breathe: () => { noise(0.8, 0.2, 800, 0, 'bandpass'); },
  win: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.9, 'triangle', 0.14, i * 0.16)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.15, i * 0.22)),
  start: () => { noise(1.2, 0.3, 600); [262, 392, 523].forEach((f, i) => tone(f, 0.8, 'sine', 0.12, i * 0.2)); },
};
