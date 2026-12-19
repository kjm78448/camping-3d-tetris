// 사실적인 차량·장비 모델 (외부 파일 없이 코드로 생성)
import * as THREE from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, metalness: 0, ...o });
function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const rbox = (w, h, d, r = .3, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01));

/* =========================== 차량 =========================== */
// 차체 옆면 실루엣 (u: 뒤에서 앞으로, v: 높이) -> 두께 방향으로 돌출
function sideShape(L, beltY, wheelZ, R, opts = {}) {
  const s = new THREE.Shape();
  const hoodU = L - 11;
  s.moveTo(.5, 2.2);
  s.lineTo(0, 3.2); s.lineTo(0, beltY - .6); s.quadraticCurveTo(0, beltY, .6, beltY);
  s.lineTo(hoodU, beltY);
  s.quadraticCurveTo(hoodU + 4, beltY - .2, L - 1.2, beltY - 1.6);
  s.quadraticCurveTo(L, beltY - 2, L, beltY - 3.2);
  s.lineTo(L, 3.4); s.quadraticCurveTo(L, 2.2, L - 1, 2.2);
  if (opts.arches) {
    const [rear, front] = wheelZ;
    s.lineTo(front + R, 2.2); s.absarc(front, 3.3, R, 0, Math.PI, false);
    s.lineTo(rear + R, 2.2); s.absarc(rear, 3.3, R, 0, Math.PI, false);
  }
  s.lineTo(.5, 2.2);
  return s;
}
function centerShape(L, beltY, fromU) {
  const s = new THREE.Shape(), hoodU = L - 11;
  s.moveTo(fromU, 2.2); s.lineTo(fromU, beltY); s.lineTo(hoodU, beltY);
  s.quadraticCurveTo(hoodU + 4, beltY - .2, L - 1.2, beltY - 1.6);
  s.quadraticCurveTo(L, beltY - 2, L, beltY - 3.2);
  s.lineTo(L, 3.4); s.quadraticCurveTo(L, 2.2, L - 1, 2.2); s.lineTo(fromU, 2.2);
  return s;
}
// 실루엣(u,v) 돌출 -> 차량 좌표 (x: 폭, y: 높이, z: -u)
function extrude(shape, depth, bevel = .35) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 18 });
  g.rotateY(Math.PI / 2);
  return g;
}

function wheel(R, w, rimM, tireM, discM) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; pts.push(new THREE.Vector2(R * .72 + Math.cos(a) * R * .28, Math.sin(a) * w / 2)); }
  const tire = new THREE.LatheGeometry(pts, 32); tire.rotateZ(Math.PI / 2);
  add(g, tire, tireM);
  const face = new THREE.CylinderGeometry(R * .7, R * .7, w * .8, 28); face.rotateZ(Math.PI / 2);
  add(g, face, discM);
  for (let i = 0; i < 6; i++) {
    const piv = new THREE.Group(); piv.rotation.x = i * Math.PI / 3; g.add(piv);
    add(piv, new THREE.BoxGeometry(w * .86, R * .5, R * .16), rimM, 0, R * .4, 0);
  }
  const hub = new THREE.CylinderGeometry(R * .2, R * .2, w * .95, 16); hub.rotateZ(Math.PI / 2);
  add(g, hub, rimM);
  const lip = new THREE.TorusGeometry(R * .69, R * .05, 8, 32); lip.rotateY(Math.PI / 2);
  add(g, lip, rimM);
  return g;
}

export function buildCar(car, dims, FLOOR) {
  const [W, D, H] = dims;
  const g = new THREE.Group();
  const cw = Math.max(car.width, W + 5), L = car.length;
  const roofY = Math.max(car.height - .9, FLOOR + H + .6), beltY = FLOOR + H * .42 + 1;
  const t = (cw - W) / 2;
  const paint = new THREE.MeshPhysicalMaterial({ color: car.color, roughness: .32, metalness: .55, clearcoat: 1, clearcoatRoughness: .08 });
  const black = std(0x15171a, { roughness: .55 });
  const trim = std(0x26282c, { roughness: .7 });
  const chrome = std(0xd5d9de, { metalness: 1, roughness: .18 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1a2430, roughness: .04, metalness: .3, transparent: true, opacity: .58, depthWrite: false, side: THREE.DoubleSide });
  const tail = std(0xb3121b, { emissive: 0x6e0008, roughness: .25 });
  const head = std(0xffffff, { emissive: 0xd8e8ff, emissiveIntensity: .7, roughness: .1 });
  const carpet = std(0x2b2b2d, { roughness: 1 });
  const seatM = std(0x3a3532, { roughness: .95 });
  const rearU = 8.6, frontU = L - 9.6, R = 3.4;

  // 옆판 2장 (휠아치 포함)
  const side = sideShape(L, beltY, [rearU, frontU], R + .6, { arches: true });
  for (const s of [-1, 1]) {
    const m = add(g, extrude(side, t - .7), paint);
    m.position.x = s < 0 ? -cw / 2 + .35 : W / 2 + .35;
  }
  // 가운데 (트렁크 앞쪽 실내 + 보닛)
  const cu = D + 2;
  const mid = add(g, extrude(centerShape(L, beltY, cu), W + .2, 0), paint);
  mid.position.x = -W / 2 - .1;
  // 트렁크 바닥
  add(g, new THREE.BoxGeometry(W + .2, FLOOR - 2.2, cu), paint, 0, (FLOOR + 2.2) / 2, -cu / 2);
  add(g, new THREE.BoxGeometry(W, .15, cu), carpet, 0, FLOOR - .07, -cu / 2);
  // 실내 트렁크 벽 (트림)
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.2, beltY - FLOOR, cu), trim, s * (W / 2 + .1), (beltY + FLOOR) / 2, -cu / 2);

  // 범퍼·하부
  add(g, rbox(cw + .3, 2.4, 1.6, .5), trim, 0, 3.4, -.1);
  add(g, rbox(cw * .5, .6, .4, .2), chrome, 0, 2.6, .55);
  add(g, rbox(cw + .3, 2.6, 1.6, .5), trim, 0, 3.5, -L + .3);
  add(g, rbox(cw - 1, 1.4, L - 2, .4), black, 0, 1.7, -L / 2);
  // 번호판
  const plateTex = canvasTex(256, 60, c => { c.fillStyle = '#f7f7f2'; c.fillRect(0, 0, 256, 60); c.strokeStyle = '#1b2a4a'; c.lineWidth = 6; c.strokeRect(3, 3, 250, 54); c.fillStyle = '#1b2a4a'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('캠핑 1234', 128, 32); });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.15), new THREE.MeshBasicMaterial({ map: plateTex }));
  plate.position.set(0, 3.7, .72); g.add(plate);
  // 테일램프 (옆판 끝, ㄱ자)
  for (const s of [-1, 1]) {
    add(g, rbox(t * .75, 2.2, .4, .15), tail, s * (cw / 2 - t * .45), beltY - 1.4, .3);
    add(g, rbox(.4, 2.2, 1.6, .15), tail, s * (cw / 2 - .05), beltY - 1.4, -.5);
  }
  // 헤드램프, 그릴
  for (const s of [-1, 1]) add(g, rbox(cw * .22, .8, .4, .2), head, s * cw * .34, beltY - 2.6, -L - .05);
  add(g, rbox(cw * .5, 2.4, .4, .3), black, 0, beltY - 3.8, -L - .1);
  for (let i = 0; i < 4; i++) add(g, new THREE.BoxGeometry(cw * .46, .12, .1), chrome, 0, beltY - 4.8 + i * .6, -L - .32);

  // 유리 하우스
  const wsU = L - 11, topU = L - 17.5, rearTop = 1.2;
  const gh = new THREE.Shape();
  gh.moveTo(.5, beltY); gh.lineTo(wsU, beltY); gh.lineTo(topU, roofY - .1); gh.lineTo(rearTop, roofY - .1); gh.lineTo(.5, beltY);
  for (const s of [-1, 1]) {
    const m = add(g, extrude(gh, .2, 0), glass); m.castShadow = false;
    m.position.x = s * (cw / 2 - .6) - .1;
  }
  // 앞유리
  const wsLen = Math.hypot(wsU - topU, roofY - beltY);
  const ws = add(g, new THREE.PlaneGeometry(cw - 1.2, wsLen), glass, 0, (beltY + roofY) / 2, -(wsU + topU) / 2);
  ws.rotation.x = Math.atan2(wsU - topU, roofY - beltY); ws.castShadow = false;
  // 필러 (A, B, C, D)
  const pillar = (u0, u1) => {
    for (const s of [-1, 1]) {
      const len = Math.hypot(u1 - u0, roofY - beltY);
      const p = add(g, rbox(.5, len, .7, .2), black, s * (cw / 2 - .55), (beltY + roofY) / 2, -(u0 + u1) / 2);
      p.rotation.x = Math.atan2(u0 - u1, roofY - beltY);
    }
  };
  pillar(wsU, topU); pillar(L * .52, L * .5); pillar(cu + .3, cu + .3); pillar(.6, rearTop);
  // 지붕: 트렁크 위쪽은 반투명 (짐이 보이도록)
  const roofMat = paint.clone(); roofMat.transparent = true; roofMat.opacity = .16; roofMat.depthWrite = false;
  const fL = topU - cu;
  add(g, rbox(cw - .6, .7, fL + .4, .3), paint, 0, roofY + .25, -(cu + topU) / 2);
  add(g, rbox(cw - .6, .7, cu - .9, .3), roofMat, 0, roofY + .25, -(cu + 1.2) / 2).castShadow = false;
  for (const s of [-1, 1]) {
    add(g, rbox(.35, .45, topU - 3, .15), chrome, s * (cw / 2 - 1.4), roofY + .95, -(topU + 2) / 2);
    for (const u of [2.5, topU - 1.5]) add(g, new THREE.BoxGeometry(.35, .5, .5), black, s * (cw / 2 - 1.4), roofY + .65, -u);
  }
  // 사이드미러
  for (const s of [-1, 1]) add(g, rbox(1.3, .9, .6, .25), paint, s * (cw / 2 + .55), beltY + .8, -wsU + .5);
  // 시트 (2열/1열)
  const seat = (x, u, w) => {
    add(g, rbox(w, H * .7, 1.3, .4), seatM, x, FLOOR + H * .35 + .3, -u);
    add(g, rbox(w * .45, 1.6, .9, .35), seatM, x, FLOOR + H * .7 + 1.2, -u);
  };
  for (const x of [-W / 4, W / 4]) seat(x, cu + .3, W / 2 - .3);
  const frontU2 = Math.min(L - 15, cu + 13);
  for (const s of [-1, 1]) seat(s * cw * .23, frontU2, cw * .32);
  add(g, rbox(cw - 1.6, 2.4, 3, .5), black, 0, beltY - .3, -(wsU - 1.5));

  // 바퀴
  const rimM = std(0xc5c9ce, { metalness: .9, roughness: .25 }), tireM = std(0x17181a, { roughness: .95 }), discM = std(0x3a3d42, { metalness: .6, roughness: .5 });
  const wheels = [];
  for (const u of [rearU, frontU]) for (const s of [-1, 1]) {
    const w = wheel(R, 2.3, rimM, tireM, discM);
    w.position.set(s * (cw / 2 - 1.35), R, -u); g.add(w); wheels.push(w);
  }

  // 테일게이트 (지붕 뒤 경첩)
  const tg = new THREE.Group(); tg.position.set(0, roofY, .3); g.add(tg);
  const gateH = roofY - (FLOOR - .4), glassH = roofY - beltY - .3;
  const gateMats = [paint.clone(), glass.clone()];
  const lowH = gateH - glassH;
  add(tg, rbox(cw - .8, lowH, .6, .3), gateMats[0], 0, -gateH + lowH / 2, .1).castShadow = false;
  add(tg, rbox(cw - .8, glassH, .4, .2), gateMats[1], 0, -glassH / 2, 0).castShadow = false;
  const gateLight = add(tg, rbox(cw * .72, .45, .3, .12), tail, 0, -gateH + lowH - .7, .45); gateLight.visible = false;
  const spoiler = add(tg, rbox(cw * .6, .35, .2, .1), black, 0, -.2, .2); spoiler.visible = false; gateLight.userData.also = spoiler;
  tg.rotation.x = -1.72;

  // 바닥 그림자 (부드러운 원형)
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(cw * 1.5, L * 1.25), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, .05, -L / 2); g.add(sh);

  return { group: g, tailgate: tg, wheels, roofMat, gateMats, gateLight, roofY, cw };
}

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let _blob;
function blobTex() {
  return _blob || (_blob = canvasTex(128, 128, c => {
    const gr = c.createRadialGradient(64, 64, 10, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  }));
}

// 잔디·흙길 텍스처
export function groundTex(base, dots, n, rep) {
  const t = canvasTex(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256);
    let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { c.fillStyle = dots[i % dots.length]; c.globalAlpha = .25 + r() * .5; const z = 1 + r() * 3; c.fillRect(r() * 256, r() * 256, z, z * (1 + r() * 2)); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}

/* =========================== 장비 =========================== */
function shade(hex, k) { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return c; }

function labelPlane(item, w, d) {
  const tex = canvasTex(256, 128, c => {
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.roundRect(4, 4, 248, 120, 18); c.fill();
    c.fillStyle = '#1d2a22'; c.textAlign = 'center'; c.font = 'bold 40px sans-serif'; c.fillText(item.short, 128, 58, 236);
    c.font = '28px sans-serif'; c.fillStyle = '#555'; c.fillText(item.brand, 128, 98, 236);
  });
  const lw = Math.min(w * .8, d * 1.6, 4.5), lh = lw / 2;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  p.rotation.x = -Math.PI / 2;
  if (w < d) p.rotation.z = Math.PI / 2;
  return p;
}

// 원통형 수납가방 (텐트, 타프, 체어, 침낭, 매트…)
function bag(g, bx, by, bz, color, item) {
  const axis = bx >= bz ? 'x' : 'z', len = Math.max(bx, bz), w2 = Math.min(bx, bz);
  const prof = [new THREE.Vector2(0, -len / 2 + .02)];
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * i / 8; prof.push(new THREE.Vector2(Math.sin(a) * .98, -len / 2 + .5 - Math.cos(a) * .48)); }
  for (let i = 8; i >= 0; i--) { const a = Math.PI / 2 * i / 8; prof.push(new THREE.Vector2(Math.sin(a) * .98, len / 2 - .5 + Math.cos(a) * .48)); }
  const geo = new THREE.LatheGeometry(prof, 28);
  const fab = std(color, { roughness: .92 });
  const m = add(g, geo, fab);
  // lathe의 y축(길이)을 가방 긴 방향으로 돌리고 단면을 폭·높이에 맞춤
  if (axis === 'x') { m.rotation.set(0, 0, Math.PI / 2); m.scale.set(by / 2 * .97, 1, w2 / 2 * .97); }
  else { m.rotation.set(Math.PI / 2, 0, 0); m.scale.set(w2 / 2 * .97, 1, by / 2 * .97); }
  // 끈 2줄
  const strapM = std(0x1d1f22, { roughness: .8 });
  for (const f of [-.28, .28]) {
    const tr = new THREE.TorusGeometry(1, .05, 6, 28);
    const s = add(g, tr, strapM);
    if (axis === 'x') { s.rotation.y = Math.PI / 2; s.position.x = f * len; s.scale.set(w2 / 2, by / 2, 1); }
    else { s.position.z = f * len; s.scale.set(w2 / 2, by / 2, 1); }
  }
  // 손잡이
  const h = add(g, new THREE.TorusGeometry(Math.min(len * .12, 1.2), .09, 6, 16, Math.PI), strapM, 0, by / 2 - .05, 0);
  if (axis === 'z') h.rotation.y = Math.PI / 2;
  const lp = labelPlane(item, axis === 'x' ? len * .5 : w2 * .7, axis === 'x' ? w2 * .7 : len * .5);
  lp.position.y = by / 2 * .97 + .02; g.add(lp);
}

// 하드케이스 (쿨러, 수납박스, 파워뱅크 등)
function hardCase(g, bx, by, bz, color, item, o = {}) {
  const body = std(color, { roughness: o.rough ?? .55, metalness: o.metal ?? 0 });
  add(g, rbox(bx * .98, by * .78, bz * .98, Math.min(bx, by, bz) * .12), body, 0, -by * .1, 0);
  const lid = std(o.lid ?? shade(color, .18), { roughness: .5 });
  add(g, rbox(bx, by * .22, bz, Math.min(bx, by, bz) * .1), lid, 0, by * .39, 0);
  const dark = std(0x1d1f22, { roughness: .6 });
  // 손잡이·걸쇠
  for (const s of [-1, 1]) {
    if (bx >= bz) add(g, rbox(.35, by * .12, bz * .35, .1), dark, s * (bx / 2 + .05), by * .1, 0);
    else add(g, rbox(bx * .35, by * .12, .35, .1), dark, 0, by * .1, s * (bz / 2 + .05));
  }
  if (o.latch) for (const s of [-1, 1]) add(g, rbox(.8, .9, .25, .1), dark, s * bx * .28, by * .25, bz / 2 + .02);
  if (o.screen) add(g, new THREE.PlaneGeometry(bx * .3, by * .25), std(0x0b0d10, { emissive: 0x3bd16f, emissiveIntensity: .25 }), 0, 0, bz / 2 + .01);
  const lp = labelPlane(item, bx, bz); lp.position.y = by / 2 + .02; g.add(lp);
}

function cylinderThing(g, bx, by, bz, color, item, o = {}) {
  const r = Math.min(bx, bz) / 2 * .96;
  const m = std(color, { metalness: o.metal ?? 0, roughness: o.rough ?? .6 });
  add(g, new THREE.CylinderGeometry(r, r * (o.taper ?? 1), by * .9, 28), m, 0, -by * .05, 0);
  add(g, new THREE.CylinderGeometry(r * 1.01, r * 1.01, by * .1, 28), std(o.top ?? 0x222428, { metalness: .5, roughness: .4 }), 0, by * .45, 0);
  if (o.rings) for (let i = 1; i <= 2; i++) add(g, new THREE.TorusGeometry(r * .3 * i, .07, 6, 24), std(0x111111), 0, by / 2 + .02, 0).rotation.x = Math.PI / 2;
  const lp = labelPlane(item, r * 1.4, r * 1.4); lp.position.y = by / 2 + .04; g.add(lp);
}

function lantern(g, bx, by, bz, color, item) {
  const r = Math.min(bx, bz) / 2 * .9;
  const metal = std(color, { metalness: .9, roughness: .25 });
  add(g, new THREE.CylinderGeometry(r, r * 1.05, by * .25, 20), metal, 0, -by * .375, 0);
  add(g, new THREE.CylinderGeometry(r * .7, r * .7, by * .4, 20), std(0xfff2c0, { emissive: 0xffc04d, emissiveIntensity: .8, transparent: true, opacity: .85 }), 0, -by * .05, 0);
  add(g, new THREE.ConeGeometry(r * .95, by * .2, 20), metal, 0, by * .25, 0);
  add(g, new THREE.TorusGeometry(r * .6, .08, 6, 20, Math.PI), metal, 0, by * .36, 0);
}

function flatChair(g, bx, by, bz, color, item) {
  const tube = std(0x2c2f33, { metalness: .7, roughness: .35 });
  const fab = std(color, { roughness: .9 });
  const long = bx >= bz;
  const [lx, lz] = long ? [bx, bz] : [bz, bx];
  const frame = new THREE.Group(); g.add(frame);
  for (const s of [-1, 1]) add(frame, new THREE.CylinderGeometry(.22, .22, lx * .96, 8), tube, 0, 0, s * lz * .44).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add(frame, new THREE.CylinderGeometry(.22, .22, lz * .9, 8), tube, s * lx * .47, 0, 0).rotation.x = Math.PI / 2;
  add(frame, new THREE.BoxGeometry(lx * .9, by * .45, lz * .82), fab, 0, -by * .1, 0);
  add(frame, new THREE.BoxGeometry(lx * .35, by * .5, lz * .82), std(shade(color, -.1)), -lx * .2, by * .15, 0);
  if (!long) frame.rotation.y = Math.PI / 2;
  const lp = labelPlane(item, bx, bz); lp.position.y = by / 2 + .02; g.add(lp);
}

function slab(g, bx, by, bz, color, item, wood) {
  const top = wood ? std(0xc79a63, { roughness: .7 }) : std(0x8d949b, { metalness: .85, roughness: .35 });
  add(g, rbox(bx * .98, by * .7, bz * .98, Math.min(by * .3, .5)), top, 0, by * .1, 0);
  const edge = std(0x2c2f33, { metalness: .7, roughness: .4 });
  add(g, new THREE.BoxGeometry(bx, by * .3, bz * .06), edge, 0, -by * .3, bz * .46);
  add(g, new THREE.BoxGeometry(bx, by * .3, bz * .06), edge, 0, -by * .3, -bz * .46);
  if (wood) for (let i = 1; i < 6; i++) add(g, new THREE.BoxGeometry(bx * .95, .02, .05), std(0x8a6239), 0, by * .46, -bz / 2 + bz * i / 6);
  const lp = labelPlane(item, bx, bz); lp.position.y = by / 2 + .03; g.add(lp);
}

function logs(g, bx, by, bz, item) {
  const bark = std(0x5a3c22, { roughness: 1 }), cut = std(0xd3a46a, { roughness: .9 });
  const long = bx >= bz, len = Math.max(bx, bz) * .95, w = Math.min(bx, bz);
  const r = Math.min(w, by) / 4.2;
  const rows = Math.max(1, Math.floor(by / (2 * r))), cols = Math.max(1, Math.floor(w / (2 * r)));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const geo = new THREE.CylinderGeometry(r * (.85 + ((i + j) % 3) * .05), r, len * (.9 + ((i * 3 + j) % 4) * .025), 7);
    const m = new THREE.Mesh(geo, [bark, cut, cut]); m.castShadow = true;
    const off = -w / 2 + r + j * 2 * r + (i % 2) * r * .5;
    const y = -by / 2 + r + i * 2 * r * .95;
    if (long) { m.rotation.z = Math.PI / 2; m.position.set(0, y, off); } else { m.rotation.x = Math.PI / 2; m.position.set(off, y, 0); }
    g.add(m);
  }
  const lp = labelPlane(item, bx, bz); lp.position.y = by / 2 + .02; g.add(lp);
}

function wagon(g, bx, by, bz, color, item) {
  const long = bx >= bz;
  const fab = std(color, { roughness: .85 }), tube = std(0x1d1f22, { metalness: .6, roughness: .4 });
  add(g, rbox(bx * .96, by * .7, bz * .96, .3), fab, 0, by * .1, 0);
  const wr = by * .32;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const w = new THREE.CylinderGeometry(wr, wr, .6, 16); w.rotateZ(Math.PI / 2);
    const m = add(g, w, tube);
    if (long) m.position.set(-bx * .38 + (a > 0 ? 1.2 : 0), -by / 2 + wr, b * bz * .3);
    else { m.position.set(b * bx * .3, -by / 2 + wr, -bz * .38 + (a > 0 ? 1.2 : 0)); m.rotation.y = Math.PI / 2; }
  }
  const lp = labelPlane(item, bx, bz); lp.position.y = by / 2 + .03; g.add(lp);
}

function jug(g, bx, by, bz, color, item) {
  add(g, rbox(bx * .95, by * .85, bz * .95, Math.min(bx, bz) * .18), std(color, { roughness: .45 }), 0, -by * .07, 0);
  add(g, new THREE.CylinderGeometry(.6, .7, by * .15, 12), std(0x222222), bx * .2, by * .42, 0);
  add(g, new THREE.TorusGeometry(Math.min(bx, bz) * .25, .15, 6, 16, Math.PI), std(0x222222), -bx * .1, by * .36, 0);
  add(g, new THREE.BoxGeometry(.5, .4, .7), std(0x333333), 0, -by * .3, bz / 2);
}

// 장비 3D 모델: 그룹 크기 = item.base (칸)
export function buildGear(item) {
  const [bx, by, bz] = item.base;
  const g = new THREE.Group();
  const flat = Math.min(...item.d) / Math.max(...item.d) < .2;
  const c = item.color, gl = item.glyph, p = item.product;
  if (gl === 'cooler') hardCase(g, bx, by, bz, c, item, { lid: 0xf2f2f2, latch: true });
  else if (gl === 'power') hardCase(g, bx, by, bz, 0x3a3d42, item, { lid: 0x55595f, screen: true });
  else if (gl === 'box') hardCase(g, bx, by, bz, c, item, { latch: /컨테이너/.test(p) });
  else if (gl === 'pot') {
    if (/필드쿠커/.test(p)) cylinderThing(g, bx, by, bz, 0xb9bec4, item, { metal: .9, rough: .3 });
    else hardCase(g, bx, by, bz, /구이바다/.test(p) ? 0x7a2b20 : c, item, { latch: true });
  }
  else if (gl === 'heat') {
    if (/팬/.test(p)) cylinderThing(g, bx, by, bz, 0x2d2f33, item, { rings: true });
    else cylinderThing(g, bx, by, bz, 0x2a3a2f, item, { rings: true, top: 0x9aa0a6 });
  }
  else if (gl === 'fire') {
    if (/본파이어/.test(p)) cylinderThing(g, bx, by, bz, 0xa8adb3, item, { metal: 1, rough: .25, taper: .92 });
    else slab(g, bx, by, bz, c, item, false);
  }
  else if (gl === 'table' && flat) slab(g, bx, by, bz, c, item, /원액션/.test(p) === false);
  else if (gl === 'chair' && (flat || /레이|로우/.test(p))) flatChair(g, bx, by, bz, c, item);
  else if (gl === 'lantern') lantern(g, bx, by, bz, c, item);
  else if (gl === 'wood') logs(g, bx, by, bz, item);
  else if (gl === 'cart') wagon(g, bx, by, bz, 0x3b5d74, item);
  else if (gl === 'jug') jug(g, bx, by, bz, c, item);
  else bag(g, bx, by, bz, c, item);
  // 선택 테두리 (활성 시 표시)
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(bx - .04, by - .04, bz - .04)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 }));
  edge.visible = false; g.add(edge);
  const mats = new Set();
  g.traverse(o => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m)); if (o.isMesh) o.userData.root = g; });
  for (const m of mats) m.userData.e0 = [m.emissive.getHex(), m.emissiveIntensity];
  g.userData = { item, mats: [...mats], edge };
  // 픽킹용 투명 상자
  const hitBox = new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), new THREE.MeshBasicMaterial({ visible: false }));
  hitBox.userData.root = g; g.add(hitBox); g.userData.hit = hitBox;
  return g;
}
