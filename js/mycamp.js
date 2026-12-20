// My캠핑: 나의 창고(가진 장비) + 내 차량 + 싣기 시뮬레이션
// 기록은 로그인한 계정의 진행 기록(prog.my)에 함께 저장돼요.
import { cells, carDims, autoPack } from './pack.js?v=1220m';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initMyCamp(deps) {
  const { CARS, GEAR, OPTIONAL, World, thumbnail, makeItemMesh, getProg, save, toast } = deps;
  const $ = id => document.getElementById(id);
  const root = $('my');
  let tab = 'store', world = null, sim = null; // sim: { ci, fi }
  const thumbs = {};

  // 분류 목록: 게임 분류 + 기타
  const CATS = [...GEAR.map(g => ({ id: g.id, name: g.name, color: g.color, glyph: g.glyph })), { id: 'etc', name: '기타', color: 0x5d6d7e, glyph: 'box' }];
  const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1];

  const my = () => {
    const p = getProg(); if (!p) return null;
    if (!p.my) p.my = { car: null, gear: [] };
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

  function drawCar() {
    const m = my(), ci = carIdx(m.car);
    const makers = [...new Set(CARS.map(c => c.maker))];
    const mk = $('carMaker').value || (ci >= 0 ? CARS[ci].maker : makers[0]);
    $('carMaker').innerHTML = makers.map(x => `<option${x === mk ? ' selected' : ''}>${esc(x)}</option>`).join('');
    const models = CARS.map((c, i) => ({ c, i })).filter(x => x.c.maker === mk);
    const selI = +($('carModel').dataset.sel ?? -1);
    const mi = models.some(x => x.i === selI) ? selI : (ci >= 0 && CARS[ci].maker === mk ? ci : models[0].i);
    $('carModel').innerHTML = models.map(x => `<option value="${x.i}"${x.i === mi ? ' selected' : ''}>${esc(x.c.model)} (${esc(x.c.type)})</option>`).join('');
    $('carModel').dataset.sel = mi;
    const car = CARS[mi];
    $('carFolds').innerHTML = car.folds.map((f, fi) => {
      const [W, D, H] = f.dims, on = ci === mi && m.car.fold === fi;
      return `<button class="fold${on ? ' on' : ''}" data-fi="${fi}"><b>${esc(f.label)}</b><span>${W}×${D}×${H}cm · 약 ${Math.round(W * D * H / 1000).toLocaleString()}L</span><i>${on ? '내 차 ✓' : '이걸로 등록'}</i></button>`;
    }).join('');
    $('myCarNow').innerHTML = ci >= 0
      ? `지금 내 차: <b>${esc(CARS[ci].maker)} ${esc(CARS[ci].model)}</b> · ${esc(CARS[ci].folds[m.car.fold].label)}`
      : '아직 등록한 차가 없어요. 아래에서 골라 주세요.';
  }

  function drawSim() {
    const m = my(), ci = carIdx(m.car);
    if (!sim) sim = ci >= 0 ? { ci, fi: m.car.fold } : { ci: 0, fi: CARS[0].folds.length - 1 };
    $('simCar').innerHTML = CARS.map((c, i) => `<option value="${i}"${i === sim.ci ? ' selected' : ''}>${i === ci ? '★ 내 차 · ' : ''}${esc(c.maker)} ${esc(c.model)}</option>`).join('');
    $('simFold').innerHTML = CARS[sim.ci].folds.map((f, fi) => `<option value="${fi}"${fi === sim.fi ? ' selected' : ''}>${esc(f.label)} (${f.dims.join('×')}cm)</option>`).join('');
    const items = m.gear.flatMap(g => Array.from({ length: g.n }, (_, k) => Object.assign(toItem(g, k), { src: g })));
    if (!items.length) { $('simOut').innerHTML = '<p class="empty">먼저 "나의 창고"에 장비를 담아 주세요.</p>'; $('myView').hidden = true; $('simAll').innerHTML = ''; return; }
    run(items);
    // 다른 차로 바꾸면? (같은 장비로 모든 차량·폴딩 비교)
    const rows = [];
    CARS.forEach((c, i) => c.folds.forEach((f, fi) => {
      const [W, D, H] = carDims(c, fi), r = autoPack(items, W, D, H);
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
    const r = autoPack(items, W, D, H);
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
    world.resetCar(); world.buildCar(car, dims, deps.wellsFor(...dims));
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
    const fold = e.target.closest('.fold');
    if (fold) {
      const mi = +$('carModel').value, c = CARS[mi];
      my().car = { maker: c.maker, model: c.model, fold: +fold.dataset.fi };
      save(); toast(`내 차로 등록했어요: ${c.model}`); sim = null; drawCar(); return;
    }
    const cmp = e.target.closest('.cmp');
    if (cmp) { sim = { ci: +cmp.dataset.ci, fi: +cmp.dataset.fi }; drawSim(); $('myView').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (e.target.id === 'addOpen') { $('addBox').hidden = !$('addBox').hidden; if (!$('addBox').hidden) drawAddCat(); return; }
    if (e.target.id === 'customOpen') { $('customBox').hidden = !$('customBox').hidden; $('customCat').innerHTML = CATS.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join(''); return; }
  });
  $('addCat').addEventListener('change', drawAddCat);
  $('carMaker').addEventListener('change', () => { $('carModel').dataset.sel = -1; drawCar(); });
  $('carModel').addEventListener('change', () => { $('carModel').dataset.sel = $('carModel').value; drawCar(); });
  $('simCar').addEventListener('change', () => { sim = { ci: +$('simCar').value, fi: CARS[+$('simCar').value].folds.length - 1 }; drawSim(); });
  $('simFold').addEventListener('change', () => { sim.fi = +$('simFold').value; drawSim(); });
  $('customForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, d = [f.w.value, f.dd.value, f.h.value].map(Number);
    if (d.some(v => !(v > 0 && v <= 300))) { toast('크기는 1~300cm로 넣어 주세요', 'bad'); return; }
    addGear({ cat: f.cat.value, brand: '', product: f.name.value.trim() || '내 장비', option: '', d, kg: +f.kg.value || 0, custom: true });
    f.reset(); $('customBox').hidden = true;
  });

  return { show() { if (!world) tab = tab || 'store'; draw(); } };
}
