import * as THREE from './three.module.min.js';
import { toonMat, makePet } from './snake.js';
import { rng } from './learn.js';

const UP = new THREE.Vector3(0, 1, 0);

function hash2(x, z, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, z, seed) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, seed), b = hash2(xi + 1, zi, seed);
  const c = hash2(xi, zi + 1, seed), d = hash2(xi + 1, zi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function part(geo, color, matrix) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function merge(parts) {
  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3);
    nor.set(p.attributes.normal.array, o * 3);
    col.set(p.attributes.color.array, o * 3);
    o += p.attributes.position.count;
    p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const G = {
  cyl: (rt, rb, h, s = 7) => new THREE.CylinderGeometry(rt, rb, h, s),
  cone: (r, h, s = 7) => new THREE.ConeGeometry(r, h, s),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  dod: r => new THREE.DodecahedronGeometry(r, 0),
  sph: (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 2, 7),
  oct: r => new THREE.OctahedronGeometry(r, 0),
  tor: (r, t) => new THREE.TorusGeometry(r, t, 6, 12),
};

function palm() {
  const p = [];
  for (let i = 0; i < 5; i++) p.push(part(G.cyl(0.24, 0.32, 1.35, 6), i % 2 ? 0x9a6a3a : 0x7f5530, M(i * 0.14, 0.65 + i * 1.25, 0, 0, 0, -0.1)));
  const top = new THREE.Vector3(0.75, 6.4, 0);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    p.push(part(G.sph(1, 6, 3), k % 2 ? 0x3faa3a : 0x5cc84a,
      M(top.x + Math.cos(a) * 1.5, top.y - 0.35, top.z + Math.sin(a) * 1.5, 0, -a, -0.42, 1.8, 0.14, 0.55)));
  }
  p.push(part(G.sph(0.28, 6, 4), 0x6b4a2a, M(top.x + 0.2, top.y - 0.5, 0.25)));
  p.push(part(G.sph(0.28, 6, 4), 0x6b4a2a, M(top.x - 0.25, top.y - 0.55, -0.1)));
  return merge(p);
}

function jungleTree() {
  const p = [part(G.cyl(0.35, 0.55, 4, 7), 0x7a4f2b, M(0, 2, 0))];
  p.push(part(G.ico(2.1), 0x2f8f3a, M(0, 5, 0, 0, 0, 0, 1.2, 0.9, 1.2)));
  p.push(part(G.ico(1.6), 0x3fae47, M(1.3, 4.3, 0.6)));
  p.push(part(G.ico(1.5), 0x37a040, M(-1.2, 4.5, -0.5)));
  return merge(p);
}

function bush(c1, c2) {
  return merge([
    part(G.ico(1.1), c1, M(0, 0.6, 0, 0, 0, 0, 1.2, 0.85, 1.2)),
    part(G.ico(0.8), c2, M(0.9, 0.45, 0.3)),
    part(G.ico(0.7), c2, M(-0.8, 0.4, -0.2)),
  ]);
}

function flowers() {
  const p = [];
  const cols = [0xff6fa8, 0xffd84a, 0xffffff, 0xff8a3d];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.1, r = 0.4 + (i % 3) * 0.35;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    p.push(part(G.box(0.05, 0.5, 0.05), 0x3f9a2b, M(x, 0.25, z)));
    p.push(part(G.ico(0.17), cols[i % 4], M(x, 0.55, z)));
  }
  return merge(p);
}

function rock(c) {
  return merge([part(G.dod(1), c, M(0, 0.4, 0, 0.3, 0.5, 0, 1.3, 0.8, 1.1))]);
}

function cactus() {
  const g = 0x3fa34d, d = 0x2f8a3d;
  return merge([
    part(G.cap(0.42, 2.8), g, M(0, 1.8, 0)),
    part(G.cap(0.26, 0.9), d, M(0.62, 1.7, 0, 0, 0, Math.PI / 2)),
    part(G.cap(0.26, 1.0), d, M(0.95, 2.3, 0)),
    part(G.cap(0.24, 0.7), d, M(-0.58, 2.2, 0, 0, 0, Math.PI / 2)),
    part(G.cap(0.24, 0.8), d, M(-0.85, 2.7, 0)),
    part(G.sph(0.2, 6, 4), 0xff6fa8, M(0, 3.65, 0)),
  ]);
}

function mesa() {
  return merge([
    part(G.cyl(6, 7.5, 5, 7), 0xd9733a, M(0, 2.5, 0)),
    part(G.cyl(6.05, 6.3, 1.2, 7), 0xb85a2c, M(0, 3.6, 0)),
    part(G.cyl(5.2, 6, 1.6, 7), 0xe58a4a, M(0, 5.8, 0)),
  ]);
}

function pine() {
  const p = [part(G.cyl(0.25, 0.35, 1.6, 6), 0x6b4a2a, M(0, 0.8, 0))];
  const tiers = [[2.0, 2.6, 2.2], [1.55, 2.2, 3.6], [1.1, 1.9, 4.9]];
  for (const [r, h, y] of tiers) {
    p.push(part(G.cone(r, h, 7), 0x2e7d4f, M(0, y, 0)));
    p.push(part(G.cone(r * 0.55, h * 0.45, 7), 0xffffff, M(0, y + h * 0.3, 0)));
  }
  return merge(p);
}

function snowman() {
  return merge([
    part(G.sph(1.0, 10, 8), 0xffffff, M(0, 0.9, 0)),
    part(G.sph(0.72, 10, 8), 0xffffff, M(0, 2.3, 0)),
    part(G.sph(0.5, 10, 8), 0xffffff, M(0, 3.3, 0)),
    part(G.cone(0.1, 0.6, 6), 0xff8a00, M(0, 3.3, 0.7, Math.PI / 2, 0, 0)),
    part(G.sph(0.07, 6, 4), 0x222222, M(-0.18, 3.45, 0.43)),
    part(G.sph(0.07, 6, 4), 0x222222, M(0.18, 3.45, 0.43)),
    part(G.cyl(0.55, 0.55, 0.1, 10), 0x222222, M(0, 3.75, 0)),
    part(G.cyl(0.35, 0.35, 0.6, 10), 0x222222, M(0, 4.05, 0)),
    part(G.tor(0.48, 0.13), 0xe8483b, M(0, 2.85, 0, Math.PI / 2, 0, 0)),
  ]);
}

function crystal() {
  return merge([
    part(G.oct(0.6), 0x9fe3ff, M(0, 1.1, 0, 0, 0, 0, 0.8, 2.2, 0.8)),
    part(G.oct(0.4), 0xc8f1ff, M(0.6, 0.7, 0.2, 0, 0, 0.4, 0.7, 1.6, 0.7)),
  ]);
}

function pillar() {
  return merge([
    part(G.box(1.5, 0.5, 1.5), 0x5d5650, M(0, 0.25, 0)),
    part(G.box(1.1, 5, 1.1), 0x8a8079, M(0, 2.9, 0)),
    part(G.box(1.6, 0.6, 1.6), 0x6b625a, M(0, 5.6, 0)),
  ]);
}

function statue() {
  const s = 0x9a9087;
  return merge([
    part(G.tor(1.3, 0.5), s, M(0, 0.5, 0, Math.PI / 2, 0, 0)),
    part(G.tor(1.0, 0.45), 0x8a8079, M(0, 1.3, 0, Math.PI / 2, 0, 0)),
    part(G.tor(0.7, 0.4), s, M(0, 2.0, 0, Math.PI / 2, 0, 0)),
    part(G.cyl(0.35, 0.45, 1.4, 7), s, M(0, 2.9, 0)),
    part(G.sph(0.7, 8, 6), 0x8a8079, M(0, 3.8, 0.2, 0, 0, 0, 1, 0.8, 1.2)),
    part(G.sph(0.16, 6, 4), 0xffb000, M(-0.3, 4.0, 0.8)),
    part(G.sph(0.16, 6, 4), 0xffb000, M(0.3, 4.0, 0.8)),
  ]);
}

function brokenColumn() {
  return merge([
    part(G.cyl(0.8, 0.85, 2.2, 8), 0x8a8079, M(0, 1.1, 0)),
    part(G.cyl(0.8, 0.8, 1.2, 8), 0x7a716a, M(1.6, 0.4, 0.5, 0, 0.4, Math.PI / 2)),
  ]);
}

function torch() {
  return merge([
    part(G.cyl(0.1, 0.14, 2.2, 6), 0x5a3b22, M(0, 1.1, 0)),
    part(G.cyl(0.28, 0.18, 0.35, 6), 0x3a3436, M(0, 2.3, 0)),
  ]);
}

function cloud() {
  return merge([
    part(G.ico(3, 1), 0xffffff, M(0, 0, 0, 0, 0, 0, 1.3, 0.8, 1)),
    part(G.ico(2.4, 1), 0xffffff, M(3, -0.4, 0.5)),
    part(G.ico(2.2, 1), 0xffffff, M(-3, -0.5, -0.3)),
    part(G.ico(1.8, 1), 0xffffff, M(1.2, 1.4, 0)),
  ]);
}

function makeCanvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

class Particles {
  constructor(parent, count = 260) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.42 : 1;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    const star = new THREE.ShapeGeometry(shape);
    const dot = new THREE.CircleGeometry(1, 10);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false });
    this.meshes = [new THREE.InstancedMesh(star, mat, count), new THREE.InstancedMesh(dot, mat, count)];
    this.items = [[], []];
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const [k, m] of this.meshes.entries()) {
      m.frustumCulled = false;
      m.renderOrder = 5;
      for (let i = 0; i < count; i++) {
        m.setMatrixAt(i, zero);
        m.setColorAt(i, new THREE.Color(0xffffff));
        this.items[k].push({ life: 0, max: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 0.2, spin: 0, rot: 0, g: 9 });
      }
      parent.add(m);
    }
    this.next = [0, 0];
    this.dummy = new THREE.Object3D();
    this.col = new THREE.Color();
  }

  burst(pos, n, colors, o = {}) {
    for (let i = 0; i < n; i++) {
      const k = o.kind ?? (Math.random() < 0.6 ? 0 : 1);
      const idx = this.next[k];
      this.next[k] = (idx + 1) % this.items[k].length;
      const p = this.items[k][idx];
      p.pos.copy(pos);
      const sp = (o.speed ?? 4) * (0.5 + Math.random());
      const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI;
      p.vel.set(Math.cos(th) * Math.sin(ph) * sp, Math.abs(Math.cos(ph)) * sp * 0.6 + (o.up ?? 3), Math.sin(th) * Math.sin(ph) * sp);
      p.max = p.life = (o.life ?? 0.9) * (0.7 + Math.random() * 0.6);
      p.size = (o.size ?? 0.18) * (0.6 + Math.random() * 0.8);
      p.spin = (Math.random() - 0.5) * 10;
      p.rot = Math.random() * 6;
      p.g = o.gravity ?? 8;
      this.col.set(colors[Math.floor(Math.random() * colors.length)]);
      this.meshes[k].setColorAt(idx, this.col);
      this.meshes[k].instanceColor.needsUpdate = true;
    }
  }

  update(dt, camera) {
    const d = this.dummy;
    for (const [k, m] of this.meshes.entries()) {
      let any = false;
      for (let i = 0; i < this.items[k].length; i++) {
        const p = this.items[k][i];
        if (p.life <= 0) continue;
        any = true;
        p.life -= dt;
        p.vel.y -= p.g * dt;
        p.vel.multiplyScalar(1 - dt * 1.2);
        p.pos.addScaledVector(p.vel, dt);
        p.rot += p.spin * dt;
        const s = p.life > 0 ? p.size * Math.min(1, (p.life / p.max) * 2.5) : 0;
        d.position.copy(p.pos);
        d.quaternion.copy(camera.quaternion);
        d.rotateZ(p.rot);
        d.scale.setScalar(s);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      }
      if (any) m.instanceMatrix.needsUpdate = true;
    }
  }
}

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.08, 420);
    this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x556644, 1.5);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1);
    this.sun.position.set(40, 80, 30);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.stage = new THREE.Group();
    this.scene.add(this.stage);
    this.fx = new THREE.Group();
    this.scene.add(this.fx);
    this.particles = new Particles(this.fx);
    this.beams = [];
    const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
    beamGeo.translate(0, 0.5, 0);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.visible = false;
      m.userData.life = 0;
      this.fx.add(m);
      this.beams.push(m);
    }
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.flash.visible = false;
    this.fx.add(this.flash);
    this.shake = 0;
    this.bobT = 0;
    this.roll = 0;
    this.s = 0;
    this.speed = 0;
    this.buildCart();
    this.time = 0;
  }

  resize(w, h) {
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 72 : 62;
    this.camera.updateProjectionMatrix();
  }

  buildCart() {
    const cart = new THREE.Group();
    this.cartPaint = toonMat(0xe8483b);
    const metal = toonMat(0x4a5366);
    const rim = toonMat(0x2f3746);
    const front = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.14), this.cartPaint);
    front.position.set(0, -1.32, -1.55);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 0.34), rim);
    lip.position.set(0, -0.86, -1.52);
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.1, 0.16), metal);
    band.position.set(0, -1.1, -1.5);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 2.2), this.cartPaint);
    left.position.set(-1.3, -1.32, -0.5);
    const right = left.clone();
    right.position.x = 1.3;
    const lipL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 2.3), rim);
    lipL.position.set(-1.32, -0.86, -0.5);
    const lipR = lipL.clone();
    lipR.position.x = 1.32;
    cart.add(front, lip, band, left, right, lipL, lipR);
    for (const x of [-0.9, 0.9]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), metal);
      rivet.position.set(x, -1.1, -1.42);
      cart.add(rivet);
    }
    const zap = new THREE.Group();
    zap.position.set(0, -0.72, -1.55);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.2, 12), metal);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.75, 12), toonMat(0xffc928));
    barrel.rotation.x = -Math.PI / 2 + 0.18;
    barrel.position.set(0, 0.12, -0.28);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 14), metal);
    ring.position.set(0, 0.17, -0.58);
    ring.rotation.x = 0.18;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9ff3ff }));
    tip.position.set(0, 0.19, -0.68);
    zap.add(base, barrel, ring, tip);
    zap.rotation.x = 0.0;
    cart.add(zap);
    this.zapper = zap;
    this.muzzle = tip;
    cart.position.set(0, 0.26, 0);
    this.cart = cart;
    this.pets = new THREE.Group();
    cart.add(this.pets);
    this.camera.add(cart);
  }

  setCartColor(hex) {
    this.cartPaint.color.set(hex);
  }

  setPets(list) {
    while (this.pets.children.length) this.pets.remove(this.pets.children[0]);
    const spots = [[-1.0, -0.8, -1.45], [1.0, -0.8, -1.45], [-0.55, -0.8, -1.5], [0.55, -0.8, -1.5]];
    list.slice(0, 4).forEach((p, i) => {
      const pet = makePet(p.colors, true);
      pet.position.set(...spots[i]);
      pet.rotation.y = i % 2 ? -0.3 : 0.3;
      pet.userData.phase = i * 1.3;
      this.pets.add(pet);
    });
  }

  clearStage() {
    this.stage.traverse(o => {
      if (o.geometry) o.geometry.dispose();
    });
    this.scene.remove(this.stage);
    this.stage = new THREE.Group();
    this.scene.add(this.stage);
  }

  natural(x, z) {
    const s = this.seed;
    return (vnoise(x * 0.016, z * 0.016, s) - 0.5) * 7 + (vnoise(x * 0.055, z * 0.055, s + 7) - 0.5) * 2.4;
  }

  build(world, cfg) {
    this.clearStage();
    this.world = world;
    this.seed = cfg.seed || 1;
    const r = rng(this.seed * 7 + 3);
    this.scene.background = new THREE.Color(world.sky);
    this.scene.fog = new THREE.Fog(world.fog, 40, 175);
    const dark = world.id === 'lava';
    this.hemi.color.set(dark ? 0xffc9a8 : 0xffffff);
    this.hemi.groundColor.set(dark ? 0x3a2a2a : 0x556644);
    this.hemi.intensity = dark ? 1.2 : 1.5;
    this.sun.color.set(dark ? 0xffb38a : 0xffffff);
    this.sun.intensity = dark ? 1.4 : 2.1;

    const length = cfg.length;
    const step = 16;
    const n = Math.ceil((length + 90) / step) + 3;
    let x = 0, z = 40, hd = 0, turn = 0;
    const ctrl = [];
    for (let i = 0; i < n; i++) {
      ctrl.push(new THREE.Vector3(x, 0, z));
      if (i > 2) {
        turn = turn * 0.65 + (r() - 0.5) * 0.42;
        hd = Math.max(-0.75, Math.min(0.75, hd + turn));
      }
      x += Math.sin(hd) * step;
      z -= Math.cos(hd) * step;
    }
    ctrl.forEach(p => (p.y = this.natural(p.x, p.z)));
    for (let k = 0; k < 6; k++) for (let i = 1; i < ctrl.length - 1; i++) ctrl[i].y = (ctrl[i - 1].y + ctrl[i].y * 2 + ctrl[i + 1].y) / 4;
    this.curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
    this.curve.arcLengthDivisions = Math.max(400, ctrl.length * 40);
    this.trackLen = this.curve.getLength();
    this.sStart = 40;

    const S = [];
    const sampleStep = 2;
    for (let s = 0; s <= this.trackLen; s += sampleStep) {
      const p = this.curve.getPointAt(s / this.trackLen);
      S.push({ x: p.x, y: p.y, z: p.z, s });
    }
    this.samples = S;
    let minY = Infinity;
    for (const p of S) minY = Math.min(minY, p.y);
    this.waterY = minY - 1.25;
    this.bridges = (cfg.bridges || []).map(([a, b]) => [a + this.sStart, b + this.sStart]);
    const inBridge = s => this.bridges.some(([a, b]) => s >= a && s <= b);

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of S) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    const margin = 120;
    minX -= margin; maxX += margin; minZ -= margin; maxZ += margin;
    const cell = 2.9;
    const nx = Math.ceil((maxX - minX) / cell), nz = Math.ceil((maxZ - minZ) / cell);
    this.grid = { minX, minZ, cell, nx, nz, h: new Float32Array((nx + 1) * (nz + 1)) };
    const geo = new THREE.PlaneGeometry(nx * cell, nz * cell, nx, nz);
    geo.rotateX(-Math.PI / 2);
    geo.translate(minX + (nx * cell) / 2, 0, minZ + (nz * cell) / 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const grass = world.grass.map(c => new THREE.Color(c));
    const dirt = new THREE.Color(world.dirt);
    const shore = new THREE.Color(world.id === 'jungle' ? 0xe8d49a : world.id === 'snow' ? 0xdfeaf5 : world.id === 'lava' ? 0x2a2424 : 0xc9925a);
    const tmp = new THREE.Color();
    const hillAmt = world.id === 'canyon' ? 0.5 : world.id === 'snow' ? 0.42 : 0.3;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vz = pos.getZ(i);
      let best = Infinity, bj = 0;
      for (let j = 0; j < S.length; j += 6) {
        const dx = S[j].x - vx, dz = S[j].z - vz;
        const d = dx * dx + dz * dz;
        if (d < best) { best = d; bj = j; }
      }
      const lo = Math.max(0, bj - 8), hi = Math.min(S.length - 1, bj + 8);
      for (let j = lo; j <= hi; j++) {
        const dx = S[j].x - vx, dz = S[j].z - vz;
        const d = dx * dx + dz * dz;
        if (d < best) { best = d; bj = j; }
      }
      const d = Math.sqrt(best);
      const ty = S[bj].y;
      let nat = this.natural(vx, vz) + Math.max(0, d - 16) * hillAmt + Math.max(0, d - 60) * hillAmt * 0.8;
      let y;
      if (inBridge(S[bj].s)) {
        const deep = world.id === 'canyon' ? this.waterY - 7 : this.waterY - 2.2;
        y = d < 5 ? deep : d < 18 ? deep + (nat - deep) * smooth(5, 18, d) : nat;
      } else {
        const bed = ty - 0.24;
        y = d < 3.4 ? bed : d < 13 ? bed + (nat - bed) * smooth(3.4, 13, d) : nat;
      }
      pos.setY(i, y);
      const gi = Math.floor(vnoise(vx * 0.08, vz * 0.08, this.seed + 3) * 2.99);
      tmp.copy(grass[gi]);
      if (d < 2.8 && !inBridge(S[bj].s)) tmp.copy(dirt);
      else if (world.id !== 'canyon' && y < this.waterY + 0.35) tmp.copy(shore);
      const j = 0.94 + hash2(Math.round(vx * 3), Math.round(vz * 3), 5) * 0.12;
      cols[i * 3] = tmp.r * j; cols[i * 3 + 1] = tmp.g * j; cols[i * 3 + 2] = tmp.b * j;
      const gx = Math.round((vx - minX) / cell), gz = Math.round((vz - minZ) / cell);
      if (gx >= 0 && gx <= nx && gz >= 0 && gz <= nz) this.grid.h[gz * (nx + 1) + gx] = y;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.stage.add(ground);

    if (world.id !== 'canyon') {
      const wmat = new THREE.MeshLambertMaterial({ color: world.water, emissive: world.waterEmissive, emissiveIntensity: world.id === 'lava' ? 0.9 : 0.4, transparent: world.id === 'jungle', opacity: 0.88 });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(nx * cell, nz * cell), wmat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(minX + (nx * cell) / 2, this.waterY, minZ + (nz * cell) / 2);
      this.water = water;
      this.stage.add(water);
    } else this.water = null;

    this.buildRails();
    this.buildProps(world, r, inBridge);
    this.buildSky(world, r);
    this.buildMarkers(cfg);
    this.s = this.sStart;
    this.speed = 0;
  }

  heightAt(x, z) {
    const g = this.grid;
    if (!g) return 0;
    const fx = (x - g.minX) / g.cell, fz = (z - g.minZ) / g.cell;
    const ix = Math.max(0, Math.min(g.nx - 1, Math.floor(fx))), iz = Math.max(0, Math.min(g.nz - 1, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - ix)), tz = Math.max(0, Math.min(1, fz - iz));
    const w = g.nx + 1;
    const a = g.h[iz * w + ix], b = g.h[iz * w + ix + 1], c = g.h[(iz + 1) * w + ix], d = g.h[(iz + 1) * w + ix + 1];
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  }

  trackFrame(s) {
    const u = Math.max(0, Math.min(1, s / this.trackLen));
    const p = this.curve.getPointAt(u);
    const t = this.curve.getTangentAt(u);
    const side = new THREE.Vector3(-t.z, 0, t.x).normalize();
    return { p, t, side };
  }

  buildRails() {
    const L = this.trackLen;
    const left = [], right = [];
    for (let s = 0; s <= L; s += 1.5) {
      const { p, side } = this.trackFrame(s);
      left.push(new THREE.Vector3(p.x - side.x * 0.62, p.y + 0.16, p.z - side.z * 0.62));
      right.push(new THREE.Vector3(p.x + side.x * 0.62, p.y + 0.16, p.z + side.z * 0.62));
    }
    const railMat = toonMat(0xb9c3d1);
    for (const pts of [left, right]) {
      const c = new THREE.CatmullRomCurve3(pts);
      const g = new THREE.TubeGeometry(c, Math.ceil(L / 1.2), 0.075, 5, false);
      this.stage.add(new THREE.Mesh(g, railMat));
    }
    const count = Math.floor(L / 0.9);
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.14, 0.3), new THREE.MeshLambertMaterial({ color: this.world.id === 'lava' ? 0x4a3a30 : 0x8a5a2e }), count);
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const s = i * 0.9;
      const { p, t } = this.trackFrame(s);
      d.position.set(p.x, p.y + 0.05, p.z);
      d.lookAt(p.x + t.x, p.y + 0.05 + t.y, p.z + t.z);
      d.updateMatrix();
      sleepers.setMatrixAt(i, d.matrix);
    }
    this.stage.add(sleepers);
    const posts = [];
    for (const [a, b] of this.bridges) {
      for (let s = a - 4; s <= b + 4; s += 3) posts.push(s);
    }
    if (posts.length) {
      const deep = this.world.id === 'canyon' ? this.waterY - 8 : this.waterY - 2.5;
      const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 1, 6), toonMat(0x7a4f2b), posts.length * 2);
      const beam = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.16, 0.18), toonMat(0x6b4426), posts.length);
      let k = 0;
      posts.forEach((s, i) => {
        const { p, t, side } = this.trackFrame(s);
        for (const sx of [-0.8, 0.8]) {
          const h = p.y - deep;
          d.position.set(p.x + side.x * sx, deep + h / 2, p.z + side.z * sx);
          d.rotation.set(0, 0, 0);
          d.scale.set(1, h, 1);
          d.updateMatrix();
          pm.setMatrixAt(k++, d.matrix);
        }
        d.position.set(p.x, p.y - 0.35, p.z);
        d.scale.set(1, 1, 1);
        d.lookAt(p.x + t.x, p.y - 0.35, p.z + t.z);
        d.updateMatrix();
        beam.setMatrixAt(i, d.matrix);
      });
      this.stage.add(pm, beam);
    }
  }

  scatter(geo, count, r, o, inBridge) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const im = new THREE.InstancedMesh(geo, mat, count);
    const d = new THREE.Object3D();
    let k = 0, guard = 0;
    while (k < count && guard++ < count * 8) {
      const s = r() * this.trackLen;
      const { p, side } = this.trackFrame(s);
      const lat = (o.min ?? 7) + Math.pow(r(), o.pow ?? 1.6) * ((o.max ?? 70) - (o.min ?? 7));
      const sgn = r() < 0.5 ? -1 : 1;
      const x = p.x + side.x * lat * sgn + (r() - 0.5) * 4, z = p.z + side.z * lat * sgn + (r() - 0.5) * 4;
      if (this.nearTrack(x, z) < (o.min ?? 7) - 1) continue;
      const y = this.heightAt(x, z);
      if (!o.wet && this.water && y < this.waterY + 0.25) continue;
      if (inBridge(s) && lat < 20) continue;
      const sc = (o.scale ?? 1) * (0.7 + r() * 0.6);
      d.position.set(x, y - 0.1, z);
      d.rotation.set(0, r() * Math.PI * 2, 0);
      d.scale.setScalar(sc);
      d.updateMatrix();
      im.setMatrixAt(k++, d.matrix);
    }
    im.count = k;
    this.stage.add(im);
    return im;
  }

  nearTrack(x, z) {
    let best = Infinity;
    const S = this.samples;
    for (let j = 0; j < S.length; j += 2) {
      const dx = S[j].x - x, dz = S[j].z - z;
      const d = dx * dx + dz * dz;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  buildProps(world, r, inBridge) {
    const L = this.trackLen / 100;
    const n = c => Math.round(c * L);
    if (world.id === 'jungle') {
      this.scatter(palm(), n(20), r, { min: 7, max: 60, scale: 1.1 }, inBridge);
      this.scatter(jungleTree(), n(22), r, { min: 10, max: 80, scale: 1.3 }, inBridge);
      this.scatter(bush(0x3f9a2b, 0x58b947), n(40), r, { min: 5, max: 45 }, inBridge);
      this.scatter(flowers(), n(30), r, { min: 4.5, max: 25 }, inBridge);
      this.scatter(rock(0x9aa3a8), n(10), r, { min: 6, max: 50 }, inBridge);
    } else if (world.id === 'canyon') {
      this.scatter(cactus(), n(30), r, { min: 6, max: 55, scale: 1.1 }, inBridge);
      this.scatter(rock(0xd08a50), n(26), r, { min: 5, max: 60, scale: 1.3 }, inBridge);
      this.scatter(bush(0xb8b05a, 0x9a9a48), n(22), r, { min: 5, max: 40, scale: 0.7 }, inBridge);
      this.scatter(mesa(), n(7), r, { min: 45, max: 110, pow: 1, scale: 1.4 }, inBridge);
    } else if (world.id === 'snow') {
      this.scatter(pine(), n(46), r, { min: 7, max: 75, scale: 1.2 }, inBridge);
      this.scatter(rock(0xb8c4d0), n(14), r, { min: 6, max: 50 }, inBridge);
      this.scatter(snowman(), n(4), r, { min: 7, max: 22 }, inBridge);
      this.scatter(crystal(), n(14), r, { min: 5, max: 35, scale: 1.2 }, inBridge);
    } else {
      this.scatter(pillar(), n(18), r, { min: 7, max: 45, scale: 1.1 }, inBridge);
      this.scatter(statue(), n(8), r, { min: 7, max: 35, scale: 1.2 }, inBridge);
      this.scatter(brokenColumn(), n(14), r, { min: 6, max: 50 }, inBridge);
      this.scatter(rock(0x4a4442), n(24), r, { min: 5, max: 60, scale: 1.2 }, inBridge);
      const torches = this.scatter(torch(), n(16), r, { min: 4.5, max: 9 }, inBridge);
      const flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.6, 6), new THREE.MeshBasicMaterial({ color: 0xffa21a, fog: false }), torches.count);
      const m = new THREE.Matrix4(), off = new THREE.Matrix4().makeTranslation(0, 2.75, 0);
      for (let i = 0; i < torches.count; i++) {
        torches.getMatrixAt(i, m);
        flames.setMatrixAt(i, m.clone().multiply(off));
      }
      this.flames = flames;
      this.stage.add(flames);
    }
  }

  buildSky(world, r) {
    const mid = this.trackFrame(this.trackLen * 0.5).p;
    const hills = new THREE.Group();
    const hillGeo = new THREE.ConeGeometry(1, 1, 7);
    const hillMat = new THREE.MeshLambertMaterial({ color: world.hill, flatShading: true });
    const capMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    let placed = 0, guard = 0;
    while (placed < 30 && guard++ < 400) {
      const s0 = r() * this.trackLen;
      const f = this.trackFrame(s0);
      const lat = (110 + r() * 70) * (r() < 0.5 ? -1 : 1);
      const x = f.p.x + f.side.x * lat + f.t.x * (r() - 0.5) * 60, z = f.p.z + f.side.z * lat + f.t.z * (r() - 0.5) * 60;
      if (this.nearTrack(x, z) < 95) continue;
      const h = 30 + r() * 45, rad = 26 + r() * 28;
      const m = new THREE.Mesh(hillGeo, hillMat);
      m.position.set(x, this.waterY - 4 + h / 2, z);
      m.scale.set(rad, h, rad);
      hills.add(m);
      placed++;
      if (world.id === 'snow' || (world.id === 'jungle' && h > 66)) {
        const c = new THREE.Mesh(hillGeo, capMat);
        c.position.copy(m.position);
        c.position.y += h * 0.32;
        c.scale.set(rad * 0.36, h * 0.36, rad * 0.36);
        hills.add(c);
      }
    }
    if (world.id === 'lava') {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(8, 45, 60, 9), hillMat);
      const end = this.trackFrame(this.trackLen).p;
      v.position.set(end.x + 20, this.waterY + 26, end.z - 70);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8, 2, 9), new THREE.MeshBasicMaterial({ color: 0xff6a1a, fog: false }));
      glow.position.copy(v.position);
      glow.position.y += 30;
      hills.add(v, glow);
    }
    this.stage.add(hills);
    if (world.id !== 'lava') {
      const cg = cloud();
      const cm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x888888, fog: false });
      const clouds = new THREE.InstancedMesh(cg, cm, 16);
      const d = new THREE.Object3D();
      for (let i = 0; i < 16; i++) {
        const a = r() * Math.PI * 2, dist = 60 + r() * 120;
        d.position.set(mid.x + Math.cos(a) * dist, 45 + r() * 30, mid.z + Math.sin(a) * dist);
        d.rotation.y = r() * 6;
        d.scale.setScalar(1 + r() * 1.5);
        d.updateMatrix();
        clouds.setMatrixAt(i, d.matrix);
      }
      this.stage.add(clouds);
    }
    const sun = new THREE.Mesh(new THREE.CircleGeometry(12, 24), new THREE.MeshBasicMaterial({ color: world.sun, fog: false }));
    const start = this.trackFrame(this.sStart);
    const sp = start.p.clone().addScaledVector(start.t, 300).add(new THREE.Vector3(80, 120, 0));
    sun.position.copy(sp);
    sun.lookAt(start.p);
    this.stage.add(sun);
  }

  buildMarkers(cfg) {
    const end = cfg.endS + this.sStart;
    const { p, t, side } = this.trackFrame(end);
    const g = new THREE.Group();
    const postM = toonMat(0xffffff);
    for (const sx of [-2.2, 2.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5, 8), postM);
      post.position.set(sx, 2.5, 0);
      g.add(post);
    }
    const tex = makeCanvasTexture(256, 64, (x, w, h) => {
      const s = 16;
      for (let i = 0; i < w / s; i++) for (let j = 0; j < h / s; j++) {
        x.fillStyle = (i + j) % 2 ? '#1b2333' : '#ffffff';
        x.fillRect(i * s, j * s, s, s);
      }
    });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    banner.position.set(0, 4.6, 0);
    g.add(banner);
    g.position.copy(p);
    g.lookAt(p.x + t.x, p.y, p.z + t.z);
    this.stage.add(g);
    this.finish = g;
  }

  frameAt(s, out) {
    return this.trackFrame(s);
  }

  setCamera(s, dt, extra = {}) {
    this.time += dt;
    const L = this.trackLen;
    const u = Math.max(0, Math.min(1, s / L));
    const p = this.curve.getPointAt(u);
    const a = this.curve.getPointAt(Math.min(1, (s + 9) / L));
    const t1 = this.curve.getTangentAt(u), t2 = this.curve.getTangentAt(Math.min(1, (s + 6) / L));
    const turn = t1.x * t2.z - t1.z * t2.x;
    this.roll += (turn * 2.4 - this.roll) * Math.min(1, dt * 3);
    this.bobT += dt * (2 + this.speed * 0.9);
    const bob = Math.sin(this.bobT * 2) * 0.025 * Math.min(1, this.speed / 4) + Math.sin(this.time * 1.3) * 0.02;
    const cam = this.camera;
    cam.position.set(p.x, p.y + 2.0 + bob, p.z);
    cam.lookAt(a.x, a.y + 1.15 + (extra.lookUp || 0), a.z);
    cam.rotateZ(this.roll);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const k = this.shake * this.shake * 0.35;
      cam.position.x += (Math.random() - 0.5) * k;
      cam.position.y += (Math.random() - 0.5) * k;
      cam.rotateZ((Math.random() - 0.5) * k * 0.3);
    }
    cam.updateMatrixWorld();
    this.pets.children.forEach(pet => {
      pet.position.y = -0.8 + Math.abs(Math.sin(this.time * 3 + pet.userData.phase)) * 0.05;
      pet.userData.head.rotation.z = Math.sin(this.time * 2 + pet.userData.phase) * 0.15;
    });
  }

  muzzleWorld(out) {
    this.muzzle.getWorldPosition(out);
    return out;
  }

  zap(to, color = 0xffe14d, width = 0.05) {
    const from = this.muzzleWorld(new THREE.Vector3());
    const b = this.beams.find(x => !x.visible) || this.beams[0];
    const dir = to.clone().sub(from);
    const len = dir.length();
    b.position.copy(from);
    b.quaternion.setFromUnitVectors(UP, dir.normalize());
    b.scale.set(width, len, width);
    b.material.color.set(color);
    b.material.opacity = 0.95;
    b.visible = true;
    b.userData.life = 0.14;
    this.flash.position.copy(to);
    this.flash.scale.setScalar(0.45);
    this.flash.material.color.set(color);
    this.flash.visible = true;
    this.flash.userData.life = 0.12;
    this.zapper.position.z = -1.45;
  }

  updateFx(dt) {
    for (const b of this.beams) {
      if (!b.visible) continue;
      b.userData.life -= dt;
      b.material.opacity = Math.max(0, b.userData.life / 0.14);
      if (b.userData.life <= 0) b.visible = false;
    }
    if (this.flash.visible) {
      this.flash.userData.life -= dt;
      this.flash.scale.multiplyScalar(1 + dt * 6);
      this.flash.material.opacity = Math.max(0, this.flash.userData.life / 0.12);
      if (this.flash.userData.life <= 0) this.flash.visible = false;
    }
    this.zapper.position.z += (-1.55 - this.zapper.position.z) * Math.min(1, dt * 12);
    this.particles.update(dt, this.camera);
    if (this.flames) {
      this.flames.material.color.setHSL(0.07 + Math.sin(this.time * 9) * 0.015, 1, 0.55);
    }
    if (this.water && this.world.id === 'lava') {
      this.water.material.emissiveIntensity = 0.8 + Math.sin(this.time * 1.5) * 0.15;
    }
  }

  project(v, out) {
    const t = Scene3D._t || (Scene3D._t = new THREE.Vector3());
    t.copy(v).project(this.camera);
    out.x = (t.x * 0.5 + 0.5) * this.w;
    out.y = (-t.y * 0.5 + 0.5) * this.h;
    out.vis = t.z > -1 && t.z < 1 && Math.abs(t.x) < 1.3 && Math.abs(t.y) < 1.3;
    return out;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

export { THREE };
