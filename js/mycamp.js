// My캠핑: 나의 창고(가진 장비) + 내 차량 + 싣기 시뮬레이션
// 기록은 로그인한 계정의 진행 기록(prog.my)에 함께 저장돼요.
import { cells, carDims, autoPack } from './pack.js?v=1220u';
import { CarViewer } from './carview.js?v=1220u';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initMyCamp(deps) {
  const { CARS, CAR_COLORS, GEAR, OPTIONAL, World, thumbnail, makeItemMesh, getProg, save, toast } = deps;
  const $ = id => document.getElementById(id);
  const root = $('my');
  let tab = 'car', world = null, carWorld = null, sim = null, sel = null; // sim/sel: { ci, fi, color }
  const thumbs = {};

  // 분류 목록: 게임 분류 + 기타
  const CATS = [...GEAR.map(g => ({ id: g.id, name: g.name, color: g.color, glyph: g.glyph })), { id: 'etc', name: '기타', color: 0x5d6d7e, glyph: 'box' }];
  const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1];

  const my = () => {
    const p = getProg(); if (!p) return null;
    if (!p.my) p.my = { car: null, gear: [] };
    const c = p.my.car, i = c ? CARS.findIndex(x => x.maker === c.maker && x.model === c.model) : -1;
    if (c && i < 0) p.my.car = null;
    else if (c && !CARS[i].folds[c.fold]) c.fold = CARS[i].folds.length - 1;
    return p.my;
  };
  const carIdx = c => c ? CARS.findIndex(x => x.maker === c.maker && x.model === c.model) : -1;

  // 창고 장비 -> 3D/격자용 아이템
  function toItem(g, k = 0) {
    const cat = catOf(g.cat), [a, b, c] = g.d;
    return {
      uid: g.id + '_' + k, cat: g.cat, catName: cat.name, brand: g.brand || '내 장비', product: g.product, option: g.option || '',
      short: g.product.length > 9 ? g.product.slice(0, 9) + '…' : g.product,
      d: g.d, kg: g.kg, base: [cells(a), cells(c), cells(b)], required: true,
      color: cat.color, glyph: cat.glyph, yaw: 0, stand: 0, container: null, x: 0, y: 0, z: 0,
    };
  }
  const thumbOf = g => { const k = g.cat + g.product + g.d.join(); return thumbs[k] || (thumbs[k] = thumbnail(toItem(g))); };

  /* ---------- 그리기 ---------- */
  function draw() {
    const m = my(); if (!m) return;
    root.querySelectorAll('.mySeg button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    for (const t of ['store', 'car', 'sim']) $('my_' + t).hidden = t !== tab;
    if (tab === 'store') drawStore(); else if (tab === 'car') drawCar(); else drawSim();
  }

  function drawStore() {
    const m = my(), list = m.gear;
    const n = list.reduce((a, g) => a + g.n, 0), kg = list.reduce((a, g) => a + g.kg * g.n, 0);
    const L = list.reduce((a, g) => a + g.d[0] * g.d[1] * g.d[2] / 1000 * g.n, 0);
    $('myStats').innerHTML = `<div><small>장비</small><b>${n}개</b></div><div><small>무게</small><b>${kg.toFixed(1)}kg</b></div><div><small>부피</small><b>${Math.round(L)}L</b></div>`;
    const byCat = CATS.map(c => ({ c, items: list.filter(g => (catOf(g.cat).id) === c.id) })).filter(x => x.items.length);
    $('myList').innerHTML = list.length ? byCat.map(({ c, items }) => `
      <h3 class="myCat">${esc(c.name)} <small>${items.reduce((a, g) => a + g.n, 0)}</small></h3>
      ${items.map(g => `<div class="pk myItem" data-id="${esc(g.id)}">
        <img src="${thumbOf(g)}" alt="">
        <div><small>${esc(g.brand || '직접 입력')}${g.option ? ' · ' + esc(g.option) : ''}</small><b>${esc(g.product)}</b><span>${g.d.join('×')}cm · ${g.kg}kg</span></div>
        <div class="qty"><button data-a="minus" aria-label="하나 빼기">−</button><b>${g.n}</b><button data-a="plus" aria-label="하나 더">+</button></div>
      </div>`).join('')}`).join('')
      : '<p class="empty">아직 창고가 비어 있어요. 아래 "장비 담기"로 가지고 있는 장비를 넣어 보세요.</p>';
  }

  function drawAddCat() {
    const sel = $('addCat').value || 'tent';
    $('addCat').innerHTML = CATS.map(c => `<option value="${c.id}"${c.id === sel ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
    let rows = [];
    if (sel === 'etc') rows = OPTIONAL.map(o => ({ cat: 'etc', brand: o.brand, product: o.name, option: '', d: o.d, kg: o.kg }));
    else {
      const g = GEAR.find(x => x.id === sel);
      g.brands.forEach(b => b.products.forEach(p => p.options.forEach(o => rows.push({ cat: sel, brand: b.brand, product: p.name, option: o.label, d: o.d, kg: o.kg, n: o.n || 1 }))));
    }
    $('addList').innerHTML = rows.map((r, i) => `<button class="addRow" data-i="${i}"><span><small>${esc(r.brand)}</small><b>${esc(r.product)}</b><em>${esc(r.option)}${r.option ? ' · ' : ''}${r.d.join('×')}cm · ${r.kg}kg</em></span><i>담기</i></button>`).join('');
    $('addList').rows = rows;
  }

  function addGear(r) {
    const m = my();
    const same = m.gear.find(g => g.cat === r.cat && g.brand === r.brand && g.product === r.product && g.option === r.option && g.d.join() === r.d.join());
    if (same) same.n += r.n || 1;
    else m.gear.push({ id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), cat: r.cat, brand: r.brand, product: r.product, option: r.option || '', d: r.d.map(Number), kg: +r.kg || 0, n: r.n || 1, custom: !!r.custom });
    save(); toast(`창고에 담았어요: ${r.product}`); drawStore();
  }

  // 시트 접기 버튼 (보내 주신 뷰어처럼 2열·3열을 따로 접고 펴요)
  function foldBtns(car, fi) {
    const f = car.folds[fi], has3 = !!car.v?.has3rdRow;
    return `<button data-row="2" class="${f.fold2 ? 'on' : ''}">${f.fold2 ? '2열 펴기' : '2열 접기'}</button>`
      + (has3 ? `<button data-row="3" class="${f.fold3 ? 'on' : ''}">${f.fold3 ? '3열 펴기' : '3열 접기'}</button>` : '<button disabled>3열 없음 (5인승)</button>');
  }
  function toggleFold(car, fi, row) {
    const f = car.folds[fi];
    let f2 = !!f.fold2, f3 = !!f.fold3, note = '';
    if (row === 2) { f2 = !f2; if (f2 && car.v?.has3rdRow && !f3) { f3 = true; note = '2열을 접으면 3열도 함께 접혀요'; } }
    else { f3 = !f3; if (!f3 && f2) { f2 = false; note = '3열을 펴려면 2열도 펴져요'; } }
    if (note) toast(note);
    const ni = car.folds.findIndex(x => !!x.fold2 === f2 && !!x.fold3 === f3);
    return ni < 0 ? fi : ni;
  }
  const foldInfo = f => { const [W, D, H] = f.dims; return `<b>${esc(f.label)}</b> · 적재 공간 ${W}×${D}×${H}cm · 약 ${Math.round(W * D * H / 1000).toLocaleString()}L`; };

  let viewer = null, viewKey = '', specOn = false;
  function drawCarList(mineCi) {
    const groups = [];
    CARS.forEach((c, i) => { let g = groups.find(x => x.m === c.maker); if (!g) groups.push(g = { m: c.maker, list: [] }); g.list.push([c, i]); });
    $('carList').innerHTML = groups.map(g => `<h4>${esc(g.m)}</h4>` + g.list.map(([c, i]) =>
      `<button data-ci="${i}" class="${i === sel.ci ? 'on' : ''}"><b>${esc(c.model)}</b><small>${(c.v.L / 1000).toFixed(2)}m · ${esc(c.v.seats)}</small>${i === mineCi ? '<em>내 차</em>' : ''}</button>`).join('')).join('');
  }
  function drawSpec(car) {
    const v = car.v, n = x => x.toLocaleString();
    $('carSpec').innerHTML = `<h4>${esc(car.maker)} ${esc(v.name)} 제원</h4>
      <div class="spGrid">
        <div><small>전장</small><b>${n(v.L)}mm</b></div><div><small>전폭</small><b>${n(v.W)}mm</b></div><div><small>전고</small><b>${n(v.H)}mm</b></div>
        <div><small>축거</small><b>${n(v.WB)}mm</b></div><div><small>트렁크(공식)</small><b>${esc(v.trunk || '-')}</b></div><div><small>탑승</small><b>${esc(v.seats)}</b></div>
      </div>
      <table><tr><th>시트 상태</th><th>적재 공간 (가로×깊이×높이)</th><th>부피</th></tr>
      ${car.folds.map((f, i) => { const [W, D, H] = f.dims; return `<tr${i === sel.fi ? ' style="color:#ffe08a;font-weight:800"' : ''}><td>${esc(f.label)}</td><td>${W}×${D}×${H}cm</td><td>약 ${Math.round(W * D * H / 1000).toLocaleString()}L</td></tr>`; }).join('')}
      </table>
      ${v.year ? `<p>연식: ${esc(v.year)}</p>` : ''}${v.trunkNote ? `<p>${esc(v.trunkNote)}</p>` : ''}
      <p>적재 공간은 3D 모형의 실내 크기로 계산한 값이라 실제와 조금 다를 수 있어요.</p>`;
  }
  function drawCarBar(car) {
    const f = car.folds[sel.fi], has3 = !!car.v.has3rdRow, B = k => $('cvBar').querySelector(`[data-cv="${k}"]`);
    const open = viewer?.gateOpen;
    B('gate').textContent = open ? '트렁크 닫기' : '트렁크 열기'; B('gate').classList.toggle('on', !!open);
    B('f2').textContent = f.fold2 ? '2열 펴기' : '2열 접기'; B('f2').classList.toggle('on', !!f.fold2);
    B('f3').textContent = has3 ? (f.fold3 ? '3열 펴기' : '3열 접기') : '3열 없음'; B('f3').classList.toggle('on', !!f.fold3); B('f3').disabled = !has3;
    B('rot').classList.toggle('on', viewer ? viewer.rotate : true);
    B('spec').classList.toggle('on', specOn); B('spec').textContent = specOn ? '제원 닫기' : '제원 보기';
  }
  function drawCar() {
    const m = my(), ci = carIdx(m.car);
    if (!sel) sel = ci >= 0 ? { ci, fi: m.car.fold, color: m.car.color || CARS[ci].color } : { ci: 0, fi: 0, color: CARS[0].color };
    const car = CARS[sel.ci], f = car.folds[sel.fi];
    $('carPickName').textContent = `${car.maker} ${car.model}`;
    drawCarList(ci);
    $('carColors').innerHTML = CAR_COLORS.map(c => `<button data-color="${c.hex}" title="${esc(c.name)}" class="${c.hex === sel.color ? 'on' : ''}" style="background:${c.hex}"></button>`).join('');
    $('carFoldInfo').innerHTML = foldInfo(f);
    const mine = ci === sel.ci && m.car.fold === sel.fi && (m.car.color || car.color) === sel.color;
    $('carSave').textContent = mine ? '내 차로 등록되어 있어요 ✓' : '이 차를 내 차로 등록';
    $('carSave').disabled = mine;
    $('myCarNow').innerHTML = ci >= 0
      ? `지금 내 차: <b>${esc(CARS[ci].maker)} ${esc(CARS[ci].model)}</b> · ${esc(CARS[ci].folds[m.car.fold]?.label || '')}`
      : '먼저 내 차를 골라 주세요. 트렁크를 열고 시트를 접어 볼 수 있어요.';
    if (!viewer) viewer = new CarViewer($('carView'));
    if (viewKey !== car.id) { viewer.show(car.v, sel.color, f.fold2, f.fold3); viewKey = car.id; }
    else { viewer.setColor(sel.color); viewer.setFold(f.fold2, f.fold3); }
    if (specOn) drawSpec(car);
    $('carSpec').hidden = !specOn;
    drawCarBar(car);
  }

  function drawSim() {
    const m = my(), ci = carIdx(m.car);
    if (!sim) sim = ci >= 0 ? { ci, fi: m.car.fold, color: m.car.color } : { ci: 0, fi: CARS[0].folds.length - 1 };
    $('simCar').innerHTML = CARS.map((c, i) => `<option value="${i}"${i === sim.ci ? ' selected' : ''}>${i === ci ? '★ 내 차 · ' : ''}${esc(c.maker)} ${esc(c.model)}</option>`).join('');
    $('simFoldBtns').innerHTML = foldBtns(CARS[sim.ci], sim.fi);
    $('simFoldInfo').innerHTML = foldInfo(CARS[sim.ci].folds[sim.fi]);
    const items = m.gear.flatMap(g => Array.from({ length: g.n }, (_, k) => Object.assign(toItem(g, k), { src: g })));
    if (!items.length) { $('simOut').innerHTML = '<p class="empty">먼저 "나의 창고"에 장비를 담아 주세요.</p>'; $('myView').hidden = true; $('simAll').innerHTML = ''; return; }
    run(items);
    // 다른 차로 바꾸면? (같은 장비로 모든 차량·폴딩 비교)
    const rows = [];
    CARS.forEach((c, i) => c.folds.forEach((f, fi) => {
      const [W, D, H] = carDims(c, fi), r = autoPack(items, W, D, H, f.wells);
      rows.push({ i, fi, c, f, ok: r.left.length === 0, n: r.placed.length, fill: r.fill });
    }));
    // 차마다 '다 들어가는 가장 앞 단계 폴딩'을 대표로
    const best = CARS.map((c, i) => {
      const rs = rows.filter(r => r.i === i);
      return rs.find(r => r.ok) || rs.slice().sort((a, b) => b.n - a.n)[0];
    }).sort((a, b) => (b.ok - a.ok) || (b.n - a.n) || (a.fill - b.fill));
    $('simAll').innerHTML = `<h3 class="myCat">차를 바꾼다면? <small>같은 장비 ${items.length}개 기준</small></h3>` + best.map(r => `
      <button class="cmp${r.ok ? ' ok' : ''}${r.i === sim.ci ? ' cur' : ''}" data-ci="${r.i}" data-fi="${r.fi}">
        <span><b>${r.i === ci ? '★ ' : ''}${esc(r.c.maker)} ${esc(r.c.model)}</b><small>${esc(r.f.label)}</small></span>
        <em>${r.ok ? `다 들어가요 · ${r.fill}%` : `${r.n}/${items.length}개`}</em></button>`).join('');
  }

  function run(items) {
    const car = CARS[sim.ci], [W, D, H] = carDims(car, sim.fi);
    const r = autoPack(items, W, D, H, car.folds[sim.fi].wells);
    const kg = items.reduce((a, it) => a + it.kg, 0);
    $('simOut').innerHTML = `
      <div class="meStats my3"><div><small>실린 장비</small><b>${r.placed.length} / ${items.length}</b></div><div><small>트렁크 채움</small><b>${r.fill}%</b></div><div><small>총 무게</small><b>${kg.toFixed(1)}kg</b></div></div>
      <p class="simMsg ${r.left.length ? 'bad' : 'good'}">${r.left.length ? `${r.left.length}개가 들어가지 않아요. 시트를 더 접거나 루프박스를 생각해 보세요.` : '모든 장비가 들어가요! 출발 준비 완료 🚙'}</p>
      ${r.left.length ? `<div class="leftList">${r.left.map(it => `<span>${esc(it.product)} <small>${it.d.join('×')}</small></span>`).join('')}</div>` : ''}`;
    $('myView').hidden = false;
    show3d(car, [W, D, H], r);
  }

  function show3d(car, dims, r) {
    if (!world) { world = new World($('myView')); }
    world.resetCar(); world.buildCar(car, dims, car.folds[sim.fi].wells, sim.fi, sim.color || car.color);
    world.resize();
    for (const p of r.placed) {
      const it = Object.assign(p.item, { yaw: p.yaw, stand: p.stand, sx: p.sx, sy: p.sy, sz: p.sz, container: 'trunk' });
      const mesh = makeItemMesh(it);
      world.orient(mesh, it); mesh.position.copy(world.cellPos(it, p.x, p.y, p.z));
      world.items.add(mesh);
    }
    world.home('rear');
  }

  /* ---------- 이벤트 ---------- */
  root.addEventListener('click', e => {
    const seg = e.target.closest('.mySeg button');
    if (seg) { tab = seg.dataset.t; if (tab === 'sim') sim = null; draw(); return; }
    const q = e.target.closest('.qty button');
    if (q) {
      const m = my(), id = q.closest('.myItem').dataset.id, g = m.gear.find(x => x.id === id);
      if (q.dataset.a === 'plus') g.n++;
      else if (--g.n <= 0) { m.gear = m.gear.filter(x => x !== g); toast(`창고에서 뺐어요: ${g.product}`); }
      save(); drawStore(); return;
    }
    const add = e.target.closest('.addRow');
    if (add) { addGear($('addList').rows[+add.dataset.i]); return; }
    if (e.target.closest('#carPickBtn')) { $('carList').hidden = !$('carList').hidden; return; }
    const cg = e.target.closest('#carList button');
    if (cg) { sel = { ci: +cg.dataset.ci, fi: 0, color: CARS[+cg.dataset.ci].color }; $('carList').hidden = true; drawCar(); $('carView').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const cv = e.target.closest('#cvBar button');
    if (cv && viewer) {
      const k = cv.dataset.cv, car = CARS[sel.ci];
      if (k === 'gate') viewer.setGate(!viewer.gateOpen);
      else if (k === 'f2' || k === 'f3') { sel.fi = toggleFold(car, sel.fi, k === 'f2' ? 2 : 3); drawCar(); if (!viewer.gateOpen) { viewer.setGate(true); } }
      else if (k === 'rot') viewer.rotate = !viewer.rotate;
      else if (k === 'spec') { specOn = !specOn; drawCar(); if (specOn) $('carSpec').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      drawCarBar(car); return;
    }
    const cc = e.target.closest('#carColors button');
    if (cc) { sel.color = cc.dataset.color; drawCar(); return; }
    const sf = e.target.closest('#simFoldBtns button[data-row]');
    if (sf) { sim.fi = toggleFold(CARS[sim.ci], sim.fi, +sf.dataset.row); drawSim(); return; }
    if (e.target.id === 'carSave') {
      const c = CARS[sel.ci];
      my().car = { maker: c.maker, model: c.model, fold: sel.fi, color: sel.color };
      save(); toast(`내 차로 등록했어요: ${c.model}`); sim = null; drawCar(); return;
    }
    const cmp = e.target.closest('.cmp');
    if (cmp) { const ci = +cmp.dataset.ci; sim = { ci, fi: +cmp.dataset.fi, color: carIdx(my().car) === ci ? my().car.color : CARS[ci].color }; drawSim(); $('myView').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (e.target.id === 'addOpen') { $('addBox').hidden = !$('addBox').hidden; if (!$('addBox').hidden) drawAddCat(); return; }
    if (e.target.id === 'customOpen') { $('customBox').hidden = !$('customBox').hidden; $('customCat').innerHTML = CATS.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join(''); return; }
  });
  $('addCat').addEventListener('change', drawAddCat);
  $('simCar').addEventListener('change', () => { const ci = +$('simCar').value, mc = my().car; sim = { ci, fi: CARS[ci].folds.length - 1, color: carIdx(mc) === ci ? mc.color : CARS[ci].color }; drawSim(); });
  $('customForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, d = [f.w.value, f.dd.value, f.h.value].map(Number);
    if (d.some(v => !(v > 0 && v <= 300))) { toast('크기는 1~300cm로 넣어 주세요', 'bad'); return; }
    addGear({ cat: f.cat.value, brand: '', product: f.name.value.trim() || '내 장비', option: '', d, kg: +f.kg.value || 0, custom: true });
    f.reset(); $('customBox').hidden = true;
  });

  return { show() { draw(); } };
}
