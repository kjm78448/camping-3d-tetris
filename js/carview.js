// My캠핑 '내 차량' 3D 뷰어: 트렁크 열기, 2열·3열 천천히 접기/펴기, 자동 회전
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { buildSuv, cargoOf } from './suv.js?v=1231b';
import { zoomHint } from './scene.js?v=1231b';

// 치수 글자: 상자 없이 글자만 (테두리로 어디서나 읽히게)
function label(text, color) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64;
  const x = c.getContext('2d');
  x.font = 'bold 26px "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 6; x.strokeStyle = 'rgba(10,16,24,.9)'; x.lineJoin = 'round'; x.strokeText(text, 160, 33);
  x.fillStyle = color; x.fillText(text, 160, 33);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(1.15, .23, 1); sp.renderOrder = 10; return sp;
}
// 간격줄: 두 점 사이 선 + 양 끝 짧은 눈금
function dimLine(a, b, tick, color) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), T = new THREE.Vector3(...tick);
  const pts = [A, B, A.clone().sub(T), A.clone().add(T), B.clone().sub(T), B.clone().add(T)];
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true }));
  l.renderOrder = 9; return l;
}
const edges = (w, h, d, color, op = .8) => new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthTest: false }));

const FOLD = 1.46, FOLD_MS = 1600, GATE_MS = 1100;

export class CarViewer {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    el.appendChild(r.domElement); this.hint = zoomHint(el);
    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color(0xeef6e6);
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    sc.add(new THREE.HemisphereLight(0xffffff, 0x9fb59a, 1.0));
    const key = new THREE.DirectionalLight(0xfff4e6, 1.6); key.position.set(5, 9, -6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
    sc.add(key);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: 0xd7e8c6, roughness: .9 }));
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
    const grid = new THREE.GridHelper(10, 10, 0x9bc77a, 0xbdd8a6); grid.position.y = .003; sc.add(grid);
    this.camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
    this.camera.position.set(-5.2, 3, -6.4);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(c, { enableDamping: true, enablePan: false, minDistance: 4, maxDistance: 14, maxPolarAngle: 1.5, autoRotate: true, autoRotateSpeed: 1.6 });
    c.target.set(0, .8, 0);
    this.anim = [];
    this.state = { gate: 0, f2: 0, f3: 0 };
    this.goal = { gate: 0, f2: 0, f3: 0 };
    new ResizeObserver(() => this.resize()).observe(el);
    this.resize();
    const loop = t => { requestAnimationFrame(loop); this.tick(t); };
    requestAnimationFrame(loop);
  }
  resize() {
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  set rotate(v) { this.controls.autoRotate = v; }
  get rotate() { return this.controls.autoRotate; }

  show(v, color, fold2 = false, fold3 = false) {
    if (this.car) this.scene.remove(this.car.group);
    const s = this.car = buildSuv(v, { color });
    s.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.scene.add(s.group);
    s.base2 = s.row2Pivot.position.y; s.base3 = s.row3Pivot?.position.y;
    this.v = v;
    this.controls.target.set(0, v.H / 2000, 0);
    // 지금 상태 그대로 바로 적용 (애니메이션 없이)
    Object.assign(this.state, { f2: +fold2, f3: +(fold3 && !!s.row3Pivot) });
    Object.assign(this.goal, { f2: this.state.f2, f3: this.state.f3, gate: this.goal.gate });
    this.state.gate = this.goal.gate;
    this.apply();
    this.buildDims(this.dimFold);
  }
  // 3D 공간에 제원 표시: 전장·전폭·전고·축거 + 지금 시트 상태의 적재 공간
  buildDims(fold) {
    this.dimFold = fold;
    if (this.dims) this.scene.remove(this.dims);
    const v = this.v; if (!v) return;
    const g = this.dims = new THREE.Group(); g.visible = !!this.dimsOn; this.scene.add(g);
    const L = v.L / 1000, W = v.W / 1000, H = v.H / 1000, hL = L / 2, hW = W / 2;
    const lb = (t, c, x, y, z) => { const s = label(t, c); s.position.set(x, y, z); g.add(s); };
    const o = .35, k = .08; // 차에서 띄운 거리, 눈금 길이
    // 전장: 처음 보이는 옆면 바닥
    g.add(dimLine([-hW - o, .02, -hL], [-hW - o, .02, hL], [k, 0, 0], 0x60a5fa));
    lb(`전장 ${v.L.toLocaleString()}mm`, '#93c5fd', -hW - o - .1, .2, 0);
    // 전폭: 뒤쪽 바닥
    g.add(dimLine([-hW, .02, -hL - o], [hW, .02, -hL - o], [0, 0, k], 0x34d399));
    lb(`전폭 ${v.W.toLocaleString()}mm`, '#6ee7b7', 0, .2, -hL - o - .1);
    // 전고: 뒤 반대쪽 모서리 세로
    g.add(dimLine([hW + o, 0, -hL], [hW + o, H, -hL], [k, 0, 0], 0xfbbf24));
    lb(`전고 ${v.H.toLocaleString()}mm`, '#fcd34d', hW - .1, H + .2, -hL - .1);
    // 축거: 같은 옆면, 바퀴 중심 높이
    const frontZ = hL - v.frontOH, rearZ = frontZ - v.WB / 1000, wy = v.wheelR || .36;
    g.add(dimLine([-hW - .12, wy, rearZ], [-hW - .12, wy, frontZ], [0, k, 0], 0xa78bfa));
    lb(`축거 ${v.WB.toLocaleString()}mm`, '#c4b5fd', -hW - .2, wy + .22, (frontZ + rearZ) / 2);
    if (fold) {
      const c = cargoOf(v), [cw, cd, ch] = fold.dims.map(x => x / 100);
      const cb = edges(cw, ch, cd, 0xff7a1a, .95); cb.position.set(0, c.floor + ch / 2, c.cavBackZ + cd / 2); g.add(cb);
      const fill = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .12, depthWrite: false }));
      fill.position.copy(cb.position); g.add(fill);
      lb(`적재 ${fold.dims[0]}×${fold.dims[1]}×${fold.dims[2]}cm`, '#ffa45c', 0, c.floor + ch + .35, c.cavBackZ + cd / 2);
    }
  }
  set showDims(on) { this.dimsOn = on; if (this.dims) this.dims.visible = on; }
  get showDims() { return !!this.dimsOn; }
  setColor(hex) {
    if (!this.car) return;
    this.car.paintMat.color.set(hex); this.car.gatePaint?.color.set(hex);
  }
  setFold(f2, f3) { this.goal.f2 = +f2; this.goal.f3 = +(f3 && !!this.car?.row3Pivot); }
  setGate(open) { this.goal.gate = +open; }
  get gateOpen() { return this.goal.gate > .5; }

  apply() {
    const s = this.car; if (!s) return;
    const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const seat = (pv, base, k) => {
      if (!pv) return;
      const e = ease(k);
      pv.rotation.x = FOLD * e; pv.position.y = base - .07 * e;
      pv.children.forEach(c => { if (c.userData.hr) c.visible = k < .8; });
    };
    seat(s.row2Pivot, s.base2, this.state.f2);
    seat(s.row3Pivot, s.base3, this.state.f3);
    s.tailgate.rotation.x = s.openAngle * ease(this.state.gate);
  }
  tick(t) {
    const dt = Math.min(64, t - (this.last || t)); this.last = t;
    let moved = false;
    for (const [k, ms] of [['gate', GATE_MS], ['f2', FOLD_MS], ['f3', FOLD_MS]]) {
      const d = this.goal[k] - this.state[k];
      if (Math.abs(d) > 1e-4) { this.state[k] += Math.sign(d) * Math.min(Math.abs(d), dt / ms); moved = true; }
    }
    if (moved) this.apply();
    if (!this.el.offsetParent) return; // 화면에 안 보이면 그리지 않기
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  // 트렁크 안이 잘 보이게 뒤쪽 위에서 보기
  lookRear() {
    this.rotate = false;
    const d = this.camera.position.distanceTo(this.controls.target);
    const L = (this.v?.L || 4800) / 1000;
    this.camera.position.set(1.2, 2.3, -L / 2 - Math.max(3.2, d * .55));
  }
}
