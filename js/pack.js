// 트렁크 격자 계산 (게임과 My캠핑이 함께 써요). 1칸 = 10cm
export const cells = cm => Math.max(1, Math.ceil(cm / 10 - .05));
export const carDims = (car, fi) => car.folds[fi].dims.map(v => Math.round(v / 10));

// 뒷바퀴 하우스: 트렁크 양쪽 벽 아래로 바퀴 덮개가 튀어나와 있어요 (칸 단위 상자)
// z=0 이 좌석 쪽, z=D 가 트렁크 문 쪽이에요.
export function wellsFor(W, D, H) {
  const ww = W >= 10 ? 2 : 1, wh = Math.min(3, H - 3);
  const z1 = D - 2, wl = Math.min(8, D - 4), z0 = Math.max(0, z1 - wl);
  if (wl < 2 || wh < 1) return [];
  return [
    { x: 0, y: 0, z: z0, sx: ww, sy: wh, sz: z1 - z0 },
    { x: W - ww, y: 0, z: z0, sx: ww, sy: wh, sz: z1 - z0 },
  ];
}
export const wellsVolOf = ws => ws.reduce((a, b) => a + b.sx * b.sy * b.sz, 0);
export const wellsVol = (W, D, H) => wellsFor(W, D, H).reduce((a, b) => a + b.sx * b.sy * b.sz, 0);

// base = [가로, 높이, 깊이] 칸. 6가지 방향
export function orientations(base) {
  const [a, b, c] = base, seen = new Set(), out = [];
  for (const [yaw, stand] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]]) {
    let [x, y, z] = [a, b, c];
    if (stand === 1) [y, z] = [z, y];
    if (stand === 2) [x, y] = [y, x];
    if (yaw) [x, z] = [z, x];
    const k = x + ',' + y + ',' + z;
    if (!seen.has(k)) { seen.add(k); out.push({ yaw, stand, sx: x, sy: y, sz: z }); }
  }
  return out;
}

// 자동 싣기: 큰 짐부터, 바닥 높이(heightmap)가 가장 낮고 좌석 쪽에 가까운 자리에 놓아요.
// items: [{ base:[a,b,c] }] → { placed:[{item,x,y,z,yaw,stand,sx,sy,sz}], left:[item], fill }
export function autoPack(items, W, D, H, wells = wellsFor(W, D, H)) {
  const hm = new Int16Array(W * D);
  for (const w of wells) for (let x = w.x; x < w.x + w.sx; x++) for (let z = w.z; z < w.z + w.sz; z++) hm[z * W + x] = w.sy;
  const order = items.map((it, i) => ({ it, i, v: it.base[0] * it.base[1] * it.base[2] })).sort((p, q) => q.v - p.v);
  const placed = [], left = [];
  for (const { it } of order) {
    let best = null;
    for (const o of orientations(it.base)) {
      if (o.sx > W || o.sz > D || o.sy > H) continue;
      for (let z = 0; z + o.sz <= D; z++) for (let x = 0; x + o.sx <= W; x++) {
        let y = 0, lo = 99;
        for (let zz = z; zz < z + o.sz; zz++) for (let xx = x; xx < x + o.sx; xx++) { const h = hm[zz * W + xx]; if (h > y) y = h; if (h < lo) lo = h; }
        if (y + o.sy > H) continue;
        // 낮을수록, 좌석 쪽일수록, 아래가 평평할수록(빈틈 적게) 좋아요
        const sc = y * 1000 + (y - lo) * 40 + z * 10 + x + o.sy * .5;
        if (!best || sc < best.sc) best = { sc, x, y, z, ...o };
      }
    }
    if (!best) { left.push(it); continue; }
    for (let zz = best.z; zz < best.z + best.sz; zz++) for (let xx = best.x; xx < best.x + best.sx; xx++) hm[zz * W + xx] = best.y + best.sy;
    placed.push({ item: it, ...best });
  }
  const vol = placed.reduce((a, p) => a + p.sx * p.sy * p.sz, 0);
  return { placed, left, fill: Math.round(vol / (W * D * H - wellsVolOf(wells)) * 100) };
}
