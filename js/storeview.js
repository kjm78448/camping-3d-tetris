// 나의 창고 3D: 철제 앵글 선반(폭 120 · 깊이 45 · 높이 180cm, 5단) 3개와 장비를 실제 크기로
// 1 단위 = 10cm. 선반 앞면이 +z, 바닥이 y=0.
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

export const RACK = { W: 120, D: 45, H: 180, T: 3, GAPX: 12 };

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
    // 살짝만 돌려 볼 수 있게 (확대·이동 없음)
    Object.assign(c, { enableDamping: true, enableZoom: false, enablePan: false, minAzimuthAngle: -.35, maxAzimuthAngle: .35, minPolarAngle: 1.15, maxPolarAngle: 1.62 });
    this.rack = 0;
    this.root = new THREE.Group(); sc.add(this.root);
    this.ray = new THREE.Raycaster(); this.items = [];
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    this.boards = [];
    const loop = () => { requestAnimationFrame(loop); if (!this.el.offsetParent) return; this.step(); this.controls.update(); r.render(sc, this.camera); };
    requestAnimationFrame(loop);
    // 누르기 (끌기와 구분). 높이 조절 중에는 선반 앞쪽 가로바를 잡고 위아래로 끌어요.
    let down = null, lp = null;
    const lpClear = () => { clearTimeout(lp); lp = null; };
    el.addEventListener('pointerdown', e => {
      down = [e.clientX, e.clientY];
      // 장비를 길게 누르면 옮기기
      lpClear();
      if (!this.unlocked && !this.moving) {
        const x = e.clientX, y = e.clientY;
        lp = setTimeout(() => { lp = null; const h = this.pickItem(x, y); if (h) { down = null; navigator.vibrate?.(30); this.onLongPress?.(h.gid, h.k); } }, 520);
      }
      if (!this.unlocked) return;
      const b = this.hitBoard(e.clientX, e.clientY); if (!b) return;
      e.stopPropagation(); e.preventDefault();
      this.controls.enabled = false;
      this.drag = { ...b, y: b.y }; el.setPointerCapture?.(e.pointerId);
    }, true);
    // 위아래로 돌리다 한계에 닿으면, 남은 움직임만큼 페이지가 스크롤돼요
    let lastY = null;
    el.addEventListener('pointerdown', e => { lastY = e.clientY; });
    el.addEventListener('pointermove', e => {
      if (lp && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) lpClear();
      if (lastY == null || this.drag || !down) return;
      const dy = e.clientY - lastY; lastY = e.clientY;
      if (Math.abs(e.clientX - down[0]) > Math.abs(e.clientY - down[1]) * 1.5) return; // 좌우 밀기 중
      const c = this.controls, phi = c.getPolarAngle();
      if ((dy < 0 && phi >= c.maxPolarAngle - .02) || (dy > 0 && phi <= c.minPolarAngle + .02)) window.scrollBy(0, -dy);
    });
    const clearY = () => { lastY = null; };
    el.addEventListener('pointerup', clearY); el.addEventListener('pointercancel', clearY);
    el.addEventListener('pointermove', e => {
      if (!this.drag) return;
      const p = this.rayPoint(e.clientX, e.clientY, this.rackX(this.drag.r)); if (!p) return;
      const { lo, hi } = this.limits(this.drag.r, this.drag.i);
      const v = Math.max(lo, Math.min(hi, Math.round(p.y * 10 / 2.5) * 2.5));
      if (v !== this.drag.y) { this.drag.y = v; this.moveBoard(this.drag.r, this.drag.i, v); }
    });
    const end = e => {
      lpClear();
      if (this.drag) { const d = this.drag; this.drag = null; this.controls.enabled = true; this.onShelf?.(d.r, d.i, d.y); down = null; return; }
      // 좌우로 크게 밀면 옆 선반으로
      if (down && !this.unlocked && e.clientX != null) {
        const dx = e.clientX - down[0], dy = e.clientY - down[1];
        if (Math.abs(dx) > Math.min(90, this.el.clientWidth * .25) && Math.abs(dx) > Math.abs(dy) * 1.5) {
          down = null; const r = Math.max(0, Math.min(2, this.rack + (dx < 0 ? 1 : -1)));
          if (r !== this.rack) this.onRack?.(r); else this.home(r, true); return;
        }
      }
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      down = null;
      if (this.moving) { // 옮기기: 누른 높이의 선반 칸으로
        const t = this.shelfAt(e.clientX, e.clientY);
        if (t && t.r !== this.rack) { this.onRack?.(t.r); return; }
        if (t) this.onMoveTo?.(t.r, t.i); return;
      }
      const gid = this.pick(e.clientX, e.clientY); if (gid !== undefined) this.onPick?.(gid);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', () => { if (this.drag) end({}); });
  }
  // 선반 하나가 화면 폭에 딱 맞게 정면에서
  home(rack = this.rack, animate = false) {
    this.rack = rack;
    const x = this.rackX(rack), a = this.camera.aspect || 1, t = Math.tan(this.camera.fov * Math.PI / 360);
    const dist = Math.max((RACK.W / 10 + 3.6) / 2 / (t * a), 21.5 / 2 / t) + RACK.D / 20;
    const tgt = new THREE.Vector3(x, 10.2, -RACK.D / 20), pos = new THREE.Vector3(x, 11.5, -RACK.D / 20 + dist);
    if (animate) { // 옆 선반으로 카메라가 부드럽게 미끄러져요
      this.anim = { t0: performance.now(), p0: this.camera.position.clone(), g0: this.controls.target.clone(), p1: pos, g1: tgt };
      return;
    }
    this.anim = null;
    this.controls.target.copy(tgt); this.camera.position.copy(pos); this.controls.update(); this.fade();
  }
  step() {
    const A = this.anim; if (!A) return;
    const k = Math.min(1, (performance.now() - A.t0) / 480), e = 1 - Math.pow(1 - k, 3);
    this.camera.position.lerpVectors(A.p0, A.p1, e); this.controls.target.lerpVectors(A.g0, A.g1, e);
    if (k >= 1) this.anim = null;
    this.fade();
  }
  // 카메라가 보고 있는 선반만 또렷하게, 옆 선반은 흐릿하게 (옮겨 가는 동안 서서히)
  fade() {
    const cx = this.controls.target.x, span = (RACK.W + RACK.GAPX) / 10;
    for (const o of this.root.children) {
      const r = o.userData.r; if (r == null) continue;
      const w = Math.max(0, 1 - Math.abs(cx - this.rackX(r)) / span), op = .4 + .6 * w, on = op > .99;
      o.traverse(m => { if (m.isSprite) { m.visible = r === this.rack && !this.anim && this.unlocked; return; }
        if (!m.material || m.material.visible === false) return;
        for (const mt of [].concat(m.material)) { mt.transparent = !on; mt.opacity = on ? 1 : op; mt.depthWrite = on; } });
    }
  }
  limits(r, i) { const ys = this.racks[r]; return { lo: i ? ys[i - 1] + 15 : 3, hi: i < ys.length - 1 ? ys[i + 1] - 15 : RACK.H - 3 }; }
  ndc(cx, cy) { const b = this.renderer.domElement.getBoundingClientRect(); return new THREE.Vector2((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1); }
  hitBoard(cx, cy) {
    this.ray.setFromCamera(this.ndc(cx, cy), this.camera);
    const hit = this.ray.intersectObjects((this.boards[this.rack] || []).flatMap(b => [b.board, b.lip, b.grip]), false)[0];
    return hit ? hit.object.userData.shelf : null;
  }
  rayPoint(cx, cy) { // 선반 앞면(z=0) 평면 위의 점
    this.ray.setFromCamera(this.ndc(cx, cy), this.camera);
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
  }
  moveBoard(r, i, y) {
    const b = this.boards[r][i]; this.racks[r][i] = y;
    b.board.position.y = y / 10 + RACK.T / 20; b.lip.position.y = y / 10 + .05; b.grip.position.y = y / 10 + .05;
    b.tag.position.y = y / 10 + .9; b.setText(`${y}cm`);
  }
  rackX(r) { return (r - 1) * (RACK.W + RACK.GAPX) / 10; }
  resize() {
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.home();
  }
  pickItem(cx, cy) {
    this.ray.setFromCamera(this.ndc(cx, cy), this.camera);
    const h = this.ray.intersectObjects(this.items.filter(m => m.userData.r === this.rack), true)[0];
    let o = h?.object; while (o && !o.userData.gid) o = o.parent;
    return o ? { gid: o.userData.gid, k: o.userData.k } : null;
  }
  // 누른 곳의 선반 칸: 옆 선반이면 그 선반, 아니면 높이로 몇 번째 칸인지
  shelfAt(cx, cy) {
    this.ray.setFromCamera(this.ndc(cx, cy), this.camera);
    const p = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), RACK.D / 20), new THREE.Vector3()); if (!p) return null;
    const half = RACK.W / 20;
    let r = this.rack; for (let k = 0; k < 3; k++) if (Math.abs(p.x - this.rackX(k)) <= half + .3) r = k;
    if (r !== this.rack) return { r, i: 0 };
    if (Math.abs(p.x - this.rackX(r)) > half + .3) return null;
    const ys = this.racks[r], y = p.y * 10; let i = 0;
    for (let k = 0; k < ys.length; k++) if (y >= ys[k] - 2) i = k;
    return { r, i };
  }
  pick(cx, cy) {
    this.ray.setFromCamera(this.ndc(cx, cy), this.camera);
    const hits = this.ray.intersectObjects(this.root.children.filter(o => !o.isLineSegments), true);
    const rackOf = o => { while (o && o.userData.r == null) o = o.parent; return o?.userData.r; };
    // 흐릿한 옆 선반을 누르면 그 선반으로
    const side = hits.find(h => rackOf(h.object) != null && rackOf(h.object) !== this.rack);
    const mine = hits.find(h => h.object.visible !== false && h.object.material?.visible !== false && rackOf(h.object) === this.rack);
    if (side && (!mine || side.distance < mine.distance)) { this.onRack?.(rackOf(side.object)); return undefined; }
    let o = mine?.object; while (o && !o.userData.gid) o = o.parent;
    return o?.userData.gid || null;
  }

  // racks: [[선반 높이 cm ×5] ×3], placed: [{ g, item, r, x, y, z, w, h, d }] (cm, 선반 왼쪽-뒤 기준)
  draw(racks, placed, pickId, unlocked, moving = null) {
    this.moving = moving;
    const R = this.root; R.clear(); this.items = []; this.racks = racks.map(y => y.slice()); this.unlocked = unlocked; this.boards = [];
    const dark0 = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .55, metalness: .6 });
    const light0 = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: .6, metalness: .3 }); // 뒤쪽 기둥은 연하게
    const board0 = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: .7, metalness: .35 });
    const boardHi0 = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: .6, metalness: .2 });
    const W = RACK.W / 10, D = RACK.D / 10, H = RACK.H / 10, P = .32;
    racks.forEach((ys, r) => {
      const g = new THREE.Group(); g.position.x = this.rackX(r); g.userData.r = r; R.add(g);
      const [dark, light, board, boardHi] = [dark0, light0, board0, boardHi0].map(m => m.clone());
      for (const [sx, sz, mat] of [[-1, 1, dark], [1, 1, dark], [-1, -1, light], [1, -1, light]]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(P, H, P), mat);
        post.position.set(sx * (W / 2 + P / 2), H / 2, sz * (D / 2 - P / 2) - D / 2); post.castShadow = true; g.add(post);
      }
      // 옆 선반을 눌러 넘어가기 위한 투명 영역
      const zone = new THREE.Mesh(new THREE.BoxGeometry(W + P * 2, H, D), new THREE.MeshBasicMaterial({ visible: false }));
      zone.position.set(0, H / 2, -D / 2); g.add(zone);
      this.boards[r] = ys.map((y, i) => {
        const shelf = { r, i, y };
        const b = new THREE.Mesh(new THREE.BoxGeometry(W + P * 2, RACK.T / 10, D), unlocked ? boardHi : board);
        b.position.set(0, y / 10 + RACK.T / 20, -D / 2); b.castShadow = b.receiveShadow = true; g.add(b);
        // 앞쪽 앵글 가로바
        const lip = new THREE.Mesh(new THREE.BoxGeometry(W + P * 2, .35, .12), dark);
        lip.position.set(0, y / 10 + .05, .06); g.add(lip);
        // 잡기 쉬운 투명 손잡이 영역
        const grip = new THREE.Mesh(new THREE.BoxGeometry(W, 1.6, .6), new THREE.MeshBasicMaterial({ visible: false }));
        grip.position.set(0, y / 10 + .05, .3); g.add(grip);
        b.userData.shelf = lip.userData.shelf = grip.userData.shelf = shelf;
        const tag = label(`${y}cm`); tag.position.set(0, y / 10 + .9, .4); tag.visible = unlocked; g.add(tag);
        return { board: b, lip, grip, tag, setText: t => tag.userData.set(t) };
      });

    });
    for (const p of placed) {
      const m = this.makeMesh(p.item);
      m.position.set(this.rackX(p.r) - W / 2 + (p.x + p.w / 2) / 10, (p.y + p.h / 2) / 10, -D + (p.z + p.d / 2) / 10);
      m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      m.traverse(o => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(x => x.clone()) : o.material.clone(); });
      m.userData.gid = p.g.id; m.userData.k = p.k; m.userData.r = p.r; R.add(m); this.items.push(m);
      if (moving && moving.gid === p.g.id && moving.k === p.k) { const bh = new THREE.BoxHelper(m, 0xff7a1a); bh.userData.r = p.r; R.add(bh); m.position.y += .25; }
      else if (p.g.id === pickId) { const bh = new THREE.BoxHelper(m, 0xffc400); bh.userData.r = p.r; R.add(bh); }
    }
    this.fade();
  }
}

function label(text, color = '#ff7a1a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
  const set = t => { x.clearRect(0, 0, 256, 64); x.fillStyle = color; x.beginPath(); x.roundRect(2, 6, 252, 52, 26); x.fill();
    x.fillStyle = '#fff'; x.font = 'bold 34px "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⇕ ' + t, 128, 33); tex.needsUpdate = true; };
  set(text);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(2.6, .65, 1); sp.renderOrder = 9; sp.userData.set = set; return sp;
}
