'use strict';
// PROTOTYPE - NOT FOR PRODUCTION
// Question: Một game 3D lặn biển tối tìm xác tàu, gói trong một trang web, có giữ được cảm giác điện ảnh không?
// Date: 2026-12-01
// game.js: the submarine, the creatures, the scenes, the interface and the loop.

// ---- The submarine ------------------------------------------------------------------------
const sub3 = new THREE.Group(); scene3.add(sub3);
(function buildSub() {
  const yellow = new THREE.MeshStandardMaterial({ color: '#e8b021', roughness: 0.45, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: 0.6, metalness: 0.5 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 3.2, 8, 16), yellow);
  body.rotation.x = Math.PI / 2; sub3.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#86d8ff', emissive: '#2a7fa8', emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }));
  glass.rotation.x = Math.PI / 2; glass.position.z = 2.0; sub3.add(glass);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 1.6), yellow); tower.position.set(0, 1.25, -0.2); sub3.add(tower);
  const finV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.9), dark); finV.position.set(0, 0, -2.6); sub3.add(finV);
  const finH = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.9), dark); finH.position.set(0, 0, -2.6); sub3.add(finH);
  const prop = new THREE.Group(); prop.position.z = -3.15;
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.05), dark); b.rotation.z = i * 2.09; b.position.set(Math.sin(i * 2.09) * 0.35, Math.cos(i * 2.09) * 0.35, 0); prop.add(b); }
  sub3.add(prop); sub3.userData.prop = prop;
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 8), dark);
    arm.rotation.x = Math.PI / 2; arm.position.set(side * 1.05, -0.7, 1.6); sub3.add(arm);
    const lens = glowSprite('#fff3d0', 1.6, 0.9); lens.position.set(side * 1.05, -0.7, 1.95); sub3.add(lens);
    sub3.userData['lens' + side] = lens;
  }
  const tail = glowSprite('#ff3020', 1.2, 0.8); tail.position.set(0, 1.75, -0.6); sub3.add(tail); sub3.userData.tail = tail;
})();
const lamp = new THREE.SpotLight('#ffe9c4', 1600, 100, 0.62, 0.55, 1.5);
lamp.position.set(0, -0.7, 3.4); sub3.add(lamp);
const lampTarget = new THREE.Object3D(); lampTarget.position.set(0, -2.5, 30); sub3.add(lampTarget); lamp.target = lampTarget;
if (!CHEAP) { lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 1; lamp.shadow.camera.far = 85; lamp.shadow.bias = -0.0008; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
const fill = new THREE.PointLight('#8fc8ff', 6, 14, 1.4); fill.position.set(0, 2, 0); sub3.add(fill); // keeps the hull readable in the dark
// the visible beam: a soft additive cone
const beamGeo = new THREE.ConeGeometry(18, 46, 24, 1, true); beamGeo.translate(0, -23, 0); beamGeo.rotateX(-Math.PI / 2);
const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uOn: { value: 1 } },
  vertexShader: `varying float vZ; varying float vRim; void main() { vZ = position.z / 46.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vRim = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uOn; varying float vZ; varying float vRim; void main() { float a = pow(1.0 - clamp(vZ, 0.0, 1.0), 1.6) * pow(vRim, 1.5) * 0.11 * uOn; gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * a, 1.0); }`,
}));
beam.position.set(0, -0.6, 2.4); beam.rotation.x = 0.13; sub3.add(beam);

// The sonar pulse: a widening shell
const pulse = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: '#5fe6ff', wireframe: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
scene3.add(pulse);

// ---- Creatures -----------------------------------------------------------------------------
const JELLY_BELL = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2);
function makeJelly(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color: '#7fd8ff', emissive: '#3aa8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const bell = new THREE.Mesh(JELLY_BELL, mat); bell.scale.set(1.1, 0.9, 1.1); g.add(bell);
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = i * 0.785; pts.push(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7, Math.cos(a) * 0.5, -3.2 - (i % 3), Math.sin(a) * 0.5); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const tent = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.45 })); g.add(tent);
  const glow = glowSprite('#4fc8ff', 6, 0.5); glow.position.y = 0.2; g.add(glow);
  world.group.add(g);
  return { g, bell, mat, glow, tent, x, y, z, home: y, ph: rng() * 6.28, st: 'idle', t: 0, cool: 0, size: 0.8 + rng() * 0.8 };
}
function makeFish(x, y, z) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#1d2228', roughness: 0.7, metalness: 0.2 });
  const segs = [];
  for (let i = 0; i < 7; i++) {
    const r = i === 0 ? 1.0 : 1.05 - i * 0.12;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), skin); m.scale.set(1, 0.85, 1.5); m.castShadow = true;
    segs.push(m); world.group.add(m);
  }
  const head = segs[0];
  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 8), new THREE.MeshStandardMaterial({ color: '#2a1416', roughness: 0.8 }));
  jaw.rotation.x = Math.PI / 2; jaw.position.set(0, -0.25, 1.4); head.add(jaw);
  for (let k = 0; k < 6; k++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 4), new THREE.MeshBasicMaterial({ color: '#e8e2d0' })); tooth.position.set(-0.45 + k * 0.18, -0.05, 1.75); tooth.rotation.x = Math.PI; head.add(tooth); }
  const eyes = [-1, 1].map(s => { const e = glowSprite('#d8e070', 0.9, 0.9); e.position.set(s * 0.55, 0.35, 0.9); head.add(e); return e; });
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 4), skin); stalk.position.set(0, 1.4, 0.9); stalk.rotation.x = 0.7; head.add(stalk);
  const lure = glowSprite('#80ffd0', 3.2, 0.9); lure.position.set(0, 2.3, 1.8); head.add(lure);
  const trail = []; for (let i = 0; i < 60; i++) trail.push(new THREE.Vector3(x, y, z - i * 0.25));
  return { segs, eyes, lure, trail, pos: new THREE.Vector3(x, y, z), dir: new THREE.Vector3(0, 0, 1), home: new THREE.Vector3(x, y, z),
    st: 'roam', t: 0, wander: new THREE.Vector3(x, y, z), lose: 0, lungeDir: new THREE.Vector3() };
}

// ---- State -----------------------------------------------------------------------------------
let scene, state, jellies = [], fishes = [];
const V3 = () => new THREE.Vector3();
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed;
  for (const j of jellies) world.group.remove(j.g);
  for (const f of fishes) for (const s of f.segs) world.group.remove(s);
  buildWorld();
  jellies = []; fishes = [];
  for (let i = 0; i < tune.jelly_count; i++) {
    const a = rng() * 6.28, r = 40 + Math.sqrt(rng()) * 240, x = Math.cos(a) * r, z = Math.sin(a) * r, gy = groundY(x, z);
    jellies.push(makeJelly(x, lerp(gy + 6, Math.min(-12, gy + 60), rng()), z));
  }
  const homes = [WRECKS[2], WRECKS[3], WRECKS[4], WRECKS[4], WRECKS[3], WRECKS[2], WRECKS[4], WRECKS[3], WRECKS[2], WRECKS[1]];
  for (let i = 0; i < tune.fish_count; i++) {
    const w = homes[i % homes.length], a = rng() * 6.28, x = w.x + Math.cos(a) * 40, z = w.z + Math.sin(a) * 40;
    fishes.push(makeFish(x, Math.min(-tune.fish_min_depth - 5, groundY(x, z) + 12), z));
  }
  state = {
    t: 0, score: 0, gained: ['', ''],
    sub: { pos: new THREE.Vector3(7, -3, -6), prev: new THREE.Vector3(7, -3, -6), vel: V3(), yaw: Math.PI, yawVel: 0, lamp: true, oxygen: tune.oxygen_max, hull: tune.hull_max, boxes: 0, bumpCd: 0, pitch: 0, roll: 0 },
    sonar: { cd: 0, show: 0, target: null, pulseT: -1, pingAt: -99 },
    msgs: [], hint: 0, flash: 0, shake: 0, alarmCd: 0, creakCd: 0, fade: 1, map: false,
    stats: { pings: 0, damage: 0, maxDepth: 0, zaps: 0, bites: 0 }, cause: ['', ''], endT: 0,
  };
  camPos.set(0, 4, 20); camLook.set(0, -3, 0);
  say('Phao số 7. Nước lặng, trời không trăng.', 'Buoy Seven. Still water, no moon.', 4);
  say('Đêm qua, năm con tàu chìm dưới vực này. Hộp đen của chúng vẫn đang nhấp nháy.', 'Last night five ships sank into this trench. Their black boxes are still blinking.', 5);
}
function say(vi, en, dur = 4) { state.msgs.push({ vi, en, t: dur, max: dur }); }
const boxLimit = () => tune.hull_limit_start + state.sub.boxes * tune.hull_limit_per_box;
function nextTarget() {
  const s = state.sub;
  if (s.boxes >= 5) return { kind: 'buoy', pos: new THREE.Vector3(0, -2, 0), name: ['PHAO NỔI', 'BUOY'] };
  let best = null, bd = 1e9;
  for (const w of WRECKS) if (!w.collected) { const d = w.boxPos.distanceTo(s.pos); if (d < bd) { bd = d; best = w; } }
  return best && { kind: 'wreck', pos: best.boxPos, name: ['XÁC TÀU', 'WRECK'], w: best };
}
function hurt(n, why) {
  const s = state.sub; s.hull = Math.max(0, s.hull - n); state.stats.damage += n; state.flash = Math.min(1, state.flash + n / 30); state.shake = Math.min(1, state.shake + n / 25);
  events.push({ type: 'hurt', n, why, t: state.t });
}

// ---- The play step ---------------------------------------------------------------------------
const _a = V3(), _b = V3(), _fwd = V3();
function updatePlay(dt) {
  const s = state.sub, so = state.sonar;
  state.t += dt; s.prev.copy(s.pos);
  if (state.fade > 0) state.fade = Math.max(0, state.fade - dt * 0.5);
  // steering
  let turn = (held('left') ? 1 : 0) - (held('right') ? 1 : 0), push = (held('fwd') ? 1 : 0) - (held('back') ? 1 : 0);
  let lift = (held('up') ? 1 : 0) - (held('dive') ? 1 : 0);
  if (stick.m > 0.15) { turn -= stick.x * stick.m; push -= stick.y * stick.m; }
  turn = clamp(turn, -1, 1); push = clamp(push, -1, 1);
  s.yawVel = lerp(s.yawVel, turn * tune.turn_rate, 1 - Math.exp(-4 * dt));
  s.yaw += s.yawVel * dt;
  _fwd.set(Math.sin(s.yaw), 0, Math.cos(s.yaw));
  const want = push >= 0 ? push * tune.thrust : push * tune.reverse;
  const k = 1 - Math.exp(-tune.drag * dt);
  _a.copy(_fwd).multiplyScalar(want);
  s.vel.x = lerp(s.vel.x, _a.x, k); s.vel.z = lerp(s.vel.z, _a.z, k);
  s.vel.y = lerp(s.vel.y, lift * tune.climb, 1 - Math.exp(-2.2 * dt));
  s.pos.addScaledVector(s.vel, dt);
  s.pitch = lerp(s.pitch, -s.vel.y * 0.06, 1 - Math.exp(-3 * dt)); s.roll = lerp(s.roll, -s.yawVel * 0.25, 1 - Math.exp(-3 * dt));
  // the surface, the seabed, the rim, wrecks and big rocks
  if (s.pos.y > -1.2) { s.pos.y = -1.2; s.vel.y = Math.min(0, s.vel.y); }
  const floor = groundY(s.pos.x, s.pos.z) + 1.9;
  s.bumpCd -= dt;
  if (s.pos.y < floor) {
    const impact = Math.max(-s.vel.y, Math.hypot(s.vel.x, s.vel.z) * 0.5);
    s.pos.y = floor; s.vel.y = Math.max(0, s.vel.y) + 1;
    if (impact > 6.5 && s.bumpCd <= 0) { hurt(tune.bump_damage * (impact - 5) / 4, 'bump'); sfx.bump(); s.bumpCd = 1.5; } else if (impact > 3 && s.bumpCd <= 0) { sfx.bump(); s.bumpCd = 0.8; state.shake = 0.3; }
  }
  const solid = [];
  for (const w of WRECKS) if (Math.abs(w.x - s.pos.x) < 40 && Math.abs(w.z - s.pos.z) < 40) solid.push(...w.colliders);
  for (const r of world.rocks) if (Math.abs(r.x - s.pos.x) < 15 && Math.abs(r.z - s.pos.z) < 15) solid.push(r);
  for (const c of solid) {
    _b.set(s.pos.x - c.x, s.pos.y - c.y, s.pos.z - c.z); const d = _b.length(), min = c.r + 1.5;
    if (d < min && d > 0.001) {
      _b.divideScalar(d); const into = -s.vel.dot(_b);
      s.pos.addScaledVector(_b, min - d);
      if (into > 0) s.vel.addScaledVector(_b, into * 1.3);
      if (into > 6.5 && s.bumpCd <= 0) { hurt(tune.bump_damage * (into - 5) / 4, 'bump'); sfx.bump(); s.bumpCd = 1.5; } else if (into > 3 && s.bumpCd <= 0) { sfx.bump(); s.bumpCd = 0.8; state.shake = 0.3; }
    }
  }
  const r = Math.hypot(s.pos.x, s.pos.z);
  if (r > WORLD_R + 25) {
    s.pos.x *= (WORLD_R + 25) / r; s.pos.z *= (WORLD_R + 25) / r;
    if (state.t - (state.rimT || -9) > 6) { state.rimT = state.t; say('Dòng hải lưu lạnh đẩy tàu quay lại. Phía trước chỉ còn bóng tối.', 'A cold current pushes you back. Nothing ahead but darkness.', 3.5); }
  }
  // the lamp
  if (tapped('lamp')) { s.lamp = !s.lamp; sfx.lamp(s.lamp); events.push({ type: 'lamp', on: s.lamp }); }
  // air
  const depth = -s.pos.y; state.stats.maxDepth = Math.max(state.stats.maxDepth, depth);
  let inVent = false;
  for (const v of VENTS) if (Math.hypot(v.x - s.pos.x, v.z - s.pos.z) < 7 && s.pos.y < v.y + 45) inVent = true;
  state.inVent = inVent;
  if (depth < tune.surface_depth) {
    if (s.oxygen < tune.oxygen_max - 1 && state.t - (state.breathT || -9) > 2.5) { sfx.breathe(); state.breathT = state.t; }
    s.oxygen = Math.min(tune.oxygen_max, s.oxygen + tune.oxygen_refill * dt);
  } else if (inVent) {
    s.oxygen = Math.min(tune.oxygen_max, s.oxygen + tune.vent_refill * dt);
    if (state.t - (state.ventT || -9) > 1.2) { sfx.bubbles(); state.ventT = state.t; }
  } else s.oxygen = Math.max(0, s.oxygen - tune.oxygen_drain * dt);
  if (s.oxygen <= 0) { hurt(tune.suffocate_rate * dt, 'air'); }
  // pressure
  const over = depth - boxLimit();
  if (over > 0) {
    hurt(tune.crush_rate * over * dt, 'crush');
    state.creakCd -= dt; if (state.creakCd <= 0) { sfx.creak(); state.creakCd = 1.4; state.shake = Math.min(1, state.shake + 0.3); }
  }
  state.alarmCd -= dt;
  if ((s.oxygen < tune.oxygen_max * 0.22 || over > 0 || s.hull < 30) && state.alarmCd <= 0) { sfx.alarm(); state.alarmCd = 2.2; }
  // sonar
  so.cd -= dt; so.show -= dt;
  if (so.pulseT >= 0) so.pulseT += dt;
  if (tapped('sonar') && so.cd <= 0) {
    so.cd = tune.sonar_cooldown; so.pulseT = 0; so.pingAt = state.t; state.stats.pings++; sfx.ping();
    const tg = nextTarget(); so.target = tg;
    const d = tg ? tg.pos.distanceTo(s.pos) : 1e9;
    if (tg && (d < tune.sonar_range || tg.kind === 'buoy')) { so.show = tune.sonar_show; if (tg.w) tg.w.found = true; sfx.echo(d); }
    else { so.show = tune.sonar_show * 0.6; so.weak = true; say('Tiếng vọng yếu… xác tàu ở rất xa, theo hướng mũi tên mờ.', 'A faint echo… the wreck is far away. Follow the dim arrow.', 3); }
    if (tg && d < tune.sonar_range) so.weak = false;
    events.push({ type: 'sonar', target: tg && tg.kind, dist: d });
  }
  // collecting a black box
  state.canCollect = null;
  for (const w of WRECKS) if (!w.collected && w.boxPos.distanceTo(s.pos) < tune.collect_range) state.canCollect = w;
  if (state.canCollect && tapped('use')) {
    const w = state.canCollect; w.collected = true; w.box.visible = false; s.boxes++; sfx.collect();
    events.push({ type: 'collect', i: w.i, boxes: s.boxes });
    if (s.boxes < 5) say(`Hộp đen ${s.boxes}/5. Vỏ tàu được gia cố — giờ chịu được tới ${boxLimit()} m.`, `Black box ${s.boxes}/5. Hull reinforced — now safe down to ${boxLimit()} m.`, 4.5);
    else say('Đủ năm hộp đen. Trở về phao nổi trên mặt nước.', 'All five black boxes. Return to the buoy on the surface.', 6);
  }
  if (s.boxes >= 5 && Math.hypot(s.pos.x, s.pos.z) < 18 && depth < tune.surface_depth + 2) {
    scene = 'results'; state.endT = 0; sfx.win(); events.push({ type: 'win', t: state.t });
    state.gained = [`Mang về đủ 5 hộp đen sau ${fmtTime(state.t)}`, `All 5 black boxes recovered in ${fmtTime(state.t)}`]; return;
  }
  // creatures
  for (const j of jellies) updateJelly(j, dt);
  for (const f of fishes) updateFish(f, dt);
  // tutorial nudges
  if (state.hint === 0 && state.t > 9) { say('Bấm Q để phát sóng sonar. Tiếng vọng sẽ chỉ đường tới xác tàu gần nhất.', 'Press Q to ping the sonar. The echo points to the nearest wreck.', 5); state.hint = 1; }
  if (state.hint === 1 && state.stats.pings > 0 && state.t > 14) { say('Dưỡng khí chỉ nạp lại khi nổi gần mặt nước — hoặc trong cột bọt khí nóng dưới đáy.', 'Air refills only near the surface — or inside a warm bubble vent on the seabed.', 5); state.hint = 2; }
  if (state.hint === 2 && depth > 70) { say('Ở dưới sâu có thứ bị ánh đèn thu hút. Bấm F để tắt đèn và lẩn đi.', 'Something down here is drawn to light. Press F to switch the lamp off and hide.', 5); state.hint = 3; }
  // messages
  if (state.msgs.length) { state.msgs[0].t -= dt; if (state.msgs[0].t <= 0) state.msgs.shift(); }
  state.flash = Math.max(0, state.flash - dt * 1.5); state.shake = Math.max(0, state.shake - dt * 1.8);
  if (s.hull <= 0) {
    scene = 'over'; state.endT = 0; sfx.lose();
    state.cause = s.oxygen <= 0 ? ['Hết dưỡng khí.', 'Out of air.'] : over > 0 ? [`Vỏ tàu vỡ vụn ở độ sâu ${Math.round(depth)} m.`, `The hull crumpled at ${Math.round(depth)} m.`] : ['Vỏ tàu không chịu nổi nữa.', 'The hull gave way.'];
    state.gained = [`Thu được ${s.boxes}/5 hộp đen · sâu nhất ${Math.round(state.stats.maxDepth)} m`, `Recovered ${s.boxes}/5 black boxes · deepest ${Math.round(state.stats.maxDepth)} m`];
    events.push({ type: 'over', cause: state.cause, t: state.t });
  }
}
const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function updateJelly(j, dt) {
  const s = state.sub;
  j.ph += dt; j.y = j.home + Math.sin(j.ph * 0.5) * 2;
  const d = Math.hypot(j.x - s.pos.x, j.y - s.pos.y, j.z - s.pos.z);
  j.cool -= dt;
  if (j.st === 'idle' && d < tune.jelly_wake && j.cool <= 0) { j.st = 'charge'; j.t = tune.jelly_tell; if (d < 25) sfx.charge(); }
  else if (j.st === 'charge') {
    j.t -= dt;
    if (j.t <= 0) {
      j.st = 'rest'; j.t = tune.jelly_rest; j.zapT = 0.35;
      if (d < tune.jelly_zap_range) { hurt(tune.jelly_damage, 'jelly'); state.stats.zaps++; sfx.zap(); }
    }
  } else if (j.st === 'rest') { j.t -= dt; if (j.t <= 0) { j.st = 'idle'; j.cool = 0.5; } }
  if (j.zapT > 0) j.zapT -= dt;
}
function updateFish(f, dt) {
  const s = state.sub, d = f.pos.distanceTo(s.pos), depth = -s.pos.y;
  const reachable = depth > tune.fish_min_depth - 12;
  const heard = state.t - state.sonar.pingAt < 0.3 && d < tune.sonar_noise;
  const sees = reachable && ((s.lamp && d < tune.fish_sense_light) || d < tune.fish_sense_dark || heard);
  f.t -= dt;
  let speed = 0; _a.set(0, 0, 0);
  switch (f.st) {
    case 'roam':
      if (f.pos.distanceTo(f.wander) < 4 || f.t <= 0) {
        f.wander.set(f.home.x + (rng() - 0.5) * 70, 0, f.home.z + (rng() - 0.5) * 70);
        f.wander.y = Math.min(-tune.fish_min_depth, groundY(f.wander.x, f.wander.z) + 4 + rng() * 14); f.t = 8;
      }
      _a.subVectors(f.wander, f.pos); speed = tune.fish_speed * 0.4;
      if (sees) { f.st = 'hunt'; f.lose = 0; if (d < 40) sfx.screech(); events.push({ type: 'fish', st: 'hunt' }); }
      break;
    case 'hunt':
      _a.subVectors(s.pos, f.pos); speed = tune.fish_speed;
      f.lose = sees ? 0 : f.lose + dt;
      if (f.lose > 2.5 || !reachable) { f.st = 'roam'; f.t = 0; break; }
      if (d < 17) { f.st = 'tell'; f.t = tune.fish_tell; sfx.screech(); events.push({ type: 'fish', st: 'tell' }); }
      break;
    case 'tell':
      _a.subVectors(s.pos, f.pos); speed = 0.8;
      if (f.t <= 0) { f.st = 'lunge'; f.t = 1.1; f.lungeDir.subVectors(s.pos, f.pos).normalize(); }
      break;
    case 'lunge':
      _a.copy(f.lungeDir); speed = tune.fish_lunge;
      if (d < 3.6) {
        hurt(tune.fish_damage, 'fish'); state.stats.bites++; sfx.bite();
        s.vel.addScaledVector(f.lungeDir, 8); f.st = 'retreat'; f.t = 4;
      } else if (f.t <= 0) { f.st = 'retreat'; f.t = 2.5; }
      break;
    case 'retreat':
      _a.subVectors(f.pos, s.pos); _a.y = 0; speed = tune.fish_speed * 0.8;
      if (f.t <= 0) { f.st = 'roam'; f.t = 0; }
      break;
  }
  if (_a.lengthSq() > 0.0001) {
    _a.normalize();
    const turnK = f.st === 'lunge' ? 1 : 1 - Math.exp(-2.5 * dt);
    f.dir.lerp(_a, turnK).normalize();
  }
  f.pos.addScaledVector(f.dir, speed * dt);
  f.pos.y = Math.min(f.pos.y, -tune.fish_min_depth + 4);
  f.pos.y = Math.max(f.pos.y, groundY(f.pos.x, f.pos.z) + 2);
}

// ---- Camera and the 3D frame -------------------------------------------------------------------
const camPos = new THREE.Vector3(0, 4, 20), camLook = new THREE.Vector3();
const _p = V3(), _q2 = V3();
function placeSub(alpha) {
  const s = state.sub; _p.lerpVectors(s.prev, s.pos, alpha);
  sub3.position.copy(_p); sub3.rotation.set(s.pitch, s.yaw, s.roll, 'YXZ');
  sub3.userData.prop.rotation.z += Math.hypot(s.vel.x, s.vel.z) * 0.02 + 0.02;
  lamp.intensity = s.lamp ? 1600 : 0; beam.material.uniforms.uOn.value = s.lamp ? 1 : 0;
  sub3.userData['lens-1'].visible = sub3.userData.lens1.visible = s.lamp;
  sub3.userData.tail.material.opacity = Math.sin(state.t * 4) > 0.6 ? 0.9 : 0.1;
  return _p;
}
function frameWorld(pos, depth, dt) {
  const t = state.t;
  const dk = smooth(0, 95, depth);
  scene3.fog.color.copy(FOG_TOP).lerp(FOG_DEEP, dk);
  scene3.fog.density = lerp(0.017, 0.026, dk);
  hemi.intensity = lerp(1.0, 0.03, smooth(0, 75, depth)); moon.intensity = lerp(0.6, 0, smooth(0, 60, depth));
  surface.material.opacity = 0.55 * (1 - smooth(20, 90, depth));
  updateWorld(t, camera.position, depth);
  const s = state.sub;
  for (const j of jellies) {
    const near = Math.abs(j.x - pos.x) < 110 && Math.abs(j.z - pos.z) < 110; j.g.visible = near; if (!near) continue;
    const pulseK = 1 + Math.sin(j.ph * 2.2) * 0.12;
    j.g.position.set(j.x, j.y, j.z); j.g.scale.set(j.size * pulseK, j.size / pulseK, j.size * pulseK);
    const ch = j.st === 'charge' ? 1 - j.t / tune.jelly_tell : 0;
    const zap = j.zapT > 0 ? 1 : 0;
    j.mat.emissive.set(ch > 0 || zap ? '#c8f0ff' : '#3aa8ff'); j.mat.emissiveIntensity = 0.6 + ch * 2.5 + zap * 4;
    j.glow.material.color.set(ch > 0 || zap ? '#e0f8ff' : '#4fc8ff');
    j.glow.material.opacity = 0.45 + ch * 0.55 * (0.6 + 0.4 * Math.sin(state.t * 30)) + zap; j.glow.scale.setScalar(6 + ch * 6 + zap * 10);
  }
  for (const f of fishes) {
    f.trail.unshift(f.trail.pop().copy(f.pos));
    for (let i = 0; i < f.segs.length; i++) {
      const m = f.segs[i], p = f.trail[Math.min(f.trail.length - 1, i * 6)], p2 = f.trail[Math.min(f.trail.length - 1, i * 6 + 3)];
      m.position.copy(p);
      if (p.distanceToSquared(p2) > 1e-6) m.lookAt(_q2.copy(p).multiplyScalar(2).sub(p2));
      const wig = Math.sin(t * 6 - i * 0.8) * 0.15 * i; m.position.x += wig * Math.cos(m.rotation.y); m.position.z -= wig * Math.sin(m.rotation.y);
    }
    const mad = f.st === 'tell' || f.st === 'lunge';
    for (const e of f.eyes) { e.material.color.set(mad ? '#ff2010' : '#d8e070'); e.scale.setScalar(mad ? 2.4 + Math.sin(t * 25) * 0.5 : 0.9); }
    f.lure.material.opacity = f.st === 'roam' ? 0.9 : 0.5;
  }
  // sonar pulse
  const so = state.sonar;
  if (scene === 'play' && so.pulseT >= 0 && so.pulseT < 2.2) { pulse.visible = true; pulse.position.copy(pos); pulse.scale.setScalar(2 + so.pulseT * 110); pulse.material.opacity = 0.25 * (1 - so.pulseT / 2.2); }
  else pulse.visible = false;
  const sm = world.snow.material.uniforms;
  sm.uCam.value.copy(camera.position); sm.uTime.value = t; sm.uLamp.value = s.lamp ? 1 : 0; sm.uAmb.value = 1 - smooth(0, 90, depth) * 0.85;
  sm.uScale.value = VH * 0.11;
  lamp.getWorldPosition(sm.uLampPos.value); _a.copy(lampTarget.getWorldPosition(_b)).sub(sm.uLampPos.value).normalize(); sm.uLampDir.value.copy(_a);
}
function followCamera(pos, dt, snap) {
  const s = state.sub;
  _fwd.set(Math.sin(s.yaw), 0, Math.cos(s.yaw));
  _a.copy(pos).addScaledVector(_fwd, -10.5).add(_b.set(0, 4.6, 0));
  const gy = groundY(_a.x, _a.z) + 2; if (_a.y < gy) _a.y = gy; if (_a.y > -0.6) _a.y = -0.6;
  if (camPos.distanceTo(_a) > 25) snap = true; // a fresh dive or a long stall: no swoop across the map
  const k = snap ? 1 : 1 - Math.exp(-3.5 * dt);
  camPos.lerp(_a, k); camLook.lerp(_b.copy(pos).addScaledVector(_fwd, 16).add(_q2.set(0, -1.2, 0)), snap ? 1 : 1 - Math.exp(-6 * dt));
  camera.position.copy(camPos);
  if (state.shake > 0) camera.position.add(_q2.set(Math.sin(state.t * 47) * 0.3, Math.sin(state.t * 53) * 0.3, 0).multiplyScalar(state.shake));
  camera.position.y += Math.sin(state.t * 0.9) * 0.15;
  camera.lookAt(camLook);
}
let lastDraw = 0;
function render3D(mode) {
  const now = clock.now(), dt = clamp(now - lastDraw, 0, 0.1); lastDraw = now;
  const pos = placeSub(mode === 'play' ? ALPHA : 1);
  if (mode === 'title') { // a slow orbit around the submarine resting by the first wreck
    const w = WRECKS[0], a = clock.now() * 0.06, sp = state.sub.pos;
    camera.position.set(sp.x + Math.cos(a) * 15, sp.y + 3.5, sp.z + Math.sin(a) * 15);
    // aim left of the submarine so it sits in the right half, clear of the title text
    camera.lookAt(sp.x - Math.sin(a) * 8 * (VW > VH ? 1 : 0), sp.y - 1.5, sp.z + Math.cos(a) * 8 * (VW > VH ? 1 : 0));
  } else if (mode === 'figures') {
    camera.position.set(state.sub.pos.x, state.sub.pos.y + 1, state.sub.pos.z - 16); camera.lookAt(state.sub.pos.x, state.sub.pos.y, state.sub.pos.z);
  } else followCamera(pos, dt, false);
  frameWorld(pos, -camera.position.y, dt);
  renderer.render(scene3, camera);
}

// ---- Interface ---------------------------------------------------------------------------------
const GOLD = '#d9b56a', PALE = '#e9e4d6';
function vignette(k = 0.75) {
  const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.6);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
}
function bar(x, y, w, label, v, max, color, warn) {
  text(label, x, y, 11 * U, warn ? '#ff8a70' : 'rgba(233,228,214,0.75)', 'left', '600');
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y + 11 * U, w, 4 * U);
  ctx.fillStyle = warn && Math.sin(state.t * 10) > 0 ? '#ff5a40' : color; ctx.fillRect(x, y + 11 * U, w * clamp(v / max, 0, 1), 4 * U);
}
function project(v) { _a.copy(v).project(camera); return { x: (_a.x + 1) / 2 * VW, y: (1 - _a.y) / 2 * VH, behind: _a.z > 1 }; }
function drawMarker(pos, names, color, strong) {
  const label = T(names[0], names[1]);
  const p = project(pos), d = pos.distanceTo(state.sub.pos), m = 50 * U;
  const on = !p.behind && p.x > m && p.x < VW - m && p.y > m && p.y < VH - m;
  ctx.globalAlpha = strong ? 1 : 0.45;
  if (on) {
    const r = 9 * U; ctx.strokeStyle = color; ctx.lineWidth = 1.5 * U;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - r); ctx.lineTo(p.x + r, p.y); ctx.lineTo(p.x, p.y + r); ctx.lineTo(p.x - r, p.y); ctx.closePath(); ctx.stroke();
    text(label, p.x, p.y - 22 * U, 12 * U, color, 'center', '600');
    text(`${Math.round(d)} m · ${T('sâu', 'depth')} ${Math.round(-pos.y)} m`, p.x, p.y + 24 * U, 11 * U, PALE, 'center', 'italic');
  } else {
    let dx = p.x - VW / 2, dy = p.y - VH / 2; if (p.behind) { dx = -dx; dy = -dy; }
    const a = Math.atan2(dy, dx), R = Math.min(VW, VH) * 0.36;
    const x = VW / 2 + Math.cos(a) * R, y = VH / 2 + Math.sin(a) * R;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(16 * U, 0); ctx.lineTo(-6 * U, -9 * U); ctx.lineTo(-2 * U, 0); ctx.lineTo(-6 * U, 9 * U); ctx.closePath(); ctx.fill(); ctx.restore();
    text(`${label} ${Math.round(d)} m`, x - Math.cos(a) * 30 * U, y - Math.sin(a) * 30 * U, 11 * U, color, 'center', 'italic');
  }
  ctx.globalAlpha = 1;
}
function drawCompass() {
  const s = state.sub, cx = VW / 2, y = 30 * U, w = 360 * U;
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(cx - w / 2, y + 12 * U, w, 1);
  const heading = s.yaw;
  const mark = (ang, label, color, size) => {
    const d = angDiff(heading, ang); if (Math.abs(d) > 1.2) return;
    text(label, cx - d / 1.2 * w / 2, y, size, color, 'center', '600');
  };
  [[T('B', 'N'), Math.PI], [T('Đ', 'E'), Math.PI / 2], [T('N', 'S'), 0], [T('T', 'W'), -Math.PI / 2]].forEach(([l, a]) => mark(a, l, PALE, 14 * U));
  const bearing = v => Math.atan2(v.x - s.pos.x, v.z - s.pos.z);
  mark(bearing({ x: 0, z: 0 }), '⚑', GOLD, 14 * U);
  for (const w2 of WRECKS) if (w2.found && !w2.collected) mark(bearing(w2), '◆', '#ff7a5a', 12 * U);
  ctx.fillStyle = GOLD; ctx.fillRect(cx - 1, y + 6 * U, 2, 12 * U);
}
function drawHUD() {
  screenSpace(); ctx.clearRect(0, 0, VW, VH);
  const s = state.sub, depth = -s.pos.y, lim = boxLimit(), so = state.sonar;
  vignette(s.lamp ? 0.7 : 0.85);
  if (state.flash > 0) { ctx.fillStyle = `rgba(160,20,10,${state.flash * 0.35})`; ctx.fillRect(0, 0, VW, VH); }
  // markers
  const tg = nextTarget();
  if (so.show > 0 && so.target) drawMarker(so.target.pos, so.target.name, so.target.kind === 'buoy' ? GOLD : '#ff8a6a', !so.weak);
  for (const w of WRECKS) if (!w.collected && w.boxPos.distanceTo(s.pos) < 45 && !(so.show > 0 && so.target && so.target.w === w)) drawMarker(w.boxPos, ['HỘP ĐEN', 'BLACK BOX'], '#ff8a6a', true);
  if (s.boxes >= 5 && !(so.show > 0)) drawMarker(new THREE.Vector3(0, -2, 0), ['PHAO NỔI', 'BUOY'], GOLD, false);
  // depth block
  const x = 34 * U, y = 34 * U;
  text(TL('ĐỘ SÂU', 'DEPTH'), x, y, 11 * U, 'rgba(233,228,214,0.7)', 'left', '600');
  text(`${Math.round(depth)}`, x, y + 36 * U, 46 * U, depth > lim ? '#ff6a50' : PALE, 'left', '400', SERIF);
  text('m', x + textW(`${Math.round(depth)}`, 46 * U) + 6 * U, y + 44 * U, 18 * U, 'rgba(233,228,214,0.7)', 'left', 'italic');
  const nearLim = depth > lim - 10;
  text(depth > lim ? T(`VƯỢT GIỚI HẠN VỎ ${lim} m`, `HULL LIMIT ${lim} m EXCEEDED`) : T(`vỏ chịu tới ${lim} m`, `hull rated to ${lim} m`), x, y + 72 * U, 13 * U, depth > lim ? (Math.sin(state.t * 8) > 0 ? '#ff6a50' : '#ffb0a0') : nearLim ? '#ffcf80' : GOLD, 'left', depth > lim ? '' : 'italic');
  bar(x, y + 92 * U, 170 * U, TL('DƯỠNG KHÍ', 'AIR') + (state.inVent || depth < tune.surface_depth ? T(' · đang nạp', ' · refilling') : ''), s.oxygen, tune.oxygen_max, '#7fd6ff', s.oxygen < tune.oxygen_max * 0.22);
  bar(x, y + 124 * U, 170 * U, TL('VỎ TÀU', 'HULL'), s.hull, tune.hull_max, '#e8c069', s.hull < 30);
  // black boxes
  const rx = VW - 34 * U;
  text(TL('HỘP ĐEN', 'BLACK BOXES'), rx, y, 11 * U, 'rgba(233,228,214,0.7)', 'right', '600');
  for (let i = 0; i < 5; i++) {
    const cx = rx - (4 - i) * 22 * U - 7 * U, cy = y + 28 * U, r = 7 * U;
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
    if (i < s.boxes) { ctx.fillStyle = '#ff8a3a'; ctx.fill(); } else { ctx.strokeStyle = 'rgba(233,228,214,0.5)'; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  text(s.lamp ? TL('ĐÈN: BẬT', 'LAMP: ON') : TL('ĐÈN: TẮT', 'LAMP: OFF'), rx, y + 56 * U, 11 * U, s.lamp ? GOLD : '#8aa0b0', 'right', '600');
  text(so.cd > 0 ? `SONAR ${so.cd.toFixed(1)}s` : TL('SONAR SẴN SÀNG', 'SONAR READY'), rx, y + 74 * U, 11 * U, so.cd > 0 ? '#8aa0b0' : '#7fe6ff', 'right', '600');
  drawCompass();
  // prompt and subtitles
  if (state.canCollect) { text(touchOn ? T('Chạm THU để lấy hộp đen', 'Tap GRAB to take the black box') : T('E — thu hộp đen', 'E — take the black box'), VW / 2, VH * 0.62, 18 * U, '#ffd0a0', 'center', 'italic'); text(T2('', touchOn ? 'Tap GRAB to take the black box' : 'E — take the black box'), VW / 2, VH * 0.62 + 22 * U, 13 * U, 'rgba(255,208,160,0.7)', 'center', 'italic'); }
  if (state.inVent && s.oxygen < tune.oxygen_max - 1) text(T('Cột bọt khí nóng — dưỡng khí đang được nạp', 'Warm bubble vent — refilling air'), VW / 2, VH * 0.68 + 10 * U, 14 * U, '#ffd8a0', 'center', 'italic');
  if (state.msgs.length) {
    const m = state.msgs[0], a = Math.min(1, (m.max - m.t) * 2, m.t * 2);
    ctx.globalAlpha = clamp(a, 0, 1); const two = LANG === 'both';
    text(T(m.vi, m.en), VW / 2, VH - (two ? 84 : 70) * U, 20 * U, PALE, 'center', 'italic', SERIF);
    text(T2(m.vi, m.en), VW / 2, VH - 58 * U, 14 * U, 'rgba(233,228,214,0.65)', 'center', 'italic'); ctx.globalAlpha = 1;
  }
  if (!touchOn) text(T('W/S tiến lùi · A/D quay · Space nổi · Shift lặn · F đèn · Q sonar · E thu · C hải đồ · L ngôn ngữ · Esc dừng', 'W/S move · A/D turn · Space rise · Shift dive · F lamp · Q sonar · E grab · C map · L language · Esc pause'), VW / 2, VH - 24 * U, 11 * U, 'rgba(233,228,214,0.45)', 'center', '', BODY, false);
  // letterbox bars, cinematic
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, 6 * U); ctx.fillRect(0, VH - 6 * U, VW, 6 * U);
  if (state.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${state.fade})`; ctx.fillRect(0, 0, VW, VH); }
}
function drawMap() {
  screenSpace(); ctx.fillStyle = 'rgba(2,8,14,0.82)'; ctx.fillRect(0, 0, VW, VH);
  const S = Math.min(VW, VH) * 0.78, x0 = VW / 2 - S / 2, y0 = VH / 2 - S / 2 + 10 * U, span = WORLD_R * 2.3;
  ctx.globalAlpha = 0.9; ctx.imageSmoothingEnabled = true; ctx.drawImage(world.mapCanvas, x0, y0, S, S); ctx.globalAlpha = 1;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, S, S);
  const P = (x, z) => [x0 + (x / span + 0.5) * S, y0 + (z / span + 0.5) * S];
  spaced(TL('HẢI ĐỒ', 'CHART'), VW / 2, y0 - 22 * U, 16 * U, PALE, 6 * U, 'center');
  let [bx, by] = P(0, 0); text('⚑', bx, by, 18 * U, GOLD); text(T('phao', 'buoy'), bx, by + 16 * U, 11 * U, GOLD, 'center', 'italic');
  for (const w of WRECKS) {
    if (!w.found && !w.collected) continue;
    const [wx, wy] = P(w.x, w.z); text(w.collected ? '◇' : '◆', wx, wy, 16 * U, w.collected ? '#8aa0b0' : '#ff8a5a');
    text(`${Math.round(-w.boxPos.y)} m`, wx, wy + 15 * U, 11 * U, PALE, 'center', 'italic');
  }
  for (const v of VENTS) { const [vx, vy] = P(v.x, v.z); ctx.fillStyle = 'rgba(255,170,90,0.7)'; ctx.beginPath(); ctx.arc(vx, vy, 3 * U, 0, 7); ctx.fill(); }
  const s = state.sub, [sx, sy] = P(s.pos.x, s.pos.z);
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(-s.yaw + Math.PI); ctx.fillStyle = '#ffd24a';
  ctx.beginPath(); ctx.moveTo(0, -9 * U); ctx.lineTo(6 * U, 7 * U); ctx.lineTo(-6 * U, 7 * U); ctx.closePath(); ctx.fill(); ctx.restore();
  text(T('Xác tàu chỉ hiện sau khi sonar dò thấy · chấm cam: cột bọt khí nóng · C để đóng', 'Wrecks appear once sonar finds them · orange dots: bubble vents · C to close'), VW / 2, y0 + S + 20 * U, 12 * U, 'rgba(233,228,214,0.7)', 'center', 'italic');
  text(T2('', 'Wrecks appear once sonar finds them · orange dots: bubble vents · C to close'), VW / 2, y0 + S + 38 * U, 11 * U, 'rgba(233,228,214,0.5)', 'center', 'italic');
}
function button(label, sub, cx, cy, w, h, fn) {
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  ctx.fillStyle = 'rgba(217,181,106,0.08)'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  if (sub) { text(label, cx, cy - 7 * U, 17 * U, PALE, 'center', '700', SERIF); text(sub, cx, cy + 13 * U, 11 * U, 'rgba(233,228,214,0.65)', 'center', '600'); }
  else text(label, cx, cy, 17 * U, PALE, 'center', '700', SERIF);
  pointerUI.push({ x: cx - w / 2, y: cy - h / 2, w, h, fn });
}
function langChip(x, y, align = 'left') { // a clickable language switch
  const s = `${T('Ngôn ngữ', 'Language')}: ${LANG_NAME()}  ·  L`, w = textW(s, 12 * U, '600', BODY) + 24 * U, h = 26 * U;
  const x0 = align === 'right' ? x - w : x;
  ctx.strokeStyle = 'rgba(217,181,106,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x0, y - h / 2, w, h);
  text(s, x0 + w / 2, y, 12 * U, GOLD, 'center', '600');
  pointerUI.push({ x: x0, y: y - h / 2, w, h, fn: cycleLang });
}
function drawTitle() {
  screenSpace(); ctx.clearRect(0, 0, VW, VH); pointerUI.length = 0;
  const g = ctx.createLinearGradient(0, 0, VW * 0.65, 0); g.addColorStop(0, 'rgba(1,6,12,0.9)'); g.addColorStop(1, 'rgba(1,6,12,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); vignette(0.6);
  if (!fontsReady) return; // wait for the embedded fonts, never flash a fallback
  const x = Math.max(40 * U, VW * 0.08), y = VH * 0.28, two = LANG === 'both';
  spaced(T('MỘT CHUYẾN LẶN ĐÊM', 'A NIGHT DIVE'), x, y - 64 * U, 13 * U, GOLD, 6 * U);
  text(T('VỰC SÂU', 'THE DEEP'), x - 4 * U, y, 96 * U, PALE, 'left', '700', SERIF);
  if (LANG === 'both') text('THE DEEP', x, y + 62 * U, 16 * U, GOLD, 'left', '600');
  else if (LANG === 'en') text('Vực Sâu', x, y + 62 * U, 16 * U, GOLD, 'left', 'italic 400', SERIF);
  ctx.fillStyle = GOLD; ctx.fillRect(x, y + 82 * U, 64 * U, 1.5);
  const lines = [
    ['Năm con tàu chìm xuống vực trong cùng một đêm bão.', 'Five ships sank into the trench on the same stormy night.'],
    ['Hộp đen của chúng vẫn nhấp nháy dưới đáy, nơi ánh trăng không chạm tới.', 'Their black boxes still blink on the seabed, far below the moonlight.'],
    ['Bạn có một chiếc tàu ngầm nhỏ, một ngọn đèn pha, và rất ít dưỡng khí.', 'You have a small submarine, one floodlight, and very little air.'],
  ];
  let ly = y + 112 * U;
  for (const [vi, en] of lines) {
    text(T(vi, en), x, ly, 19 * U, 'rgba(233,228,214,0.92)', 'left', 'italic 400', SERIF);
    if (two) { text(en, x, ly + 21 * U, 13 * U, 'rgba(233,228,214,0.55)', 'left', 'italic'); ly += 48 * U; } else ly += 30 * U;
  }
  const by = ly + 50 * U;
  button(touchOn ? T('CHẠM ĐỂ LẶN', 'TAP TO DIVE') : T('LẶN XUỐNG', 'DIVE'), two ? (touchOn ? 'TAP TO DIVE' : 'DIVE') : '', x + 120 * U, by, 240 * U, 56 * U, () => hit.add('Enter'));
  if (!touchOn) text(T('Enter để bắt đầu', 'Press Enter to start') + (two ? ' · Press Enter to start' : ''), x + 120 * U, by + 46 * U, 12 * U, 'rgba(233,228,214,0.55)', 'center', 'italic');
  langChip(x, by + 84 * U);
  if (!touchOn) {
    text(T('W/S tiến lùi · A/D quay · Space nổi · Shift lặn · F đèn · Q sonar · E thu hộp đen · C hải đồ · M âm thanh', 'W/S move · A/D turn · Space rise · Shift dive · F lamp · Q sonar · E grab box · C chart · M sound'), x, VH - (two ? 52 : 40) * U, 12 * U, 'rgba(233,228,214,0.6)', 'left', '', BODY, false);
    if (two) text('W/S move · A/D turn · Space rise · Shift dive · F lamp · Q sonar · E grab box · C chart · M sound', x, VH - 34 * U, 11 * U, 'rgba(233,228,214,0.4)', 'left', '', BODY, false);
  }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, 8 * U); ctx.fillRect(0, VH - 8 * U, VW, 8 * U);
}
function drawEnd(win) {
  screenSpace(); ctx.clearRect(0, 0, VW, VH); pointerUI.length = 0;
  const a = clamp(state.endT / 1.5, 0, 1), two = LANG === 'both', cy = VH * 0.32;
  ctx.fillStyle = `rgba(1,5,10,${0.75 * a})`; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = a;
  const head = win ? ['TRỞ VỀ', 'HOMEWARD'] : ['CHÌM VÀO BÓNG TỐI', 'LOST TO THE DARK'];
  text(T(head[0], head[1]), VW / 2, cy, (win ? 64 : 50) * U, win ? PALE : '#e8b0a0', 'center', '700', SERIF);
  if (two) text(head[1], VW / 2, cy + 48 * U, 15 * U, GOLD, 'center', '600');
  ctx.fillStyle = GOLD; ctx.fillRect(VW / 2 - 32 * U, cy + 66 * U, 64 * U, 1.5);
  const msg = win ? ['Năm hộp đen đã về tới mặt nước. Những con tàu sẽ không bị lãng quên.', 'Five black boxes reached the surface. The ships will not be forgotten.'] : state.cause;
  let ly = cy + 100 * U;
  const pair = (p, size, color, style, font) => {
    text(T(p[0], p[1]), VW / 2, ly, size, color, 'center', style, font);
    if (two) { text(p[1], VW / 2, ly + size * 0.95, size * 0.68, 'rgba(233,228,214,0.55)', 'center', 'italic'); ly += size * 2.1; } else ly += size * 1.6;
  };
  pair(msg, 21 * U, PALE, 'italic 400', SERIF);
  pair(state.gained, 16 * U, GOLD, '600', BODY);
  const st = state.stats;
  pair([`thời gian ${fmtTime(state.t)} · sonar ${st.pings} lần · sứa chích ${st.zaps} · cá cắn ${st.bites}`,
    `time ${fmtTime(state.t)} · sonar ${st.pings} pings · jelly stings ${st.zaps} · fish bites ${st.bites}`], 13 * U, 'rgba(233,228,214,0.75)', 'italic', BODY);
  const again = win ? ['LẶN LẠI', 'DIVE AGAIN'] : ['THỬ LẠI', 'TRY AGAIN'];
  button(T(again[0], again[1]), two ? again[1] : '', VW / 2, ly + 40 * U, 220 * U, 54 * U, () => hit.add('Enter'));
  ctx.globalAlpha = 1;
}

// ---- Scenes -------------------------------------------------------------------------------------
function startDive() { reset(); scene = 'play'; state.fade = 1; sfx.start(); events.push({ type: 'start' }); }
function titleSetup() { // the submarine idles beside the first wreck for the title shot
  const w = WRECKS[0], s = state.sub;
  s.pos.set(w.x + Math.cos(w.yaw) * 14, w.bedY + 9, w.z - Math.sin(w.yaw) * 14); s.prev.copy(s.pos);
  s.yaw = Math.atan2(w.x - s.pos.x, w.z - s.pos.z) + 0.5;
}
const scenes = {
  title: { update(dt) { state.t += dt; if (tapped('ok') || tapped('up')) startDive(); }, draw() { render3D('title'); drawTitle(); } },
  figures: { update(dt) { state.t += dt; }, draw() { render3D('figures'); screenSpace(); ctx.clearRect(0, 0, VW, VH); text(TL('tàu ngầm · sứa điện · cá răng nanh', 'submarine · jellyfish · fangfish'), VW / 2, VH - 40, 20, PALE); } },
  play: {
    update(dt) {
      if (tapped('pause')) { scene = 'pause'; return; }
      if (tapped('map')) { scene = 'map'; return; }
      updatePlay(dt);
    },
    draw() { pointerUI.length = 0; render3D('play'); drawHUD(); },
  },
  map: { update() { if (tapped('map') || tapped('pause') || tapped('ok')) scene = 'play'; }, draw() { render3D('map'); drawHUD(); drawMap(); } },
  pause: {
    update() { if (tapped('pause') || tapped('ok')) scene = 'play'; },
    draw() {
      render3D('pause'); drawHUD(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VW, VH);
      pointerUI.length = 0;
      text(T('TẠM DỪNG', 'PAUSED'), VW / 2, VH / 2 - 40 * U, 44 * U, PALE, 'center', '700', SERIF);
      if (LANG === 'both') text('PAUSED', VW / 2, VH / 2 - 6 * U, 14 * U, GOLD, 'center', '600');
      text(T('Esc hoặc Enter để lặn tiếp · M bật/tắt âm thanh', 'Esc or Enter to resume · M toggles sound'), VW / 2, VH / 2 + 26 * U, 15 * U, GOLD, 'center', 'italic');
      if (LANG === 'both') text('Esc or Enter to resume · M toggles sound', VW / 2, VH / 2 + 46 * U, 12 * U, 'rgba(233,228,214,0.6)', 'center', 'italic');
      langChip(VW / 2 - 130 * U, VH / 2 + 86 * U);
    },
  },
  over: { update(dt) { state.endT += dt; if (state.endT > 1 && (tapped('ok') || tapped('retry'))) startDive(); }, draw() { render3D('over'); drawEnd(false); } },
  results: { update(dt) { state.endT += dt; if (state.endT > 1 && (tapped('ok') || tapped('retry'))) startDive(); }, draw() { render3D('results'); drawEnd(true); } },
};

// ---- Loop: fixed step, frame time clamped -------------------------------------------------------
function step() {
  if (tapped('mute')) setMuted(!muted);
  if (tapped('lang')) cycleLang();
  scenes[scene].update(STEP); hit.clear();
  if (audio) {
    const s = state.sub, depth = -s.pos.y;
    level(audio.rumble.gain, scene === 'play' || scene === 'title' ? 0.35 + smooth(0, 150, depth) * 0.35 : 0.1);
    level(audio.rumbleF, 120 + (1 - smooth(0, 150, depth)) * 220);
    const sp = Math.hypot(s.vel.x, s.vel.z) + Math.abs(s.vel.y) * 0.5;
    level(audio.motor.gain, scene === 'play' ? 0.03 + sp * 0.012 : 0);
    level(audio.motorF, 45 + sp * 4);
  }
}
let last, acc = 0, ALPHA = 1;
function tick() {
  const now = clock.now();
  acc += Math.min(now - last, 0.25); last = now;
  while (acc >= STEP) { step(); acc -= STEP; }
  ALPHA = acc / STEP;
  drawFrame();
}
function drawFrame() { scenes[scene].draw(); }
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

window.game = {
  get scene() { return scene; },
  get state() { return state; },
  get wrecks() { return WRECKS; },
  get vents() { return VENTS; },
  get fishes() { return fishes; },
  get jellies() { return jellies; },
  groundY,
  press(code) { hit.add(code); },
  hold(code, on) { on ? down.add(code) : down.delete(code); },
  get events() { return events; },
  step(n = 1, draw = true, alpha = 1) { for (let i = 0; i < n; i++) step(); if (draw) { ALPHA = alpha; drawFrame(); } },
};

reset();
scene = params.get('scene') || 'title';
if (scene === 'title' || scene === 'figures') titleSetup();
if (scene === 'figures') { // the three figures side by side
  const s = state.sub, j = jellies[0], f = fishes[0];
  if (j) { j.home = s.pos.y + 1; j.x = s.pos.x + 7; j.z = s.pos.z; }
  if (f) { f.pos.set(s.pos.x - 8, s.pos.y, s.pos.z); f.st = 'tell'; f.t = 99; }
}
if (scene === 'play') state.fade = 0;
last = clock.now();
if (params.get('manual') === '1') drawFrame();
else { requestAnimationFrame(frame); setInterval(timer, 50); }
