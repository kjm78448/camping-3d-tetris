// 모션그래픽 인트로 (캔버스 2D, 약 8.6초)
// 숲 위로 하강 → 구름이 모였다 터지며 장면 전환 → 캠핑 짐이 트렁크에 테트리스처럼 쏙쏙
// → 아빠 엄지척·가족 환호 → 트렁크 쾅 → 가족이 타고 출발 → 타이틀이 툭 떨어져 출렁
// 기법은 나는여기(hellohereiam.com) 인트로를 바탕으로 했어요.

const FONT = '"Noto Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif';
const TITLE = '"Black Han Sans","Noto Sans KR",sans-serif';
const FIRE = '#FF7A1A', FOREST = '#1F3D2B', SAND = '#F3EAD7';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), lerp = (a, b, x) => a + (b - a) * x;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x;
const back = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const jig = (t, a, amp, w, k) => t < a ? 0 : amp * Math.exp(-(t - a) * k) * Math.sin((t - a) * w + Math.PI / 2);
const rng = s => { s = (s * 2654435761 % 2147483646) + 1; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f(); f(); return f; };
const END = 8.6;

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

function person(ctx, x, y, s, o) {
  // o: {shirt, hair, pose:'stand'|'cheer'|'thumb', t, ph, cap, tail}
  const t = o.t, hop = o.pose === 'cheer' ? Math.abs(Math.sin(t * 7 + o.ph)) * 10 : 0;
  ctx.save(); ctx.translate(x, y - hop * s); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, hop, 16, 4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#33403A'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -26); ctx.lineTo(-7, 0); ctx.moveTo(5, -26); ctx.lineTo(7, 0); ctx.stroke();
  ctx.fillStyle = o.shirt; rrect(ctx, -12, -58, 24, 36, 9); ctx.fill();
  ctx.strokeStyle = '#F2C9A0'; ctx.lineWidth = 5.5;
  const wave = Math.sin(t * 9 + o.ph) * .35;
  const arm = (side, ang) => { ctx.beginPath(); ctx.moveTo(side * 10, -52); ctx.lineTo(side * 10 + Math.sin(ang) * 20 * side, -52 - Math.cos(ang) * 20); ctx.stroke(); };
  if (o.pose === 'cheer') { arm(-1, 2.6 + wave); arm(1, 2.6 - wave); }
  else if (o.pose === 'thumb') {
    arm(-1, .25);
    ctx.beginPath(); ctx.moveTo(10, -52); ctx.lineTo(26, -60); ctx.stroke();
    ctx.fillStyle = '#F2C9A0'; ctx.beginPath(); ctx.arc(28, -61, 5, 0, 7); ctx.fill();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(28, -64); ctx.lineTo(28, -73); ctx.stroke();
  } else { arm(-1, .25); arm(1, .25); }
  ctx.fillStyle = '#F2C9A0'; ctx.beginPath(); ctx.arc(0, -70, 12, 0, 7); ctx.fill();
  ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0, -73, 12.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  if (o.tail) { ctx.beginPath(); ctx.ellipse(12, -70, 5, 9, -.5, 0, 7); ctx.fill(); }
  if (o.cap) { ctx.fillStyle = o.cap; ctx.beginPath(); ctx.arc(0, -76, 12.5, Math.PI, 0); ctx.fill(); rrect(ctx, -14, -77, 20, 4, 2); ctx.fill(); }
  ctx.fillStyle = '#2B2B2B'; ctx.beginPath(); ctx.arc(-4, -70, 1.6, 0, 7); ctx.arc(4, -70, 1.6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#B5523C'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, -66, 4, .15 * Math.PI, .85 * Math.PI); ctx.stroke();
  ctx.restore();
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
  const HOP = CLOSE + .55, DRIVE = HOP + .55, TITLE_T = DRIVE + .3;

  function scene(t) {
    const u = W / 360, G = H * .66;
    const drive = ei(seg(t, DRIVE, DRIVE + 1.1));
    const shake = (t > CLOSE + .28 && t < CLOSE + .55) ? Math.sin(t * 90) * 3 * (1 - seg(t, CLOSE + .28, CLOSE + .55)) : 0;
    // 하늘·산·숲
    const sky = ctx.createLinearGradient(0, 0, 0, G); sky.addColorStop(0, '#9FD3F0'); sky.addColorStop(1, '#FFE6B8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, G + 2);
    ctx.fillStyle = '#FFD36A'; ctx.beginPath(); ctx.arc(W * .78, G * .32, 34 * u, 0, 7); ctx.fill();
    ctx.fillStyle = '#9BB7C9'; ctx.beginPath(); ctx.moveTo(0, G); for (let i = 0; i <= 6; i++) ctx.lineTo(i * W / 6, G - (60 + (i % 2) * 70 + (i % 3) * 20) * u); ctx.lineTo(W, G); ctx.fill();
    const tr = rng(11);
    for (let i = 0; i < 16; i++) {
      const x = tr() * W, h = (50 + tr() * 50) * u, w = h * .42;
      ctx.fillStyle = ['#2F6B3A', '#3C7D45', '#285C33'][i % 3];
      ctx.beginPath(); ctx.moveTo(x, G - h); ctx.lineTo(x + w / 2, G); ctx.lineTo(x - w / 2, G); ctx.fill();
    }
    ctx.fillStyle = '#8DB45E'; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = '#D9C9A3'; ctx.fillRect(0, G + 2 * u, W, 26 * u);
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
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.moveTo(x0 + 152 * u, belt); ctx.lineTo(x0 + 152 * u, by - 8 * u); ctx.stroke();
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
    // 가족 (앞쪽 풀밭) → 차에 타러 쏙
    const fy = H * .9, door = { x: x0 + 175 * u, y: belt };
    const fam = [
      { x: W * .14, s: 1.05, shirt: '#E85D5D', hair: '#3B2A20', tail: true, ph: 0 },
      { x: W * .32, s: .72, shirt: '#F2C14E', hair: '#2A1E16', ph: 1.3 },
      { x: W * .48, s: .66, shirt: '#4F8AC9', hair: '#2A1E16', tail: true, ph: 2.1 },
      { x: W * .8, s: 1.18, shirt: '#2E7D5B', hair: '#2A1E16', cap: FIRE, ph: .6, dad: true },
    ];
    const happy = t > DROP0 + GEARS.length * STEP + FALL;
    fam.forEach((p, i) => {
      const hk = eio(seg(t, HOP + i * .07, HOP + .45 + i * .07));
      if (hk >= 1) return;
      const appear = back(seg(t, 2.9 + i * .1, 3.3 + i * .1));
      const px = lerp(p.x, door.x, hk), py = lerp(fy, door.y, hk) - Math.sin(hk * Math.PI) * 60 * u;
      const pose = p.dad ? (happy ? 'thumb' : 'stand') : (happy ? 'cheer' : 'stand');
      person(ctx, px, py, p.s * u * appear * (1 - hk * .7), { ...p, pose, t });
    });
    // 말풍선
    const bs = back(seg(t, CLOSE + .35, CLOSE + .6)), ba = 1 - seg(t, HOP - .05, HOP + .15);
    bubble(ctx, W * .8 - 6 * u, fy - 100 * u, bs * u * 1.1, ba, '딱 맞게 다 실었다!');
    const bs2 = back(seg(t, DRIVE + .05, DRIVE + .3)), ba2 = 1 - seg(t, DRIVE + 1, DRIVE + 1.2);
    bubble(ctx, Math.max(60 * u, x0 + 150 * u), belt - 50 * u, bs2 * u, ba2, '출발!');
  }

  function title(t) {
    if (t < TITLE_T) return;
    const u = W / 360, cx = W / 2, cy = H * .3;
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
    if (ta > 0) { ctx.save(); ctx.globalAlpha = ta; ctx.font = `700 ${15 * u}px ${FONT}`; ctx.fillStyle = FOREST; ctx.textAlign = 'center'; ctx.fillText('짐을 딱 맞게 싣고 캠핑 출발!', cx, cy + 86 * u); ctx.restore(); }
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
    if (t < R + .05) descent(t); else scene(t);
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
