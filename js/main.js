// 캠핑 3D 테트리스 - 게임 진행
import { CARS, GEAR, OPTIONAL, DIFFICULTY, SHOP, ROOFBOX } from './data.js';
import { World, FLOOR, makeItemMesh, thumbnail, THREE } from './scene.js';

const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const cells = cm => Math.max(1, Math.ceil(cm / 10 - .05));
const OUT = 9; // 트렁크 뒤쪽 대기 공간 (칸)
const LIFT = 5; // 천장 위로 들어올릴 수 있는 칸

const store = {
  get(k, d) { try { const v = localStorage.getItem('c3t_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('c3t_' + k, JSON.stringify(v)); } catch { } },
};

const S = {
  diff: store.get('diff', 'normal'),
  coins: store.get('coins', 300),
  setup: null, items: [], active: null, running: false, time: 0, world: null,
};

function setCoins(n) { S.coins = n; store.set('coins', n); $('coinN').textContent = n; }
setCoins(S.coins);

/* ---------- 세팅 뽑기 ---------- */
function makeItem(src, i) {
  const [a, b, c] = src.d;
  return {
    uid: src.key + '_' + i, cat: src.cat, catName: src.catName, brand: src.brand, product: src.product, option: src.option,
    short: src.product.length > 9 ? src.product.slice(0, 9) + '…' : src.product,
    d: src.d, kg: src.kg, base: [cells(a), cells(c), cells(b)], required: src.required,
    color: src.color, glyph: src.glyph, lite: !!src.lite, yaw: 0, stand: 0, container: null, x: 0, y: 0, z: 0,
  };
}

function sizeOf(it, yaw = it.yaw, stand = it.stand) {
  let [a, b, c] = it.base;
  if (stand === 1) [b, c] = [c, b];
  if (stand === 2) [a, b] = [b, a];
  if (yaw) [a, c] = [c, a];
  return [a, b, c];
}

function expandRows(rows) {
  const srcs = [];
  rows.forEach(r => { if (r.kind === 'gear') for (let i = 0; i < r.n; i++) srcs.push({ ...r.src, key: r.src.key }); });
  return srcs;
}

function carDims(car, fi) { return car.folds[fi].dims.map(v => Math.round(v / 10)); }

function rollSetup(dk) {
  const cfg = DIFFICULTY[dk];
  const rows = [];
  for (const cid of cfg.categories) {
    const cat = GEAR.find(g => g.id === cid);
    const br = pick(cat.brands), pr = pick(br.products), op = pick(pr.options);
    rows.push({
      kind: 'gear', label: cat.name, vals: [br.brand, pr.name, op.label], n: op.n || 1,
      pools: [cat.brands.map(b => b.brand), cat.brands.flatMap(b => b.products.map(p => p.name)), cat.brands.flatMap(b => b.products.flatMap(p => p.options.map(o => o.label)))],
      src: { key: cid, cat: cid, catName: cat.name, brand: br.brand, product: pr.name, option: op.label, d: op.d, kg: op.kg, required: true, color: cat.color, glyph: cat.glyph },
    });
  }
  const opts = [...OPTIONAL].sort(() => Math.random() - .5).slice(0, cfg.optional);
  opts.forEach((o, i) => rows.push({
    kind: 'gear', label: '선택 장비', vals: [o.brand, o.name, '보너스'], n: 1, optional: true,
    pools: [OPTIONAL.map(x => x.brand), OPTIONAL.map(x => x.name), ['보너스', '선택', '있으면 좋음']],
    src: { key: 'opt' + i, cat: 'opt', catName: '선택 장비', brand: o.brand, product: o.name, option: '선택', d: o.d, kg: o.kg, required: false, color: o.color, glyph: o.glyph },
  }));
  const setup = { diff: dk, rows, bonusTime: 0, roof: false, lite: [] };
  chooseCar(setup);
  return setup;
}

function itemsVolume(setup) {
  return expandRows(setup.rows).reduce((s, r) => { const it = makeItem(r, 0); return s + it.base[0] * it.base[1] * it.base[2]; }, 0);
}

function chooseCar(setup) {
  const cfg = DIFFICULTY[setup.diff];
  const V = itemsVolume(setup);
  const big = expandRows(setup.rows).map(r => makeItem(r, 0).base.slice().sort((a, b) => b - a));
  const cands = [];
  CARS.forEach(car => car.folds.forEach((f, fi) => {
    const [W, D, H] = carDims(car, fi);
    const sp = [W, D, H].sort((a, b) => b - a);
    if (!big.every(b => b[0] <= sp[0] && b[1] <= sp[1] && b[2] <= sp[2])) return;
    cands.push({ car, fi, r: V / (W * D * H) });
  }));
  cands.sort((a, b) => Math.abs(a.r - cfg.fill) - Math.abs(b.r - cfg.fill));
  const c = pick(cands.slice(0, 4));
  setup.car = c.car; setup.fi = c.fi;
  const carRow = { kind: 'car', label: '차량', vals: [c.car.maker, c.car.model, c.car.folds[c.fi].label],
    pools: [[...new Set(CARS.map(x => x.maker))], CARS.map(x => x.model), [...new Set(CARS.flatMap(x => x.folds.map(f => f.label)))]] };
  setup.rows = [carRow, ...setup.rows.filter(r => r.kind !== 'car')];
}

/* ---------- 슬롯머신 ---------- */
const RH = 40;
function drawReels(rows) {
  $('reels').innerHTML = rows.map((r, ri) => `<div class="row${r.optional ? ' opt' : ''}${r.kind === 'car' ? ' car' : ''}"><span class="lab">${r.label}</span>${[0, 1, 2].map(ci =>
    `<div class="reel"><div class="strip" id="s${ri}_${ci}"><div>?</div></div></div>`).join('')}</div>`).join('');
}
function placeholderRows() {
  const cfg = DIFFICULTY[S.diff];
  return [{ label: '차량' , kind: 'car' }, ...cfg.categories.map(c => ({ label: GEAR.find(g => g.id === c).name })), ...Array(cfg.optional).fill({ label: '선택 장비', optional: true })];
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function spin() {
  const lever = $('lever');
  lever.disabled = true; lever.classList.add('pull');
  setTimeout(() => lever.classList.remove('pull'), 400);
  $('after').hidden = true;
  const setup = S.setup = rollSetup(S.diff);
  drawReels(setup.rows);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;
  setup.rows.forEach((r, ri) => r.vals.forEach((v, ci) => {
    const el = $(`s${ri}_${ci}`);
    const n = 16 + ci * 4;
    const list = Array.from({ length: n }, () => pick(r.pools[ci])).concat(v);
    el.innerHTML = list.map(x => `<div>${esc(x)}</div>`).join('');
    const dur = reduce ? 0 : 900 + ri * 160 + ci * 380;
    last = Math.max(last, dur);
    el.style.transition = 'none'; el.style.transform = 'translateY(0)';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transition = `transform ${dur}ms cubic-bezier(.15,.7,.25,1.06)`;
      el.style.transform = `translateY(${-(list.length - 1) * RH}px)`;
    }));
    setTimeout(() => el.parentElement.classList.add('hit'), dur);
  }));
  setTimeout(() => { lever.disabled = false; lever.textContent = '다시 뽑기'; showAfter(); }, last + 250);
}

function summary() {
  const s = S.setup, car = s.car, f = car.folds[s.fi];
  const [W, D, H] = f.dims;
  const items = expandRows(s.rows);
  const kg = items.reduce((a, r) => a + r.kg, 0);
  const t = DIFFICULTY[s.diff].time + s.bonusTime;
  $('summary').innerHTML = `
    <div><b>${esc(car.maker)} ${esc(car.model)}</b> · ${esc(f.label)}<br><small>${esc(car.type)} · 적재공간 약 ${W}×${D}×${H}cm (박스 환산 ${Math.round(W * D * H / 1000).toLocaleString()}L, 추정)</small></div>
    <div><b>${items.length}개</b> 장비 · ${kg.toFixed(1)}kg<br><small>필수 ${items.filter(i => i.required).length} · 선택 ${items.filter(i => !i.required).length}</small></div>
    <div><b>${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</b> 제한시간<br><small>난이도 ${DIFFICULTY[s.diff].label}${s.roof ? ' · 루프박스' : ''}${s.lite.length ? ' · 경량 ' + s.lite.length : ''}</small></div>`;
}

function shopState(id) {
  const s = S.setup;
  if (id === 'roof' && s.roof) return '장착됨';
  if (id === 'fold' && s.fi >= s.car.folds.length - 1) return '최대';
  if (id === 'lite' && !s.rows.some(r => r.kind === 'gear' && !r.src.lite)) return '없음';
  return '';
}
function drawShop() {
  $('shop').innerHTML = SHOP.map(it => {
    const st = shopState(it.id);
    return `<button data-s="${it.id}" ${st || S.coins < it.cost ? 'disabled' : ''}><b>${it.name}</b><span>${it.desc}</span><em>${st || it.cost + ' 코인'}</em></button>`;
  }).join('');
}
function buy(id) {
  const it = SHOP.find(x => x.id === id), s = S.setup;
  if (S.coins < it.cost || shopState(id)) return;
  setCoins(S.coins - it.cost);
  if (id === 'roof') s.roof = true;
  if (id === 'time') s.bonusTime += 30;
  if (id === 'fold') s.fi++;
  if (id === 'lite') {
    const rows = s.rows.filter(r => r.kind === 'gear' && !r.src.lite);
    const r = rows.sort((a, b) => b.src.d.reduce((x, y) => x * y) - a.src.d.reduce((x, y) => x * y))[0];
    r.src = { ...r.src, lite: true, d: r.src.d.map(v => Math.round(v * .75)), kg: +(r.src.kg * .6).toFixed(1), product: '경량 ' + r.src.product };
    s.lite.push(r.src.product);
  }
  if (id === 'fold') {
    const row = s.rows.find(r => r.kind === 'car');
    row.vals[2] = s.car.folds[s.fi].label;
    const el = document.querySelector('#reels .row.car .reel:nth-of-type(3) .strip');
    if (el) { el.style.transition = 'none'; el.style.transform = 'none'; el.innerHTML = `<div>${esc(row.vals[2])}</div>`; }
  }
  summary(); drawShop();
}
function showAfter() { summary(); drawShop(); $('after').hidden = false; $('after').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }

/* ---------- 게임 ---------- */
let W, D, H;
const RW = ROOFBOX[0], RD = ROOFBOX[1], RHh = ROOFBOX[2];

function enterGame(sameSetup) {
  const s = S.setup;
  document.querySelectorAll('.screen').forEach(x => x.classList.remove('on'));
  $('game').classList.add('on');
  if (!S.world) {
    S.world = new World($('view'));
    S.world.onTick = tick;
    bindView();
  }
  const w = S.world;
  [W, D, H] = carDims(s.car, s.fi);
  w.resetCar(); w.buildCar(s.car, [W, D, H]);
  if (s.roof) w.addRoofBox(ROOFBOX);
  w.resize();
  S.items = expandRows(s.rows).map((r, i) => makeItem(r, i));
  const thumbs = {};
  for (const it of S.items) {
    const k = it.cat + it.product + it.option;
    it.thumb = thumbs[k] || (thumbs[k] = thumbnail(it));
    it.mesh = makeItemMesh(it); it.mesh.visible = false; w.items.add(it.mesh);
  }
  S.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: .22, depthWrite: false }));
  S.ghost.visible = false; w.items.add(S.ghost);
  S.active = null; S.running = false; S.over = false;
  S.time = DIFFICULTY[s.diff].time + s.bonusTime;
  S.collapses = 0;
  $('carchip').innerHTML = `<b>${esc(s.car.maker)} ${esc(s.car.model)}</b><span>${esc(s.car.folds[s.fi].label)} · ${s.car.folds[s.fi].dims.join('×')}cm</span>`;
  $('roofBtn').hidden = !s.roof;
  $('startInfo').innerHTML = `장비 <b>${S.items.length}개</b>를 <b>${fmt(S.time)}</b> 안에 싣고<br>완료를 눌러 트렁크를 닫으세요.`;
  $('startCover').hidden = false;
  $('ctrl').classList.add('off');
  drawTimer(); drawPile(); status();
}

function fmt(t) { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
function drawTimer() { $('timer').textContent = fmt(S.time); $('timer').classList.toggle('urgent', S.running && S.time <= 20); }

function drawPile() {
  $('pile').innerHTML = S.items.map((it, i) => {
    const st = it === S.active ? 'active' : it.container || 'wait';
    const tag = { active: '이동 중', trunk: '적재', roof: '루프박스', wait: it.required ? '필수' : '선택' }[st];
    const out = it.container === 'trunk' && isOut(it);
    return `<button class="gear ${st}${out ? ' bad' : ''}${it.required ? '' : ' optional'}" data-i="${i}">
      <img src="${it.thumb}" alt=""><span class="tag">${out ? '공간 초과' : tag}</span>
      <b>${esc(it.catName)}</b><span>${esc(it.brand)} ${esc(it.product)}</span>
      <small>${esc(it.option)} · ${it.d.join('×')}cm · ${it.kg}kg</small></button>`;
  }).join('');
}

function status() {
  const req = S.items.filter(i => i.required), opt = S.items.filter(i => !i.required);
  const loaded = i => i.container === 'trunk' || i.container === 'roof';
  const kg = S.items.filter(loaded).reduce((a, i) => a + i.kg, 0);
  const vol = S.items.filter(i => i.container === 'trunk').reduce((a, i) => a + i.base[0] * i.base[1] * i.base[2], 0);
  $('loadStat').textContent = `필수 ${req.filter(loaded).length}/${req.length} · 선택 ${opt.filter(loaded).length}/${opt.length} · ${kg.toFixed(1)}kg · 공간 ${Math.round(vol / (W * D * H) * 100)}%`;
  const outs = S.items.filter(i => i.container === 'trunk' && isOut(i)).length;
  $('warn').hidden = !outs;
  $('warn').textContent = `위험! 트렁크 밖으로 나온 짐 ${outs}개`;
  const a = S.active;
  $('activeName').textContent = a ? `이동 중: ${a.brand} ${a.product}` : '짐을 눌러 트렁크 앞으로 가져오세요';
  $('ctrl').classList.toggle('off', !S.running || !a);
}

let toastT;
function toast(msg, kind = '') {
  const t = $('toast'); t.textContent = msg; t.className = 'toast show ' + kind;
  clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast', 1900);
}

/* 충돌·중력 */
function overlap(a, b) {
  return a.x < b.x + b.sx && b.x < a.x + a.sx && a.y < b.y + b.sy && b.y < a.y + a.sy && a.z < b.z + b.sz && b.z < a.z + a.sz;
}
function boxOf(it, o = {}) { const [sx, sy, sz] = sizeOf(it, o.yaw ?? it.yaw, o.stand ?? it.stand); return { x: o.x ?? it.x, y: o.y ?? it.y, z: o.z ?? it.z, sx, sy, sz }; }
function hit(b, self) {
  if (b.x < 0 || b.x + b.sx > W || b.y < 0 || b.z < 0 || b.z + b.sz > D + OUT || b.y + b.sy > H + LIFT) return true;
  for (const o of S.items) {
    if (o === self || !(o.container === 'trunk' || o === S.active)) continue;
    if (overlap(b, boxOf(o))) return true;
  }
  return false;
}
function isOut(it) { const b = boxOf(it); return b.y + b.sy > H || b.z + b.sz > D; }
function restY(it) { let y = it.y; while (y > 0 && !hit(boxOf(it, { y: y - 1 }), it)) y--; return y; }

function settle(penalty) {
  let moved = 0, changed = true;
  while (changed) {
    changed = false;
    for (const o of S.items.filter(i => i.container === 'trunk').sort((a, b) => a.y - b.y)) {
      const y = restY(o);
      if (y < o.y) { o.y = y; changed = true; moved++; }
    }
  }
  if (moved && penalty) {
    S.collapses++; S.time -= 5; S.world.shake = .8;
    toast('와르르! 윗짐이 무너졌어요 (-5초)', 'bad');
  }
  return moved;
}

function hasLoadOnTop(it) {
  const b = boxOf(it);
  return S.items.some(o => o !== it && o.container === 'trunk' && (() => { const c = boxOf(o); return c.y === b.y + b.sy && c.x < b.x + b.sx && b.x < c.x + c.sx && c.z < b.z + b.sz && b.z < c.z + c.sz; })());
}

/* 조작 */
function select(it) {
  if (!S.running || it === S.active) return;
  release();
  if (it.container === 'trunk') {
    if (hasLoadOnTop(it)) toast('위에 짐이 있어요. 빼내면 윗짐이 무너질 수 있어요', 'warn');
    it.container = null;
  } else {
    it.container = null;
    const [sx] = sizeOf(it);
    it.x = Math.max(0, Math.floor((W - sx) / 2)); it.y = 0; it.z = D + 1;
    while (hit(boxOf(it), it) && it.y < H + LIFT) it.y++;
    if (hit(boxOf(it), it)) { it.yaw = 0; it.stand = 0; it.x = 0; it.y = 0; }
    [it.sx, it.sy, it.sz] = sizeOf(it);
    it.mesh.position.copy(S.world.cellPos(it, it.x, it.y, D + 6));
  }
  S.active = it; it.mesh.visible = true;
  drawPile(); status();
}

function release() {
  const a = S.active; if (!a) return;
  if (a.z < D && !hit(boxOf(a, { y: restY(a) }), a)) drop(true);
  else toPile(true);
}

function move(dx, dy, dz) {
  const a = S.active; if (!a || !S.running) return;
  const b = boxOf(a, { x: a.x + dx, y: a.y + dy, z: a.z + dz });
  if (hit(b, a)) { toast(dy > 0 ? '위가 막혀 있어요' : '더 이상 못 가요'); return; }
  a.x = b.x; a.y = b.y; a.z = b.z;
  settle(true); drawPile(); status();
}

function turn(kind) {
  const a = S.active; if (!a || !S.running) return;
  const o = kind === 'yaw' ? { yaw: a.yaw ? 0 : 1 } : { stand: (a.stand + 1) % 3 };
  const tryB = boxOf(a, o);
  tryB.x = Math.min(tryB.x, W - tryB.sx);
  for (let up = 0; up <= 3; up++) {
    const b = { ...tryB, y: tryB.y + up };
    if (!hit(b, a)) { Object.assign(a, o, { x: b.x, y: b.y }); settle(true); status(); return; }
  }
  toast('공간이 좁아서 돌릴 수 없어요');
}

function drop(quiet) {
  const a = S.active; if (!a) return;
  if (a.z >= D) { if (!quiet) toast('트렁크 안쪽으로 더 밀어 넣어 주세요 (조이스틱 위)'); return false; }
  a.y = restY(a); a.container = 'trunk'; S.active = null;
  settle(false);
  if (!quiet && isOut(a)) toast('트렁크 공간을 벗어났어요! 이대로는 문이 안 닫혀요', 'bad');
  drawPile(); status();
  return true;
}

function toPile(quiet) {
  const a = S.active; if (!a) return;
  a.container = null; a.mesh.visible = false; S.active = null;
  a.yaw = 0; a.stand = 0;
  settle(!quiet);
  drawPile(); status();
}

function toRoof() {
  const a = S.active; if (!a || !S.setup.roof) return;
  const roofItems = S.items.filter(i => i.container === 'roof');
  for (const yaw of [0, 1]) for (const stand of [0, 1, 2]) {
    const [sx, sy, sz] = sizeOf(a, yaw, stand);
    for (let y = 0; y + sy <= RHh; y++) for (let z = 0; z + sz <= RD; z++) for (let x = 0; x + sx <= RW; x++) {
      const b = { x, y, z, sx, sy, sz };
      if (roofItems.some(o => overlap(b, boxOf(o)))) continue;
      if (y > 0 && !roofItems.some(o => overlap({ ...b, y: y - 1 }, boxOf(o)))) continue;
      Object.assign(a, { yaw, stand, x, y, z, container: 'roof' });
      S.active = null; settle(true); drawPile(); status(); toast('루프박스에 실었어요');
      return;
    }
  }
  toast('루프박스에 자리가 없어요');
}

function finish() {
  if (!S.running) return;
  if (S.active) { toast('이동 중인 짐을 먼저 내려놓으세요'); return; }
  const left = S.items.filter(i => i.required && !i.container);
  if (left.length) { toast(`필수 장비 ${left.length}개가 아직 밖에 있어요`, 'bad'); return; }
  const outs = S.items.filter(i => i.container === 'trunk' && isOut(i));
  if (outs.length) { toast(`튀어나온 짐 ${outs.length}개 때문에 문이 안 닫혀요`, 'bad'); return; }
  S.running = false; S.over = true; status();
  $('ctrl').classList.add('off');
  S.world.home('rear');
  S.world.closeAndDrive(() => result(true));
}

function result(win) {
  const s = S.setup;
  const optN = S.items.filter(i => !i.required && i.container).length;
  const vol = S.items.filter(i => i.container === 'trunk').reduce((a, i) => a + i.base[0] * i.base[1] * i.base[2], 0);
  const fill = Math.round(vol / (W * D * H) * 100);
  const mult = { easy: 1, normal: 1.4, hard: 2 }[s.diff];
  const left = Math.max(0, Math.ceil(S.time));
  const score = win ? Math.round((1000 + left * 10 + optN * 150 + fill * 5 - S.collapses * 50) * mult) : 0;
  const coins = win ? Math.round((60 + left / 2 + optN * 20) * mult) : 10;
  setCoins(S.coins + coins);
  const best = store.get('best_' + s.diff, 0);
  if (score > best) store.set('best_' + s.diff, score);
  $('modalCard').innerHTML = win ? `
    <h2>출발! 캠핑장으로</h2>
    <p class="score">${score.toLocaleString()}<small>점</small></p>
    <ul class="res">
      <li><span>남은 시간</span><b>${fmt(left)}</b></li>
      <li><span>선택 장비</span><b>${optN}개</b></li>
      <li><span>트렁크 채움</span><b>${fill}%</b></li>
      <li><span>무너짐</span><b>${S.collapses}회</b></li>
      <li><span>획득 코인</span><b>+${coins}</b></li>
    </ul>
    <p class="best">${score > best ? '최고 기록 달성!' : `최고 기록 ${best.toLocaleString()}점`}</p>
    <div class="btns"><button id="again" class="big">새로 뽑기</button><button id="retry">같은 세팅 다시</button></div>` : `
    <h2>시간 초과</h2>
    <p>아직 짐을 다 싣지 못했어요. 무거운 짐을 아래에, 긴 짐을 벽 쪽에 먼저 놓아 보세요.</p>
    <ul class="res"><li><span>위로 코인</span><b>+${coins}</b></li></ul>
    <div class="btns"><button id="retry" class="big">같은 세팅 다시</button><button id="again">새로 뽑기</button></div>`;
  $('modal').hidden = false;
}

function tick(dt) {
  if (!S.items.length) return;
  if (S.running) {
    S.time -= dt;
    if (S.time <= 0) { S.time = 0; S.running = false; S.over = true; release(); status(); result(false); }
    drawTimer();
  }
  const w = S.world, t = performance.now() / 1000;
  for (const it of S.items) {
    if (!it.container && it !== S.active) continue;
    const b = boxOf(it);
    it.sx = b.sx; it.sy = b.sy; it.sz = b.sz;
    const target = w.cellPos(it, it.x, it.y, it.z);
    if (Number.isFinite(it.mesh.position.x)) it.mesh.position.lerp(target, Math.min(1, dt * 14));
    else it.mesh.position.copy(target);
    w.orient(it.mesh, it);
    const { mats, edge } = it.mesh.userData;
    let hexC = 0, k = 0;
    if (it === S.active) { hexC = (it.z < D && !isOutAt(it)) ? 0x1d6b3c : 0x7a1010; k = .45 + Math.sin(t * 6) * .2; }
    else if (it.container === 'trunk' && isOut(it)) { hexC = 0xaa0000; k = .5 + Math.sin(t * 8) * .45; }
    edge.visible = it === S.active;
    if (it._hex !== hexC || hexC) { for (const m of mats) { if (hexC) { m.emissive.setHex(hexC); m.emissiveIntensity = k; } else { m.emissive.setHex(m.userData.e0[0]); m.emissiveIntensity = m.userData.e0[1]; } } it._hex = hexC; }
  }
  const a = S.active, g = S.ghost;
  if (a && a.z < D) {
    const y = restY(a);
    const p = w.cellPos(a, a.x, y, a.z);
    g.visible = true; g.position.copy(p); g.scale.set(a.sx, a.sy, a.sz);
    g.material.color.setHex(isOutAt(a, y) ? 0xff4d4d : 0x7dffb0);
  } else if (g) g.visible = false;
}
function isOutAt(it, y = restY(it)) { const b = boxOf(it, { y }); return b.y + b.sy > H || b.z + b.sz > D; }

/* ---------- 입력 ---------- */
function bindView() {
  const cv = S.world.renderer.domElement;
  let p0 = null;
  cv.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', e => {
    if (!p0) return;
    const moved = Math.hypot(e.clientX - p0.x, e.clientY - p0.y), dt = performance.now() - p0.t;
    p0 = null;
    if (moved > 8 || dt > 400 || !S.running) return;
    const meshes = S.items.filter(i => i.mesh.visible).map(i => i.mesh);
    const m = S.world.pick(e.clientX, e.clientY, meshes);
    if (m) select(m.userData.item);
  });
}

function repeat(el, fn) {
  let iv, to;
  const stop = () => { clearTimeout(to); clearInterval(iv); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); fn(); to = setTimeout(() => iv = setInterval(fn, 140), 320); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, stop);
}

function bindStick() {
  const st = $('stick'), kn = $('knob');
  let v = null, iv, to;
  const R = 42;
  const step = () => {
    if (!v || Math.hypot(v.x, v.y) < .45) return;
    const [dx, dz] = S.world.stickToAxis(v.x, v.y);
    move(dx, 0, dz);
  };
  const set = e => {
    const r = st.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l; }
    kn.style.transform = `translate(${x}px,${y}px)`;
    v = { x: x / R, y: y / R };
  };
  st.addEventListener('pointerdown', e => {
    e.preventDefault(); st.setPointerCapture(e.pointerId); set(e);
    step(); to = setTimeout(() => iv = setInterval(step, 150), 300);
  });
  st.addEventListener('pointermove', e => { if (v) set(e); });
  const end = () => { v = null; kn.style.transform = ''; clearTimeout(to); clearInterval(iv); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(ev, end);
}

function bind() {
  drawReels(placeholderRows());
  document.querySelectorAll('#diff button').forEach(b => {
    b.classList.toggle('sel', b.dataset.d === S.diff);
    b.setAttribute('aria-checked', b.dataset.d === S.diff);
    b.onclick = () => {
      S.diff = b.dataset.d; store.set('diff', S.diff);
      document.querySelectorAll('#diff button').forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); });
      $('after').hidden = true; $('lever').textContent = '레버 당기기';
      drawReels(placeholderRows());
    };
  });
  $('lever').onclick = spin;
  $('shop').onclick = e => { const b = e.target.closest('button[data-s]'); if (b) buy(b.dataset.s); };
  $('go').onclick = () => enterGame();
  $('start').onclick = () => { $('startCover').hidden = true; S.running = true; status(); toast('짐을 눌러서 트렁크로 옮기세요'); };
  $('done').onclick = finish;
  $('pile').onclick = e => {
    const b = e.target.closest('.gear'); if (!b) return;
    if (!S.running) { toast('먼저 시작 버튼을 눌러 주세요'); return; }
    select(S.items[+b.dataset.i]);
  };
  document.querySelectorAll('.views button').forEach(b => b.onclick = () => S.world.home(b.dataset.v));
  const acts = { up: () => move(0, 1, 0), down: () => move(0, -1, 0) };
  document.querySelectorAll('.ud button').forEach(b => repeat(b, acts[b.dataset.a]));
  document.querySelectorAll('.acts button').forEach(b => b.onclick = () => ({
    yaw: () => turn('yaw'), stand: () => turn('stand'), drop: () => drop(), out: () => toPile(), roof: toRoof,
  })[b.dataset.a]());
  bindStick();
  $('modal').onclick = e => {
    if (e.target.id === 'retry') { $('modal').hidden = true; enterGame(true); }
    if (e.target.id === 'again') {
      $('modal').hidden = true;
      document.querySelectorAll('.screen').forEach(x => x.classList.remove('on'));
      $('setup').classList.add('on'); $('after').hidden = true; $('lever').textContent = '레버 당기기';
      drawReels(placeholderRows()); window.scrollTo(0, 0);
    }
  };
  // 키보드 (PC)
  addEventListener('keydown', e => {
    if (!S.running || !S.active) return;
    const k = e.key;
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (dirs[k]) { e.preventDefault(); const [dx, dz] = S.world.stickToAxis(...dirs[k]); move(dx, 0, dz); }
    else if (k === 'w' || k === 'W') move(0, 1, 0);
    else if (k === 's' || k === 'S') move(0, -1, 0);
    else if (k === 'r' || k === 'R') turn('yaw');
    else if (k === 't' || k === 'T') turn('stand');
    else if (k === ' ' || k === 'Enter') { e.preventDefault(); drop(); }
    else if (k === 'Backspace' || k === 'Delete') toPile();
  });
}
bind();

window.__game = S; // 디버그용
window.__api = { select, move, drop, toPile, turn, finish, toRoof, buy, hit, restY, boxOf, sizeOf, dims: () => [W, D, H] };
