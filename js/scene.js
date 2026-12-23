// 3D 장면: 차량, 적재공간, 짐 메쉬, 애니메이션
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { buildCar as buildOldCar, buildGear, groundTex, wheelHouseGeo } from './models.js?v=1223k';
import { buildSuv, cargoOf } from './suv.js?v=1223k';

export const FLOOR = 7; // 옛 차량 모델의 적재함 바닥 높이 (칸, 70cm)

// 차량 모델 만들기: SUV 12종은 보내 주신 뷰어 모델(미터)을 10배로 키우고 뒤로 돌려서,
// 트렁크 입구가 z=0, 적재함 바닥이 y=floor 에 오도록 맞춰요.
const NOGATELIGHT = { visible: false, userData: { also: { visible: false } } };
function buildCar(car, dims, fi = 0, color) {
  if (!car.v) { const c = buildOldCar(car, dims, FLOOR); return { ...c, gateOpen: -1.72, floor: FLOOR, length: car.length }; }
  const fold = car.folds[fi] || car.folds[0];
  const cg = cargoOf(car.v), s = buildSuv(car.v, { color, fold2: fold.fold2, fold3: fold.fold3 });
  const g = new THREE.Group(), m = s.group;
  m.scale.setScalar(10); m.rotation.y = Math.PI; m.position.z = 10 * cg.cavBackZ;
  g.add(m);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const roofMat = s.paintMat.clone(); roofMat.transparent = true; roofMat.opacity = .14; roofMat.depthWrite = false;
  for (const p of s.roofParts) p.traverse(o => { if (o.isMesh) o.material = roofMat; });
  // 열린 트렁크 문은 반투명하게 (안이 잘 보이게)
  const gm = [];
  s.tailgate.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); gm.push(o.material); } });
  const gateBody = {
    set transparent(v) { gm.forEach(x => { x.transparent = v; x.needsUpdate = true; }); },
    set opacity(v) { gm.forEach(x => { x.opacity = v; }); },
    set depthWrite(v) { gm.forEach(x => { x.depthWrite = v; }); },
  };
  const gateGlass = { set opacity(v) { } };
  s.tailgate.rotation.x = s.openAngle;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(cg.W * 15, cg.L * 12.5), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .25, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, .04, 10 * cg.cavBackZ - cg.L * 5); g.add(sh);
  return { group: g, tailgate: s.tailgate, gateOpen: s.openAngle, wheels: s.wheels, roofMat, gateMats: [gateBody, gateGlass],
    gateLight: NOGATELIGHT, roofY: 10 * (cg.H + .04), cw: 10 * cg.W, floor: 10 * cg.floor, length: 10 * cg.L, suv: true };
}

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

export function makeItemMesh(item) { return buildGear(item); }

// 차량 썸네일 (문 닫힌 3/4 뒷모습)
const carThumbs = {};
export function carThumb(car, fi, color) {
  const k = car.model + fi + (color || '');
  if (carThumbs[k]) return carThumbs[k];
  thumbnail(null);
  const sc = new THREE.Scene();
  sc.environment = thumbEnv; sc.environmentIntensity = .6;
  sc.add(new THREE.HemisphereLight(0xffffff, 0x667755, 1.2));
  const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(20, 40, 30); sc.add(dl);
  const dims = car.folds[fi].dims.map(v => Math.round(v / 10));
  const c = buildCar(car, dims, fi, color);
  c.tailgate.rotation.x = 0; c.gateLight.visible = true; c.gateLight.userData.also.visible = true;
  c.roofMat.opacity = 1; c.roofMat.depthWrite = true; c.gateMats[0].transparent = false;
  sc.add(c.group);
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 500);
  cam.position.set(36, 26, 34); cam.lookAt(0, 7, -c.length / 2 + 4);
  thumbR.render(sc, cam);
  c.group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  return carThumbs[k] = thumbR.domElement.toDataURL('image/png');
}

// 장비 썸네일 이미지 생성 (하단 짐 더미용)
let thumbR, thumbEnv;
export function thumbnail(item) {
  if (!thumbR) {
    thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    thumbR.setSize(220, 220); thumbR.outputColorSpace = THREE.SRGBColorSpace;
    thumbEnv = new THREE.PMREMGenerator(thumbR).fromScene(new RoomEnvironment(), .04).texture;
  }
  if (!item) return;
  const sc = new THREE.Scene(); sc.environment = thumbEnv; sc.environmentIntensity = .5;
  sc.add(new THREE.HemisphereLight(0xffffff, 0x667755, 1.6));
  const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(3, 5, 4); sc.add(dl);
  const m = makeItemMesh(item); sc.add(m);
  const r = Math.hypot(...item.base) / 2;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
  cam.position.set(r * 2.2, r * 2.0, r * 2.8); cam.lookAt(0, 0, 0);
  thumbR.render(sc, cam);
  const url = thumbR.domElement.toDataURL('image/png');
  m.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(x => { x.map && x.map.dispose(); x.dispose(); }); } });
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

// 3D 화면 위 안내: 두 손가락으로 벌리면 확대. 손을 대면 사라지고, 잠시 뒤 처음 한 번 더 보여요.
export function zoomHint(el, text = '두 손가락으로 벌리면 확대 · 밀어서 돌리기') {
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const h = document.createElement('div'); h.className = 'zoomHint';
  h.innerHTML = `<span class="zhIcon"><i></i><i></i></span>${text}`;
  el.appendChild(h);
  let shown = 0;
  const show = () => { h.classList.remove('off'); shown++; };
  el.addEventListener('pointerdown', () => { if (h.classList.contains('off')) return; h.classList.add('off');
    if (shown < 2) setTimeout(show, 9000); });
  // 두 손가락으로 확대해 봤다면 다시 안 보여요
  el.addEventListener('touchstart', e => { if (e.touches.length > 1) shown = 9; }, { passive: true });
  return { show };
}

export class World {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement); zoomHint(el);
    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color(0xa9d3e8);
    sc.fog = new THREE.Fog(0xa9d3e8, 120, 320);
    this.camera = new THREE.PerspectiveCamera(42, 1, .5, 800);
    this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(this.controls, { enableDamping: true, enablePan: false, minDistance: 14, maxDistance: 90, maxPolarAngle: 1.48 });
    sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
    sc.environmentIntensity = .55;
    sc.add(new THREE.HemisphereLight(0xeaf6ff, 0x5b6b3a, .9));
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
    const g = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshStandardMaterial({ map: groundTex('#7f9a4e', ['#5f7d38', '#9bb565', '#6c8a40', '#b5b06a'], 2600, 60), roughness: 1 }));
    g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 600), new THREE.MeshStandardMaterial({ map: (() => { const t = groundTex('#b9a888', ['#8f7f62', '#d6c7a6', '#7d6c52', '#ece0c4'], 3000, 1); t.repeat.set(3, 50); return t; })(), roughness: 1 }));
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
  buildCar(car, dims, wells = [], fi = 0, color) {
    if (this.car) this.scene.remove(this.car);
    const [W, D, H] = dims;
    const c = buildCar(car, dims, fi, color);
    const FLOOR = this.floor = c.floor; this.gateOpen = c.gateOpen;
    const g = this.car = c.group;
    this.scene.add(g);
    this.tailgate = c.tailgate; this.wheels = c.wheels; this.roofMat = c.roofMat;
    this.gateMats = c.gateMats; this.gateLight = c.gateLight;
    const roofY = c.roofY, cw = c.cw;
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
    // 뒷바퀴 하우스 (트렁크 양옆 턱)
    const wellMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3e, roughness: 1 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x55565c, roughness: .7 });
    for (const w of (c.suv ? [] : wells)) {
      const wg = new THREE.Group();
      const body = new THREE.Mesh(wheelHouseGeo(w.sx, w.sy, w.sz), wellMat);
      body.castShadow = body.receiveShadow = true; wg.add(body);
      // 바닥과 만나는 몰딩
      const lip = new THREE.Mesh(new RoundedBoxGeometry(w.sx + .1, .18, w.sz + .1, 2, .08), trim);
      lip.position.y = -w.sy / 2 + .09; wg.add(lip);
      wg.position.set(-W / 2 + w.x + w.sx / 2, FLOOR + w.y + w.sy / 2, -D + w.z + w.sz / 2);
      guide.parent.add(wg);
    }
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
    const [body, gl] = this.gateMats;
    body.transparent = true; body.opacity = fade ? .28 : 1; body.depthWrite = !fade;
    gl.opacity = fade ? .1 : .32;
  }

  home(view = 'rear') {
    const [W, D, H] = this.dims;
    const FLOOR = this.floor;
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
    return new THREE.Vector3(-W / 2 + x + it.sx / 2, this.floor + y + it.sy / 2, -D + z + it.sz / 2);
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
    const hit = rc.intersectObjects(meshes.map(m => m.userData.hit), false)[0];
    return hit ? hit.object.userData.root : null;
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
    this.roofMat.opacity = 1; this.roofMat.depthWrite = true; this.gateLight.visible = true; this.gateLight.userData.also.visible = true;
    this.guide.visible = false;
    const tg = this.tailgate;
    this.tween(1100, k => { tg.rotation.x = this.gateOpen * (1 - k); }, () => {
      this.shake = .5;
      const camFrom = this.camera.position.clone();
      setTimeout(() => {
        this.tween(3600, (e, k) => {
          const z = -(k * k) * 260;
          this.car.position.z = z;
          for (const w of this.wheels) w.rotation.x += .05 + k * .6;
          this.controls.target.set(0, 10, z * .55 - 6);
          this.camera.position.set(camFrom.x * (1 - k * .5), camFrom.y + k * 6, camFrom.z + z * .3);
        }, done);
      }, 450);
    });
  }

  resetCar() { if (this.car) { this.car.position.set(0, 0, 0); } }
}

export { THREE };
