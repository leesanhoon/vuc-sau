'use strict';
// PROTOTYPE - NOT FOR PRODUCTION
// Question: Một game 3D lặn biển tối tìm xác tàu, gói trong một trang web, có giữ được cảm giác điện ảnh không?
// Date: 2026-12-01
// world.js: the seabed, the wrecks, plants, rocks, vents, the buoy, glow sprites, marine snow, light shafts.

const WORLD_R = 300; // the play area is a disc of this radius around the buoy
function vnoise(x, z) { // smooth value noise, 0..1
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = vhash(ix, iz), b = vhash(ix + 1, iz), c = vhash(ix, iz + 1), d = vhash(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}
function fbm(x, z) { return vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 17, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3 + 9) * 0.15; }

let WRECKS = [], VENTS = [];
// Seabed height (negative y) at x,z. Deeper further from the buoy, rough, flattened under each wreck.
function groundY(x, z) {
  const r = Math.hypot(x, z);
  let d = 26 + r * 0.56 + (fbm(x / 38, z / 38) - 0.5) * 34 + (vnoise(x / 9, z / 9) - 0.5) * 4;
  d += smooth(WORLD_R - 30, WORLD_R + 40, r) * 60; // the rim falls away into the abyss
  for (const w of WRECKS) {
    const k = 1 - smooth(14, 46, Math.hypot(x - w.x, z - w.z));
    if (k > 0) d = lerp(d, w.bed, k);
  }
  return -Math.max(12, d);
}

// ---- Shared textures --------------------------------------------------------------------
function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.25)') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, mid); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const GLOW = glowTexture();
function glowSprite(color, size, opacity = 1) {
  const m = new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
}
function shaftTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, 256);
  gy.addColorStop(0, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gy; g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

// ---- Lights and water -------------------------------------------------------------------
const FOG_TOP = new THREE.Color('#0e4a63'), FOG_DEEP = new THREE.Color('#010509');
scene3.fog = new THREE.FogExp2(FOG_TOP.clone(), 0.02);
scene3.background = scene3.fog.color;
const hemi = new THREE.HemisphereLight('#6fb6d6', '#0a1418', 0.9);
scene3.add(hemi);
const moon = new THREE.DirectionalLight('#9fd0ff', 0.5);
moon.position.set(40, 100, 20); scene3.add(moon);
const surface = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000, 1, 1),
  new THREE.MeshBasicMaterial({ color: '#3f8fb0', side: THREE.DoubleSide, transparent: true, opacity: 0.55, fog: true }));
surface.rotation.x = Math.PI / 2; surface.position.y = 0; scene3.add(surface);

// ---- Build the world ---------------------------------------------------------------------
const world = { group: new THREE.Group(), kelp: null, kelpData: [], shafts: [], snow: null, mapCanvas: null };
scene3.add(world.group);
const WOOD = new THREE.MeshStandardMaterial({ color: '#5a3f2a', roughness: 0.95 });
const WOOD_DARK = new THREE.MeshStandardMaterial({ color: '#3a2819', roughness: 1 });
const RUST = new THREE.MeshStandardMaterial({ color: '#8a5434', roughness: 0.85, metalness: 0 });
const RUST_DARK = new THREE.MeshStandardMaterial({ color: '#5a4038', roughness: 0.9, metalness: 0 });
const MOSS = new THREE.MeshStandardMaterial({ color: '#2f4a3a', roughness: 1 });
const BOX_MAT = new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.5, emissive: '#5a1800', emissiveIntensity: 0.6 });

function buildWorld() {
  world.group.clear();
  // Wrecks first: the seabed flattens under them. Each is deeper and further than the last.
  const DIST = [72, 122, 172, 222, 262], BED = [50, 82, 114, 146, 176];
  const a0 = rng() * Math.PI * 2;
  WRECKS = DIST.map((r, i) => {
    const a = a0 + i * 2.4 + (rng() - 0.5) * 0.5;
    return { i, x: Math.cos(a) * r, z: Math.sin(a) * r, bed: BED[i], yaw: rng() * Math.PI * 2,
      kind: i % 2 === 0 ? 'wood' : 'iron', found: false, collected: false, colliders: [] };
  });
  VENTS = [2, 3, 4].map(i => {
    const w = WRECKS[i], a = rng() * Math.PI * 2;
    const x = w.x + Math.cos(a) * 30, z = w.z + Math.sin(a) * 30;
    return { x, z, y: groundY(x, z) };
  });

  // The seabed
  const N = CHEAP ? 110 : 200, S = WORLD_R * 2 + 160;
  const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const sand = new THREE.Color('#8a8264'), rock = new THREE.Color('#3b4443'), deep = new THREE.Color('#2a3036'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = groundY(x, z); pos.setY(i, y);
    const slope = Math.abs(groundY(x + 2, z) - y) + Math.abs(groundY(x, z + 2) - y);
    c.copy(sand).lerp(deep, smooth(40, 200, -y)).lerp(rock, smooth(1.2, 3.5, slope));
    c.multiplyScalar(0.85 + vhash(i, 3) * 0.3);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true; world.group.add(ground);

  // Rocks
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) { const k = 0.75 + vhash(i, 5) * 0.5; rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k * 0.7, rp.getZ(i) * k); }
  rockGeo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#4a5150', roughness: 1, flatShading: true }), 420);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  world.rocks = []; let rn = 0;
  for (let i = 0; i < 420; i++) {
    const a = rng() * Math.PI * 2, r = 20 + Math.sqrt(rng()) * (WORLD_R + 40);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = 1 + rng() * rng() * 7;
    if (WRECKS.some(w => Math.hypot(x - w.x, z - w.z) < 18)) continue;
    e.set(rng() * 0.6, rng() * 6, rng() * 0.6); q.setFromEuler(e);
    m4.compose(v.set(x, groundY(x, z) + s * 0.25, z), q, sc.set(s, s * (0.6 + rng() * 0.8), s * (0.8 + rng() * 0.5)));
    rocks.setMatrixAt(rn++, m4);
    if (s > 3) world.rocks.push({ x, y: groundY(x, z) + s * 0.25, z, r: s * 0.8 });
  }
  rocks.count = rn; rocks.castShadow = rocks.receiveShadow = true; world.group.add(rocks);

  // Kelp: tall bent blades that sway; only shallow-ish water
  const kelpGeo = new THREE.PlaneGeometry(0.7, 10, 1, 6); kelpGeo.translate(0, 5, 0);
  const kp = kelpGeo.attributes.position;
  for (let i = 0; i < kp.count; i++) { const y = kp.getY(i); kp.setZ(i, Math.sin(y * 0.4) * 0.6); kp.setX(i, kp.getX(i) * (1 - y / 12)); }
  kelpGeo.computeVertexNormals();
  const KN = CHEAP ? 200 : 520;
  const kelp = new THREE.InstancedMesh(kelpGeo, new THREE.MeshStandardMaterial({ color: '#3d6b3a', roughness: 0.9, side: THREE.DoubleSide, emissive: '#0b1a0a' }), KN);
  world.kelpData = [];
  for (let i = 0; i < KN; i++) {
    const a = rng() * Math.PI * 2, r = 8 + Math.sqrt(rng()) * 190, x = Math.cos(a) * r, z = Math.sin(a) * r, y = groundY(x, z);
    const clear = WRECKS.some(w => Math.hypot(x - w.x, z - w.z) < 32);
    world.kelpData.push({ x, y: y > -120 && !clear ? y : -9999, z, s: 0.7 + rng() * 1.3, yaw: rng() * 6.28, ph: rng() * 6.28 });
  }
  kelp.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.kelp = kelp; world.group.add(kelp);

  // Glowing plants: little blue-green tubes with a light at the tip, deeper down
  const tubeGeo = new THREE.CylinderGeometry(0.08, 0.18, 1.6, 5); tubeGeo.translate(0, 0.8, 0);
  const TN = 360;
  const tubes = new THREE.InstancedMesh(tubeGeo, new THREE.MeshStandardMaterial({ color: '#204050', emissive: '#28d0c0', emissiveIntensity: 0.9 }), TN);
  for (let i = 0; i < TN; i++) {
    const a = rng() * Math.PI * 2, r = 60 + Math.sqrt(rng()) * 250, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const s = 0.6 + rng() * 1.4; e.set((rng() - 0.5) * 0.5, 0, (rng() - 0.5) * 0.5); q.setFromEuler(e);
    m4.compose(v.set(x, groundY(x, z) - 0.2, z), q, sc.set(s, s, s)); tubes.setMatrixAt(i, m4);
  }
  world.group.add(tubes);

  // Wrecks
  WRECKS.forEach(w => buildWreck(w));
  // Vents: a hot crack that breathes bubbles; standing in the column refills air
  for (const vt of VENTS) {
    const g = new THREE.Group(); g.position.set(vt.x, vt.y, vt.z);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3, 7, 1, true), new THREE.MeshStandardMaterial({ color: '#2a2422', roughness: 1, emissive: '#ff5a10', emissiveIntensity: 0.25, side: THREE.DoubleSide }));
    cone.position.y = 1.2; g.add(cone);
    const gl = glowSprite('#ffb070', 10, 0.7); gl.position.y = 2.6; g.add(gl);
    world.group.add(g); vt.glow = gl;
  }
  // The buoy at the surface
  const buoy = new THREE.Group();
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 2.2, 12), new THREE.MeshStandardMaterial({ color: '#d23a2a', roughness: 0.6, emissive: '#3a0800' }));
  bb.position.y = 0.2; buoy.add(bb);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 4), RUST_DARK); chain.position.y = -3; buoy.add(chain);
  const bl = glowSprite('#ffe0a0', 9, 0.9); bl.position.y = -1.5; buoy.add(bl);
  world.buoyGlow = bl; world.group.add(buoy);

  // Light shafts from the surface
  const stex = shaftTexture();
  world.shafts = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6 + rng() * 10, 70), new THREE.MeshBasicMaterial({ map: stex, color: '#9fe0ff', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set((rng() - 0.5) * 160, -34, (rng() - 0.5) * 160); m.rotation.z = (rng() - 0.5) * 0.25; m.rotation.y = rng() * 3;
    m.userData = { ph: rng() * 6, base: 0.06 + rng() * 0.1, ox: m.position.x, oz: m.position.z };
    world.shafts.push(m); scene3.add(m);
  }
  buildSnow();
  buildMapImage();
}

function addCollider(w, lx, ly, lz, r) { // a sphere in the wreck's own space
  const c = Math.cos(w.yaw), s = Math.sin(w.yaw);
  w.colliders.push({ x: w.x + lx * c + lz * s, y: w.bedY + ly, z: w.z - lx * s + lz * c, r });
}
function buildWreck(w) {
  const g = new THREE.Group();
  w.bedY = groundY(w.x, w.z);
  g.position.set(w.x, w.bedY, w.z); g.rotation.y = w.yaw;
  const shadowy = o => { o.castShadow = true; o.receiveShadow = true; return o; };
  if (w.kind === 'wood') {
    // a wooden junk on its side: curved hull from an extruded profile, broken masts, scattered planks
    const sh = new THREE.Shape();
    sh.moveTo(-11, 3.5); sh.quadraticCurveTo(-9, -1.5, -4, -2.4); sh.lineTo(6, -2.4); sh.quadraticCurveTo(11, -1, 12.5, 4.2);
    sh.lineTo(10, 3.6); sh.lineTo(-9, 3.6); sh.closePath();
    const hull = shadowy(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 6.5, bevelEnabled: false, curveSegments: 6 }), WOOD));
    hull.geometry.translate(0, 0, -3.25);
    const body = new THREE.Group(); body.add(hull); body.rotation.z = 0.08; body.rotation.x = 0.5; body.position.y = 2.2;
    for (let i = -8; i <= 9; i += 2.2) { // ribs where planks are missing
      const rib = shadowy(new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.22, 4, 8, Math.PI), WOOD_DARK));
      rib.rotation.y = Math.PI / 2; rib.rotation.z = Math.PI; rib.position.set(i, 1.4, 0); body.add(rib);
    }
    const deck = shadowy(new THREE.Mesh(new THREE.BoxGeometry(19, 0.4, 6.2), WOOD_DARK)); deck.position.y = 3.4; body.add(deck);
    const cabin = shadowy(new THREE.Mesh(new THREE.BoxGeometry(5, 3, 5), WOOD)); cabin.position.set(-6, 5, 0); body.add(cabin);
    [[2, 13], [-3, 8]].forEach(([x, h], k) => {
      const mast = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, h, 6), WOOD_DARK));
      mast.position.set(x, 3.4 + h / 2, 0); mast.rotation.z = k ? 0.35 : -0.15; body.add(mast);
    });
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(6, 7, 3, 3), new THREE.MeshStandardMaterial({ color: '#7a5a3a', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    sail.position.set(3.5, 10, 0.6); sail.rotation.set(0.2, 0.3, -0.2); body.add(sail);
    g.add(body);
    for (let i = 0; i < 9; i++) {
      const p = shadowy(new THREE.Mesh(new THREE.BoxGeometry(3 + rng() * 3, 0.2, 0.5), WOOD));
      const a = rng() * 6.28, r = 9 + rng() * 9; p.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r); p.rotation.set(rng() * 0.3, rng() * 3, rng() * 0.3); g.add(p);
    }
    for (let x = -9; x <= 10; x += 4) addCollider(w, x, 3, 0, 4);
  } else {
    // a rusted steel freighter broken in two, the halves leaning apart
    for (const half of [-1, 1]) {
      const hg = new THREE.Group();
      const hull = shadowy(new THREE.Mesh(new THREE.BoxGeometry(16, 6, 7), RUST)); hull.position.set(half * 8.5, 3, 0); hg.add(hull);
      const bow = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(3.5, 0.5, 6, 4, 1), RUST));
      bow.rotation.z = half * Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(1, 1, 1.4); bow.position.set(half * 19, 3, 0); hg.add(bow);
      const deck = shadowy(new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 7.4), RUST_DARK)); deck.position.set(half * 8.5, 6.2, 0); hg.add(deck);
      if (half < 0) {
        const bridge = shadowy(new THREE.Mesh(new THREE.BoxGeometry(5, 5, 6), RUST_DARK)); bridge.position.set(-12, 9, 0); hg.add(bridge);
        for (let k = 0; k < 4; k++) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ color: '#0a0a0a' }));
          win.position.set(-9.45, 10, -2 + k * 1.3); win.rotation.y = Math.PI / 2; hg.add(win);
        }
        const funnel = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 5, 10), RUST)); funnel.position.set(-6, 9, 0); funnel.rotation.z = 0.3; hg.add(funnel);
      } else {
        const crane = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 0.5), RUST_DARK)); crane.position.set(10, 10, 0); crane.rotation.z = -0.6; hg.add(crane);
        for (let k = 0; k < 3; k++) {
          const crate = shadowy(new THREE.Mesh(new THREE.BoxGeometry(2.2, 2, 2), k % 2 ? MOSS : RUST_DARK));
          crate.position.set(4 + k * 3, 7.4, (rng() - 0.5) * 3); crate.rotation.y = rng(); hg.add(crate);
        }
      }
      hg.rotation.z = half * 0.12; hg.rotation.x = half * 0.25; hg.position.x = half * 1.5;
      g.add(hg);
    }
    for (let x = -19; x <= 19; x += 4.5) addCollider(w, x, 3.5, 0, 4.2);
  }
  // the black box: orange, with a red light that blinks
  const box = new THREE.Group();
  const bm = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.5), BOX_MAT)); box.add(bm);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 1.55), new THREE.MeshStandardMaterial({ color: '#f0f0e0' })); box.add(strip);
  const blink = glowSprite('#ff2a1a', 7, 1); blink.position.y = 0.7; box.add(blink);
  const lx = w.kind === 'wood' ? 1 : 0.5, lz = w.kind === 'wood' ? 7 : 7.5;
  box.position.set(lx, w.kind === 'wood' ? 1.3 : 0.8, lz); box.rotation.set(0.3, 0.7, 0.1);
  g.add(box);
  w.group = g; w.box = box; w.blink = blink;
  world.group.add(g);
  const c = Math.cos(w.yaw), s = Math.sin(w.yaw);
  w.boxPos = new THREE.Vector3(w.x + lx * c + lz * s, w.bedY + box.position.y, w.z - lx * s + lz * c);
}

// Marine snow: drifting specks around the camera, bright inside the lamp's beam
function buildSnow() {
  const N = CHEAP ? 1200 : 4200, p = new Float32Array(N * 3), seedA = new Float32Array(N);
  for (let i = 0; i < N; i++) { p[i * 3] = rng() * 80; p[i * 3 + 1] = rng() * 80; p[i * 3 + 2] = rng() * 80; seedA[i] = rng(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seedA, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uLampPos: { value: new THREE.Vector3() }, uLampDir: { value: new THREE.Vector3(0, 0, 1) }, uLamp: { value: 1 }, uAmb: { value: 0.3 }, uScale: { value: 300 } },
    vertexShader: `
      attribute float seed; uniform vec3 uCam; uniform float uTime; uniform vec3 uLampPos; uniform vec3 uLampDir; uniform float uLamp; uniform float uAmb; uniform float uScale;
      varying float vB;
      void main() {
        vec3 p = position + vec3(sin(uTime * 0.3 + seed * 20.0) * 1.5, -uTime * (0.25 + seed * 0.3), cos(uTime * 0.2 + seed * 13.0) * 1.5);
        p = mod(p - uCam + 40.0, 80.0) + uCam - 40.0;
        vec3 d = p - uLampPos; float dist = length(d);
        float cone = smoothstep(0.86, 0.97, dot(d / max(dist, 0.001), uLampDir)) * uLamp * clamp(1.0 - dist / 45.0, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float fade = clamp(1.0 - (-mv.z) / 40.0, 0.0, 1.0);
        vB = (uAmb * 0.35 + cone * 1.4) * fade;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.35 + seed * 0.5) * uScale / max(-mv.z, 0.5);
      }`,
    fragmentShader: `
      varying float vB;
      void main() { vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)); gl_FragColor = vec4(vec3(0.85, 0.93, 1.0) * vB * a, 1.0); }`,
  });
  world.snow = new THREE.Points(geo, mat); world.snow.frustumCulled = false; scene3.add(world.snow);
}

// A top-down picture of the seabed for the map screen
function buildMapImage() {
  const c = document.createElement('canvas'), N = 160; c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - 0.5) * WORLD_R * 2.3, z = (j / N - 0.5) * WORLD_R * 2.3, d = -groundY(x, z);
    const k = clamp(1 - d / 230, 0, 1), o = (j * N + i) * 4;
    const ridge = (Math.floor(d / 15) !== Math.floor(-groundY(x + 4, z) / 15)) ? 0.25 : 0;
    img.data[o] = 20 + 90 * k + ridge * 120; img.data[o + 1] = 40 + 120 * k + ridge * 110; img.data[o + 2] = 60 + 110 * k + ridge * 80; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); world.mapCanvas = c;
}

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function updateWorld(t, cam, depth) {
  // kelp sways near the camera
  const kd = world.kelpData;
  for (let i = 0; i < kd.length; i++) {
    const k = kd[i], near = Math.abs(k.x - cam.x) < 120 && Math.abs(k.z - cam.z) < 120;
    const sway = near ? Math.sin(t * 0.7 + k.ph) * 0.18 : 0;
    _e.set(sway, k.yaw, Math.cos(t * 0.5 + k.ph) * 0.12); _q.setFromEuler(_e);
    _m4.compose(_v.set(k.x, k.y, k.z), _q, _s.set(k.s, k.s * (1 + 0.6 * (i % 3)), k.s)); world.kelp.setMatrixAt(i, _m4);
  }
  world.kelp.instanceMatrix.needsUpdate = true;
  // shafts follow the camera loosely and fade with depth
  const sh = 1 - smooth(10, 70, depth);
  for (const m of world.shafts) {
    const u = m.userData;
    m.position.x = cam.x + u.ox; m.position.z = cam.z + u.oz;
    m.material.opacity = u.base * sh * (0.7 + 0.3 * Math.sin(t * 0.6 + u.ph));
    m.visible = sh > 0.01;
  }
  for (const w of WRECKS) w.blink.material.opacity = w.collected ? 0 : (Math.sin(t * 5 + w.i) > 0.2 ? 1 : 0.15);
  for (const v of VENTS) v.glow.material.opacity = 0.5 + 0.25 * Math.sin(t * 3 + v.x);
  world.buoyGlow.material.opacity = 0.6 + 0.3 * Math.sin(t * 2);
}
