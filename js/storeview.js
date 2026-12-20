// 나의 창고 3D: 철제 앵글 선반(폭 120 · 깊이 45 · 높이 180cm, 5단) 3개와 장비를 실제 크기로
// 1 단위 = 10cm. 선반 앞면이 +z, 바닥이 y=0.
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

export const RACK = { W: 120, D: 45, H: 180, T: 3, GAPX: 25 };

export class StoreViewer {
  constructor(el, makeMesh) {
    this.el = el; this.makeMesh = makeMesh;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    el.appendChild(r.domElement);
    const sc = this.scene = new THREE.Scene();
    sc.background = new THREE.Color(0xe9e4da);
    sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .55;
    sc.add(new THREE.HemisphereLight(0xffffff, 0xb8ad98, 1.1));
    const key = this.key = new THREE.DirectionalLight(0xfff6e8, 1.6); key.position.set(10, 40, 30); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -5, near: 1, far: 90 });
    sc.add(key, key.target);
    // 방: 바닥과 뒷벽
    const totalW = (RACK.W * 3 + RACK.GAPX * 2) / 10 + 8;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(totalW + 20, 30), new THREE.MeshStandardMaterial({ color: 0xcdb99a, roughness: .9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.z = 6; floor.receiveShadow = true; sc.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(totalW + 20, 26), new THREE.MeshStandardMaterial({ color: 0xefe9dd, roughness: 1 }));
    wall.position.set(0, 13, -RACK.D / 10 - 1.2); wall.receiveShadow = true; sc.add(wall);
    this.camera = new THREE.PerspectiveCamera(38, 1, .5, 300);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(c, { enableDamping: true, minDistance: 12, maxDistance: 70, maxPolarAngle: 1.52, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.1, screenSpacePanning: true });
    this.home();
    this.root = new THREE.Group(); sc.add(this.root);
    this.ray = new THREE.Raycaster(); this.items = [];
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    const loop = () => { requestAnimationFrame(loop); if (!this.el.offsetParent) return; this.controls.update(); r.render(sc, this.camera); };
    requestAnimationFrame(loop);
    // 누르기 (끌기와 구분)
    let down = null;
    r.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    r.domElement.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const gid = this.pick(e.clientX, e.clientY); this.onPick?.(gid);
    });
  }
  home(rack = 0) {
    const x = this.rackX(rack);
    this.camera.position.set(x + 2, 15, 39); this.controls.target.set(x, 9.4, -1.5); this.controls.update();
  }
  rackX(r) { return (r - 1) * (RACK.W + RACK.GAPX) / 10; }
  resize() {
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  pick(cx, cy) {
    const b = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1), this.camera);
    const hit = this.ray.intersectObjects(this.items, true)[0];
    let o = hit?.object; while (o && !o.userData.gid) o = o.parent;
    return o?.userData.gid || null;
  }
  // racks: [[선반 높이 cm ×5] ×3], placed: [{ g, item, r, x, y, z, w, h, d }] (cm, 선반 왼쪽-뒤 기준)
  draw(racks, placed, pickId, unlocked) {
    const R = this.root; R.clear(); this.items = [];
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .55, metalness: .6 });
    const light = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: .6, metalness: .3 }); // 뒤쪽 기둥은 연하게
    const board = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: .7, metalness: .35 });
    const boardHi = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: .6, metalness: .2 });
    const W = RACK.W / 10, D = RACK.D / 10, H = RACK.H / 10, P = .32;
    racks.forEach((ys, r) => {
      const g = new THREE.Group(); g.position.x = this.rackX(r); R.add(g);
      for (const [sx, sz, mat] of [[-1, 1, dark], [1, 1, dark], [-1, -1, light], [1, -1, light]]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(P, H, P), mat);
        post.position.set(sx * (W / 2 + P / 2), H / 2, sz * (D / 2 - P / 2) - D / 2); post.castShadow = true; g.add(post);
      }
      ys.forEach((y, i) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(W + P * 2, RACK.T / 10, D), unlocked ? boardHi : board);
        b.position.set(0, y / 10 + RACK.T / 20, -D / 2); b.castShadow = b.receiveShadow = true; g.add(b);
        // 앞쪽 앵글 테두리
        const lip = new THREE.Mesh(new THREE.BoxGeometry(W + P * 2, .35, .12), dark);
        lip.position.set(0, y / 10 + .05, .06); g.add(lip);
        if (unlocked) {
          const tag = label(`${i + 1}단 ${y}cm`); tag.position.set(-W / 2 - 1.6, y / 10 + .3, .2); g.add(tag);
        }
      });
      const nm = label(`선반 ${r + 1}`, '#1F3D2B'); nm.position.set(0, -.2, 1.4); nm.scale.multiplyScalar(1.2); g.add(nm);
    });
    for (const p of placed) {
      const m = this.makeMesh(p.item);
      m.position.set(this.rackX(p.r) - W / 2 + (p.x + p.w / 2) / 10, (p.y + p.h / 2) / 10, -D + (p.z + p.d / 2) / 10);
      m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      m.userData.gid = p.g.id; R.add(m); this.items.push(m);
      if (p.g.id === pickId) { const bh = new THREE.BoxHelper(m, 0xffc400); R.add(bh); }
    }
  }
}

function label(text, color = '#ff7a1a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = color; x.beginPath(); x.roundRect(2, 6, 252, 52, 26); x.fill();
  x.fillStyle = '#fff'; x.font = 'bold 30px "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sp.scale.set(3.2, .8, 1); sp.renderOrder = 9; return sp;
}
