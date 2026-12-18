// 3D 장면: 차량, 적재공간, 짐 메쉬, 애니메이션
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';

export const FLOOR = 7; // 적재함 바닥 높이 (칸, 70cm)

const GLYPHS = {
  tent(c, s) { c.beginPath(); c.moveTo(s * .5, s * .18); c.lineTo(s * .85, s * .78); c.lineTo(s * .15, s * .78); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(s * .5, s * .45); c.lineTo(s * .42, s * .78); c.moveTo(s * .5, s * .45); c.lineTo(s * .58, s * .78); c.stroke(); },
  tarp(c, s) { c.beginPath(); c.moveTo(s * .1, s * .5); c.lineTo(s * .5, s * .25); c.lineTo(s * .9, s * .5); c.stroke();
    c.beginPath(); c.moveTo(s * .3, s * .38); c.lineTo(s * .3, s * .8); c.moveTo(s * .7, s * .38); c.lineTo(s * .7, s * .8); c.stroke(); },
  table(c, s) { c.beginPath(); c.moveTo(s * .15, s * .4); c.lineTo(s * .85, s * .4); c.moveTo(s * .25, s * .4); c.lineTo(s * .25, s * .8); c.moveTo(s * .75, s * .4); c.lineTo(s * .75, s * .8); c.stroke(); },
  chair(c, s) { c.beginPath(); c.moveTo(s * .3, s * .2); c.lineTo(s * .35, s * .55); c.lineTo(s * .7, s * .55); c.moveTo(s * .35, s * .55); c.lineTo(s * .25, s * .82); c.moveTo(s * .7, s * .55); c.lineTo(s * .78, s * .82); c.stroke(); },
  fire(c, s) { c.beginPath(); c.moveTo(s * .5, s * .15); c.quadraticCurveTo(s * .85, s * .5, s * .5, s * .75); c.quadraticCurveTo(s * .15, s * .5, s * .5, s * .15); c.stroke();
    c.beginPath(); c.moveTo(s * .2, s * .85); c.lineTo(s * .8, s * .72); c.moveTo(s * .2, s * .72); c.lineTo(s * .8, s * .85); c.stroke(); },
  bed(c, s) { c.strokeRect(s * .15, s * .35, s * .7, s * .4); c.beginPath(); c.arc(s * .3, s * .5, s * .07, 0, 7); c.stroke(); },
  pot(c, s) { c.beginPath(); c.moveTo(s * .2, s * .4); c.lineTo(s * .8, s * .4); c.lineTo(s * .72, s * .78); c.lineTo(s * .28, s * .78); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(s * .1, s * .45); c.lineTo(s * .2, s * .45); c.moveTo(s * .8, s * .45); c.lineTo(s * .9, s * .45); c.stroke(); },
  cooler(c, s) { c.strokeRect(s * .15, s * .35, s * .7, s * .45); c.beginPath(); c.moveTo(s * .15, s * .48); c.lineTo(s * .85, s * .48); c.moveTo(s * .38, s * .35); c.lineTo(s * .38, s * .25); c.lineTo(s * .62, s * .25); c.lineTo(s * .62, s * .35); c.stroke(); },
  heat(c, s) { c.beginPath(); c.arc(s * .5, s * .5, s * .28, 0, 7); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * (.38 + i * .12), s * .62); c.quadraticCurveTo(s * (.32 + i * .12), s * .5, s * (.38 + i * .12), s * .38); c.stroke(); } },
  lantern(c, s) { c.strokeRect(s * .35, s * .3, s * .3, s * .45); c.beginPath(); c.arc(s * .5, s * .22, s * .1, Math.PI, 0); c.stroke(); },
  cart(c, s) { c.strokeRect(s * .15, s * .35, s * .65, s * .3); c.beginPath(); c.arc(s * .3, s * .75, s * .08, 0, 7); c.arc(s * .65, s * .75, s * .08, 0, 7); c.stroke(); },
  jug(c, s) { c.strokeRect(s * .3, s * .3, s * .4, s * .5); c.strokeRect(s * .42, s * .18, s * .16, s * .12); },
  power(c, s) { c.strokeRect(s * .2, s * .3, s * .6, s * .45); c.beginPath(); c.moveTo(s * .52, s * .36); c.lineTo(s * .42, s * .54); c.lineTo(s * .56, s * .54); c.lineTo(s * .46, s * .7); c.stroke(); },
  wood(c, s) { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(s * (.3 + i * .2), s * .6, s * .09, 0, 7); c.stroke(); } c.beginPath(); c.arc(s * .4, s * .42, s * .09, 0, 7); c.arc(s * .6, s * .42, s * .09, 0, 7); c.stroke(); },
  box(c, s) { c.strokeRect(s * .2, s * .3, s * .6, s * .45); c.beginPath(); c.moveTo(s * .2, s * .42); c.lineTo(s * .8, s * .42); c.stroke(); },
};

function hex(n) { return '#' + n.toString(16).padStart(6, '0'); }

function itemTexture(item) {
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const c = cv.getContext('2d');
  c.fillStyle = hex(item.color); c.fillRect(0, 0, s, s);
  c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, s, s * .12);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 10; c.strokeRect(5, 5, s - 10, s - 10);
  c.strokeStyle = '#fff'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(s * .2, s * .02); c.scale(.6, .6); (GLYPHS[item.glyph] || GLYPHS.box)(c, s); c.restore();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 34px sans-serif';
  c.fillText(item.short, s / 2, s * .78, s * .9);
  c.font = '24px sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(item.brand, s / 2, s * .9, s * .9);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function makeItemMesh(item) {
  const [bx, by, bz] = item.base; // 칸 단위 (x, y, z)
  const g = new THREE.BoxGeometry(bx - .06, by - .06, bz - .06);
  const tex = itemTexture(item);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .75, metalness: .05, emissive: 0x000000, transparent: true });
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .45 }));
  m.add(edges);
  m.userData.item = item;
  return m;
}

// 장비 썸네일 이미지 생성 (하단 짐 더미용)
let thumbR;
export function thumbnail(item) {
  if (!thumbR) {
    thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    thumbR.setSize(160, 160); thumbR.outputColorSpace = THREE.SRGBColorSpace;
  }
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x667755, 1.6));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(3, 5, 4); sc.add(dl);
  const m = makeItemMesh(item); sc.add(m);
  const r = Math.max(...item.base);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  cam.position.set(r * 1.5, r * 1.25, r * 1.9); cam.lookAt(0, 0, 0);
  thumbR.render(sc, cam);
  const url = thumbR.domElement.toDataURL('image/png');
  m.geometry.dispose(); m.material.map.dispose(); m.material.dispose();
  return url;
}

function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}

function labelTexture(text, w, h, bg, fg) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  c.fillStyle = fg; c.font = `bold ${h * .55}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2 + 2, w * .9);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class World {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement);
    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color(0xa9d3e8);
    sc.fog = new THREE.Fog(0xa9d3e8, 120, 320);
    this.camera = new THREE.PerspectiveCamera(42, 1, .5, 800);
    this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(this.controls, { enableDamping: true, enablePan: false, minDistance: 14, maxDistance: 90, maxPolarAngle: 1.48 });
    sc.add(new THREE.HemisphereLight(0xeaf6ff, 0x5b6b3a, 1.3));
    const sun = this.sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(40, 70, 50); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 10, far: 200 });
    sc.add(sun);
    this.buildGround();
    this.tweens = [];
    this.shake = 0;
    this.clock = new THREE.Clock();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
    this.resize();
    const loop = () => { requestAnimationFrame(loop); this.tick(); };
    loop();
  }

  buildGround() {
    const sc = this.scene;
    const g = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshStandardMaterial({ color: 0x7f9a4e, roughness: 1 }));
    g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 600), new THREE.MeshStandardMaterial({ color: 0xb9a888, roughness: 1 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, .02, -200); road.receiveShadow = true; sc.add(road);
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x5b4030 });
    const leafM = [0x2f5d3a, 0x3c6e3f, 0x24502f].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .9 }));
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {
      const side = rnd() < .5 ? -1 : 1;
      const x = side * (28 + rnd() * 120), z = 40 - rnd() * 360, h = 14 + rnd() * 16;
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.6, .9, 5, 6), trunkM); tr.position.y = 2.5; t.add(tr);
      const lf = new THREE.Mesh(new THREE.ConeGeometry(h * .32, h, 7), leafM[i % 3]); lf.position.y = 4 + h / 2; lf.castShadow = true; t.add(lf);
      t.position.set(x, 0, z); sc.add(t);
    }
    const mtM = new THREE.MeshStandardMaterial({ color: 0x6f8fa3, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(60 + i * 8, 70 + (i % 3) * 25, 5), mtM);
      m.position.set(-180 + i * 75, 30, -330); sc.add(m);
    }
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  // 차량 만들기. dims = [W, D, H] 칸
  buildCar(car, dims) {
    if (this.car) this.scene.remove(this.car);
    const [W, D, H] = dims;
    const g = this.car = new THREE.Group();
    this.scene.add(g);
    const cw = Math.max(car.width, W + 5), L = car.length;
    const roofY = FLOOR + H + .6, beltY = FLOOR + H * .42 + 1;
    const t = (cw - W) / 2;
    const paint = new THREE.MeshStandardMaterial({ color: car.color, roughness: .35, metalness: .45 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: .8 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: .6 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fc4d8, roughness: .05, metalness: .2, transparent: true, opacity: .22, depthWrite: false });
    const red = new THREE.MeshStandardMaterial({ color: 0xc81d25, emissive: 0x550000, roughness: .3 });
    const cz = -D - 2; // 적재공간 앞 끝(시트 뒤)
    // 앞쪽 차체
    box(cw, beltY - 2.6, L + cz, paint, 0, (beltY + 2.6) / 2, (cz - L) / 2, g);
    // 적재부 옆판과 바닥
    box(t, beltY - 2.6, -cz, paint, -(W + t) / 2, (beltY + 2.6) / 2, cz / 2, g);
    box(t, beltY - 2.6, -cz, paint, (W + t) / 2, (beltY + 2.6) / 2, cz / 2, g);
    box(W, FLOOR - 2.6, -cz, dark, 0, (FLOOR + 2.6) / 2, cz / 2, g);
    // 범퍼, 번호판
    box(cw + .4, 2.6, 1.4, trim, 0, 3.6, .3, g);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.2), new THREE.MeshBasicMaterial({ map: labelTexture('캠핑 1234', 256, 60, '#f7f7f2', '#1b2a4a') }));
    plate.position.set(0, 3.7, 1.02); g.add(plate);
    // 테일램프 (옆판)
    box(t * .8, 1.2, .3, red, -(W + t) / 2, beltY - .9, .05, g);
    box(t * .8, 1.2, .3, red, (W + t) / 2, beltY - .9, .05, g);
    // 윗부분: 유리 + 필러 + 루프
    const hood = 12;
    const cabL = L - hood;
    box(.25, roofY - beltY, cabL, glass, -cw / 2 + .3, (roofY + beltY) / 2, -cabL / 2, g);
    box(.25, roofY - beltY, cabL, glass, cw / 2 - .3, (roofY + beltY) / 2, -cabL / 2, g);
    box(cw - .6, roofY - beltY, .25, glass, 0, (roofY + beltY) / 2, -cabL, g);
    for (const s of [-1, 1]) for (const z of [-.4, cz, -cabL * .55, -cabL + .4]) box(.7, roofY - beltY, .7, paint, s * (cw / 2 - .4), (roofY + beltY) / 2, z, g);
    // 루프: 적재공간 위는 반투명(짐이 보이도록), 나머지는 차체색
    this.roofMat = paint.clone(); this.roofMat.transparent = true; this.roofMat.opacity = .18; this.roofMat.depthWrite = false;
    box(cw - .4, .7, cabL + cz, paint, 0, roofY + .35, (cz - cabL) / 2, g);
    box(cw - .4, .7, -cz, this.roofMat, 0, roofY + .35, cz / 2, g);
    for (const s of [-1, 1]) box(.4, .5, cabL * .7, trim, s * (cw / 2 - 1.5), roofY + .95, -cabL / 2, g);
    // 시트 등받이
    const seat = new THREE.MeshStandardMaterial({ color: 0x3a3330, roughness: .9 });
    box(W - .4, H * .7, 1.4, seat, 0, FLOOR + H * .35, cz + .3, g);
    box(W - .4, 1.5, 6, seat, 0, FLOOR + .75, cz - 3, g);
    // 바퀴
    const wheelG = new THREE.CylinderGeometry(3.3, 3.3, 2.2, 22); wheelG.rotateZ(Math.PI / 2);
    const rimG = new THREE.CylinderGeometry(1.9, 1.9, 2.3, 10); rimG.rotateZ(Math.PI / 2);
    const rimM = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: .8, roughness: .3 });
    this.wheels = [];
    for (const z of [-8, -L + 10]) for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(s * (cw / 2 - 1.1), 3.3, z);
      const tire = new THREE.Mesh(wheelG, dark); tire.castShadow = true; w.add(tire);
      w.add(new THREE.Mesh(rimG, rimM)); g.add(w); this.wheels.push(w);
    }
    // 테일게이트 (지붕 뒤쪽 경첩)
    const tg = this.tailgate = new THREE.Group(); tg.position.set(0, roofY, .2); g.add(tg);
    const gateH = roofY - (FLOOR - .4);
    this.gateMats = [paint.clone(), glass.clone()];
    const lowH = gateH - (roofY - beltY);
    const low = box(cw - .6, lowH, .5, this.gateMats[0], 0, -gateH + lowH / 2, .25, tg);
    box(cw - .6, roofY - beltY, .35, this.gateMats[1], 0, -(roofY - beltY) / 2, .2, tg);
    this.gateLight = box(cw * .7, .5, .3, red, 0, -gateH + lowH - .6, .55, tg); this.gateLight.visible = false;
    low.castShadow = false;
    tg.rotation.x = -1.72;
    this.setGateFade(true);
    // 적재공간 가이드
    const guide = this.guide = new THREE.Group(); g.add(guide);
    const gridPts = [];
    for (let i = 0; i <= W; i++) gridPts.push(-W / 2 + i, FLOOR + .02, -D, -W / 2 + i, FLOOR + .02, 0);
    for (let j = 0; j <= D; j++) gridPts.push(-W / 2, FLOOR + .02, -j, W / 2, FLOOR + .02, -j);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    guide.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35 })));
    const bx = new THREE.Box3(new THREE.Vector3(-W / 2, FLOOR, -D), new THREE.Vector3(W / 2, FLOOR + H, 0));
    this.boundsHelper = new THREE.Box3Helper(bx, 0x7dffb0); guide.add(this.boundsHelper);
    this.items = new THREE.Group(); g.add(this.items);
    this.dims = dims; this.carSpec = car; this.roofY = roofY; this.cw = cw;
    this.roofBox = null;
    // 카메라
    this.home();
  }

  addRoofBox(rdims) {
    const [rw, rd, rh] = rdims;
    const g = this.roofBox = new THREE.Group();
    const D = this.dims[1];
    g.position.set(-rw / 2, this.roofY + 1.3, -D - 2 - rd / 2 - 2);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(rw + .4, rh + .4, rd + .4),
      new THREE.MeshStandardMaterial({ color: 0x23262a, transparent: true, opacity: .35, depthWrite: false, roughness: .3 }));
    shell.position.set(rw / 2, rh / 2, rd / 2); g.add(shell);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry), new THREE.LineBasicMaterial({ color: 0xffffff }));
    e.position.copy(shell.position); g.add(e);
    this.car.add(g);
  }

  setGateFade(fade) {
    for (const m of this.gateMats) { m.transparent = true; m.opacity = fade ? (m === this.gateMats[0] ? .3 : .12) : (m === this.gateMats[0] ? 1 : .35); m.depthWrite = !fade; }
  }

  home(view = 'rear') {
    const [W, D, H] = this.dims;
    const tgt = new THREE.Vector3(0, FLOOR + H * .4, -D / 2);
    const pos = {
      rear: new THREE.Vector3(9, FLOOR + H + 24, 24),
      top: new THREE.Vector3(0, FLOOR + H + 40, 4),
      side: new THREE.Vector3(38, FLOOR + H + 10, -D / 2),
    }[view];
    this.controls.target.copy(tgt);
    this.tweenCam(pos, view === 'rear' && !this._init);
    this._init = true;
  }

  tweenCam(pos, instant) {
    if (instant) { this.camera.position.copy(pos); this.controls.update(); return; }
    const from = this.camera.position.clone();
    this.tween(450, k => { this.camera.position.lerpVectors(from, pos, k); });
  }

  // 칸 좌표 -> 차량 로컬 좌표
  cellPos(it, x, y, z) {
    const [W, D] = this.dims;
    if (it.container === 'roof' && this.roofBox) {
      const p = this.roofBox.position;
      return new THREE.Vector3(p.x + x + it.sx / 2, p.y + y + it.sy / 2, p.z + z + it.sz / 2);
    }
    return new THREE.Vector3(-W / 2 + x + it.sx / 2, FLOOR + y + it.sy / 2, -D + z + it.sz / 2);
  }

  orient(mesh, it) {
    const st = it.stand; // 0 없음, 1 X축 세우기, 2 Z축 눕히기
    mesh.rotation.set(st === 1 ? Math.PI / 2 : 0, it.yaw ? Math.PI / 2 : 0, st === 2 ? Math.PI / 2 : 0, 'YXZ');
  }

  tween(ms, fn, done) { this.tweens.push({ t0: performance.now(), ms, fn, done }); }

  tick() {
    const now = performance.now();
    this.tweens = this.tweens.filter(tw => {
      let k = Math.min(1, (now - tw.t0) / tw.ms);
      const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      tw.fn(e, k);
      if (k >= 1) { tw.done && tw.done(); return false; }
      return true;
    });
    const dt = this.clock.getDelta();
    if (this.onTick) this.onTick(dt);
    this.controls.update();
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.2);
      const s = this.shake * .6;
      this.camera.position.x += (Math.random() - .5) * s; this.camera.position.y += (Math.random() - .5) * s;
    }
    this.renderer.render(this.scene, this.camera);
  }

  pick(clientX, clientY, meshes) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera);
    const hit = rc.intersectObjects(meshes, false)[0];
    return hit ? hit.object : null;
  }

  // 카메라 방향 기준 조이스틱 -> 격자 축
  stickToAxis(jx, jy) {
    const f = new THREE.Vector3(); this.camera.getWorldDirection(f); f.y = 0; f.normalize();
    const rgt = new THREE.Vector3(-f.z, 0, f.x);
    const d = rgt.multiplyScalar(jx).add(f.multiplyScalar(-jy));
    return Math.abs(d.x) > Math.abs(d.z) ? [Math.sign(d.x), 0] : [0, Math.sign(d.z)];
  }

  closeAndDrive(done) {
    this.setGateFade(false);
    this.roofMat.opacity = 1; this.roofMat.depthWrite = true; this.gateLight.visible = true;
    this.guide.visible = false;
    const tg = this.tailgate;
    this.tween(1100, k => { tg.rotation.x = -1.72 * (1 - k); }, () => {
      this.shake = .5;
      const camFrom = this.camera.position.clone();
      setTimeout(() => {
        this.tween(3600, (e, k) => {
          const z = -(k * k) * 260;
          this.car.position.z = z;
          for (const w of this.wheels) w.rotation.x -= .05 + k * .6;
          this.controls.target.set(0, 10, z * .55 - 6);
          this.camera.position.set(camFrom.x * (1 - k * .5), camFrom.y + k * 6, camFrom.z + z * .3);
        }, done);
      }, 450);
    });
  }

  resetCar() { if (this.car) { this.car.position.set(0, 0, 0); } }
}

export { THREE };
