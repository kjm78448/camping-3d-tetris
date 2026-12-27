// My캠핑: 나의 창고(가진 장비) + 내 차량 + 싣기 시뮬레이션
// 기록은 로그인한 계정의 진행 기록(prog.my)에 함께 저장돼요.
import { cells, carDims, autoPack } from './pack.js?v=1227c';
import { CarViewer } from './carview.js?v=1227c';
import { StoreViewer } from './storeview.js?v=1227c';
import { initPhotoAdd } from './photoadd.js?v=1227c';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initMyCamp(deps) {
  const { CARS, CAR_COLORS, GEAR, OPTIONAL, World, thumbnail, makeItemMesh, getProg, save, toast, startPractice } = deps;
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

  // 창고: 방 안 5단 선반 3개. 큰 장비는 아래 칸부터 올려요.
  let addCat = 'tent', pickId = null, tripCat = 'tent';
  const vol = g => g.d[0] * g.d[1] * g.d[2];
  function drawStore() {
    const m = my(), list = m.gear;
    const n = list.reduce((a, g) => a + g.n, 0), kg = list.reduce((a, g) => a + g.kg * g.n, 0);
    const L = list.reduce((a, g) => a + vol(g) / 1000 * g.n, 0);
    $('myStats').innerHTML = `<div><small>장비</small><b>${n}개</b></div><div><small>무게</small><b>${kg.toFixed(1)}kg</b></div><div><small>부피</small><b>${Math.round(L)}L</b></div>`;
    drawRoom(list);
    const g = list.find(x => x.id === pickId);
    $('shelfPick').hidden = !g;
    if (g) $('shelfPick').innerHTML = `<div class="pk myItem" data-id="${esc(g.id)}">
        <img src="${thumbOf(g)}" alt="">
        <div><small>${esc(catOf(g.cat).name)} · ${esc(g.brand || '직접 입력')}${g.option ? ' · ' + esc(g.option) : ''}</small><b>${esc(g.product)}</b><span>${g.d.join('×')}cm · ${g.kg}kg</span></div>
        <div class="qty"><button data-a="minus" aria-label="하나 빼기">−</button><b>${g.n}</b><button data-a="plus" aria-label="하나 더">+</button></div>
      </div>`;
    drawAddCat();
  }

  /* ---------- 창고 선반 3D: 철제 앵글 선반 폭 120 · 깊이 45 · 높이 180cm, 5단 × 3개 ---------- */
  const RK = { W: 120, D: 45, H: 180, T: 3, CEIL: 230, SNAP: 2.5, GAP: 15 };
  const DEF_SHELF = [8, 50, 92, 134, 177];
  let unlocked = false, adjRack = 0, store3d = null, moving = null; // moving: { gid, k } 길게 눌러 옮기는 중
  const racksOf = () => { const m = my(); if (!Array.isArray(m.racks) || m.racks.length !== 3) m.racks = [0, 1, 2].map(() => DEF_SHELF.slice()); return m.racks; };
  // 선반에 놓기: 가장 짧은 변을 높이로 눕히고, 바닥 면(가로×깊이)을 빈 칸에 맞춰요.
  // 큰 장비부터 뒤쪽·왼쪽에 놓고, 남은 앞쪽·옆 빈 곳에 작은 장비를 넣어요. 자리가 없으면 다른 장비 위에 쌓아요.
  function layout(list) {
    const racks = racksOf(), copies = [];
    list.forEach(g => { for (let k = 0; k < g.n; k++) { const [h, a, b] = g.d.slice().sort((x, y) => x - y); copies.push({ g, k, h, a, b }); } });
    copies.sort((p, q) => q.h * q.a * q.b - p.h * p.a * p.b);
    // 길게 눌러 옮긴 장비(g.at[k] = [선반, 칸])를 먼저 그 칸에 놓아요
    const pin = c => { const a = c.g.at?.[c.k]; return Array.isArray(a) ? a : null; };
    copies.sort((p, q) => (pin(q) ? 1 : 0) - (pin(p) ? 1 : 0));
    const shelves = racks.flatMap((ys, r) => ys.map((y, i) => ({ r, i, base: y + RK.T, top: i < ys.length - 1 ? ys[i + 1] : RK.CEIL, free: [{ x: 0, z: 0, w: RK.W, d: RK.D, y: 0 }] })));
    const placed = [], floor = [];
    const fit = (c, f) => { // 바닥 면 방향 두 가지 시도
      for (const [w, d] of [[c.b, c.a], [c.a, c.b]]) {
        const dd = Math.min(d, RK.D); // 깊이가 45cm보다 길면 앞으로 조금 튀어나오게
        if (w <= f.w && dd <= f.d && (d <= RK.D || f.z === 0 && f.d === RK.D)) return { w, d: dd };
      }
      return null;
    };
    const missed = [];
    for (const c of copies) {
      let ok = false;
      const pn = pin(c), order = pn ? shelves.filter(sh => sh.r === pn[0] && sh.i === pn[1]) : shelves;
      for (const sh of order) {
        const cands = sh.free.filter(f => sh.base + f.y + c.h <= sh.top).sort((p, q) => p.y - q.y || p.z - q.z || p.x - q.x);
        for (const f of cands) {
          const o = fit(c, f); if (!o) continue;
          placed.push({ g: c.g, k: c.k, r: sh.r, x: f.x, y: sh.base + f.y, z: f.z, w: o.w, h: c.h, d: o.d });
          sh.free.splice(sh.free.indexOf(f), 1);
          if (f.w - o.w > 4) sh.free.push({ x: f.x + o.w + .5, z: f.z, w: f.w - o.w - .5, d: f.d, y: f.y });
          if (f.d - o.d > 4) sh.free.push({ x: f.x, z: f.z + o.d, w: o.w, d: f.d - o.d, y: f.y });
          sh.free.push({ x: f.x, z: f.z, w: o.w, d: o.d, y: f.y + c.h }); // 이 장비 위
          ok = true; break;
        }
        if (ok) break;
      }
      if (!ok && pn) { missed.push(c); delete c.g.at[c.k]; ok = !!placeAny(c); }
      if (!ok) floor.push(c);
    }
    function placeAny(c) { // 고정한 칸에 더는 안 맞으면 원래처럼 빈 곳에
      for (const sh of shelves) for (const f of sh.free.filter(f => sh.base + f.y + c.h <= sh.top).sort((p, q) => p.y - q.y || p.z - q.z || p.x - q.x)) {
        const o = fit(c, f); if (!o) continue;
        placed.push({ g: c.g, k: c.k, r: sh.r, x: f.x, y: sh.base + f.y, z: f.z, w: o.w, h: c.h, d: o.d });
        sh.free.splice(sh.free.indexOf(f), 1);
        if (f.w - o.w > 4) sh.free.push({ x: f.x + o.w + .5, z: f.z, w: f.w - o.w - .5, d: f.d, y: f.y });
        if (f.d - o.d > 4) sh.free.push({ x: f.x, z: f.z + o.d, w: o.w, d: f.d - o.d, y: f.y });
        sh.free.push({ x: f.x, z: f.z, w: o.w, d: o.d, y: f.y + c.h });
        return true;
      }
      return false;
    }
    return { racks, placed, floor, missed };
  }
  function moveTo(r, i) {
    const g = my().gear.find(x => x.id === moving?.gid); if (!g) { moving = null; drawStore(); return; }
    const k = moving.k, prev = g.at?.[k];
    g.at = g.at && typeof g.at === 'object' ? g.at : {};
    g.at[k] = [r, i];
    const res = layout(my().gear);
    const p = res.placed.find(x => x.g === g && x.k === k);
    if (!p || p.r !== r || g.at[k]?.[1] !== i) { // 그 칸에 안 들어가면 되돌려요
      if (prev) g.at[k] = prev; else delete g.at[k];
      toast(`선반 ${r + 1}의 ${i + 1}번째 칸에는 자리가 없어요. 높이를 조절하거나 다른 칸을 골라 주세요`, 'bad'); drawRoom(my().gear); return;
    }
    moving = null; save(); toast(`선반 ${r + 1}, ${i + 1}번째 칸으로 옮겼어요`); drawStore();
  }
  function drawRoom(list) {
    const { racks, placed, floor } = layout(list);
    if (!$('storeView')) {
      $('room').innerHTML = `<div id="storeView" class="storeView"></div><div id="roomUi"></div>`;
    }
    if (!store3d) { store3d = new StoreViewer($('storeView'), makeItemMesh); store3d.onPick = gid => { pickId = gid && gid !== pickId ? gid : null; drawStore(); };
      store3d.onRack = r => { adjRack = r; store3d.home(r, true); drawRoom(my().gear); };
      store3d.onShelf = (r, i, y) => { racksOf()[r][i] = y; drawRoom(my().gear); };
      store3d.onLongPress = (gid, k) => { moving = { gid, k }; pickId = null; drawStore(); };
      store3d.onMoveTo = (r, i) => moveTo(r, i); }
    for (const p of placed) { const it = toItem(p.g, p.k); it.base = [p.w / 10, p.h / 10, p.d / 10]; p.item = it; }
    store3d.draw(racks, placed, pickId, unlocked, moving);
    const ys = racks[adjRack];
    $('roomUi').innerHTML = `
      <div class="roomBar"><button data-rk="0" class="${adjRack === 0 ? 'cur' : ''}">선반 1</button><button data-rk="1" class="${adjRack === 1 ? 'cur' : ''}">선반 2</button><button data-rk="2" class="${adjRack === 2 ? 'cur' : ''}">선반 3</button>
        <button id="rackLock" class="${unlocked ? 'on' : ''}">${unlocked ? '🔒 고정' : '🔓 높이 조절'}</button></div>
      <p class="roomHint">${moving ? `<b class="mvHint">📦 ${esc(list.find(g => g.id === moving.gid)?.product || '')}</b> 옮길 칸을 누르세요. 옆 선반도 돼요. <button id="mvCancel" class="linkBtn">그만 옮기기</button>` : unlocked ? '선반 앞쪽 가로바를 잡고 위아래로 끌면 2.5cm씩 움직여요. 다 되면 "고정"을 누르세요. <button id="rackReset" class="linkBtn">처음 높이로</button>' : '장비를 누르면 아래에 정보가 나와요 · 길게 누르면 다른 칸으로 옮길 수 있어요'}</p>
      ${floor.length ? `<div class="roomFloor"><b>선반에 안 맞는 장비 ${floor.length}개 (바닥)</b><div>${floor.map(c => `<button class="fbox${c.g.id === pickId ? ' on' : ''}" data-gid="${esc(c.g.id)}"><img src="${thumbOf(c.g)}" alt="">${esc(c.g.product)}<small>${c.g.d.join('×')}</small></button>`).join('')}</div></div>`
        : list.length ? '' : '<p class="roomHint">선반이 비어 있어요. 아래에서 장비를 담아 보세요.</p>'}`;
  }

  const chips = (cur) => CATS.map(c => `<button data-cat="${c.id}" class="${c.id === cur ? 'on' : ''}">${esc(c.name)}</button>`).join('');
  function catalog(cat) {
    if (cat === 'etc') return OPTIONAL.map(o => ({ cat: 'etc', brand: o.brand, product: o.name, option: '', d: o.d, kg: o.kg }));
    const rows = [], g = GEAR.find(x => x.id === cat);
    g?.brands.forEach(b => b.products.forEach(p => p.options.forEach(o => rows.push({ cat, brand: b.brand, product: p.name, option: o.label, d: o.d, kg: o.kg, n: o.n || 1 }))));
    return rows;
  }
  const rowsHtml = (rows, verb) => rows.map((r, i) => `<button class="addRow" data-i="${i}"><span><small>${esc(r.brand)}</small><b>${esc(r.product)}</b><em>${esc(r.option)}${r.option ? ' · ' : ''}${r.d.join('×')}cm · ${r.kg}kg</em></span><i>${verb}</i></button>`).join('');
  function drawAddCat() {
    $('addCats').innerHTML = chips(addCat);
    const rows = catalog(addCat);
    $('addList').innerHTML = rows.length ? rowsHtml(rows, '담기') : '<p class="empty">이 분류는 목록이 없어요. 위에 직접 입력해 주세요.</p>';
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
    viewer.dimFold = f;
    if (viewKey !== car.id) { viewer.show(car.v, sel.color, f.fold2, f.fold3); viewKey = car.id; }
    else { viewer.setColor(sel.color); viewer.setFold(f.fold2, f.fold3); viewer.buildDims(f); }
    viewer.showDims = specOn;
    if (specOn) drawSpec(car);
    $('carSpec').hidden = !specOn;
    drawCarBar(car);
  }

  // 연습하기: 창고에서 이번에 가져갈 장비를 골라 실어 보기
  const trip = () => { const m = my(); if (!m.trip) m.trip = { pick: {}, extra: [] }; return m.trip; };
  const tripGear = () => {
    const m = my(), t = trip();
    for (const id of Object.keys(t.pick)) if (!m.gear.some(g => g.id === id)) delete t.pick[id];
    return [...m.gear.filter(g => t.pick[g.id]).map(g => ({ g, ex: false })), ...t.extra.map(g => ({ g, ex: true }))];
  };
  function drawSim() {
    const m = my(), ci = carIdx(m.car), t = trip();
    if (!sim) sim = ci >= 0 ? { ci, fi: m.car.fold, color: m.car.color } : { ci: 0, fi: CARS[0].folds.length - 1 };
    $('simCar').innerHTML = CARS.map((c, i) => `<option value="${i}"${i === sim.ci ? ' selected' : ''}>${i === ci ? '★ 내 차 · ' : ''}${esc(c.maker)} ${esc(c.model)}</option>`).join('');
    $('simFoldBtns').innerHTML = foldBtns(CARS[sim.ci], sim.fi);
    $('simFoldInfo').innerHTML = foldInfo(CARS[sim.ci].folds[sim.fi]);
    const tg = tripGear();
    const n = tg.reduce((a, { g }) => a + g.n, 0), kg = tg.reduce((a, { g }) => a + g.kg * g.n, 0);
    const car = CARS[sim.ci], [W, D, H] = carDims(car, sim.fi);
    show3d(car, [W, D, H], { placed: [] });
    $('simOut').innerHTML = `<button id="practiceGo" class="big practiceGo"${n ? '' : ' disabled'}>${n ? `🧳 연습 시작 · 장비 ${n}개 (${kg.toFixed(1)}kg)` : '가져갈 장비를 체크하면 연습을 시작할 수 있어요'}</button>`;
    $('tripN').textContent = n ? `${n}개` : '';
    $('tripList').innerHTML = tg.length ? tg.map(({ g, ex }) => `<span class="${ex ? 'ex' : ''}">${esc(g.product)}${g.n > 1 ? ` ×${g.n}` : ''}<button data-untrip="${esc(g.id)}" aria-label="빼기">✕</button></span>`).join('')
      : '<p class="empty">아래 창고 장비에 체크하면 여기에 모여요.</p>';
    const byCat = CATS.map(c => ({ c, items: m.gear.filter(g => catOf(g.cat).id === c.id) })).filter(x => x.items.length);
    $('tripStore').innerHTML = byCat.length ? byCat.map(({ c, items }) => `<h4 class="tripCat">${esc(c.name)}</h4>` + items.map(g => `
      <label class="chk${t.pick[g.id] ? ' on' : ''}"><input type="checkbox" data-pick="${esc(g.id)}"${t.pick[g.id] ? ' checked' : ''}>
        <img src="${thumbOf(g)}" alt=""><span><b>${esc(g.product)}${g.n > 1 ? ` ×${g.n}` : ''}</b><small>${g.d.join('×')}cm · ${g.kg}kg</small></span></label>`).join('')).join('')
      : '<p class="empty">나의 창고가 비어 있어요. 아래 "창고에 없는 장비 추가하기"로 골라도 돼요.</p>';
    $('tripCats').innerHTML = chips(tripCat);
    const rows = catalog(tripCat); $('tripAddList').innerHTML = rowsHtml(rows, '추가'); $('tripAddList').rows = rows;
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
    if (e.target.id === 'mvCancel') { moving = null; drawRoom(my().gear); return; }
    if (e.target.id === 'rackLock') { moving = null; unlocked = !unlocked; if (!unlocked) { save(); toast('선반 높이를 고정했어요'); } drawRoom(my().gear); return; }
    if (e.target.id === 'rackReset') { racksOf()[adjRack] = DEF_SHELF.slice(); drawRoom(my().gear); return; }
    const rk = e.target.closest('button[data-rk]');
    if (rk) { adjRack = +rk.dataset.rk; store3d?.home(adjRack, true); drawRoom(my().gear); return; }
    const adj = e.target.closest('button[data-adj]');
    if (adj) {
      const ys = racksOf()[adjRack], i = +adj.dataset.adj, v = ys[i] + RK.SNAP * +adj.dataset.dv;
      const lo = i ? ys[i - 1] + RK.GAP : 3, hi = i < ys.length - 1 ? ys[i + 1] - RK.GAP : RK.H - 3;
      if (v < lo || v > hi) { toast(v < lo ? '아래 칸과 15cm 이상 떨어져야 해요' : '위 칸과 15cm 이상 떨어져야 해요'); return; }
      ys[i] = v; drawRoom(my().gear); return;
    }
    const sh = e.target.closest('.fbox[data-gid]');
    if (sh) { pickId = pickId === sh.dataset.gid ? null : sh.dataset.gid; drawStore(); return; }
    const ac = e.target.closest('#addCats button[data-cat]');
    if (ac) { addCat = ac.dataset.cat; drawAddCat(); return; }
    const tc = e.target.closest('#tripCats button[data-cat]');
    if (tc) { tripCat = tc.dataset.cat; drawSim(); return; }
    const add = e.target.closest('#addList .addRow');
    if (add) { addGear($('addList').rows[+add.dataset.i]); return; }
    const tadd = e.target.closest('#tripAddList .addRow');
    if (tadd) {
      const r = $('tripAddList').rows[+tadd.dataset.i], t = trip();
      t.extra.push({ id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), cat: r.cat, brand: r.brand, product: r.product, option: r.option || '', d: r.d.map(Number), kg: +r.kg || 0, n: 1 });
      save(); toast(`가져갈 장비에 추가: ${r.product}`); drawSim(); return;
    }
    if (e.target.id === 'practiceGo') {
      const car = CARS[sim.ci], srcs = [];
      for (const { g } of tripGear()) { const c = catOf(g.cat); for (let k = 0; k < g.n; k++) srcs.push({ key: g.id, cat: g.cat, catName: c.name, brand: g.brand || '내 장비', product: g.product, option: g.option || '', d: g.d, kg: g.kg, required: true, color: c.color, glyph: c.glyph }); }
      startPractice({ car, fi: sim.fi, color: sim.color || car.color, srcs }); return;
    }
    const un = e.target.closest('[data-untrip]');
    if (un) { const t = trip(), id = un.dataset.untrip; delete t.pick[id]; t.extra = t.extra.filter(x => x.id !== id); save(); drawSim(); return; }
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
  });
  root.addEventListener('change', e => {
    const pk = e.target.closest('input[data-pick]');
    if (pk) { const t = trip(); if (pk.checked) t.pick[pk.dataset.pick] = true; else delete t.pick[pk.dataset.pick]; save(); drawSim(); }
  });
  $('simCar').addEventListener('change', () => { const ci = +$('simCar').value, mc = my().car; sim = { ci, fi: CARS[ci].folds.length - 1, color: carIdx(mc) === ci ? mc.color : CARS[ci].color }; drawSim(); });
  $('customForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, d = [f.w.value, f.dd.value, f.h.value].map(Number);
    if (d.some(v => !(v > 0 && v <= 300))) { toast('크기는 1~300cm로 넣어 주세요', 'bad'); return; }
    addGear({ cat: addCat, brand: '', product: f.name.value.trim() || '내 장비', option: '', d, kg: +f.kg.value || 0, custom: true });
    f.reset();
  });

  const photo = initPhotoAdd({ el: $('photoAdd'), cats: CATS, rows: () => CATS.flatMap(c => catalog(c.id)), add: addGear, toast, getBe: deps.getBe });
  return { show() { draw(); photo?.refresh?.(); } };
}
