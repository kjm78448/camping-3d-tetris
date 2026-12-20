// 모션그래픽 인트로 (캔버스 2D, 약 12초)
// 하늘에서 하강 → 구름이 모였다 터지며 우리 집 앞으로 전환 → 캠핑 짐이 트렁크에 테트리스처럼 쏙쏙
// → 트렁크 쾅 → 가족이 신나서 달려와 차에 타고 출발 → 운전석 아빠 클로즈업 엄지척 → 타이틀이 툭 떨어져 출렁
// 기법은 나는여기(hellohereiam.com) 인트로를 바탕으로 했어요.

const FONT = '"Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
const TITLE = '"Black Han Sans","Noto Sans KR",sans-serif';
const FIRE = '#FF7A1A', FOREST = '#1F3D2B', SAND = '#F3EAD7';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), lerp = (a, b, x) => a + (b - a) * x;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x;
const back = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const jig = (t, a, amp, w, k) => t < a ? 0 : amp * Math.exp(-(t - a) * k) * Math.sin((t - a) * w + Math.PI / 2);
const rng = s => { s = (s * 2654435761 % 2147483646) + 1; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f(); f(); return f; };

/* ---------- 구름 ---------- */
const PUFFS = [[-52, 8, 30], [-22, -14, 38], [20, -22, 36], [52, 2, 30], [2, 12, 34], [-36, 18, 22], [36, 18, 24]];
function cloud(ctx, x, y, s, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  for (const [oy, c] of [[7, 'rgba(190,212,232,.8)'], [0, '#fff']]) { ctx.fillStyle = c; ctx.beginPath(); for (const [px, py, pr] of PUFFS) { ctx.moveTo(px + pr, py + oy); ctx.arc(px, py + oy, pr, 0, 7); } ctx.fill(); }
  ctx.restore();
}
function wcloud(ctx, x, y, s, a, t, ph) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  for (const [oy, c] of [[10, 'rgba(170,196,226,.4)'], [0, '#fff']]) {
    ctx.fillStyle = c; ctx.beginPath();
    PUFFS.forEach(([px, py, pr], i) => { const r = pr * (1 + .09 * Math.sin(t * 2.6 + ph + i * 1.7)), qx = px + 2.5 * Math.sin(t * 1.9 + ph + i); ctx.moveTo(qx + r, py + oy); ctx.arc(qx, py + oy, r, 0, 7); });
    ctx.fill();
  }
  ctx.restore();
}
function bank(W, H) {
  const r = rng(71), p = [], cx = W / 2, cy = H / 2, k = W / 360;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
    const x = (i - .15 + (j % 2) * .45) * W / 2.6 + (r() - .5) * 30, y = j * H / 6 - 20 + (r() - .5) * 40;
    p.push({ x, y, s: k * (1.1 + r() * .45), ph: r() * 6, d: r() * .55, a: Math.atan2(y - cy, x - cx) + (r() - .5) * .6 });
  }
  return p.sort((a, b) => a.s - b.s);
}
const FLY = Array.from({ length: 34 }, (_, i) => { const r = rng(200 + i), a = r() * 6.28, d = 50 + r() * 230, u = i / 34; return { ox: Math.cos(a) * d, oy: Math.sin(a) * d * 1.5, z0: .4 + 5 * Math.sqrt(u), s: .8 + r() * .6 + u * .9 }; });

/* ---------- 하늘에서 본 숲·캠핑장 지도 ---------- */
let MAP = null;
function makeMap() {
  const S = 1600, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rng(5);
  g.fillStyle = '#8DB45E'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < .5 ? '#9CC069' : '#7FA752'; g.beginPath(); g.arc(r() * S, r() * S, 30 + r() * 70, 0, 7); g.fill(); }
  g.fillStyle = '#7FC1E8'; g.beginPath(); g.ellipse(1180, 420, 210, 130, .4, 0, 7); g.fill();
  g.strokeStyle = '#E3D3AE'; g.lineCap = 'round'; g.lineWidth = 46;
  g.beginPath(); g.moveTo(-50, 1250); g.bezierCurveTo(400, 1100, 520, 860, 800, 800); g.bezierCurveTo(1100, 740, 1200, 1000, 1650, 900); g.stroke();
  g.fillStyle = '#E8DCC0'; g.beginPath(); g.ellipse(800, 800, 170, 120, 0, 0, 7); g.fill();
  const tents = [[740, 760, FIRE], [820, 790, '#F2C14E'], [770, 850, '#4F8AC9'], [870, 840, '#E85D5D']];
  for (const [x, y, col] of tents) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 22, y + 14); g.lineTo(x - 22, y + 14); g.closePath(); g.fill(); }
  for (let i = 0; i < 900; i++) {
    const x = r() * S, y = r() * S;
    if (Math.hypot(x - 800, y - 800) < 230 || Math.hypot((x - 1180) / 1.5, y - 420) < 160) continue;
    const rr = 14 + r() * 20;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(x + 6, y + 6, rr, 0, 7); g.fill();
    g.fillStyle = ['#2F6B3A', '#3C7D45', '#285C33', '#4A8C4E'][i % 4]; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
  }
  return c;
}

/* ---------- 장면 그리기 도우미 ---------- */
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// 사람 (발바닥 기준 x,y, 키 약 90*s)
// o: {kind:'dad'|'mom'|'boy'|'girl', top, bottom, pose:'stand'|'run'|'cheer'|'wave', t, ph, alpha}
const SKIN = '#F5CFA8', SKIN_D = '#E2A97E', HAIR = '#2E211A';
function limb(ctx, x0, y0, ang, len, w, col, bend = 0) {
  const x1 = x0 + Math.sin(ang) * len * .5, y1 = y0 + Math.cos(ang) * len * .5;
  const x2 = x1 + Math.sin(ang + bend) * len * .5, y2 = y1 + Math.cos(ang + bend) * len * .5;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  return [x2, y2];
}
function person(ctx, x, y, s, o) {
  const t = o.t, k = o.kind, P = o.pose, ph = o.ph || 0;
  const cyc = t * 13 + ph, run = P === 'run';
  const hop = P === 'cheer' ? Math.abs(Math.sin(t * 7 + ph)) * 12 : run ? Math.abs(Math.sin(cyc)) * 4 : 0;
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 17 - hop * .4, 4, 0, 0, 7); ctx.fill();
  ctx.translate(0, -hop);
  const hip = -38, sh = -66;
  // 다리 + 신발
  const la = run ? Math.sin(cyc) * .7 : P === 'cheer' ? .12 : .06;
  for (const [sd, a] of [[-1, la], [1, -la]]) {
    const [fx, fy] = limb(ctx, sd * 5, hip, a, 38, 9, o.bottom, run ? -Math.abs(a) * .8 : 0);
    ctx.fillStyle = '#2B2B2B'; ctx.beginPath(); ctx.ellipse(fx - 3, fy + 1, 7, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(fx - 8, fy + 1, 10, 2);
  }
  // 뒤쪽 팔
  const armBack = run ? -Math.sin(cyc) * .9 : P === 'cheer' ? 2.7 + Math.sin(t * 9 + ph) * .3 : P === 'wave' ? .2 : .15;
  const [hbx, hby] = limb(ctx, -9, sh + 4, -armBack, 30, 8, o.top, run ? .5 : 0);
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(hbx, hby, 4.5, 0, 7); ctx.fill();
  // 몸통 (재킷)
  ctx.fillStyle = o.top; ctx.beginPath(); ctx.roundRect(-13, sh - 2, 26, hip - sh + 8, [10, 10, 6, 6]); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-13, hip - 2, 26, 6);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, sh + 4); ctx.lineTo(0, hip + 4); ctx.stroke();
  if (o.pack) { ctx.fillStyle = o.pack; ctx.beginPath(); ctx.roundRect(-20, sh + 2, 9, 24, 4); ctx.fill(); }
  ctx.fillStyle = SKIN; ctx.fillRect(-3.5, sh - 8, 7, 8);
  // 앞쪽 팔
  const armF = run ? Math.sin(cyc) * .9 : P === 'cheer' ? 2.7 - Math.sin(t * 9 + ph) * .3 : P === 'wave' ? 2.4 + Math.sin(t * 12) * .35 : .15;
  if (o.thumb == null) {
    const [hx, hy] = limb(ctx, 9, sh + 4, armF, 30, 8, o.top, run ? -.5 : 0);
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, 7); ctx.fill();
  }
  // 머리
  const hyc = sh - 20;
  if (k === 'mom') { ctx.fillStyle = HAIR; ctx.beginPath(); ctx.ellipse(10, hyc + 4, 7, 13, -.35 + Math.sin(cyc) * .15, 0, 7); ctx.fill(); }
  if (k === 'girl') { ctx.fillStyle = HAIR; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 14, hyc + 4, 5, 8, sd * .4 + Math.sin(cyc) * .2, 0, 7); ctx.fill(); } }
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(0, hyc, 14, 15, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-13.5, hyc + 2, 3.5, 0, 7); ctx.arc(13.5, hyc + 2, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = HAIR; ctx.beginPath();
  if (k === 'boy') { ctx.moveTo(-14, hyc - 2); for (let i = 0; i <= 6; i++) ctx.lineTo(-14 + i * 4.7, hyc - 16 - (i % 2) * 4); ctx.lineTo(14, hyc - 2); ctx.quadraticCurveTo(0, hyc - 9, -14, hyc - 2); }
  else { ctx.ellipse(0, hyc - 5, 15, 11, 0, Math.PI, 0); ctx.quadraticCurveTo(4, hyc - 6, -15, hyc - 1); }
  ctx.fill();
  if (k === 'mom' || k === 'girl') { ctx.fillStyle = k === 'mom' ? '#F2C14E' : '#FF7AA8'; ctx.beginPath(); ctx.arc(9, hyc - 13, 3.2, 0, 7); ctx.fill(); }
  if (k === 'dad') { ctx.fillStyle = o.cap; ctx.beginPath(); ctx.ellipse(0, hyc - 6, 15.5, 11, 0, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.roundRect(-22, hyc - 8, 18, 4.5, 2); ctx.fill();
  }
  // 얼굴
  const happy = P !== 'stand';
  ctx.fillStyle = '#2B2B2B';
  if (happy) { ctx.strokeStyle = '#2B2B2B'; ctx.lineWidth = 2; for (const ex of [-5, 5]) { ctx.beginPath(); ctx.arc(ex, hyc, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
  else { for (const ex of [-5, 5]) { ctx.beginPath(); ctx.ellipse(ex, hyc, 1.8, 2.4, 0, 0, 7); ctx.fill(); } ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4.4, hyc - .8, .7, 0, 7); ctx.arc(5.6, hyc - .8, .7, 0, 7); ctx.fill(); }
  ctx.strokeStyle = HAIR; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-8, hyc - 6); ctx.lineTo(-3, hyc - 7); ctx.moveTo(3, hyc - 7); ctx.lineTo(8, hyc - 6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,120,.35)'; ctx.beginPath(); ctx.ellipse(-9, hyc + 5, 3.5, 2, 0, 0, 7); ctx.ellipse(9, hyc + 5, 3.5, 2, 0, 0, 7); ctx.fill();
  if (happy) {
    // 활짝 웃는 입: 위는 살짝 휜 선, 아래는 둥근 U자. 윗니와 혀를 입 안에만 그려요.
    const my = hyc + 6.5;
    const mouth = () => { ctx.beginPath(); ctx.moveTo(-5.5, my); ctx.quadraticCurveTo(0, my + 1, 5.5, my); ctx.bezierCurveTo(5, my + 7, -5, my + 7, -5.5, my); ctx.closePath(); };
    ctx.fillStyle = '#7A2A22'; mouth(); ctx.fill();
    ctx.save(); mouth(); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(-6, my - 1, 12, 2.4);
    ctx.fillStyle = '#E0707A'; ctx.beginPath(); ctx.ellipse(0, my + 5.2, 3.6, 2.2, 0, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#6A241D'; ctx.lineWidth = .9; mouth(); ctx.stroke();
  } else { ctx.strokeStyle = '#9E3B2B'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, hyc + 4, 4, .2 * Math.PI, .8 * Math.PI); ctx.stroke(); }
  // 엄지척: 어깨-팔꿈치-손이 이어진 팔 (o.thumb: 0 내림 → 1 올림)
  if (o.thumb != null) {
    const k2 = Math.max(0, Math.min(1, o.thumb));
    const ex = 25, ey = sh + 16, hx = 30 + k2 * 2, hy = sh + 8 - k2 * 36;
    ctx.strokeStyle = o.top; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(10, sh + 4); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy + 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(hx - 4.5, hy + 3, 9, 2); // 소매 끝
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.roundRect(hx - 6.5, hy - 6, 13, 11, 4); ctx.fill(); // 주먹
    ctx.beginPath(); ctx.roundRect(hx - 6.5, hy - 15, 5.2, 12, 2.6); ctx.fill(); // 엄지
    ctx.strokeStyle = SKIN_D; ctx.lineWidth = .9;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hx - 1, hy - 2.6 + i * 3); ctx.lineTo(hx + 6, hy - 2.6 + i * 3); ctx.stroke(); }
    ctx.fillStyle = '#F9E1CB'; ctx.beginPath(); ctx.roundRect(hx - 5.6, hy - 14, 3.4, 3.4, 1.6); ctx.fill(); // 손톱
  }
  ctx.restore();
}

function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }


// 웃는 해 (햇살이 천천히 돌고, 살짝 통통 튀어요)
function sun(ctx, x, y, r, t) {
  const br = 1 + Math.sin(t * 4) * .05;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * r * .1); ctx.rotate(Math.sin(t * 2.4) * .14); ctx.scale(br, 2 - br);
  ctx.save(); ctx.rotate(t * .6); ctx.fillStyle = '#FFC93C';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(-r * .16, -r * 1.12); ctx.lineTo(0, -r * (1.42 + (i % 2) * .14 + Math.sin(t * 6 + i) * .12)); ctx.lineTo(r * .16, -r * 1.12); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#FFD36A'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-r * .35, -r * .4, r * .25, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7A4A12'; ctx.lineWidth = r * .09; ctx.lineCap = 'round';
  const wink = (t % 2.6) > 2.3; // 가끔 한쪽 눈 찡긋
  for (const ex of [-.36, .36]) {
    ctx.beginPath();
    if (wink && ex > 0) { ctx.moveTo(ex * r - r * .14, -r * .1); ctx.lineTo(ex * r + r * .14, -r * .1); }
    else ctx.arc(ex * r, -r * .08, r * .14, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,120,90,.45)'; for (const cx of [-.58, .58]) { ctx.beginPath(); ctx.ellipse(cx * r, r * .2, r * .16, r * .1, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#B5482E'; ctx.beginPath(); ctx.moveTo(-r * .38, r * .18); ctx.quadraticCurveTo(0, r * .26, r * .38, r * .18); ctx.quadraticCurveTo(0, r * .72, -r * .38, r * .18); ctx.fill();
  ctx.fillStyle = '#F07C7C'; ctx.beginPath(); ctx.ellipse(0, r * .44, r * .16, r * .08, 0, 0, 7); ctx.fill();
  ctx.restore();
}

// 우리 집 (진입로 쪽에서 본 2층 주택, 현관은 오른쪽)
function house(ctx, W, G, u) {
  // 이웃집 (왼쪽 뒤)
  ctx.fillStyle = '#E9DCC6'; ctx.fillRect(-20 * u, G - 120 * u, 120 * u, 120 * u);
  ctx.fillStyle = '#8C5A4B'; ctx.beginPath(); ctx.moveTo(-30 * u, G - 118 * u); ctx.lineTo(40 * u, G - 170 * u); ctx.lineTo(110 * u, G - 118 * u); ctx.fill();
  ctx.fillStyle = '#BFE3F5'; for (const wx of [10, 60]) { ctx.fillRect(wx * u, G - 95 * u, 24 * u, 22 * u); }
  // 큰 나무
  ctx.fillStyle = '#7A5230'; ctx.fillRect(112 * u, G - 70 * u, 8 * u, 70 * u);
  ctx.fillStyle = '#3C7D45'; for (const [dx, dy, r] of [[116, -96, 30], [96, -80, 22], [136, -78, 22]]) { ctx.beginPath(); ctx.arc(dx * u, G + dy * u, r * u, 0, 7); ctx.fill(); }
  // 우리 집 본채
  const hx = 140 * u, hw = W - 120 * u, top = G - 200 * u;
  ctx.fillStyle = '#F4EBDD'; ctx.fillRect(hx, top + 40 * u, hw, G - top - 40 * u);
  ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(hx, top + 40 * u, hw, 6 * u);
  // 지붕
  ctx.fillStyle = '#B4553A'; ctx.beginPath(); ctx.moveTo(hx - 14 * u, top + 44 * u); ctx.lineTo(hx + hw * .45, top - 10 * u); ctx.lineTo(hx + hw + 14 * u, top + 44 * u); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2 * u;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(hx - 14 * u + i * 12 * u, top + 44 * u - i * 13 * u); ctx.lineTo(hx + hw + 14 * u - i * 12 * u, top + 44 * u - i * 13 * u); ctx.stroke(); }
  ctx.fillStyle = '#8E8E8E'; ctx.fillRect(hx + hw * .2, top - 2 * u, 14 * u, 30 * u); // 굴뚝
  // 2층 창문
  for (const k of [.12, .42, .72]) {
    const wx = hx + hw * k, wy = top + 58 * u;
    ctx.fillStyle = '#fff'; ctx.fillRect(wx - 3 * u, wy - 3 * u, 46 * u, 36 * u);
    ctx.fillStyle = '#BFE3F5'; ctx.fillRect(wx, wy, 40 * u, 30 * u);
    ctx.fillStyle = '#fff'; ctx.fillRect(wx + 19 * u, wy, 2 * u, 30 * u); ctx.fillRect(wx, wy + 14 * u, 40 * u, 2 * u);
    ctx.fillStyle = '#E58F8F'; ctx.fillRect(wx - 4 * u, wy + 32 * u, 48 * u, 6 * u); // 화분
  }
  // 1층 큰 창
  ctx.fillStyle = '#fff'; ctx.fillRect(hx + hw * .1 - 3 * u, G - 82 * u, 96 * u, 50 * u);
  ctx.fillStyle = '#BFE3F5'; ctx.fillRect(hx + hw * .1, G - 79 * u, 90 * u, 44 * u);
  // 현관 (오른쪽): 지붕 차양, 문, 계단, 현관등, 우편함
  const dx = W - 54 * u, dw = 40 * u;
  ctx.fillStyle = '#8C5A4B'; ctx.beginPath(); ctx.moveTo(dx - 14 * u, G - 96 * u); ctx.lineTo(dx + dw / 2, G - 116 * u); ctx.lineTo(dx + dw + 14 * u, G - 96 * u); ctx.fill();
  ctx.fillStyle = '#2E5E4E'; rrect(ctx, dx, G - 92 * u, dw, 78 * u, [10 * u, 10 * u, 0, 0]); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(dx + 8 * u, G - 82 * u, dw - 16 * u, 20 * u);
  ctx.fillStyle = '#E8B64C'; ctx.beginPath(); ctx.arc(dx + dw - 8 * u, G - 50 * u, 2.5 * u, 0, 7); ctx.fill();
  ctx.fillStyle = '#D8D2C6'; ctx.fillRect(dx - 8 * u, G - 14 * u, dw + 16 * u, 7 * u); ctx.fillRect(dx - 14 * u, G - 7 * u, dw + 28 * u, 7 * u);
  ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(dx - 8 * u, G - 70 * u, 4 * u, 0, 7); ctx.fill();
  // 울타리·화단
  ctx.fillStyle = '#5E9A4E'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(hx + i * 16 * u, G - 6 * u, 10 * u, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 10; i++) ctx.fillRect(4 * u + i * 12 * u, G - 26 * u, 5 * u, 26 * u);
  ctx.fillRect(0, G - 20 * u, 126 * u, 4 * u);
}

function bubble(ctx, x, y, s, a, text) {
  if (s <= 0 || a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = `800 17px ${FONT}`; const w = ctx.measureText(text).width + 26, h = 36;
  ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3; ctx.fillStyle = FIRE;
  rrect(ctx, -w + 14, -h, w, h, 18); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(8, 12); ctx.lineTo(-20, -4); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, -w / 2 + 14, -h / 2 + 1);
  ctx.restore();
}

// 짐 그리기 (트렁크 안 좌표, 단위 u)
function gear(ctx, g, x, y, w, h) {
  ctx.save();
  if (g.k === 'bag') {
    ctx.fillStyle = g.c; rrect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; rrect(ctx, x + h * .3, y + h * .15, w - h * .6, h * .22, h * .1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.45)'; for (const f of [.3, .7]) ctx.fillRect(x + w * f - 1.5, y, 3, h);
  } else if (g.k === 'cooler') {
    ctx.fillStyle = g.c; rrect(ctx, x, y + h * .22, w, h * .78, 4); ctx.fill();
    ctx.fillStyle = '#F4F4F4'; rrect(ctx, x - 1, y, w + 2, h * .28, 4); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(x + w * .2, y + h * .3, 4, 6); ctx.fillRect(x + w * .8 - 4, y + h * .3, 4, 6);
  } else if (g.k === 'slab') {
    ctx.fillStyle = g.c; rrect(ctx, x, y, w, h, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + w * i / 5, y + 1); ctx.lineTo(x + w * i / 5, y + h - 1); ctx.stroke(); }
  } else if (g.k === 'lantern') {
    ctx.fillStyle = '#3A3A3A'; ctx.fillRect(x + w * .1, y + h * .75, w * .8, h * .25);
    ctx.fillStyle = '#FFE08A'; ctx.shadowColor = '#FFC04D'; ctx.shadowBlur = 10; ctx.fillRect(x + w * .2, y + h * .3, w * .6, h * .45);
    ctx.shadowBlur = 0; ctx.fillStyle = g.c; ctx.beginPath(); ctx.moveTo(x, y + h * .32); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w, y + h * .32); ctx.fill();
  } else {
    ctx.fillStyle = g.c; rrect(ctx, x, y, w, h, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x, y + h * .25, w, 2);
  }
  ctx.restore();
}

/* ---------- 인트로 ---------- */
export function playIntro(cv, o = {}) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, L = null, t0 = null, done = false, raf = 0, skipAt = null;
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth || 360; H = cv.clientHeight || 740;
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); L = bank(W, H);
  };
  if (!MAP) MAP = makeMap();
  size(); addEventListener('resize', () => { if (!done) size(); });

  // 트렁크에 떨어지는 짐 (x, y는 트렁크 바닥 왼쪽 기준, 위로 +)
  const GEARS = [
    { k: 'cooler', c: '#2F6FB0', x: 0, y: 0, w: 34, h: 26 },
    { k: 'bag', c: '#2E7D5B', x: 35, y: 0, w: 49, h: 18 },
    { k: 'slab', c: '#C79A63', x: 35, y: 18, w: 49, h: 8 },
    { k: 'bag', c: '#6A4C93', x: 0, y: 26, w: 32, h: 17 },
    { k: 'bag', c: '#3D5A80', x: 35, y: 26, w: 24, h: 14 },
    { k: 'bag', c: '#3D5A80', x: 60, y: 26, w: 24, h: 14 },
    { k: 'box', c: '#6D6D6D', x: 16, y: 43, w: 22, h: 13 },
    { k: 'lantern', c: '#C9A227', x: 2, y: 43, w: 12, h: 14 },
    { k: 'box', c: '#B33A2E', x: 42, y: 40, w: 30, h: 16 },
  ];
  const DROP0 = 3.0, STEP = .2, FALL = .38;
  const CLOSE = DROP0 + GEARS.length * STEP + FALL + .25; // ≈5.45
  const C2 = CLOSE + .45;                  // 가족 등장
  const CHEER = C2 + .6, DOOR_OPEN = C2 + 1.05, GO = C2 + 1.3, DOOR_SHUT = C2 + 2.2;
  const DRIVE = C2 + 2.45, CU = DRIVE + 1.05, TITLE_T = CU + 1.05, END = CU + 3.1;

  function scene(t) {
    const u = W / 360, G = H * .66;
    const drive = ei(seg(t, DRIVE, DRIVE + 1.1));
    const shake = (t > CLOSE + .28 && t < CLOSE + .55) ? Math.sin(t * 90) * 3 * (1 - seg(t, CLOSE + .28, CLOSE + .55)) : 0;
    // 하늘 + 우리 집 앞 (집에서 캠핑장으로 출발)
    const sky = ctx.createLinearGradient(0, 0, 0, G); sky.addColorStop(0, '#9FD3F0'); sky.addColorStop(1, '#FFE6B8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, G + 2);
    sun(ctx, W * .82, G * .2, 30 * u, t);
    cloud(ctx, W * .2, G * .18, .55 * u, .9); cloud(ctx, W * .62, G * .1, .4 * u, .8);
    house(ctx, W, G, u);
    // 잔디 + 집 앞 진입로
    ctx.fillStyle = '#8DB45E'; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = '#CFCAC0'; ctx.fillRect(0, G + 2 * u, W, 30 * u);
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1.5 * u;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * W / 8, G + 2 * u); ctx.lineTo(i * W / 8 - 10 * u, G + 32 * u); ctx.stroke(); }
    // 차 (왼쪽을 보고 서 있고, 뒤쪽 트렁크가 오른쪽)
    const x0 = W * .07 - drive * W * 1.3 + shake, x1 = x0 + W * .74, by = G + 12 * u;
    const belt = by - 52 * u, roof = by - 92 * u;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, by + 16 * u, (x1 - x0) / 2, 7 * u, 0, 0, 7); ctx.fill();
    // 차체 아래
    ctx.fillStyle = '#C0392B'; rrect(ctx, x0, belt, x1 - x0, by - belt, [14 * u, 10 * u, 8 * u, 8 * u]); ctx.fill();
    // 유리 하우스
    ctx.beginPath(); ctx.moveTo(x0 + 62 * u, belt); ctx.lineTo(x0 + 100 * u, roof); ctx.lineTo(x1 - 8 * u, roof); ctx.lineTo(x1 - 2 * u, belt); ctx.closePath();
    ctx.fillStyle = '#A93226'; ctx.fill();
    // 창문
    ctx.fillStyle = '#BFE3F5';
    ctx.beginPath(); ctx.moveTo(x0 + 70 * u, belt - 3 * u); ctx.lineTo(x0 + 103 * u, roof + 6 * u); ctx.lineTo(x0 + 150 * u, roof + 6 * u); ctx.lineTo(x0 + 150 * u, belt - 3 * u); ctx.fill();
    ctx.fillRect(x0 + 156 * u, roof + 6 * u, 40 * u, belt - roof - 9 * u);
    // 트렁크 단면 (짐이 보이게)
    const cL = x1 - 92 * u, cR = x1 - 6 * u, cF = by - 40 * u, cC = roof + 4 * u;
    ctx.fillStyle = '#EFE7D6'; rrect(ctx, cL - 2 * u, cC, cR - cL + 4 * u, cF - cC + 4 * u, 6 * u); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(cL - 2 * u, -H, cR - cL + 4 * u, cF + H); ctx.clip();
    GEARS.forEach((g, i) => {
      const ts = DROP0 + i * STEP, k = seg(t, ts, ts + FALL);
      if (t < ts) return;
      const tx = cL + g.x * u, ty = cF - (g.y + g.h) * u;
      const yy = lerp(-H * .3 - g.h * u, ty, k * k);
      const sq = k < 1 ? 0 : jig(t, ts + FALL, .16, 30, 9);
      ctx.save(); ctx.translate(tx + g.w * u / 2, yy + g.h * u); ctx.scale(1 + sq * .6, 1 - sq); ctx.rotate((1 - k) * (i % 2 ? .25 : -.25));
      gear(ctx, g, -g.w * u / 2, -g.h * u, g.w * u, g.h * u); ctx.restore();
    });
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(cL, cC); ctx.lineTo(cL + 30 * u, cC); ctx.lineTo(cL + 6 * u, cF); ctx.lineTo(cL - 2 * u, cF); ctx.fill();
    // 루프랙, 램프, 범퍼, 손잡이
    ctx.fillStyle = '#3A3A3A'; rrect(ctx, x0 + 104 * u, roof - 6 * u, x1 - x0 - 118 * u, 4 * u, 2 * u); ctx.fill();
    ctx.fillStyle = '#FFF4C2'; rrect(ctx, x0 - 1 * u, belt + 8 * u, 14 * u, 8 * u, 3 * u); ctx.fill();
    ctx.fillStyle = '#7A0D0D'; rrect(ctx, x1 - 6 * u, belt + 4 * u, 7 * u, 14 * u, 2 * u); ctx.fill();
    ctx.fillStyle = '#2B2B2B'; rrect(ctx, x0 - 3 * u, by - 12 * u, 30 * u, 10 * u, 4 * u); ctx.fill(); rrect(ctx, x1 - 24 * u, by - 12 * u, 27 * u, 10 * u, 4 * u); ctx.fill();
    // 문 (열렸다 닫힘)
    const dOpen = seg(t, DOOR_OPEN, DOOR_OPEN + .25) * (1 - seg(t, DOOR_SHUT, DOOR_SHUT + .2));
    for (const [dl, dr] of [[98, 151], [153, 198]]) {
      const L0 = x0 + dl * u, wD = (dr - dl) * u, top = roof + 6 * u, bot = by - 10 * u;
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(L0 + wD, belt - 2 * u); ctx.lineTo(L0 + wD, bot); ctx.stroke();
      ctx.fillStyle = '#5A2A26'; ctx.fillRect(L0 + wD - 10 * u, belt + 10 * u, 8 * u, 2.5 * u);
      if (dOpen > 0) {
        ctx.fillStyle = '#2A2224'; ctx.fillRect(L0, top, wD, bot - top);
        ctx.fillStyle = '#4A3B36'; ctx.fillRect(L0 + wD * .15, belt - 4 * u, wD * .7, 22 * u);
        const pw = wD * (1 - .72 * dOpen);
        ctx.fillStyle = '#B83527'; rrect(ctx, L0 - 4 * u * dOpen, top + 2 * u * dOpen, pw, bot - top, 4 * u); ctx.fill();
        ctx.fillStyle = 'rgba(191,227,245,.9)'; ctx.fillRect(L0 - 4 * u * dOpen + 3 * u, top + 3 * u, pw - 6 * u, belt - top - 6 * u);
      }
    }
    // 바퀴
    for (const wx of [x0 + 52 * u, x1 - 52 * u]) {
      ctx.save(); ctx.translate(wx, by); ctx.rotate(-drive * 40);
      ctx.fillStyle = '#1E1E1E'; ctx.beginPath(); ctx.arc(0, 0, 20 * u, 0, 7); ctx.fill();
      ctx.fillStyle = '#C8CDD2'; ctx.beginPath(); ctx.arc(0, 0, 11 * u, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7D848B'; ctx.lineWidth = 2.5 * u; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * 1.256) * 10 * u, Math.sin(i * 1.256) * 10 * u); ctx.stroke(); }
      ctx.restore();
    }
    // 테일게이트: 열림(위로 젖혀짐) → 쾅 닫힘
    const ck = seg(t, CLOSE, CLOSE + .28), ang = lerp(-2.0, 0, ck * ck) + (t > CLOSE + .28 ? jig(t, CLOSE + .28, .05, 40, 10) : 0);
    ctx.save(); ctx.translate(x1 - 4 * u, roof); ctx.rotate(ang);
    ctx.fillStyle = ck >= 1 ? '#A93226' : 'rgba(169,50,38,.92)'; rrect(ctx, -6 * u, 0, 12 * u, by - 14 * u - roof, 5 * u); ctx.fill();
    ctx.fillStyle = '#BFE3F5'; ctx.fillRect(-2 * u, 4 * u, 5 * u, 30 * u);
    ctx.restore();
    if (t > CLOSE + .28 && t < CLOSE + .7) {
      const q = seg(t, CLOSE + .28, CLOSE + .7); ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = FIRE; ctx.lineWidth = 3.5 * u; ctx.lineCap = 'round';
      for (const a of [-1, -.4, .2, .8]) { const r0 = (18 + q * 14) * u, r1 = r0 + 12 * u, cx = x1 + 4 * u, cy = (roof + belt) / 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); }
      ctx.font = `900 ${20 * u}px ${TITLE}`; ctx.fillStyle = FIRE; ctx.fillText('쾅!', x1 + 18 * u, roof + 2 * u); ctx.restore();
    }
    // 출발 먼지·속도선
    if (drive > 0) {
      for (let i = 0; i < 6; i++) { const k = (t * 2 + i / 6) % 1; cloud(ctx, x1 + (10 + k * 70) * u, by + (4 - k * 16) * u, (.12 + k * .18) * u, (1 - k) * .8 * seg(t, DRIVE, DRIVE + .2)); }
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3 * u; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const yy = belt + i * 12 * u; ctx.beginPath(); ctx.moveTo(x1 + 20 * u + i * 8 * u, yy); ctx.lineTo(x1 + (60 + i * 14) * u, yy); ctx.stroke(); }
    }
    ctx.restore();
    // 가족: 짐 싣는 동안 아빠는 트렁크 옆 → 트렁크가 닫히면 가족이 신나서 달려와 차에 탐
    const fy = by + 8 * u, packed = t > DROP0 + GEARS.length * STEP + FALL;
    const fam = [
      { kind: 'mom', top: '#E85D5D', bottom: '#3B4A6B', s: .95, fg: [.2, 1.55], door: 166, ph: 0, from: -60 },
      { kind: 'girl', top: '#FFB13B', bottom: '#5A7FC2', s: .66, fg: [.42, 1.1], door: 180, ph: 1.3, from: -110, pack: '#FF7AA8' },
      { kind: 'boy', top: '#4F8AC9', bottom: '#2F3B4E', s: .62, fg: [.6, 1.05], door: 194, ph: 2.1, from: -160, pack: '#2E7D5B' },
      { kind: 'dad', top: '#2E7D5B', bottom: '#40342C', s: 1.02, fg: [.82, 1.65], door: 124, ph: .6, cap: FIRE },
    ];
    const FY = H * .86;
    fam.forEach((p, i) => {
      const dad = p.kind === 'dad', go = GO + i * .08, ent = go + .5;
      const ek = seg(t, ent, ent + .28);
      if (ek >= 1) return;
      const fgx = W * p.fg[0], fgs = p.fg[1], dx = x0 + p.door * u;
      let px, py, sc, pose, flip;
      if (t < C2) {
        if (!dad) return;
        px = x1 + 26 * u; py = fy; sc = p.s; pose = packed ? 'cheer' : 'stand'; flip = false;
      } else if (t < CHEER) {
        const k = eio(seg(t, C2 + (dad ? 0 : i * .06), CHEER));
        const sx = dad ? x1 + 26 * u : p.from * u, sy = dad ? fy : FY, s0 = dad ? p.s : fgs;
        px = lerp(sx, fgx, k); py = lerp(sy, FY, k); sc = lerp(s0, fgs, k); pose = k < 1 ? 'run' : 'cheer'; flip = !dad;
      } else if (t < go) {
        px = fgx; py = FY; sc = fgs; pose = 'cheer'; flip = i % 2 === 0;
      } else {
        const k = eio(seg(t, go, go + .5));
        px = lerp(fgx, dx, k); py = lerp(FY, fy, k) - ek * 20 * u; sc = lerp(fgs, p.s, k) * (1 - ek * .25);
        pose = k < 1 ? 'run' : 'cheer'; flip = dx > fgx;
      }
      person(ctx, px, py, sc * u, { ...p, pose, t, alpha: 1 - ek, flip });
    });
    // 말풍선
    const bs = back(seg(t, CLOSE + .28, CLOSE + .5)), ba = 1 - seg(t, C2 + .1, C2 + .3);
    bubble(ctx, x1 + 20 * u, fy - 102 * u, bs * u * 1.05, ba, '이번에도 깔끔하게 성공!');
    const bk = back(seg(t, CHEER, CHEER + .25)), bka = 1 - seg(t, GO, GO + .2);
    bubble(ctx, W * .62, FY - 175 * u, bk * u * 1.2, bka, '신난다! 캠핑 간다!');
    const bs2 = back(seg(t, DRIVE, DRIVE + .2)), ba2 = 1 - seg(t, DRIVE + .35, DRIVE + .5);
    bubble(ctx, x0 + 150 * u, belt - 50 * u, bs2 * u, ba2, '출발!');
  }

  // 운전석 아빠 클로즈업 → 엄지척
  function closeup(t) {
    const u = W / 360, k = t - CU;
    const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#9FD3F0'); sky.addColorStop(.6, '#FFE6B8'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // 지나가는 숲 (속도감)
    for (let layer = 0; layer < 2; layer++) {
      const sp = layer ? 900 : 420, col = layer ? '#2F6B3A' : '#6F9B63', yb = H * (layer ? .34 : .3);
      ctx.fillStyle = col;
      for (let i = -1; i < 9; i++) {
        const x = ((i * 70 * u + k * sp * u) % (W + 140 * u)) - 70 * u, h = (layer ? 70 : 90) * u * (.8 + ((i * 7) % 3) * .15);
        ctx.beginPath(); ctx.moveTo(x, yb - h); ctx.lineTo(x + h * .22, yb); ctx.lineTo(x - h * .22, yb); ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const y = H * (.3 + i * .07), x = ((k * 1400 * u + i * 90 * u) % (W + 200 * u)) - 100 * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70 * u, y); ctx.stroke(); }
    // 창문 안쪽
    const wl = W * .06, wr = W * .94, wt = H * .36, wb = H * .7;
    ctx.save(); ctx.beginPath(); ctx.moveTo(wl + 60 * u, wt); ctx.lineTo(wr - 10 * u, wt); ctx.lineTo(wr, wb); ctx.lineTo(wl, wb); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#3A2F2C'; ctx.fillRect(wl, wt, wr - wl, wb - wt);
    ctx.fillStyle = '#4E403B'; rrect(ctx, W * .5 - 70 * u, wt + 10 * u, 140 * u, wb - wt, 30 * u); ctx.fill(); // 시트
    const bob = Math.sin(k * 14) * 1.5 * u;
    const tk = seg(t, CU + .5, CU + .85), ps = 3.3 * u * (1 + jig(t, CU + .85, .03, 26, 6) * 0);
    const bx = W * .52, by = H * .47 + 86 * 3.3 * u + bob;
    person(ctx, bx, by, ps, { kind: 'dad', top: '#2E7D5B', bottom: '#40342C', cap: FIRE, pose: 'drive', t, thumb: back(tk) });
    // 안전벨트: 어깨 뒤에서 가슴을 가로질러 허리로 (얼굴에 닿지 않게)
    ctx.strokeStyle = '#1D1D1D'; ctx.lineWidth = 7 * u; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(bx - 24 * ps, by - 64 * ps); ctx.lineTo(bx + 15 * ps, by - 33 * ps); ctx.lineTo(bx + 15 * ps, wb); ctx.stroke();
    ctx.fillStyle = '#9AA0A6'; rrect(ctx, bx + 9 * ps, by - 38 * ps, 12 * ps, 7 * ps, 2 * ps); ctx.fill(); // 버클
    ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 12 * u; ctx.beginPath(); ctx.ellipse(W * .22, wb - 4 * u, 52 * u, 22 * u, -.3, Math.PI, Math.PI * 2); ctx.stroke(); // 핸들
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(wl + 80 * u, wt); ctx.lineTo(wl + 140 * u, wt); ctx.lineTo(wl + 60 * u, wb); ctx.lineTo(wl + 20 * u, wb); ctx.fill();
    // 차문·창틀
    ctx.fillStyle = '#A93226'; ctx.beginPath(); ctx.moveTo(0, wt - 26 * u); ctx.lineTo(wl + 50 * u, wt - 26 * u); ctx.lineTo(wl + 60 * u, wt); ctx.lineTo(wl, wb); ctx.lineTo(0, wb); ctx.fill();
    ctx.fillRect(0, wt - 26 * u, W, 26 * u);
    ctx.beginPath(); ctx.moveTo(wr - 10 * u, wt); ctx.lineTo(W, wt); ctx.lineTo(W, wb); ctx.lineTo(wr, wb); ctx.fill();
    const door = ctx.createLinearGradient(0, wb, 0, H); door.addColorStop(0, '#C0392B'); door.addColorStop(1, '#8E2A20');
    ctx.fillStyle = door; ctx.fillRect(0, wb, W, H - wb);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, wb + 22 * u, W, 3 * u);
    ctx.fillStyle = '#5A2A26'; rrect(ctx, W * .62, wb + 50 * u, 60 * u, 10 * u, 5 * u); ctx.fill();
    ctx.fillStyle = '#1E1E1E'; rrect(ctx, wl - 8 * u, wt + 10 * u, 44 * u, 30 * u, 8 * u); ctx.fill(); // 사이드미러
    // 엄지 옆 반짝이는 별
    if (tk > 0) {
      const hx = bx + (32) * ps, hy = by + (-66 + 8 - 36 - 10) * ps;
      const sa = 1 - seg(t, CU + 1.3, CU + 1.8);
      ctx.save(); ctx.globalAlpha = sa; ctx.fillStyle = '#FFD34D';
      for (let i = 0; i < 5; i++) { const a = -2.6 + i * .5, r = (44 + tk * 16) * u; star(ctx, hx + Math.cos(a) * r, hy + Math.sin(a) * r, (6 + (i % 2) * 4) * u * back(tk)); }
      ctx.restore();
    }
  }

  // 원형 와이프 전환 (출발 장면 → 클로즈업)
  function wipe(t) {
    const k = eio(seg(t, CU, CU + .45)), r = k * Math.hypot(W, H) * .6;
    ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H * .45, r, 0, 7); ctx.clip(); closeup(t); ctx.restore();
    ctx.strokeStyle = FIRE; ctx.lineWidth = 8 * (W / 360) * (1 - k); ctx.beginPath(); ctx.arc(W / 2, H * .45, r, 0, 7); ctx.stroke();
  }

  function title(t) {
    if (t < TITLE_T) return;
    const u = W / 360, cx = W / 2, cy = H * .15;
    const s = seg(t, TITLE_T, TITLE_T + .3), dy = lerp(-H * .5, 0, s * s);
    const sy = t < TITLE_T + .3 ? 1 + .1 * s : 1 - jig(t, TITLE_T + .3, .38, 20, 4.6), sx = 1 + (1 - sy) * .75;
    ctx.save(); ctx.translate(cx, cy + dy); ctx.scale(sx, sy); ctx.rotate(-.06);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const line = (txt, y, size) => {
      ctx.font = `400 ${size * u}px ${TITLE}`;
      ctx.lineWidth = 8 * u; ctx.strokeStyle = '#5B2A05'; ctx.lineJoin = 'round'; ctx.strokeText(txt, 0, y);
      const g = ctx.createLinearGradient(0, y - size * u, 0, y); g.addColorStop(0, '#FFF6C9'); g.addColorStop(.45, '#FFD34D'); g.addColorStop(.7, '#FF9A1A'); g.addColorStop(1, '#FFE08A');
      ctx.fillStyle = g; ctx.fillText(txt, 0, y);
    };
    line('3D', -14 * u, 64); line('캠핑 테트리스', 38 * u, 46);
    ctx.fillStyle = FIRE; ctx.beginPath(); const uy = 52 * u; ctx.moveTo(-130 * u, uy); ctx.lineTo(120 * u, uy - 5 * u); ctx.lineTo(140 * u, uy + 2 * u); ctx.lineTo(-90 * u, uy + 10 * u); ctx.closePath(); ctx.fill();
    ctx.restore();
    const ta = seg(t, TITLE_T + .6, TITLE_T + 1);
    if (ta > 0) { ctx.save(); ctx.globalAlpha = ta; ctx.font = `700 ${15 * u}px ${FONT}`; const msg = '짐을 딱 맞게 싣고 캠핑 출발!', mw = ctx.measureText(msg).width + 28 * u;
      ctx.fillStyle = 'rgba(19,42,29,.82)'; rrect(ctx, cx - mw / 2, cy + 66 * u, mw, 28 * u, 14 * u); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, cx, cy + 81 * u); ctx.restore(); }
  }

  function descent(t) {
    const cx = W / 2, cy = H / 2;
    const zp = eio(seg(t, 0, 2.6)), sc = .16 * Math.pow(1 / .16, zp * .85);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((1 - zp) * .9); ctx.scale(sc, sc);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ctx.drawImage(MAP, -800 + i * 1600, -800 + j * 1600);
    ctx.restore();
    const hz = Math.pow(1 - zp, 1.3), g = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * .75);
    g.addColorStop(0, `rgba(170,215,248,${hz * .55 + .1})`); g.addColorStop(1, `rgba(120,190,245,${Math.min(1, hz * 1.05 + .15)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const ps = FLY.map(c => ({ ...c, z: c.z0 - t * 1.05 })).filter(c => c.z > .06 && c.z < 3.6).sort((a, b) => b.z - a.z);
    for (const c of ps) { const p = 1 / c.z, a = clamp((3.2 - c.z) / 1.2) * clamp((c.z - .12) / .35); cloud(ctx, cx + c.ox * p * .5 * W / 360, cy + c.oy * p * .5 * H / 740, c.s * p * .2 * W / 360, a * .95); }
    const alt = Math.round(lerp(3000, 300, zp) / 10) * 10;
    ctx.save(); ctx.globalAlpha = seg(t, .2, .6) * (1 - seg(t, 1.7, 2.1)); ctx.fillStyle = 'rgba(12,30,44,.5)';
    rrect(ctx, 20, (o.top || 0) + 20, 150, 30, 15); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 13px ${FONT}`; ctx.textBaseline = 'middle';
    ctx.fillText(`▼ ${alt.toLocaleString()} m  캠핑장으로`, 32, (o.top || 0) + 36); ctx.restore();
  }

  // 구름이 모여 화면을 덮었다가(2.0~2.6초) 바깥으로 터지며(2.6~3.4초) 장면이 열림
  const R = 2.65;
  function cover(t) {
    const cx = W / 2, cy = H / 2, D = Math.max(W, H), out = t >= R;
    const fa = out ? 1 - seg(t, R + .05, R + .4) : seg(t, 2.1, 2.55);
    if (fa > 0) { const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, D * .7); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#DDE8F3'); ctx.save(); ctx.globalAlpha = fa; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    for (const c of L) {
      const ki = eo(seg(t, 1.2 + c.d * 1.6, 1.9 + c.d * 1.6)), dx = Math.cos(c.a), dy = Math.sin(c.a);
      if (ki <= 0) continue;
      const ko = out ? eio(seg(t, R + c.d * .35, R + c.d * .35 + .9)) : 0; if (ko >= 1) continue;
      const dist = (1 - ki) * 140 + ko * D * .95, wx = 4 * Math.sin(t * 1.3 + c.ph), wy = 3 * Math.cos(t * 1.1 + c.ph);
      wcloud(ctx, c.x + dx * dist + wx, c.y + dy * dist + wy, c.s * lerp(.4, 1, ki) * (1 + ko * .6), ki * (1 - seg(ko, .55, 1)), t, c.ph);
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    if (t < R + .05) descent(t); else if (t < CU + .45) scene(t); else closeup(t);
    if (t >= CU && t < CU + .45) wipe(t);
    cover(t);
    title(t);
  }
  function frame(now) {
    if (done) return;
    if (t0 == null) t0 = now;
    const t = (now - t0) / 1000;
    draw(Math.min(t, END));
    const end = skipAt ?? END;
    if (t >= end) { done = true; o.onDone && o.onDone(); return; }
    raf = requestAnimationFrame(frame);
  }
  return {
    start() { size(); raf = requestAnimationFrame(frame); },
    skip() { if (done) return; done = true; cancelAnimationFrame(raf); o.onDone && o.onDone(); },
    at(t) { draw(t); },
  };
}
