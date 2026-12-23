// 관리자 모드: 회원정보 보기, 등록차량·캠핑장비 관리 (엑셀 양식 내려받기 → 고쳐서 올리기 → 미리보기 → 적용)
// 실제 권한은 Firestore 규칙(admins/{uid})이 막고, 이 화면은 관리자에게만 버튼이 보여요.
import { GEAR, CARS, BASE, gearBrandsToRows } from './data.js?v=1223e';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = t => t ? new Date(t).toLocaleDateString('ko-KR', { year: '2-digit', month: 'numeric', day: 'numeric' }) : '-';
const ymd = () => new Date().toISOString().slice(0, 10);
const dt = t => { if (!t) return ''; const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const tsv = rows => rows.map(r => r.map(v => String(v ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\r\n');
// 나는여기처럼: 엑셀에서 한글이 깨지지 않게 BOM을 붙인 탭 구분 txt
function saveTxt(name, text, btn) {
  const f = new File(['\ufeff' + text], name, { type: 'text/plain' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  if (btn) { const t = btn.textContent; btn.textContent = '내려받았어요'; setTimeout(() => btn.textContent = t, 2000); }
}
const DEF = { n: 1, row2Cols: 2, row3Cols: 0, wheelArchIn: .15 }; // 비워 둔 칸의 기본값
const uniq = a => [...new Set(a.filter(x => x != null && x !== ''))];

/* ---------- 양식(열) 정의 ---------- */
// t: s 글자, n 숫자, i 정수, yn 예/아니오, e 정해진 값 중 하나
const GEAR_COLS = [
  { k: 'cat', h: '분류', t: 's', req: true, note: '텐트, 타프, 테이블, 의자, 화롯대, 침구, 식기·키친, 쿨러, 수납박스, 냉방·온열 중 하나' },
  { k: 'brand', h: '브랜드', t: 's', req: true },
  { k: 'product', h: '제품명', t: 's', req: true },
  { k: 'option', h: '옵션', t: 's', note: '크기·구성 (예: M (4~5인)). 비우면 "기본"' },
  { k: 'w', h: '가로(cm)', t: 'n', req: true, min: 3, max: 250, note: '포장 상태 크기' },
  { k: 'd', h: '세로(cm)', t: 'n', req: true, min: 3, max: 250 },
  { k: 'h', h: '높이(cm)', t: 'n', req: true, min: 3, max: 200 },
  { k: 'kg', h: '무게(kg)', t: 'n', req: true, min: 0, max: 200 },
  { k: 'n', h: '개수', t: 'i', min: 1, max: 20, note: '의자 2개처럼 여러 개일 때. 비우면 1' },
];
const vals = k => uniq(BASE.vehicles.map(v => v[k]));
const CAR_COLS = () => [
  { k: 'id', h: 'ID', t: 's', req: true, note: '영문 소문자·숫자, 차마다 달라야 해요 (예: santafe)' },
  { k: 'brand', h: '제조사', t: 's', req: true },
  { k: 'name', h: '차명', t: 's', req: true, note: '예: 싼타페 (MX5)' },
  { k: 'year', h: '연식', t: 's' },
  { k: 'L', h: '전장(mm)', t: 'i', req: true, min: 3500, max: 6000 },
  { k: 'W', h: '전폭(mm)', t: 'i', req: true, min: 1500, max: 2300 },
  { k: 'H', h: '전고(mm)', t: 'i', req: true, min: 1300, max: 2200 },
  { k: 'WB', h: '축거(mm)', t: 'i', req: true, min: 2300, max: 3600 },
  { k: 'ground', h: '지상고(m)', t: 'n', req: true, min: .1, max: .4 },
  { k: 'wheelR', h: '바퀴 반지름(m)', t: 'n', req: true, min: .28, max: .5 },
  { k: 'wheelW', h: '바퀴 폭(m)', t: 'n', req: true, min: .15, max: .35 },
  { k: 'frontOH', h: '앞 오버행(m)', t: 'n', req: true, min: .5, max: 1.3 },
  { k: 'defaultColor', h: '기본색', t: 'c', req: true, note: '#8d6448 같은 색 코드' },
  { k: 'roofType', h: '지붕 모양', t: 'e', req: true, opts: vals('roofType') },
  { k: 'rails', h: '루프레일', t: 'yn' },
  { k: 'sunroof', h: '선루프', t: 'e', req: true, opts: uniq(['none', ...vals('sunroof')]) },
  { k: 'frontStyle', h: '앞모양', t: 'e', req: true, opts: vals('frontStyle') },
  { k: 'rearStyle', h: '뒷모양', t: 'e', req: true, opts: vals('rearStyle') },
  { k: 'trunk', h: '트렁크', t: 's', note: '안내 문구 (예: 725 L)' },
  { k: 'seats', h: '인승', t: 's', req: true, note: '예: 5·7인승' },
  { k: 'has3rdRow', h: '3열', t: 'yn', req: true },
  { k: 'row2Cols', h: '2열 좌석 수', t: 'i', min: 2, max: 3 },
  { k: 'row3Cols', h: '3열 좌석 수', t: 'i', min: 0, max: 3 },
  { k: 'disp', h: '디스플레이', t: 's' },
  { k: 'wheelArchIn', h: '휠하우스 돌출(m)', t: 'n', min: .05, max: .3 },
  { k: 'hasShelf', h: '트렁크 선반', t: 'yn' },
  { k: 'note', h: '설명', t: 's' },
  { k: 'trunkNote', h: '트렁크 설명', t: 's' },
];
const KIND = {
  gear: { name: '캠핑장비', cols: () => GEAR_COLS, key: r => [r.cat, r.brand, r.product, r.option].join(' | '),
    label: r => `${catName(r.cat)} · ${r.brand} ${r.product}${r.option ? ' ' + r.option : ''}`,
    current: () => gearBrandsToRows(Object.fromEntries(GEAR.map(c => [c.id, c.brands]))),
    base: () => gearBrandsToRows(BASE.gear) },
  cars: { name: '등록차량', cols: CAR_COLS, key: r => r.id, label: r => `${r.brand} ${r.name}`,
    current: () => CARS.map(c => c.v), base: () => BASE.vehicles },
};
const catName = id => GEAR.find(c => c.id === id)?.name || id;
const catId = v => { v = String(v ?? '').trim(); return GEAR.find(c => c.id === v || c.name === v || c.name.replace('·', '') === v.replace('·', ''))?.id; };

/* ---------- 엑셀 읽기·쓰기 (SheetJS, 관리자 화면에서만 불러와요) ---------- */
let xlsxP = null;
const loadXLSX = () => xlsxP ||= new Promise((ok, no) => {
  if (window.XLSX) return ok(window.XLSX);
  const s = document.createElement('script'); s.src = 'vendor/xlsx.full.min.js';
  s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxP = null; no(new Error('엑셀 도구를 불러오지 못했어요')); };
  document.head.appendChild(s);
});

function toSheetRows(kind, rows) {
  const cols = KIND[kind].cols();
  return rows.map(r => Object.fromEntries(cols.map(c => {
    let v = r[c.k];
    if (c.k === 'cat') v = catName(v);
    if (c.t === 'yn') v = v ? '예' : '아니오';
    return [c.h, v ?? ''];
  })));
}
async function download(kind, which) {
  const X = await loadXLSX(), K = KIND[kind], cols = K.cols();
  const rows = which === 'base' ? K.base() : K.current();
  const wb = X.utils.book_new();
  const ws = X.utils.json_to_sheet(toSheetRows(kind, rows), { header: cols.map(c => c.h) });
  ws['!cols'] = cols.map(c => ({ wch: Math.max(8, c.h.length * 2 + 2, c.t === 's' && /note|name|product/i.test(c.k) ? 22 : 0) }));
  X.utils.book_append_sheet(wb, ws, K.name);
  const guide = cols.map(c => ({ 열: c.h, 필수: c.req ? '필수' : '', 형식: { s: '글자', n: '숫자', i: '정수', yn: '예 / 아니오', e: '아래 값 중 하나', c: '색 코드' }[c.t],
    '범위·설명': [c.min != null ? `${c.min}~${c.max}` : '', c.opts ? c.opts.join(', ') : '', c.note || ''].filter(Boolean).join(' / ') }));
  const gs = X.utils.json_to_sheet([...guide, {}, { 열: '사용법', '범위·설명': `첫 번째 시트를 고치거나 줄을 더하고 지운 뒤 저장해서 관리자 모드에서 올리세요. 올린 목록이 기존 ${K.name} 목록 전체를 대신해요.` }]);
  gs['!cols'] = [{ wch: 16 }, { wch: 6 }, { wch: 14 }, { wch: 70 }];
  X.utils.book_append_sheet(wb, gs, '작성 안내');
  X.writeFile(wb, `campfit_${kind}_${which === 'base' ? 'default' : 'current'}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// 시트 → 행. 오류는 [{ row, col, msg }]
function parseRows(kind, sheetRows) {
  const cols = KIND[kind].cols(), out = [], errs = [];
  const head = Object.keys(sheetRows[0] || {});
  for (const c of cols) if (c.req && !head.includes(c.h)) errs.push({ row: 1, col: c.h, msg: '이 열이 없어요 (양식의 첫 줄 이름을 바꾸지 마세요)' });
  if (errs.length) return { rows: [], errs };
  sheetRows.forEach((sr, i) => {
    if (Object.values(sr).every(v => String(v ?? '').trim() === '')) return; // 빈 줄
    const r = {}, line = i + 2;
    for (const c of cols) {
      let v = sr[c.h]; const raw = String(v ?? '').trim();
      if (raw === '') {
        if (c.req) errs.push({ row: line, col: c.h, msg: '비어 있어요' });
        r[c.k] = c.t === 'yn' ? false : c.k in DEF ? DEF[c.k] : c.t === 'n' || c.t === 'i' ? undefined : '';
        if (r[c.k] === undefined) delete r[c.k];
        continue;
      }
      if (c.t === 'n' || c.t === 'i') {
        const n = Number(raw.replace(/,/g, ''));
        if (!isFinite(n)) { errs.push({ row: line, col: c.h, msg: `숫자가 아니에요: ${raw}` }); continue; }
        if (c.t === 'i' && !Number.isInteger(n)) { errs.push({ row: line, col: c.h, msg: `정수여야 해요: ${raw}` }); continue; }
        if (c.min != null && (n < c.min || n > c.max)) errs.push({ row: line, col: c.h, msg: `${c.min}~${c.max} 사이여야 해요: ${n}` });
        r[c.k] = n;
      } else if (c.t === 'yn') {
        if (/^(예|y|yes|o|true|1|있음)$/i.test(raw)) r[c.k] = true;
        else if (/^(아니오|아니요|n|no|x|false|0|없음)$/i.test(raw)) r[c.k] = false;
        else errs.push({ row: line, col: c.h, msg: `예 / 아니오 로 적어 주세요: ${raw}` });
      } else if (c.t === 'e') {
        if (!c.opts.includes(raw)) errs.push({ row: line, col: c.h, msg: `정해진 값이 아니에요: ${raw} (작성 안내 시트 참고)` });
        r[c.k] = raw;
      } else if (c.t === 'c') {
        if (!/^#[0-9a-f]{6}$/i.test(raw)) errs.push({ row: line, col: c.h, msg: `#8d6448 같은 색 코드여야 해요: ${raw}` });
        r[c.k] = raw.toLowerCase();
      } else if (c.k === 'cat') {
        const id = catId(raw); if (!id) errs.push({ row: line, col: c.h, msg: `없는 분류예요: ${raw}` });
        r[c.k] = id || raw;
      } else if (c.k === 'id') {
        if (!/^[a-z0-9_-]{2,24}$/.test(raw)) errs.push({ row: line, col: c.h, msg: `영문 소문자·숫자로 적어 주세요: ${raw}` });
        r[c.k] = raw;
      } else r[c.k] = raw;
    }
    if (kind === 'cars' && r.has3rdRow && !r.row3Cols) r.row3Cols = 2;
    r._line = line; out.push(r);
  });
  // 같은 항목이 두 번
  const seen = new Map();
  for (const r of out) { const k = KIND[kind].key(r); if (seen.has(k)) errs.push({ row: r._line, col: '', msg: `${seen.get(k)}번째 줄과 같은 항목이에요` }); else seen.set(k, r._line); }
  if (!out.length) errs.push({ row: 0, col: '', msg: '내용이 있는 줄이 없어요' });
  if (kind === 'gear') for (const c of GEAR) if (!out.some(r => r.cat === c.id)) errs.push({ row: 0, col: '분류', msg: `"${c.name}" 분류가 하나도 없어요 (게임에 꼭 필요해요)` });
  return { rows: out, errs };
}
async function readFile(kind, file) {
  const X = await loadXLSX();
  const buf = await file.arrayBuffer();
  const wb = /\.csv$/i.test(file.name) ? X.read(new TextDecoder('utf-8').decode(buf).replace(/^\ufeff/, ''), { type: 'string' }) : X.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  return parseRows(kind, X.utils.sheet_to_json(ws, { defval: '', raw: false }));
}
function diff(kind, oldRows, newRows) {
  const K = KIND[kind], cols = K.cols().map(c => c.k), om = new Map(oldRows.map(r => [K.key(r), r]));
  const add = [], chg = [], keep = new Set();
  for (const r of newRows) {
    const k = K.key(r), o = om.get(k); keep.add(k);
    if (!o) add.push(r);
    else { const f = cols.filter(c => String(o[c] ?? '') !== String(r[c] ?? '') && !(c === 'n' && (o[c] || 1) === (r[c] || 1)) && !(c === 'option' && !o[c] && r[c] === '기본')); if (f.length) chg.push({ r, f }); }
  }
  const del = oldRows.filter(r => !keep.has(K.key(r)));
  return { add, chg, del };
}

/* ---------- 화면 ---------- */
export function initAdmin({ el, getBe, toast, onApplied }) {
  let tab = 'users', users = null, pending = null, cat = {};
  const $ = s => el.querySelector(s);
  const be = () => getBe();

  async function show() {
    try { cat = await be().getCatalog(); } catch { cat = {}; }
    draw();
  }
  function draw() {
    el.querySelectorAll('#adSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const body = $('#adBody');
    if (tab === 'users') return drawUsers(body);
    drawCatalog(body, tab);
  }

  async function drawUsers(body) {
    body.innerHTML = '<p class="adNote">회원 목록을 불러오는 중…</p>';
    try { users = await be().listUsers(); }
    catch (e) { body.innerHTML = `<p class="adErr">회원 목록을 읽지 못했어요 (${esc(e.code || e.message)}). Firebase 규칙을 새로 붙여 넣었는지 확인해 주세요.</p>`; return; }
    users.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const week = Date.now() - 7 * 864e5, pf = u => u.profile || {};
    body.innerHTML = `
      <div class="meStats my3 inline"><div><small>전체 회원</small><b>${users.length}명</b></div><div><small>최근 7일 접속</small><b>${users.filter(u => (u.lastAt || 0) > week).length}명</b></div><div><small>수료</small><b>${users.filter(u => u.certAt).length}명</b></div></div>
      <div class="adBtns"><button id="adTxtU">📄 회원 txt 내려받기</button><button id="adTxtG">📄 보유 장비 txt 내려받기</button></div>
      <input class="adSearch" id="adQ" placeholder="닉네임·성명·지역 검색">
      <div class="adTable"><table><thead><tr><th>닉네임</th><th>성명</th><th>성별</th><th>연령대</th><th>지역</th><th>가입</th><th>마지막 접속</th><th>단계</th><th>내 차</th><th>창고</th><th>이메일</th></tr></thead>
      <tbody>${users.map(u => `<tr data-n="${esc([u.nick, pf(u).name, pf(u).sido, pf(u).sigungu].join(' ').toLowerCase())}"><td><b>${esc(u.nick || '(없음)')}</b>${u.certAt ? ' 🎓' : ''}</td><td>${esc(pf(u).name || '-')}</td><td>${esc(pf(u).gender || '-')}</td><td>${esc(pf(u).ageGroup || '-')}</td><td>${esc([pf(u).sido, pf(u).sigungu].filter(Boolean).join(' ') || '-')}</td><td>${day(u.createdAt)}</td><td>${day(u.lastAt)}</td><td>${(u.cleared || []).length}/10</td><td>${esc(u.my?.car ? `${u.my.car.maker} ${u.my.car.model}` : '-')}</td><td>${(u.my?.gear || []).reduce((t, g) => t + (g.n || 1), 0)}개</td><td>${esc(pf(u).email || '-')}</td></tr>`).join('')}</tbody></table></div>
      <p class="adNote">기본정보(성명·성별·연령대·지역·이메일)는 이번 업데이트 뒤 가입하거나 다시 로그인한 회원부터 채워져요. txt는 탭으로 나뉜 표라 엑셀에서 바로 열려요.</p>`;
    $('#adTxtU').onclick = e => saveTxt(`campfit_members_${ymd()}.txt`, tsv([
      ['번호', '닉네임', '성명', '성별', '연령대', '시도', '시군구', '이메일', '가입일', '마지막접속', '완료단계', '수료', '코인', '내차_제조사', '내차_모델', '내차_시트', '내차_색', '창고_장비종류', '창고_장비개수', '창고_총무게kg', '창고_총부피L', '회원번호'],
      ...users.map((u, i) => { const g = u.my?.gear || [], c = u.my?.car;
        return [i + 1, u.nick, pf(u).name, pf(u).gender, pf(u).ageGroup, pf(u).sido, pf(u).sigungu, pf(u).email, dt(u.createdAt), dt(u.lastAt), (u.cleared || []).length, u.certAt ? '예' : '', u.coins ?? '',
          c?.maker, c?.model, c ? CARS.find(x => x.maker === c.maker && x.model === c.model)?.folds[c.fold]?.label || '' : '', c?.color || '', g.length, g.reduce((t, x) => t + (x.n || 1), 0),
          g.reduce((t, x) => t + (x.kg || 0) * (x.n || 1), 0).toFixed(1), Math.round(g.reduce((t, x) => t + (x.d ? x.d[0] * x.d[1] * x.d[2] / 1000 : 0) * (x.n || 1), 0)), u.uid]; })]), e.target);
    $('#adTxtG').onclick = e => saveTxt(`campfit_member_gear_${ymd()}.txt`, tsv([
      ['번호', '닉네임', '성별', '연령대', '시도', '시군구', '내차_제조사', '내차_모델', '분류', '브랜드', '제품명', '옵션', '가로cm', '세로cm', '높이cm', '무게kg', '개수', '직접입력', '회원번호'],
      ...users.flatMap(u => (u.my?.gear || []).map(g => [u.nick, pf(u).gender, pf(u).ageGroup, pf(u).sido, pf(u).sigungu, u.my?.car?.maker, u.my?.car?.model,
        catName(g.cat), g.brand, g.product, g.option, g.d?.[0], g.d?.[1], g.d?.[2], g.kg, g.n || 1, g.custom ? '예' : '', u.uid])).map((r, i) => [i + 1, ...r])]), e.target);
    $('#adQ').oninput = e => { const q = e.target.value.trim().toLowerCase(); el.querySelectorAll('.adTable tbody tr').forEach(tr => tr.hidden = q && !tr.dataset.n.includes(q)); };
  }

  function drawCatalog(body, kind) {
    const K = KIND[kind], info = cat[kind], now = K.current();
    body.innerHTML = `
      <div class="myBox adSrc">
        <p><b>지금 쓰는 ${K.name} 목록</b>: ${info?.rows?.length ? `관리자가 올린 목록 · ${new Date(info.at).toLocaleString('ko-KR')}` : '기본 목록'} · ${kind === 'gear' ? `${now.length}개 옵션` : `${now.length}대`}</p>
        <div class="adBtns">
          <button id="adDown">📥 양식 내려받기</button>
          <label class="adUp">📤 고친 파일 올리기<input type="file" id="adFile" accept=".xlsx,.xls,.csv" hidden></label>
        </div>
        <p class="adNote">엑셀(.xlsx) 또는 CSV(UTF-8). 내려받은 파일의 첫 시트를 고치고 줄을 더하거나 지워서 올리면, 올린 목록이 ${K.name} 목록 전체를 대신해요. 칸 설명은 "작성 안내" 시트에 있어요.${kind === 'cars' ? ' 앞모양·뒷모양·지붕 모양은 지금 있는 모양 중에서 골라요. 새 모양은 모델링 코드로 추가해야 해요.' : ''}</p>
      </div>
      <div id="adPrev"></div>
      ${info?.rows?.length ? `<p class="adFoot"><button class="linkBtn" id="adReset">기본 목록으로 되돌리기</button> · <button class="linkBtn" id="adBase">기본 목록 양식 내려받기</button></p>` : ''}`;
    $('#adDown').onclick = () => download(kind, 'current').catch(e => toast(e.message, 'bad'));
    if ($('#adBase')) $('#adBase').onclick = () => download(kind, 'base').catch(e => toast(e.message, 'bad'));
    $('#adFile').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      $('#adPrev').innerHTML = '<p class="adNote">파일을 읽는 중…</p>';
      try { pending = { kind, file: f.name, ...(await readFile(kind, f)) }; drawPreview(kind); }
      catch (err) { $('#adPrev').innerHTML = `<p class="adErr">파일을 읽지 못했어요: ${esc(err.message)}</p>`; }
    };
    if ($('#adReset')) $('#adReset').onclick = async () => {
      if (!confirmTwice($('#adReset'), '한 번 더 누르면 기본 목록으로 돌아가요')) return;
      try { await be().clearCatalog(kind); toast(`${K.name} 목록을 기본으로 되돌렸어요. 새로고침하면 반영돼요`); cat = await be().getCatalog(); onApplied?.(kind, null); draw(); }
      catch (err) { toast('되돌리지 못했어요: ' + (err.code || err.message), 'bad'); }
    };
  }

  function drawPreview(kind) {
    const K = KIND[kind], P = pending, box = $('#adPrev');
    if (P.errs.length) {
      box.innerHTML = `<div class="myBox adBad"><p><b>${esc(P.file)}</b>에서 고칠 곳이 ${P.errs.length}군데 있어요. 고쳐서 다시 올려 주세요.</p>
        <ul class="adErrs">${P.errs.slice(0, 40).map(e => `<li>${e.row ? `${e.row}번째 줄` : '전체'}${e.col ? ` · ${esc(e.col)}` : ''}: ${esc(e.msg)}</li>`).join('')}${P.errs.length > 40 ? `<li>… 외 ${P.errs.length - 40}개</li>` : ''}</ul></div>`;
      return;
    }
    const d = diff(kind, K.current(), P.rows);
    const li = (arr, f) => arr.slice(0, 30).map(f).join('') + (arr.length > 30 ? `<li>… 외 ${arr.length - 30}개</li>` : '');
    const colName = k => K.cols().find(c => c.k === k)?.h || k;
    box.innerHTML = `<div class="myBox adOk">
      <p><b>${esc(P.file)}</b> · ${P.rows.length}${kind === 'gear' ? '개 옵션' : '대'} · 오류 없음</p>
      <div class="meStats my3 inline"><div><small>추가</small><b>${d.add.length}</b></div><div><small>변경</small><b>${d.chg.length}</b></div><div><small>삭제</small><b>${d.del.length}</b></div></div>
      ${d.add.length ? `<details open><summary>추가 ${d.add.length}</summary><ul>${li(d.add, r => `<li class="a">＋ ${esc(K.label(r))}</li>`)}</ul></details>` : ''}
      ${d.chg.length ? `<details open><summary>변경 ${d.chg.length}</summary><ul>${li(d.chg, x => `<li class="c">✎ ${esc(K.label(x.r))} <small>(${x.f.map(colName).map(esc).join(', ')})</small></li>`)}</ul></details>` : ''}
      ${d.del.length ? `<details open><summary>삭제 ${d.del.length}</summary><ul>${li(d.del, r => `<li class="d">－ ${esc(K.label(r))}</li>`)}</ul></details>` : ''}
      ${!d.add.length && !d.chg.length && !d.del.length ? '<p class="adNote">지금 목록과 똑같아요.</p>' : ''}
      <div class="adBtns"><button class="big" id="adApply" ${!d.add.length && !d.chg.length && !d.del.length ? 'disabled' : ''}>적용하기 (모든 회원에게 반영)</button><button id="adCancel">취소</button></div>
      <p class="adNote">회원들이 이미 창고에 담은 장비와 등록한 차는 그대로 남아요. 새 목록은 다음 접속부터 보여요.</p></div>`;
    $('#adCancel').onclick = () => { pending = null; box.innerHTML = ''; };
    $('#adApply').onclick = async () => {
      const b = $('#adApply'); b.disabled = true; b.textContent = '저장 중…';
      const rows = P.rows.map(({ _line, ...r }) => r);
      try {
        await be().setCatalog(kind, rows);
        cat = await be().getCatalog(); pending = null;
        onApplied?.(kind, cat[kind]);
        toast(`${K.name} 목록을 적용했어요`); draw();
      } catch (err) { b.disabled = false; b.textContent = '적용하기 (모든 회원에게 반영)'; toast('저장하지 못했어요: ' + (err.code || err.message), 'bad'); }
    };
  }

  el.addEventListener('click', e => {
    const s = e.target.closest('#adSeg button'); if (s) { tab = s.dataset.t; pending = null; draw(); }
  });
  return { show };
}

// 되돌리기처럼 되돌릴 수 없는 버튼은 두 번 눌러야 해요
function confirmTwice(btn, msg) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1'; const t = btn.textContent; btn.textContent = msg;
  setTimeout(() => { delete btn.dataset.armed; btn.textContent = t; }, 4000);
  return false;
}
