// 3D Camp Fit - 게임 진행
import { CARS, CAR_COLORS, GEAR, OPTIONAL, SHOP, ROOFBOX, applyCatalog } from './data.js?v=1231a';
import { initAdmin } from './admin.js?v=1231a';
import { playIntro } from './intro.js?v=1231a';
import { startAccount, nextLevel, unlocked, allCleared, MAX_LEVEL, profileFields, readProfile } from './account.js?v=1231a';
import { World, FLOOR, makeItemMesh, thumbnail, carThumb, THREE } from './scene.js?v=1231a';
import { wellsFor, wellsVolOf } from './pack.js?v=1231a';
import { initMyCamp } from './mycamp.js?v=1231a';
import { initStory } from './story.js?v=1231a';
import { initTrend } from './trend.js?v=1231a';

const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const cells = cm => Math.max(1, Math.ceil(cm / 10 - .05));
const OUT = 9; // 트렁크 뒤쪽 대기 공간 (칸)
const LIFT = 5; // 천장 위로 들어올릴 수 있는 칸

const S = {
  level: 1, cur: 0, coins: 0,
  prog: null, be: null, // 로그인한 사람의 진행 기록, 저장소
  setup: null, items: [], active: null, running: false, time: 0, world: null,
};

/* ---------- 진행 기록 저장 ---------- */
let saving = Promise.resolve(), saveAgain = false, saveBusy = false;
function save() {
  if (!S.prog || !S.be) return;
  if (saveBusy) { saveAgain = true; return; }
  saveBusy = true;
  saving = S.be.save(S.prog).catch(() => toast('기록을 저장하지 못했어요. 인터넷 연결을 확인해 주세요', 'bad'))
    .finally(() => { saveBusy = false; if (saveAgain) { saveAgain = false; save(); } });
}
function setCoins(n) { S.coins = n; if (S.prog) { S.prog.coins = n; save(); } $('coinN').textContent = n; }

/* ---------- 레벨 ---------- */
const CAT_ORDER = ['tent', 'chair', 'table', 'bed', 'cooler', 'tarp', 'fire', 'kitchen', 'climate'];
function levelCfg(lv) {
  return {
    categories: ((c) => [c[0], 'storage', ...c.slice(1)])(CAT_ORDER.slice(0, Math.min(9, 4 + Math.ceil(lv / 2)))), // 수납박스는 모든 단계 필수
    optional: lv < 3 ? 0 : lv < 6 ? 1 : lv < 9 ? 2 : 3,
    fill: Math.min(.68, .3 + (lv - 1) * .042),
    time: 250 - (lv - 1) * 15,
  };
}
const REROLL = 20; // 다시하기 비용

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
  rows.forEach(r => { if (r.kind === 'gear') for (let i = 0; i < r.n; i++) srcs.push({ ...r.src }); });
  return srcs;
}

function carDims(car, fi) { return car.folds[fi].dims.map(v => Math.round(v / 10)); }

function rollGear(cid) {
  const cat = GEAR.find(g => g.id === cid);
  const br = pick(cat.brands), pr = pick(br.products), op = pick(pr.options);
  return {
    kind: 'gear', id: cid, label: cat.name, vals: [br.brand, pr.name, op.label], n: op.n || 1,
    pools: [cat.brands.map(b => b.brand), cat.brands.flatMap(b => b.products.map(p => p.name)), cat.brands.flatMap(b => b.products.flatMap(p => p.options.map(o => o.label)))],
    src: { key: cid, cat: cid, catName: cat.name, brand: br.brand, product: pr.name, option: op.label, d: op.d, kg: op.kg, required: true, color: cat.color, glyph: cat.glyph },
  };
}
function rollOpt(i, used) {
  const o = pick(OPTIONAL.filter(x => !used.includes(x.name)));
  return {
    kind: 'gear', id: 'opt' + i, label: '선택 장비', optional: true, vals: [o.brand, o.name, '보너스'], n: 1,
    pools: [OPTIONAL.map(x => x.brand), OPTIONAL.map(x => x.name), ['보너스', '선택', '있으면 좋음']],
    src: { key: 'opt' + i, cat: 'opt', catName: '선택 장비', brand: o.brand, product: o.name, option: '선택', d: o.d, kg: o.kg, required: false, color: o.color, glyph: o.glyph },
  };
}

function newSetup(lv) {
  const cfg = levelCfg(lv);
  const rows = cfg.categories.map(rollGear);
  for (let i = 0; i < cfg.optional; i++) rows.push(rollOpt(i, rows.map(r => r.vals[1])));
  const setup = { level: lv, rows, bonusTime: 0, roof: false, lite: [] };
  chooseCar(setup);
  return setup;
}

function itemsVolume(setup) {
  return expandRows(setup.rows).reduce((s, r) => { const it = makeItem(r, 0); return s + it.base[0] * it.base[1] * it.base[2]; }, 0);
}
const sorted = a => a.slice().sort((x, y) => y - x);
function fits(srcD, car, fi) {
  const b = sorted([cells(srcD[0]), cells(srcD[1]), cells(srcD[2])]), sp = sorted(carDims(car, fi));
  return b[0] <= sp[0] && b[1] <= sp[1] && b[2] <= sp[2];
}

function chooseCar(setup, avoid) {
  const cfg = levelCfg(setup.level);
  const V = itemsVolume(setup);
  const srcs = expandRows(setup.rows);
  const cands = [];
  CARS.forEach(car => car.folds.forEach((f, fi) => {
    if (!srcs.every(s => fits(s.d, car, fi))) return;
    const [W, D, H] = carDims(car, fi);
    cands.push({ car, fi, r: V / (W * D * H - wellsVolOf(f.wells || [])) });
  }));
  cands.sort((a, b) => Math.abs(a.r - cfg.fill) - Math.abs(b.r - cfg.fill));
  let top = cands.slice(0, 5);
  if (avoid && top.length > 1) top = top.filter(c => c.car !== avoid);
  const c = pick(top);
  setup.car = c.car; setup.fi = c.fi; setup.color = c.car.color;
  const old = setup.rows.find(r => r.kind === 'car');
  const carRow = { kind: 'car', id: 'car', label: '차량', vals: [c.car.maker, c.car.model, c.car.folds[c.fi].label], done: old?.done, at: 0,
    pools: [[...new Set(CARS.map(x => x.maker))], CARS.map(x => x.model), [...new Set(CARS.flatMap(x => x.folds.map(f => f.label)))]] };
  setup.rows = [carRow, ...setup.rows.filter(r => r.kind !== 'car')];
}

function rerollRow(s, ri) {
  const r = s.rows[ri];
  // 다시 뽑으면 그 영역에 쓴 상점 아이템(시트 추가 폴딩, 경량 교환)은 취소하고 코인을 돌려줘요
  const refund = id => { delete s.bought[id]; setCoins(S.coins + SHOP.find(x => x.id === id).cost); toast(`${SHOP.find(x => x.id === id).name}은 취소되고 코인을 돌려받았어요`); };
  if (r.kind === 'car' && s.bought?.fold) refund('fold');
  if (s.bought?.lite?.row === r.id) { s.lite = s.lite.filter(x => x !== s.bought.lite.lite.product); refund('lite'); }
  if (r.kind === 'car') { chooseCar(s, s.car); return; }
  let nr;
  for (let k = 0; k < 30; k++) {
    nr = r.optional ? rollOpt(ri, s.rows.map(x => x.vals[1])) : rollGear(r.id);
    nr.id = r.id; nr.src.key = r.src.key;
    if (!s.rows[0].done || fits(nr.src.d, s.car, s.fi)) break;
  }
  s.rows[ri] = nr;
}

/* ---------- 슬롯머신 ---------- */
const RH = 80;
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const fmtT = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

function rowImage(r) {
  const s = S.setup;
  if (r.kind === 'car') return carThumb(s.car, s.fi, s.color);
  const k = r.src.cat + r.src.product + r.src.option;
  S.thumbs ||= {};
  return S.thumbs[k] ||= thumbnail(makeItem(r.src, 0));
}

function rowSpec(r) {
  const s = S.setup;
  if (r.kind === 'car') {
    const [W, D, H] = s.car.folds[s.fi].dims;
    return { title: `${s.car.maker} ${s.car.model}`, sub: `${s.car.type} · ${s.car.folds[s.fi].label}`, spec: `적재공간 ${W}×${D}×${H}cm · 약 ${Math.round(W * D * H / 1000).toLocaleString()}L (추정)` };
  }
  const x = r.src;
  return { title: `${x.brand} ${x.product}`, sub: `${r.label} · ${x.option}`, spec: `${x.d.join('×')}cm · ${x.kg}kg${r.n > 1 ? ` × ${r.n}개` : ''}` };
}

// 가로 줄에서 선택된 칸을 가운데로 (세로 스크롤은 건드리지 않아요)
function centerX(box, sel) {
  const el = box.querySelector(sel); if (!el) return;
  box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
}

function drawLevels() {
  const p = S.prog;
  $('levels').innerHTML = Array.from({ length: MAX_LEVEL }, (_, i) => {
    const l = i + 1, done = p?.cleared.includes(l), open = p ? unlocked(p, l) : l === 1;
    const cls = [S.level === l ? 'sel' : '', done ? 'clear' : '', open ? '' : 'lock'].join(' ');
    return `<button data-l="${l}" class="${cls}" aria-pressed="${S.level === l}"${open ? '' : ' aria-disabled="true"'}>${done ? '✓ ' : open ? '' : '🔒 '}${l}단계</button>`;
  }).join('');
  centerX($('levels'), '.sel');
  const cfg = levelCfg(S.level), s = S.setup;
  $('lvinfo').textContent = `${S.level}단계 · ⏱ ${fmtT(cfg.time + (s?.bonusTime || 0))} · 장비 ${cfg.categories.length}종${cfg.optional ? ` + 선택 ${cfg.optional}` : ''} · 채움 ${Math.round(cfg.fill * 100)}%`;
}

function drawChips() {
  $('chips').innerHTML = S.setup.rows.map((r, i) => `<button data-r="${i}" class="${r.done ? 'done' : ''}${i === S.cur ? ' cur' : ''}${r.optional ? ' opt' : ''}">${esc(r.kind === 'car' ? '차량' : r.optional ? '선택' + (i - S.setup.rows.findIndex(x => x.optional) + 1) : r.label)}</button>`).join('');
  centerX($('chips'), '.cur');
}

function drawMachine() {
  const r = S.setup.rows[S.cur];
  $('typeName').textContent = r.kind === 'car' ? '차량' : r.optional ? '선택장비' : r.label;
  if (r.done) {
    $('picBox').innerHTML = `<img src="${rowImage(r)}" alt="">`;
    $('picBox').classList.add('has');
  } else { $('picBox').innerHTML = '<span>?</span>'; $('picBox').classList.remove('has'); }
  [0, 1, 2].forEach(ci => {
    const el = $('r' + ci);
    el.style.transition = 'none'; el.style.transform = 'none';
    el.innerHTML = `<div>${r.done ? esc(r.vals[ci]) : (r.kind === 'car' ? ['제조사', '차량명', '폴딩'] : ['브랜드', '제품', '옵션'])[ci]}</div>`;
    el.parentElement.classList.toggle('blank', !r.done);
  });
  drawButtons();
}

function drawPicked(dropId) {
  const drops = dropId instanceof Set ? dropId : new Set([dropId]);
  const rows = S.setup.rows.filter(r => r.done);
  const car = rows.filter(r => r.kind === 'car'), rest = rows.filter(r => r.kind !== 'car').sort((a, b) => b.at - a.at);
  const list = [...car, ...rest];
  $('picked').innerHTML = list.length ? list.map(r => {
    const sp = rowSpec(r);
    return `<div class="pk${r.kind === 'car' ? ' car' : ''}${drops.has(r.id) ? ' drop' : ''}">
      <img src="${rowImage(r)}" alt=""><div><small>${esc(sp.sub)}</small><b>${esc(sp.title)}</b><span>${esc(sp.spec)}</span>${r.kind === 'car' ? `<p class="pkColors" aria-label="차량 색상">${CAR_COLORS.map(c => `<button data-color="${c.hex}" title="${esc(c.name)}" class="${c.hex === S.setup.color ? 'on' : ''}" style="background:${c.hex}"></button>`).join('')}</p>` : ''}</div></div>`;
  }).join('') : '<p class="empty">슬롯머신을 돌리면 선택된 차량과 장비가 여기에 쌓여요.</p>';
}

function drawSetup(dropId) { drawLevels(); drawChips(); drawMachine(); drawPicked(dropId); drawShop(); }

function resetSetup() {
  S.setup = newSetup(S.level); S.cur = 0; S.spinning = false;
  drawSetup();
}

function drawButtons() {
  const rows = S.setup.rows, r = rows[S.cur], all = rows.every(x => x.done);
  $('rowNo').textContent = `${S.cur + 1} / ${rows.length}`;
  $('spinBtn').disabled = S.spinning || all;
  const label = all ? '완료' : rows.some(x => x.done) ? '다음 선택' : '선택';
  $('spinBtn').querySelector('span').textContent = label; $('spinBtn').setAttribute('aria-label', label);
  $('againBtn').disabled = S.spinning || !r.done;
  $('againBtn').querySelector('small').textContent = all ? '처음' : `−${REROLL}`;
  $('againBtn').setAttribute('aria-label', all ? '처음부터 다시 고르기' : '다시 뽑기');
  $('go').disabled = !all || S.spinning;
  $('go').classList.toggle('ready', all && !S.spinning);
}

// 진짜 슬롯머신처럼: 레버가 내려간 뒤 3칸이 함께 위아래로 굴러가다가
// 2초 뒤 1칸, 1초 뒤 2칸, 1초 뒤 3칸이 순서대로 천천히 멈춰요.
// (CSS 애니메이션이 아니라 JS로 움직여서, 기기의 '애니메이션 줄이기' 설정과 상관없이 보여요)
function spinReels(r, done) {
  const START = 400, DECEL = 900;
  const stops = [START + 2000, START + 3000, START + 4000]; // 칸이 완전히 멈추는 시각
  const SPEED = 11 * RH / 1000; // 초당 11칸이 지나가는 속도
  const t0 = performance.now();
  const reels = r.vals.map((v, ci) => {
    const el = $('r' + ci), reel = el.parentElement;
    reel.classList.remove('blank', 'hit');
    const T = stops[ci] - START;
    const n = Math.max(4, Math.round((SPEED * (T - DECEL) + SPEED * DECEL / 3) / RH)) + 1;
    const list = Array.from({ length: n - 1 }, (_, k) => k === 0 ? el.lastElementChild?.textContent || pick(r.pools[ci]) : pick(r.pools[ci])).concat(v);
    el.innerHTML = list.map(x => `<div>${esc(x)}</div>`).join('');
    el.style.transition = 'none'; el.style.transform = 'translateY(0)'; el.style.filter = '';
    const F = (n - 1) * RH, v0 = F / ((T - DECEL) + DECEL / 3), F1 = v0 * (T - DECEL);
    return { el, reel, ci, T, F, F1, v0, stopped: false };
  });
  const frame = now => {
    const t = now - t0 - START;
    let running = false;
    for (const R of reels) {
      if (R.stopped) continue;
      let y, fast;
      if (t <= 0) { y = 0; fast = false; }
      else if (t < R.T - DECEL) { y = R.v0 * t; fast = true; }
      else if (t < R.T) { const u = (t - (R.T - DECEL)) / DECEL; y = R.F1 + (R.F - R.F1) * (1 - (1 - u) ** 3); fast = u < .45; }
      else if (t < R.T + 260) { const k = (t - R.T) / 260; y = R.F + Math.sin(k * Math.PI * 2) * 7 * (1 - k); fast = false; } // 멈출 때 살짝 튕김
      else {
        y = R.F; R.stopped = true;
      }
      if (R.stopped) {
        // 멈춘 뒤에는 이동값과 흐림을 모두 없애서 글자가 또렷하게 보이게
        const last = R.el.lastElementChild;
        R.el.replaceChildren(last);
        R.el.style.transform = 'none'; R.el.style.filter = 'none';
        R.reel.classList.remove('blur');
        continue;
      }
      if (!R.stopped && t >= R.T && !R.landed) { R.landed = true; R.reel.classList.add('hit'); burst('spark', 20 + R.ci * 30, 30, 8); }
      R.el.style.transform = `translateY(${-y}px)`;
      R.reel.classList.toggle('blur', fast);
      if (!R.stopped) running = true;
    }
    if (running) requestAnimationFrame(frame);
    else setTimeout(done, 300);
  };
  requestAnimationFrame(frame);
}

// 슬롯머신 테두리 전구 (둥근 지붕 + 양옆 + 바닥)
function makeBulbs() {
  const pts = [];
  for (let k = 0; k <= 12; k++) { const a = Math.PI * (1 - k / 12); pts.push([50 + 47 * Math.cos(a), 31 - 28 * Math.sin(a)]); }
  for (let k = 1; k <= 5; k++) pts.push([97, 31 + k * 11]);
  for (let k = 1; k <= 7; k++) pts.push([97 - k * 94 / 8, 97]);
  for (let k = 5; k >= 1; k--) pts.push([3, 31 + k * 11]);
  $('bulbs').innerHTML = pts.map(([x, y], i) => `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;animation-delay:${(-(i % 3) * 0.4).toFixed(2)}s"></i>`).join('');
}
// 칸이 멈출 때 반짝, 다 멈추면 코인이 튀어요
function burst(kind, x, y, n) {
  const fx = $('slotFx'); if (!fx) return;
  for (let k = 0; k < n; k++) {
    const e = document.createElement('i'); e.className = kind;
    const a = Math.random() * Math.PI * 2, d = kind === 'coin' ? 70 + Math.random() * 90 : 20 + Math.random() * 30;
    e.style.left = x + '%'; e.style.top = y + '%';
    e.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    e.style.setProperty('--dy', `${Math.sin(a) * d * (kind === 'coin' ? .6 : 1) + (kind === 'coin' ? 60 : 0)}px`);
    e.style.animationDelay = `${Math.random() * (kind === 'coin' ? .25 : .05)}s`;
    fx.appendChild(e); setTimeout(() => e.remove(), 1500);
  }
}

function pullLever() {
  const lever = $('lever'), slot = $('slot');
  lever.classList.remove('pull'); slot.classList.remove('kick');
  void lever.offsetWidth;
  lever.classList.add('pull'); slot.classList.add('kick');
  $('spinBtn').classList.add('press'); setTimeout(() => $('spinBtn').classList.remove('press'), 160);
}

// again=true 이면 지금 영역을 다시 뽑아요 (코인 차감)
function spin(again = false) {
  if (S.spinning) return;
  if (again !== true && $('allTog').checked) return spinAll(); // 전체 On: 남은 영역을 한꺼번에
  const s = S.setup;
  if (again === true && s.rows.every(x => x.done)) {
    // 모두 정해진 뒤의 '다시' = 처음부터 (코인 없이 전부 비우기)
    resetSetup(); toast('처음부터 다시 골라요');
    return;
  }
  if (again === true) {
    if (!s.rows[S.cur].done) return;
    if (S.coins < REROLL) { toast(`코인이 부족해요 (다시하기 ${REROLL}코인)`, 'bad'); return; }
    setCoins(S.coins - REROLL);
    rerollRow(s, S.cur);
    s.rows[S.cur].done = false;
  } else if (s.rows[S.cur].done) {
    if (s.rows.every(x => x.done)) return;
    nextRow();
  }
  const ri = S.cur, r = s.rows[ri];
  S.spinning = true; drawButtons();
  pullLever();
  $('slot').classList.add('spinning');
  $('picBox').innerHTML = '<span>?</span>'; $('picBox').classList.remove('has');
  spinReels(r, () => {
    r.done = true; r.at = Date.now(); S.spinning = false;
    $('slot').classList.remove('spinning');
    const slot = $('slot'); slot.classList.remove('won'); void slot.offsetWidth; slot.classList.add('won');
    setTimeout(() => slot.classList.remove('won'), 1700);
    burst('coin', 50, 35, 14);
    $('picBox').innerHTML = `<img src="${rowImage(r)}" alt="">`; $('picBox').classList.add('has', 'pop');
    setTimeout(() => $('picBox').classList.remove('pop'), 600);
    drawChips(); drawPicked(r.id); drawShop(); drawLevels(); drawButtons();
    if (s.rows.every(x => x.done)) toast('모든 선택 완료! 게임을 시작할 수 있어요');
  });
}

// 전체 On + 선택: 남은 영역을 한꺼번에 정해요. 슬롯에는 차량만 돌아가는 모습이 보이고, 결과 목록에는 모두 쌓여요.
function spinAll() {
  if (S.spinning) return;
  const s = S.setup, rows = s.rows;
  if (rows.every(x => x.done)) return;
  // 지금 고를 차례인 영역을 슬롯에 보여 주고, 멈추면 남은 영역도 모두 정해요
  if (rows[S.cur].done) nextRow();
  const show = rows[S.cur];
  const rest = rows.filter(x => x !== show && !x.done);
  drawChips(); drawMachine();
  S.spinning = true; drawButtons();
  pullLever();
  $('slot').classList.add('spinning');
  $('picBox').innerHTML = '<span>?</span>'; $('picBox').classList.remove('has');
  spinReels(show, () => {
    const now = Date.now(), ids = new Set([show.id]);
    rest.forEach((r, k) => { r.done = true; r.at = now + k; ids.add(r.id); });
    show.done = true; show.at = now - 1;
    S.spinning = false;
    $('slot').classList.remove('spinning');
    const slot = $('slot'); slot.classList.remove('won'); void slot.offsetWidth; slot.classList.add('won');
    setTimeout(() => slot.classList.remove('won'), 1700);
    burst('coin', 50, 35, 24);
    $('picBox').innerHTML = `<img src="${rowImage(show)}" alt="">`; $('picBox').classList.add('has', 'pop');
    setTimeout(() => $('picBox').classList.remove('pop'), 600);
    drawChips(); drawPicked(ids); drawShop(); drawLevels(); drawButtons();
    toast(`전체 선택 완료! 남은 ${rest.length + 1}개 영역이 한꺼번에 정해졌어요`);
  });
}

function nextRow() {
  const rows = S.setup.rows;
  for (let k = 1; k <= rows.length; k++) { const i = (S.cur + k) % rows.length; if (!rows[i].done) { S.cur = i; break; } }
  drawChips(); drawMachine();
}

// 상점: 밝은 상자 = 고를 수 있음, 누르면 어두워지며 '선택됨' (다시 누르면 취소하고 코인 돌려받기)
function shopState(id) {
  const s = S.setup;
  if (s.bought?.[id]) return 'on';
  if (id === 'fold' && s.fi >= s.car.folds.length - 1) return '더 접을 수 없어요';
  if (id === 'lite' && !s.rows.some(r => r.kind === 'gear' && r.done && !r.src.lite)) return '장비를 고른 뒤 가능';
  if (S.coins < SHOP.find(x => x.id === id).cost) return '코인 부족';
  return '';
}
function drawShop() {
  $('shop').innerHTML = SHOP.map(it => {
    const st = shopState(it.id), on = st === 'on', off = st && !on;
    return `<button data-s="${it.id}" class="${on ? 'on' : ''}${off ? ' na' : ''}" ${off ? 'disabled' : ''} aria-pressed="${on}"><b>${it.name}</b><span>${it.desc}</span><em>${off ? st : it.cost + ' 코인'}</em>${on ? '<i class="picked">✓ 선택됨</i>' : ''}</button>`;
  }).join('');
}
function buy(id) {
  const it = SHOP.find(x => x.id === id), s = S.setup;
  s.bought ||= {};
  const st = shopState(id);
  let drop;
  if (st === 'on') { // 선택 취소: 되돌리고 코인 돌려받기
    const b = s.bought[id]; delete s.bought[id];
    setCoins(S.coins + it.cost);
    if (id === 'roof') s.roof = false;
    if (id === 'time') s.bonusTime -= 30;
    if (id === 'fold' && b.car === s.car && s.fi > 0) { s.fi--; s.rows[0].vals[2] = s.car.folds[s.fi].label; drop = 'car'; }
    if (id === 'lite') {
      const r = s.rows.find(x => x.id === b.row);
      if (r && r.src === b.lite) { r.src = b.src; r.vals[1] = b.src.product; drop = r.id; }
      s.lite = s.lite.filter(x => x !== b.lite.product);
    }
    toast(`${it.name} 선택을 취소했어요 (+${it.cost} 코인)`);
    drawSetup(drop); return;
  }
  if (st) return;
  setCoins(S.coins - it.cost);
  if (id === 'roof') { s.roof = true; s.bought.roof = {}; }
  if (id === 'time') { s.bonusTime += 30; s.bought.time = {}; }
  if (id === 'fold') { s.fi++; s.rows[0].vals[2] = s.car.folds[s.fi].label; drop = 'car'; s.bought.fold = { car: s.car }; }
  if (id === 'lite') {
    const r = s.rows.filter(r => r.kind === 'gear' && r.done && !r.src.lite).sort((a, b) => b.src.d.reduce((x, y) => x * y) - a.src.d.reduce((x, y) => x * y))[0];
    const src = r.src;
    r.src = { ...src, lite: true, d: src.d.map(v => Math.round(v * .75)), kg: +(src.kg * .6).toFixed(1), product: '경량 ' + src.product };
    r.vals[1] = r.src.product; s.lite.push(r.src.product); drop = r.id;
    s.bought.lite = { row: r.id, src, lite: r.src };
  }
  toast(`${it.name} 선택!`);
  drawSetup(drop);
}

/* ---------- 게임 ---------- */
let W, D, H;
const RW = ROOFBOX[0], RD = ROOFBOX[1], RHh = ROOFBOX[2];

function enterGame(sameSetup) {
  const s = S.setup;
  showScreen('game');
  if (!S.world) {
    S.world = new World($('view'));
    S.world.onTick = tick;
    bindView();
  }
  const w = S.world;
  [W, D, H] = carDims(s.car, s.fi);
  S.wells = (s.car.folds[s.fi].wells || wellsFor(W, D, H)).map(x => ({ ...x }));
  w.resetCar(); w.buildCar(s.car, [W, D, H], S.wells, s.fi, s.color);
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
  S.time = s.practice ? 0 : levelCfg(s.level).time + s.bonusTime;
  S.collapses = 0;
  $('carchip').innerHTML = `<b>${esc(s.car.maker)} ${esc(s.car.model)}</b><span>${esc(s.car.folds[s.fi].label)} · ${s.car.folds[s.fi].dims.join('×')}cm</span>`;
  $('roofBtn').disabled = !s.roof;
  $('startInfo').innerHTML = s.practice ? `연습하기: 장비 <b>${S.items.length}개</b>를 시간 제한 없이 직접 실어 보세요.<br>아래 짐을 누르면 트렁크 앞으로 와요. 다 실으면 완료를 누르세요.` : `장비 <b>${S.items.length}개</b>를 <b>${fmt(S.time)}</b> 안에 싣고<br>완료를 눌러 트렁크를 닫으세요.${S.wells.length ? '<br><small>양옆의 회색 턱은 뒷바퀴 자리예요. 짐을 그 위에 올리거나 피해서 실으세요.</small>' : ''}`;
  $('startCover').hidden = false;
  $('ctrl').classList.add('off');
  drawTimer(); drawPile(); status();
}

function fmt(t) { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
function drawTimer() { $('timer').textContent = S.setup?.practice ? '연습' : fmt(S.time); $('timer').classList.toggle('urgent', S.running && S.time <= 20); }

function drawPile() {
  $('pile').innerHTML = S.items.map((it, i) => {
    const st = it === S.active ? 'active' : it.container || 'wait';
    const tag = { active: '이동 중', trunk: '적재', roof: '루프박스', wait: S.setup?.practice ? '대기' : it.required ? '필수' : '선택' }[st];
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
  for (const w of S.wells || []) if (overlap(b, w)) return true;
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
  } else placeFront(it);
  S.active = it; it.mesh.visible = true;
  drawPile(); status();
}

// 짐을 트렁크 앞(입구 바깥)에 처음 자세로 놓아요
function placeFront(it) {
  {
    it.container = null;
    const [sx] = sizeOf(it);
    it.x = Math.max(0, Math.floor((W - sx) / 2)); it.y = 0; it.z = D + 1;
    while (hit(boxOf(it), it) && it.y < H + LIFT) it.y++;
    if (hit(boxOf(it), it)) { it.yaw = 0; it.stand = 0; it.x = 0; it.y = 0; }
    [it.sx, it.sy, it.sz] = sizeOf(it);
    it.mesh.position.copy(S.world.cellPos(it, it.x, it.y, D + 6));
  }
}

// 다시: 지금 옮기는 짐을 트렁크 앞으로 다시 세팅
function againFront() {
  const a = S.active; if (!a || !S.running) return;
  a.yaw = 0; a.stand = 0; placeFront(a); settle(true); drawPile(); status();
}
// 리셋: 모든 짐을 원래 자리(아래 목록)로 (실수로 누르지 않게 두 번 눌러야 해요)
let resetArm = 0;
function resetAll() {
  if (!S.running) return;
  if (Date.now() - resetArm > 2500) { resetArm = Date.now(); toast('한 번 더 누르면 모든 짐이 원위치돼요', 'warn'); return; }
  resetArm = 0;
  for (const it of S.items) { it.container = null; it.mesh.visible = false; it.yaw = 0; it.stand = 0; }
  S.active = null; settle(true); drawPile(); status();
  toast('모든 짐을 원위치했어요');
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
  if (a.z >= D) { if (!quiet) toast('트렁크 안쪽으로 더 밀어 넣어 주세요 (화살표 ▲)'); return false; }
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
  if (left.length && !S.setup.practice) { toast(`필수 장비 ${left.length}개가 아직 밖에 있어요`, 'bad'); return; }
  const outs = S.items.filter(i => i.container === 'trunk' && isOut(i));
  if (outs.length) { toast(`튀어나온 짐 ${outs.length}개 때문에 문이 안 닫혀요`, 'bad'); return; }
  S.running = false; S.over = true; status();
  $('ctrl').classList.add('off');
  if (S.setup.practice && left.length) return practiceResult();
  S.world.home('rear');
  S.world.closeAndDrive(() => result(true));
}

function practiceResult() {
  const inN = S.items.filter(i => i.container).length, outN = S.items.length - inN;
  const vol = S.items.filter(i => i.container === 'trunk').reduce((a, i) => a + i.base[0] * i.base[1] * i.base[2], 0);
  const fill = Math.round(vol / (W * D * H - wellsVolOf(S.wells || [])) * 100);
  $('modalCard').innerHTML = `
    <h2>${outN ? '연습 끝!' : '다 실었어요! 출발 🚙'}</h2>
    <ul class="res">
      <li><span>실은 장비</span><b>${inN} / ${S.items.length}개</b></li>
      <li><span>트렁크 채움</span><b>${fill}%</b></li>
      <li><span>무너짐</span><b>${S.collapses}회</b></li>
    </ul>
    ${outN ? `<p>${outN}개는 싣지 못했어요. 시트를 더 접거나 짐을 바꿔 보세요.</p>` : ''}
    <div class="btns"><button id="retry" class="big">다시 연습하기</button><button id="toMy">My캠핑으로</button></div>`;
  openModal();
}
function result(win) {
  const s = S.setup;
  if (s.practice) return practiceResult();
  const optN = S.items.filter(i => !i.required && i.container).length;
  const vol = S.items.filter(i => i.container === 'trunk').reduce((a, i) => a + i.base[0] * i.base[1] * i.base[2], 0);
  const fill = Math.round(vol / (W * D * H - wellsVolOf(S.wells || [])) * 100);
  const mult = 1 + (s.level - 1) * .15;
  const left = Math.max(0, Math.ceil(S.time));
  const score = win ? Math.round((1000 + left * 10 + optN * 150 + fill * 5 - S.collapses * 50) * mult) : 0;
  const coins = win ? Math.round((60 + left / 2 + optN * 20) * mult) : 10;
  setCoins(S.coins + coins);
  const P = S.prog, best = P.best[s.level] || 0, firstClear = win && !P.cleared.includes(s.level);
  if (win) {
    if (score > best) P.best[s.level] = score;
    if (firstClear) P.cleared = [...P.cleared, s.level].sort((a, b) => a - b);
  }
  const certNew = win && allCleared(P) && !P.certAt;
  if (certNew) P.certAt = Date.now();
  save(); drawUser();
  const nl = s.level < MAX_LEVEL ? s.level + 1 : 0;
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
    <p class="best">${firstClear ? `${s.level}단계 완료!` : ''} ${score > best ? '최고 기록 달성!' : `최고 기록 ${best.toLocaleString()}점`}</p>
    <div class="btns">${certNew ? '<button id="cert" class="big">🎓 수료증 받기</button>' : ''}${nl ? `<button id="next" class="${certNew ? '' : 'big'}">${nl}단계 도전하기</button>` : ''}<button id="again" class="${certNew || nl ? '' : 'big'}">${nl ? '이 단계 새로 뽑기' : '새로 뽑기'}</button><button id="retry">같은 세팅 다시</button></div>` : `
    <h2>시간 초과</h2>
    <p>아직 짐을 다 싣지 못했어요. 무거운 짐을 아래에, 긴 짐을 벽 쪽에 먼저 놓아 보세요.</p>
    <ul class="res"><li><span>위로 코인</span><b>+${coins}</b></li></ul>
    <div class="btns"><button id="retry" class="big">같은 세팅 다시</button><button id="again">새로 뽑기</button></div>`;
  openModal();
}

function tick(dt) {
  if (!S.items.length) return;
  if (S.running && !S.setup.practice) {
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

function bind() {
  $('picked').addEventListener('click', e => {
    const b = e.target.closest('.pkColors button'); if (!b) return;
    S.setup.color = b.dataset.color; drawPicked();
  });
  $('levels').onclick = e => {
    const b = e.target.closest('button[data-l]'); if (!b || S.spinning) return;
    const l = +b.dataset.l;
    if (S.prog && !unlocked(S.prog, l)) { toast(`${l - 1}단계를 먼저 완료해야 열려요`, 'bad'); return; }
    S.level = l; resetSetup();
  };
  $('lever').onclick = () => spin(); $('spinBtn').onclick = () => spin(); $('againBtn').onclick = () => spin(true);
  $('chips').onclick = e => { const b = e.target.closest('button[data-r]'); if (!b || S.spinning) return; S.cur = +b.dataset.r; drawChips(); drawMachine(); };
  $('shop').onclick = e => { const b = e.target.closest('button[data-s]'); if (b) buy(b.dataset.s); };
  $('noticeBtn').onclick = showNotice;
  trend = initTrend({ CARS, getProg: () => S.prog, save });
  story = initStory({ getBe: () => S.be, getProg: () => S.prog, toast });
  myCamp = initMyCamp({ CARS, CAR_COLORS, GEAR, OPTIONAL, World, thumbnail, makeItemMesh, wellsFor, getProg: () => S.prog, save, toast, startPractice, getBe: () => S.be });
  $('tabbar').onclick = e => { const b = e.target.closest('button[data-tab]'); if (b && !S.spinning) showScreen(b.dataset.tab); };
  $('meBtn').onclick = showMe;
  admin = initAdmin({ el: $('admin'), getBe: () => S.be, toast, onApplied: (kind, c) => { if (c) applyCatalog({ [kind]: c }); } });
  $('adBack').onclick = () => history.back();
  resetSetup();
  $('go').onclick = () => enterGame();
  $('start').onclick = () => { $('startCover').hidden = true; S.running = true; status(); toast('짐을 눌러서 트렁크로 옮기세요'); };
  $('done').onclick = finish;
  $('pile').onclick = e => {
    const b = e.target.closest('.gear'); if (!b) return;
    if (!S.running) { toast('먼저 시작 버튼을 눌러 주세요'); return; }
    select(S.items[+b.dataset.i]);
  };
  document.querySelectorAll('.views button').forEach(b => b.onclick = () => S.world.home(b.dataset.v));
  // 누르고 있는 동안 반복: 처음 한 번 → 0.3초 뒤부터 계속 (방향이 바뀌면 바로 그쪽으로)
  const holdZone = (el, dirAt, step, show) => {
    let h = null;
    const stop = () => { if (!h) return; clearTimeout(h.to); clearInterval(h.iv); h = null; show(null); };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId); stop();
      h = { dir: dirAt(e, true), y0: e.clientY, onHandle: !!e.target.closest('.handle') };
      show(h.dir); if (h.dir) step(h.dir);
      h.to = setTimeout(() => { if (h) h.iv = setInterval(() => h?.dir && step(h.dir), 140); }, 300);
    });
    el.addEventListener('pointermove', e => {
      if (!h) return;
      const d = dirAt(e, false, h);
      if (d && d !== h.dir) { h.dir = d; show(d); step(d); } else if (!d && h.dir && h.onHandle) { h.dir = null; show(null); }
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, stop);
  };
  // 화살표 판: 판 어디를 눌러도 가장 가까운 방향으로
  const pad = $('ctrl').querySelector('.pad'), arrows = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  holdZone(pad, e => {
    const r = pad.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = (e.clientY - (r.top + r.height / 2)) * (r.width / r.height);
    if (Math.hypot(x, y) < r.width * .1) return null;
    return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : (y > 0 ? 'd' : 'u');
  }, d => { const [dx, dz] = S.world.stickToAxis(...arrows[d]); move(dx, 0, dz); },
  d => pad.querySelectorAll('.ar').forEach(a => a.classList.toggle('on', !!d && a.classList.contains(d))));
  // 이륙 레버: 칸의 윗부분 = 위, 아랫부분 = 아래. 손잡이를 잡고 밀어 올리거나 내려도 돼요
  const lv = $('lever2');
  holdZone(lv, (e, first, h) => {
    if (h?.onHandle || (first && e.target.closest('.handle'))) {
      if (first) return null;
      const dy = e.clientY - h.y0; return dy < -8 ? 'up' : dy > 8 ? 'down' : null;
    }
    const r = lv.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 ? 'up' : 'down';
  }, d => move(0, d === 'up' ? 1 : -1, 0),
  d => { lv.classList.toggle('up', d === 'up'); lv.classList.toggle('down', d === 'down'); });
  document.querySelectorAll('#ctrl .rb, #ctrl .drop, #ctrl .roof').forEach(b => b.onclick = () => ({
    yaw: () => turn('yaw'), stand: () => turn('stand'), drop: () => drop(), roof: toRoof, again: againFront, reset: resetAll,
  })[b.dataset.a]());
  $('modal').onclick = e => {
    if (e.target.id === 'retry') { hideModal(); enterGame(true); }
    if (e.target.id === 'again' || e.target.id === 'next') {
      hideModal();
      if (e.target.id === 'next') S.level = Math.min(MAX_LEVEL, S.setup.level + 1);
      showScreen('setup'); resetSetup();
    }
    if (e.target.id === 'cert') showCert();
    if (e.target.id === 'toMy') { hideModal(); showScreen('my'); }
    if (e.target.id === 'profEdit') showProfileEdit();
    if (e.target.id === 'toAdmin' && S.admin) { hideModal(); showScreen('admin'); admin.show(); }
    if (e.target.id === 'logout') { Promise.resolve(S.be?.logout?.()).finally(() => location.reload()); }
    if (e.target.id === 'meAuto') S.be?.setAuto?.(e.target.checked);
    if (e.target.id === 'quit') {
      const b = e.target;
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 탈퇴할까요? 기록과 스토리가 모두 지워져요. 한 번 더 누르면 탈퇴해요'; return; }
      b.disabled = true; b.textContent = '탈퇴하는 중…';
      S.be.deleteAccount().then(() => location.reload()).catch(err => { b.disabled = false; b.textContent = '탈퇴하지 못했어요: ' + (err.code || err.message); });
    }
    if (e.target.closest('#close') || e.target.id === 'close2') closeModal();
    if (e.target.id === 'certClose') {
      hideModal();
      showScreen('setup'); resetSetup();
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
/* ---------- 화면 전환과 아래 메뉴 ---------- */
const TABS = ['my', 'setup', 'story', 'trend'];
const HOME = 'my'; // 첫 화면 (2026-12-31: My캠핑)
let myCamp = null, story = null, trend = null, admin = null;
// My캠핑 연습하기: 고른 차와 장비로 게임 화면을 시간 제한 없이 열어요
function startPractice({ car, fi, color, srcs }) {
  if (!S.setup.practice) S.savedSetup = S.setup;
  S.setup = { practice: true, level: 1, bonusTime: 0, roof: false, car, fi, color,
    rows: srcs.map(src => ({ kind: 'gear', n: 1, src })) };
  enterGame();
}
function showScreen(id, fromNav) {
  if (id !== 'game' && S.setup?.practice && S.savedSetup) { S.setup = S.savedSetup; S.savedSetup = null; }
  if (!fromNav) navTo(id);
  document.querySelectorAll('.screen').forEach(x => x.classList.toggle('on', x.id === id));
  const tab = TABS.includes(id);
  if (id === 'my') myCamp?.show();
  if (id === 'story') story?.show();
  if (id === 'trend') trend?.show();
  $('tabbar').hidden = !tab; document.body.classList.toggle('hasTabs', tab);
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
  window.scrollTo(0, 0);
}

/* ---------- 좌우로 크게 밀면 옆 페이지로 ---------- */
// 3D 화면(canvas), 입력칸, 가로로 스크롤되는 줄 안에서 민 것은 그쪽 동작이 먼저라 건너뛰어요.
function hScroller(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const ox = getComputedStyle(n).overflowX;
    if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 4) return true;
  }
  return false;
}
// 손가락을 따라 지금 페이지가 밀려나고 옆 페이지가 붙어 들어와요. 손을 떼면 부드럽게 마무리.
let sw = null;
const SW_EASE = 'transform .32s cubic-bezier(.22,.8,.24,1)';
const swShow = { my: () => myCamp?.show(), story: () => story?.show(), trend: () => trend?.show() };
document.addEventListener('touchstart', e => {
  if (sw?.settling) return;
  const t = e.touches[0];
  sw = e.touches.length === 1 && !$('tabbar').hidden && $('modal').hidden && !S.spinning
    && !e.target.closest('canvas, input, textarea, select, [data-noswipe]') && !hScroller(e.target)
    ? { x: t.clientX, y: t.clientY, at: Date.now(), on: false, dead: false } : null;
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!sw || sw.dead || sw.settling) return;
  const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
  if (!sw.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw.dead = true; return; } // 위아래 스크롤
    if (Math.abs(dx) < 14) return;
    const cur = TABS.find(id => $(id)?.classList.contains('on')); if (!cur) { sw.dead = true; return; }
    sw.on = true; sw.cur = $(cur); sw.W = innerWidth; sw.dir = dx < 0 ? 1 : -1;
    sw.nextId = TABS[TABS.indexOf(cur) + sw.dir] || null;
    sw.cur.style.transition = 'none'; sw.cur.style.willChange = 'transform';
    document.body.classList.add('swiping');
    if (sw.nextId) {
      swShow[sw.nextId]?.(); sw.nb = $(sw.nextId);
      sw.nb.classList.add('peek'); sw.nb.style.transition = 'none';
    }
  }
  // 옆 페이지가 없는 끝에서는 고무줄처럼 조금만
  let d = dx; if ((d < 0 ? 1 : -1) !== sw.dir) d = 0;
  if (!sw.nb) d *= .25;
  sw.d = d; sw.lastX = t.clientX; sw.lastAt = Date.now();
  sw.cur.style.transform = `translateX(${d}px)`;
  if (sw.nb) sw.nb.style.transform = `translateX(${d + sw.dir * sw.W}px)`;
}, { passive: true });
const swEnd = () => {
  if (!sw || !sw.on || sw.settling) { sw = null; return; }
  const s0 = sw; s0.settling = true;
  const v = (s0.d || 0) / Math.max(1, Date.now() - s0.at); // 빠르게 튕겨도 넘어가요
  const go = s0.nb && (Math.abs(s0.d) > s0.W * .28 || (Math.abs(s0.d) > 40 && Math.abs(v) > .45));
  for (const el of [s0.cur, s0.nb]) if (el) el.style.transition = SW_EASE;
  requestAnimationFrame(() => {
    s0.cur.style.transform = go ? `translateX(${-s0.dir * s0.W}px)` : 'translateX(0)';
    if (s0.nb) s0.nb.style.transform = go ? 'translateX(0)' : `translateX(${s0.dir * s0.W}px)`;
  });
  setTimeout(() => {
    for (const el of [s0.cur, s0.nb]) if (el) { el.style.transition = ''; el.style.transform = ''; el.style.willChange = ''; el.classList.remove('peek'); }
    document.body.classList.remove('swiping');
    if (go) showScreen(s0.nextId);
    sw = null;
  }, 340);
};
document.addEventListener('touchend', swEnd, { passive: true });
document.addEventListener('touchcancel', swEnd, { passive: true });

/* ---------- 폰 뒤로 가기: 열린 창 닫기 → 이전 화면 ---------- */
// 슬롯 화면(setup)이 맨 바닥이에요. 다른 탭·게임 화면·창을 열 때마다 기록을 하나씩 쌓고,
// 뒤로 가기(popstate)를 누르면 하나씩 되돌려요. 이미 버튼으로 닫힌 기록(dead)은 조용히 건너뛰어요.
const NAV = [];
let backArmed = 0;
const liveTop = () => { for (let i = NAV.length - 1; i >= 0; i--) if (!NAV[i].dead) return NAV[i]; return null; };
const liveScreen = () => { for (let i = NAV.length - 1; i >= 0; i--) if (!NAV[i].dead && NAV[i].t === 'screen') return NAV[i].id; return HOME; };
function pushNav(e) { NAV.push(e); try { history.pushState({ cf: NAV.length }, ''); } catch { } }
function openModal() {
  const top = NAV[NAV.length - 1];
  if (!(top && top.t === 'modal' && !top.dead)) pushNav({ t: 'modal' });
  $('modal').hidden = false;
}
function hideModal() {
  $('modal').hidden = true;
  const top = NAV[NAV.length - 1]; if (top && top.t === 'modal') top.dead = true;
}
function closeModal() {
  const top = NAV[NAV.length - 1];
  if (top && top.t === 'modal' && !top.dead) { history.back(); return; }
  hideModal();
}
function navTo(id) { // showScreen 에서 불러요
  if (id === HOME) { NAV.forEach(e => e.dead = true); return; }
  if (liveScreen() !== id || liveTop()?.t === 'modal') pushNav({ t: 'screen', id });
}
function initNav() {
  try { history.replaceState({ cf: 0 }, ''); history.pushState({ cf: 'guard' }, ''); } catch { return; }
  addEventListener('popstate', () => {
    const e = NAV.pop();
    if (!e) { // 맨 처음 화면: 바로 닫히지 않게 한 번 막아요
      if (Date.now() - backArmed < 2500) { history.back(); return; }
      backArmed = Date.now(); history.pushState({ cf: 'guard' }, ''); toast('한 번 더 누르면 나가요'); return;
    }
    if (!e.dead && e.t === 'screen' && e.id === 'game' && S.running) {
      if (Date.now() - backArmed > 2500) { backArmed = Date.now(); NAV.push(e); history.pushState({ cf: NAV.length }, ''); toast('게임 중이에요. 한 번 더 누르면 나가요'); return; }
      S.running = false; S.over = true;
    }
    if (!e.dead && e.t === 'modal') { $('modal').hidden = true; if (!NAV.length || !NAV[NAV.length - 1].dead) return; }
    if (NAV.length && NAV[NAV.length - 1].dead) { history.back(); return; } // 닫힌 기록 건너뛰기
    $('modal').hidden = true;
    const id = liveScreen();
    if (id === 'setup' && document.querySelector('#game.on')) resetSetup();
    showScreen(id, true);
  });
}

/* ---------- 로그인한 사람 / 수료증 ---------- */
function drawUser() {
  const p = S.prog; if (!p) return;
  $('meBtn').textContent = p.certAt ? '🎓 내 정보' : '내 정보';
  drawLevels();
}
function showCert() {
  const p = S.prog; if (!p?.certAt) return;
  const d = new Date(p.certAt);
  const total = Object.values(p.best).reduce((a, b) => a + b, 0);
  const no = 'C3T-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(p.createdAt % 100000).padStart(5, '0');
  $('modalCard').innerHTML = `
    <div class="cert">
      <img class="seal" src="brand/symbol.svg" alt="">
      <p class="certNo">제 ${no} 호</p>
      <h2>수 료 증</h2>
      <p class="certName"><b></b> 님</p>
      <p class="certBody">위 사람은 3D Camp Fit의 1단계부터 10단계까지 모든 짐싣기 도전을 완수하여, 어떤 차에도 캠핑 장비를 빈틈없이 실을 수 있는 <b>캠핑 짐싣기 마스터</b>임을 인증합니다.</p>
      <ul class="res"><li><span>10개 단계 최고점 합계</span><b>${total.toLocaleString()}점</b></li></ul>
      <p class="certDate">${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일</p>
      <p class="certSign"><span class="t3d">3D</span> CAMP FIT</p>
    </div>
    <div class="btns"><button id="certClose" class="big">확인</button></div>`;
  $('modalCard').querySelector('.certName b').textContent = p.nick;
  openModal();
}
function showNotice() {
  $('modalCard').innerHTML = `
    <button class="mX" id="close" aria-label="닫기">✕</button>
    <h2>공지</h2>
    <ul class="notice">
      <li><b>단계 도전</b>1단계부터 차례로 열려요. 10단계를 모두 완료하면 수료증을 드려요.</li>
      <li><b>슬롯머신</b>가운데 "선택" 버튼을 누르면 영역별로 차량과 장비가 뽑혀요. 마음에 안 들면 오른쪽 "다시"로 다시 뽑을 수 있어요 (${REROLL}코인).</li>
      <li><b>바퀴 턱</b>트렁크 양옆 바닥의 회색 턱은 뒷바퀴 자리예요. 넓은 짐은 턱 위에 걸쳐 올리거나 턱 사이에 넣어야 해요.</li>
      <li><b>짐 싣기</b>장비를 누르면 트렁크 앞으로 와요. 조이스틱으로 옮기고 내려놓으세요. 아래 짐을 빼면 윗짐이 무너지고, 튀어나온 짐이 있으면 문이 닫히지 않아요.</li>
      <li><b>아이템 상점</b>경량 장비, 루프박스, 시트 추가 폴딩, 시간 추가를 코인으로 살 수 있어요.</li>
      <li><b>참고</b>적재공간과 장비 크기는 공개 제원 등을 바탕으로 한 추정치예요.</li>
    </ul>
    <div class="btns"><button id="close2" class="big">확인</button></div>`;
  openModal();
}
function showMe() {
  const p = S.prog; if (!p) return;
  const rows = Array.from({ length: MAX_LEVEL }, (_, i) => {
    const l = i + 1, done = p.cleared.includes(l);
    return `<li class="${done ? 'ok' : ''}"><span>${l}단계</span><b>${done ? `✓ ${(p.best[l] || 0).toLocaleString()}점` : unlocked(p, l) ? '도전 중' : '🔒'}</b></li>`;
  }).join('');
  $('modalCard').innerHTML = `
    <button class="mX" id="close" aria-label="닫기">✕</button>
    <h2>내 정보</h2>
    <p class="meNick"><b></b> 님</p>
    <div class="meStats"><div><small>완료</small><b>${p.cleared.length} / ${MAX_LEVEL}</b></div><div><small>코인</small><b>${S.coins.toLocaleString()}</b></div></div>
    <ul class="res meLv">${rows}</ul>
    ${S.be?.kind === 'firebase' ? `<div class="meProf"><span id="meProfTxt"></span><button id="profEdit" class="linkBtn">기본정보 수정</button></div>` : ''}
    ${S.admin ? '<button id="toAdmin" class="adEntry">🛠 관리자 모드</button>' : ''}
    <div class="btns">${p.certAt ? '<button id="cert" class="big">🎓 수료증 보기</button>' : ''}<button id="close2" class="${p.certAt ? '' : 'big'}">닫기</button>${S.be?.kind !== 'cloud' ? '<button id="logout">로그아웃</button>' : ''}</div>
    ${S.be?.kind === 'firebase' ? `<div class="meAcct"><label class="acChk"><input type="checkbox" id="meAuto" ${S.be.auto() ? 'checked' : ''}> 이 기기에서 자동 로그인</label><button id="quit" class="acLink">회원 탈퇴</button></div>` : ''}`;
  $('modalCard').querySelector('.meNick b').textContent = p.nick;
  const pf = p.profile; if ($('meProfTxt')) $('meProfTxt').textContent = pf ? `${pf.name} · ${pf.gender} · ${pf.ageGroup} · ${pf.sido} ${pf.sigungu}` : '기본정보가 없어요';
  openModal();
}
function showProfileEdit() {
  const p = S.prog;
  $('modalCard').innerHTML = `
    <button class="mX" id="close" aria-label="닫기">✕</button>
    <h2>기본정보 수정</h2>
    <form class="acForm" id="profForm">${profileFields(p.profile || {})}<p class="acErr" role="alert"></p>
      <div class="btns"><button class="big" type="submit">저장</button><button type="button" id="close2">닫기</button></div></form>`;
  $('profForm').onsubmit = e => {
    e.preventDefault();
    const { pf, err } = readProfile(e.target); if (err) { e.target.querySelector('.acErr').textContent = err; return; }
    p.profile = pf; save(); toast('기본정보를 저장했어요'); showMe();
  };
}
function signedIn(p, be) {
  S.prog = p; S.be = be;
  S.admin = false; Promise.resolve(be.isAdmin?.()).then(a => { S.admin = !!a; if (a) toast('관리자 계정으로 들어왔어요. 내 정보에서 관리자 모드를 열 수 있어요'); });
  p.cleared = Array.isArray(p.cleared) ? p.cleared : []; p.best = p.best || {};
  S.coins = p.coins ?? 300; $('coinN').textContent = S.coins;
  S.level = nextLevel(p);
  drawUser(); resetSetup();
  showScreen(HOME); window.scrollTo(0, 0);
}

/* ---------- 인트로 ---------- */
async function intro() {
  const box = $('intro'), v = $('introV'), src = 'media/intro.mp4';
  if (/[?&]nointro\b/.test(location.search)) { box.hidden = true; return; }
  let fx = null;
  const close = () => { if (box.classList.contains('out')) return; box.classList.add('out'); v.pause(); setTimeout(() => box.hidden = true, 500); };
  $('introSkip').onclick = () => { fx ? fx.skip() : close(); };
  let hasVideo = false;
  try { hasVideo = (await fetch(src, { method: 'HEAD' })).ok; } catch { }
  if (hasVideo) {
    $('introCv').hidden = true; v.hidden = false; v.src = src; $('introSound').hidden = false;
    v.onended = close; v.onerror = close;
    $('introSound').onclick = () => { v.muted = !v.muted; $('introSound').textContent = v.muted ? '소리 켜기' : '소리 끄기'; v.play().catch(() => {}); };
    v.play().catch(() => {});
    return;
  }
  try { await Promise.race([document.fonts.load('400 40px "Black Han Sans"'), new Promise(r => setTimeout(r, 900))]); } catch { }
  fx = playIntro($('introCv'), { onDone: () => { fx = null; close(); } });
  fx.start();
}

makeBulbs();
initNav();
bind();
intro();
startAccount({ el: $('account'), onIn: signedIn, toast, onCatalog: applyCatalog });

window.__game = S; // 디버그용
window.__api = { showCert, showMe, result, select, move, drop, toPile, turn, finish, toRoof, buy, hit, restY, boxOf, sizeOf, dims: () => [W, D, H] };
