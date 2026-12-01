import * as THREE from './three.module.min.js';

const UP = new THREE.Vector3(0, 1, 0);
const OUTLINE = 0x1b2333;
const geoCache = {};

function sphere() {
  return geoCache.sphere || (geoCache.sphere = new THREE.SphereGeometry(1, 18, 14));
}
function lowSphere() {
  return geoCache.low || (geoCache.low = new THREE.SphereGeometry(1, 10, 8));
}
function box() {
  return geoCache.box || (geoCache.box = new THREE.BoxGeometry(1, 1, 1));
}

let gradientMap = null;
function toonMat(color, opts = {}) {
  if (!gradientMap) {
    gradientMap = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
    gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({ color, gradientMap, ...opts });
}
export { toonMat };

const outlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide });

function mesh(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

function lighten(hex, t) {
  const c = new THREE.Color(hex);
  return c.lerp(new THREE.Color(0xffffff), t);
}

function makeHat(kind, R, colors) {
  const g = new THREE.Group();
  if (kind === 'cowboy') {
    const brown = toonMat(0x9a5b2c);
    const brim = mesh(new THREE.CylinderGeometry(1, 1, 1, 20), brown, 0, 0, 0, R * 1.55, R * 0.08, R * 1.55);
    const crown = mesh(new THREE.CylinderGeometry(0.75, 0.9, 1, 16), brown, 0, R * 0.42, 0, R, R * 0.8, R);
    const band = mesh(new THREE.CylinderGeometry(0.92, 0.92, 1, 16), toonMat(0x3b2412), 0, R * 0.12, 0, R, R * 0.16, R);
    g.add(brim, crown, band);
  } else if (kind === 'beanie') {
    const red = toonMat(colors && colors[0] === 0xff6b6b ? 0x2f7fe0 : 0xe8483b);
    const cap = mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, -R * 0.05, 0, R * 1.12, R * 0.95, R * 1.12);
    const rim = mesh(new THREE.TorusGeometry(1, 0.22, 8, 20), toonMat(0xffffff), 0, -R * 0.02, 0, R * 1.08, R * 1.08, R * 1.08);
    rim.rotation.x = Math.PI / 2;
    const pom = mesh(sphere(), toonMat(0xffffff), 0, R * 0.98, 0, R * 0.32);
    g.add(cap, rim, pom);
  } else if (kind === 'flower') {
    const petal = toonMat(0xff7eb6);
    const f = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      f.add(mesh(lowSphere(), petal, Math.cos(a) * R * 0.32, Math.sin(a) * R * 0.32, 0, R * 0.24, R * 0.24, R * 0.1));
    }
    f.add(mesh(lowSphere(), toonMat(0xffd84a), 0, 0, R * 0.05, R * 0.18, R * 0.18, R * 0.12));
    f.position.set(R * 0.75, R * 0.1, R * 0.2);
    f.rotation.y = 0.9;
    g.add(f);
  } else if (kind === 'leaf') {
    const leaf = mesh(lowSphere(), toonMat(0x3faa3a), 0, R * 0.2, 0, R * 1.5, R * 0.12, R * 1.05);
    leaf.rotation.z = 0.25;
    const stem = mesh(box(), toonMat(0x2e7d32), 0, R * 0.45, 0, R * 0.06, R * 0.5, R * 0.06);
    g.add(leaf, stem);
  } else if (kind === 'helmet') {
    const tan = toonMat(0xe3c98f);
    const dome = mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tan, 0, 0, 0, R * 1.08, R * 0.9, R * 1.18);
    const brim = mesh(new THREE.CylinderGeometry(1, 1, 1, 20), tan, 0, 0, 0, R * 1.45, R * 0.06, R * 1.55);
    const band = mesh(new THREE.CylinderGeometry(1, 1, 1, 16), toonMat(0x6b4a2a), 0, R * 0.1, 0, R * 1.1, R * 0.14, R * 1.2);
    g.add(dome, brim, band);
  } else if (kind === 'crown') {
    const gold = toonMat(0xffc928, { emissive: 0x332200 });
    const ring = mesh(new THREE.CylinderGeometry(1, 1.05, 1, 20, 1, true), gold, 0, R * 0.25, 0, R * 0.95, R * 0.5, R * 0.95);
    ring.material = gold.clone();
    ring.material.side = THREE.DoubleSide;
    g.add(ring);
    const cone = new THREE.ConeGeometry(1, 1, 6);
    g.userData.gems = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.add(mesh(cone, gold, Math.sin(a) * R * 0.92, R * 0.72, Math.cos(a) * R * 0.92, R * 0.16, R * 0.45, R * 0.16));
    }
    const gemColors = [0xff4b4b, 0x1cb0f6, 0x58cc02, 0xff8a00, 0xff6fae, 0x7ae6ff, 0xffffff];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const gem = mesh(lowSphere(), toonMat(gemColors[i], { emissive: gemColors[i], emissiveIntensity: 0.25 }),
        Math.sin(a) * R * 0.98, R * 0.25, Math.cos(a) * R * 0.98, R * 0.13);
      g.add(gem);
      g.userData.gems.push(gem);
    }
  }
  return g;
}

export class Snake {
  constructor(parent, o = {}) {
    this.R = o.radius || 0.3;
    this.L = o.length || 4.2;
    this.M = o.segments || 26;
    this.RAD = 9;
    this.colors = o.colors || [0x47c96b, 0xf7e05a];
    this.grumpy = !!o.grumpy;
    this.boss = !!o.boss;
    this.group = new THREE.Group();
    parent.add(this.group);

    this.pos = new THREE.Vector3();
    this.dir = new THREE.Vector3(0, 0, 1);
    this.raise = o.raise ?? 0.9;
    this.amp = o.amp ?? 0.35;
    this.phase = Math.random() * 10;
    this.wiggle = 2.2 + Math.random() * 0.8;
    this.scaleAll = 1;
    this.spin = 0;
    this.lift = 0;
    this.sink = 0;
    this.flinch = 0;
    this.blink = 1 + Math.random() * 3;
    this.tongue = 0.5 + Math.random() * 2;
    this.lookAt = null;
    this.time = Math.random() * 10;

    this.buildBody();
    this.buildHead(o.hat || 'none');
    this.buildShadow();
  }

  buildBody() {
    const M = this.M, RAD = this.RAD;
    const n = (M + 1) * (RAD + 1);
    this.bodyPos = new Float32Array(n * 3);
    this.bodyNor = new Float32Array(n * 3);
    this.linePos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const idx = [];
    const c1 = new THREE.Color(this.colors[0]);
    const c2 = new THREE.Color(this.colors[1]);
    const belly = lighten(this.colors[0], this.boss ? 0.28 : 0.42);
    const bandLen = this.L / (this.boss ? 9 : 7);
    for (let i = 0; i <= M; i++) {
      const s = (i / M) * this.L;
      const band = Math.floor((s + bandLen * 0.4) / bandLen) % 2 === 1;
      for (let j = 0; j <= RAD; j++) {
        const th = (j / RAD) * Math.PI * 2;
        const down = Math.sin(th) < -0.55;
        const c = down ? belly : band ? c2 : c1;
        const k = (i * (RAD + 1) + j) * 3;
        col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
        if (i < M && j < RAD) {
          const a = i * (RAD + 1) + j, b = a + RAD + 1;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.bodyPos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.bodyNor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    const gl = new THREE.BufferGeometry();
    gl.setAttribute('position', new THREE.BufferAttribute(this.linePos, 3));
    gl.setIndex(idx);
    this.bodyGeo = g;
    this.lineGeo = gl;
    this.body = new THREE.Mesh(g, toonMat(0xffffff, { vertexColors: true }));
    this.line = new THREE.Mesh(gl, outlineMat);
    this.body.frustumCulled = false;
    this.line.frustumCulled = false;
    this.group.add(this.body, this.line);
    this.spine = [];
    for (let i = 0; i <= M; i++) this.spine.push(new THREE.Vector3());
  }

  buildHead(hat) {
    const R = this.R;
    const h = new THREE.Group();
    const skin = toonMat(this.colors[0]);
    this.skin = skin;
    const head = mesh(sphere(), skin, 0, 0, R * 0.2, R * 1.45, R * 1.18, R * 1.6);
    const out = mesh(sphere(), outlineMat, 0, 0, R * 0.2, R * 1.45 + R * 0.14, R * 1.18 + R * 0.14, R * 1.6 + R * 0.14);
    h.add(head, out);
    const white = toonMat(0xffffff);
    const black = new THREE.MeshBasicMaterial({ color: 0x14181f });
    this.eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group();
      e.position.set(sx * R * 0.6, R * 0.62, R * 1.0);
      e.add(mesh(sphere(), white, 0, 0, 0, R * 0.5));
      e.add(mesh(sphere(), outlineMat, 0, 0, 0, R * 0.58));
      const pupil = mesh(sphere(), black, 0, 0, R * 0.32, R * 0.27);
      const shine = mesh(lowSphere(), new THREE.MeshBasicMaterial({ color: 0xffffff }), R * 0.08, R * 0.1, R * 0.56, R * 0.08);
      e.add(pupil, shine);
      h.add(e);
      this.eyes.push(e);
      if (this.grumpy || this.boss) {
        const brow = mesh(box(), black, sx * R * 0.05, R * 0.55, R * 0.2, R * 0.62, R * 0.13, R * 0.16);
        brow.rotation.z = -sx * 0.38;
        e.add(brow);
      }
    }
    const mouth = mesh(new THREE.TorusGeometry(R * 0.36, R * 0.07, 6, 14, Math.PI), black, 0, -R * 0.28, R * 1.72);
    mouth.rotation.z = this.grumpy ? 0 : Math.PI;
    if (this.grumpy) mouth.position.y = -R * 0.45;
    h.add(mouth);
    const pink = toonMat(0xff8fb1);
    for (const sx of [-1, 1]) h.add(mesh(lowSphere(), pink, sx * R * 0.95, -R * 0.12, R * 1.18, R * 0.28, R * 0.18, R * 0.12));
    for (const sx of [-1, 1]) h.add(mesh(lowSphere(), black, sx * R * 0.22, R * 0.12, R * 1.74, R * 0.06));
    const tg = new THREE.Group();
    tg.position.set(0, -R * 0.42, R * 1.55);
    const red = new THREE.MeshBasicMaterial({ color: 0xe8283b });
    const t1 = mesh(box(), red, 0, 0, R * 0.4, R * 0.12, R * 0.05, R * 0.8);
    const f1 = mesh(box(), red, R * 0.08, 0, R * 0.9, R * 0.08, R * 0.05, R * 0.3);
    const f2 = mesh(box(), red, -R * 0.08, 0, R * 0.9, R * 0.08, R * 0.05, R * 0.3);
    f1.rotation.y = 0.5; f2.rotation.y = -0.5;
    tg.add(t1, f1, f2);
    tg.scale.z = 0.001;
    h.add(tg);
    this.tongueMesh = tg;
    this.hat = null;
    if (hat && hat !== 'none') {
      this.hat = makeHat(hat, R, this.colors);
      this.hat.position.set(0, R * 1.05, R * 0.1);
      h.add(this.hat);
    }
    this.head = h;
    this.group.add(h);
  }

  buildShadow() {
    this.shadow = new THREE.Mesh(Snake.shadowGeo(), Snake.shadowMat());
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = 1;
    this.group.add(this.shadow);
  }

  static shadowGeo() {
    return geoCache.shadow || (geoCache.shadow = new THREE.PlaneGeometry(1, 1));
  }

  static shadowMat() {
    if (geoCache.shadowMat) return geoCache.shadowMat;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.45)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    geoCache.shadowMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
    return geoCache.shadowMat;
  }

  taper(f) {
    if (f < 0.1) return 0.82 + (f / 0.1) * 0.18;
    if (f < 0.5) return 1;
    return Math.max(0.06, 1 - Math.pow((f - 0.5) / 0.5, 1.25) * 0.94);
  }

  setFrozen(b) {
    for (const m of [this.body.material, this.skin]) {
      m.emissive.set(b ? 0x3d9bff : 0x000000);
      m.emissiveIntensity = b ? 0.6 : 1;
    }
    this.frozenLook = b;
  }

  update(dt, ground, camPos) {
    if (this.frozenLook) dt *= 0.12;
    this.time += dt;
    this.phase += dt * this.wiggle;
    const R = this.R * this.scaleAll;
    const L = this.L * this.scaleAll;
    const M = this.M;
    const dir = this.dir.clone();
    if (this.spin) dir.applyAxisAngle(UP, this.spin);
    const side = new THREE.Vector3(dir.z, 0, -dir.x);
    const raise = this.raise * this.scaleAll * (this.boss ? 2.2 : 1);
    const Lr = Math.max(0.5, raise * 1.25);
    const comp = 1 - Math.min(1, raise / 2.5) * 0.55;
    const fl = this.flinch > 0 ? Math.sin(this.flinch * 30) * this.flinch * 0.6 : 0;
    const baseY = this.lift - this.sink;
    for (let i = 0; i <= M; i++) {
      const s = (i / M) * L;
      let along, lat, h;
      if (s < Lr) {
        const f = s / Lr;
        along = s * comp;
        lat = Math.sin(this.time * 1.7) * R * 0.6 * (1 - f) + Math.sin(this.phase) * this.amp * 0.15 * f;
        h = R + raise * (1 - f * f * (3 - 2 * f));
      } else {
        const t = s - Lr;
        along = Lr * comp + t;
        lat = Math.sin(this.phase - t * 1.6 / this.scaleAll) * this.amp * this.scaleAll * Math.min(1, t / (L * 0.25));
        h = R * this.taper(i / M);
      }
      along -= fl * R;
      const p = this.spine[i];
      p.set(this.pos.x - dir.x * along + side.x * lat, 0, this.pos.z - dir.z * along + side.z * lat);
      p.y = (ground ? ground(p.x, p.z) : this.pos.y) + h + baseY;
    }
    this.writeTube(R);
    const hp = this.spine[0];
    this.head.position.copy(hp);
    this.head.scale.setScalar(this.scaleAll * (1 + (this.flinch > 0 ? this.flinch * 0.4 : 0)));
    if (camPos) {
      const look = camPos.clone();
      look.y = Math.max(look.y, hp.y - 0.2);
      this.head.lookAt(look);
    } else {
      this.head.lookAt(hp.x + dir.x, hp.y, hp.z + dir.z);
    }
    if (this.spin) this.head.rotateY(this.spin * 0.5);

    this.blink -= dt;
    const bl = this.blink < 0.12 && this.blink > 0 ? 0.12 : 1;
    if (this.blink < 0) this.blink = 1.5 + Math.random() * 3.5;
    for (const e of this.eyes) e.scale.y = bl;

    this.tongue -= dt;
    let ts = 0.001;
    if (this.tongue < 0.5 && this.tongue > 0) ts = Math.sin((this.tongue / 0.5) * Math.PI);
    if (this.tongue < 0) this.tongue = 1.2 + Math.random() * 2.5;
    this.tongueMesh.scale.z = Math.max(0.001, ts);

    if (this.flinch > 0) this.flinch = Math.max(0, this.flinch - dt * 2.2);

    const mid = this.spine[Math.floor(M * 0.45)];
    const gy = ground ? ground(mid.x, mid.z) : mid.y;
    this.shadow.position.set((hp.x + mid.x) / 2, gy + 0.05, (hp.z + mid.z) / 2);
    this.shadow.scale.set(R * 5, L * 0.75 + R * 2, 1);
    this.shadow.rotation.z = Math.atan2(dir.x, dir.z);
    this.shadow.visible = this.sink < R * 3;
  }

  writeTube(R) {
    const M = this.M, RAD = this.RAD;
    const sp = this.spine;
    const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), D = new THREE.Vector3();
    let prevS = new THREE.Vector3(1, 0, 0);
    const outW = this.R * this.scaleAll * 0.16;
    for (let i = 0; i <= M; i++) {
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(M, i + 1)];
      T.subVectors(a, b);
      if (T.lengthSq() < 1e-8) T.set(0, 0, 1);
      T.normalize();
      S.crossVectors(T, UP);
      if (S.lengthSq() < 1e-4) S.copy(prevS);
      S.normalize();
      prevS.copy(S);
      U.crossVectors(S, T).normalize();
      const r = R * this.taper(i / M);
      for (let j = 0; j <= RAD; j++) {
        const th = (j / RAD) * Math.PI * 2;
        const c = Math.cos(th), s = Math.sin(th);
        D.set(S.x * c + U.x * s, S.y * c + U.y * s, S.z * c + U.z * s);
        const k = (i * (RAD + 1) + j) * 3;
        this.bodyPos[k] = sp[i].x + D.x * r;
        this.bodyPos[k + 1] = sp[i].y + D.y * r;
        this.bodyPos[k + 2] = sp[i].z + D.z * r;
        this.bodyNor[k] = D.x; this.bodyNor[k + 1] = D.y; this.bodyNor[k + 2] = D.z;
        const ro = r + outW * (0.5 + 0.5 * Math.min(1, r / (this.R * 0.5)));
        this.linePos[k] = sp[i].x + D.x * ro;
        this.linePos[k + 1] = sp[i].y + D.y * ro;
        this.linePos[k + 2] = sp[i].z + D.z * ro;
      }
    }
    this.bodyGeo.attributes.position.needsUpdate = true;
    this.bodyGeo.attributes.normal.needsUpdate = true;
    this.lineGeo.attributes.position.needsUpdate = true;
  }

  headWorld(out) {
    return out.copy(this.head.position);
  }

  popGem() {
    if (!this.hat || !this.hat.userData.gems) return null;
    const g = this.hat.userData.gems.find(x => x.visible);
    if (!g) return null;
    g.visible = false;
    const p = new THREE.Vector3();
    g.getWorldPosition(p);
    return p;
  }

  dispose() {
    this.group.parent && this.group.parent.remove(this.group);
    this.bodyGeo.dispose();
    this.lineGeo.dispose();
  }
}

export function makePet(colors, crown) {
  const g = new THREE.Group();
  const R = 0.075;
  const skin = toonMat(colors[0]);
  const band = toonMat(colors[1]);
  const tor = new THREE.TorusGeometry(1, 0.42, 8, 18);
  for (let i = 0; i < 3; i++) {
    const t = mesh(tor, i % 2 ? band : skin, 0, i * R * 0.9, 0, R * (2.1 - i * 0.45));
    t.rotation.x = Math.PI / 2;
    g.add(t);
    const o = mesh(tor, outlineMat, 0, i * R * 0.9, 0, R * (2.1 - i * 0.45) * 1.1);
    o.rotation.x = Math.PI / 2;
    g.add(o);
  }
  const neck = mesh(new THREE.CylinderGeometry(0.8, 1, 1, 10), skin, 0, R * 3.2, 0, R * 0.8, R * 2.4, R * 0.8);
  g.add(neck);
  const head = new THREE.Group();
  head.position.set(0, R * 4.6, 0);
  head.add(mesh(sphere(), skin, 0, 0, 0, R * 1.5, R * 1.25, R * 1.6));
  head.add(mesh(sphere(), outlineMat, 0, 0, 0, R * 1.65, R * 1.4, R * 1.75));
  const white = toonMat(0xffffff);
  const black = new THREE.MeshBasicMaterial({ color: 0x14181f });
  for (const sx of [-1, 1]) {
    head.add(mesh(sphere(), white, sx * R * 0.6, R * 0.55, R * 0.95, R * 0.5));
    head.add(mesh(sphere(), black, sx * R * 0.6, R * 0.55, R * 1.28, R * 0.26));
  }
  const mouth = mesh(new THREE.TorusGeometry(R * 0.4, R * 0.08, 6, 12, Math.PI), black, 0, -R * 0.3, R * 1.45);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  if (crown) {
    const c = makeHat('crown', R * 1.2, colors);
    c.position.set(0, R * 1.0, 0);
    head.add(c);
  }
  g.add(head);
  g.userData.head = head;
  return g;
}
