// My캠핑 '내 차량' 3D 뷰어: 트렁크 열기, 2열·3열 천천히 접기/펴기, 자동 회전
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { buildSuv } from './suv.js?v=1220u';

const FOLD = 1.46, FOLD_MS = 1600, GATE_MS = 1100;

export class CarViewer {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    el.appendChild(r.domElement);
    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color(0x16241c);
    const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    sc.add(new THREE.HemisphereLight(0xdce8ff, 0x1e2430, .8));
    const key = new THREE.DirectionalLight(0xfff4e6, 1.6); key.position.set(5, 9, -6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
    sc.add(key);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: 0x223a2c, roughness: .9 }));
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
    const grid = new THREE.GridHelper(10, 10, 0x4f8a68, 0x2c4a39); grid.position.y = .003; sc.add(grid);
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
  }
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
