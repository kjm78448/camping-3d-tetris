// 스토리: 장비 구입 리뷰 / 캠핑장 리뷰 / 캠핑 일기 (사진 + 글)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => (typeof u === 'string' && (u.startsWith('/_blob/') || u.startsWith('https://') || u.startsWith('data:image/'))) ? u : '';

const KINDS = {
  gear: { name: '장비 리뷰', ico: '🛒', empty: '산 장비의 솔직한 후기를 남겨 보세요.' },
  site: { name: '캠핑장 리뷰', ico: '⛺', empty: '다녀온 캠핑장의 사이트, 화장실, 개수대 등을 기록해 보세요.' },
  diary: { name: '캠핑 일기', ico: '📔', empty: '캠핑에서 있었던 일을 사진과 함께 남겨 보세요.' },
};
const MOODS = ['☀️', '⛅', '☁️', '🌧️', '❄️', '🌙'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);

export function initStory({ getBe, getProg, toast }) {
  const $ = id => document.getElementById(id);
  let kind = 'gear', posts = null, loading = false, editing = null, photos = [], open = null;

  async function load() {
    const be = getBe(); if (!be?.stories) return;
    loading = true; drawList();
    try { posts = await be.stories.list(); }
    catch { posts = posts || []; toast('스토리를 불러오지 못했어요', 'bad'); }
    loading = false; drawList();
  }

  function drawList() {
    document.querySelectorAll('#story .mySeg button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
    $('stWrite').textContent = `＋ ${KINDS[kind].name} 쓰기`;
    const box = $('stList');
    if (loading && !posts) { box.innerHTML = '<p class="empty">불러오는 중…</p>'; return; }
    const list = (posts || []).filter(p => p.kind === kind);
    if (!list.length) { box.innerHTML = `<div class="stEmpty"><div>${KINDS[kind].ico}</div><p>${KINDS[kind].empty}</p></div>`; return; }
    box.innerHTML = list.map(p => {
      const ph = (p.photos || []).map(x => safeUrl(x.url)).filter(Boolean);
      const meta = p.kind === 'gear' ? [p.where, p.price ? Number(p.price).toLocaleString() + '원' : ''] : p.kind === 'site' ? [p.region, p.date] : [p.date, p.mood];
      return `<article class="stCard${open === p.id ? ' open' : ''}" data-id="${esc(p.id)}">
        ${ph.length ? `<div class="stPh${ph.length > 1 ? ' multi' : ''}">${(open === p.id ? ph : ph.slice(0, 1)).map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('')}${ph.length > 1 && open !== p.id ? `<span>+${ph.length - 1}</span>` : ''}</div>` : ''}
        <div class="stBody">
          <small class="stTag">${esc(p.kind === 'gear' ? p.item : p.kind === 'site' ? p.place : '')}</small>
          <h3>${esc(p.title)}</h3>
          ${p.rating ? `<p class="stStar" aria-label="별점 ${p.rating}점">${stars(p.rating)}</p>` : ''}
          <p class="stMeta">${meta.filter(Boolean).map(esc).join(' · ')}</p>
          <p class="stText">${esc(p.text).replace(/\n/g, '<br>')}</p>
          <div class="stAct"><button data-a="edit">수정</button><button data-a="del">삭제</button></div>
        </div></article>`;
    }).join('');
  }

  function form(p) {
    editing = p || { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, at: Date.now(), date: today(), rating: 5, photos: [] };
    photos = [...(editing.photos || [])];
    const k = editing.kind;
    const gearNames = (getProg()?.my?.gear || []).map(g => `${g.brand ? g.brand + ' ' : ''}${g.product}`);
    $('stFormBox').innerHTML = `
      <form id="stForm" class="acForm stForm">
        <h3>${KINDS[k].ico} ${KINDS[k].name} ${p ? '수정' : '쓰기'}</h3>
        ${k === 'gear' ? `
          <label>장비 이름<input name="item" list="stGearList" maxlength="40" required value="${esc(editing.item)}" placeholder="예: 콜맨 터프돔"></label>
          <datalist id="stGearList">${gearNames.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
          <div class="dims3 two"><label>산 곳<input name="where" maxlength="20" value="${esc(editing.where)}" placeholder="예: 쿠팡"></label><label>가격(원)<input name="price" type="number" inputmode="numeric" min="0" value="${esc(editing.price)}"></label></div>` : ''}
        ${k === 'site' ? `
          <label>캠핑장 이름<input name="place" maxlength="40" required value="${esc(editing.place)}" placeholder="예: 자라섬 캠핑장"></label>
          <div class="dims3 two"><label>지역<input name="region" maxlength="20" value="${esc(editing.region)}" placeholder="예: 가평"></label><label>다녀온 날<input name="date" type="date" value="${esc(editing.date)}"></label></div>` : ''}
        ${k === 'diary' ? `
          <div class="dims3 two"><label>날짜<input name="date" type="date" value="${esc(editing.date)}"></label><label>날씨<select name="mood">${MOODS.map(m => `<option${m === editing.mood ? ' selected' : ''}>${m}</option>`).join('')}</select></label></div>` : ''}
        <label>제목<input name="title" maxlength="50" required value="${esc(editing.title)}"></label>
        ${k !== 'diary' ? `<div class="rate" role="radiogroup" aria-label="별점">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-r="${n}" class="${n <= editing.rating ? 'on' : ''}" aria-label="${n}점">★</button>`).join('')}</div>` : ''}
        <label>내용<textarea name="text" rows="6" maxlength="3000" required>${esc(editing.text)}</textarea></label>
        <div class="stPhotos" id="stPhotos"></div>
        <label class="stAdd">📷 사진 추가 (최대 6장)<input type="file" id="stFile" accept="image/*" multiple hidden></label>
        <p class="acErr" id="stErr"></p>
        <div class="btns"><button class="big" type="submit">저장</button><button type="button" id="stCancel">취소</button></div>
      </form>`;
    drawPhotos();
    $('stFormBox').hidden = false; $('stList').hidden = true; $('stWrite').hidden = true;
    window.scrollTo(0, 0);
  }

  function drawPhotos() {
    $('stPhotos').innerHTML = photos.map((x, i) => `<div><img src="${esc(safeUrl(x.url))}" alt=""><button type="button" data-p="${i}" aria-label="사진 빼기">×</button></div>`).join('');
  }

  function closeForm() { $('stFormBox').hidden = true; $('stFormBox').innerHTML = ''; $('stList').hidden = false; $('stWrite').hidden = false; editing = null; }

  /* ---------- 이벤트 ---------- */
  const root = $('story');
  root.addEventListener('click', async e => {
    const seg = e.target.closest('.mySeg button');
    if (seg) { kind = seg.dataset.k; open = null; closeForm(); drawList(); return; }
    if (e.target.id === 'stWrite') { form(); return; }
    if (e.target.id === 'stCancel') { closeForm(); return; }
    const r = e.target.closest('.rate button');
    if (r) { editing.rating = +r.dataset.r; root.querySelectorAll('.rate button').forEach(b => b.classList.toggle('on', +b.dataset.r <= editing.rating)); return; }
    const px = e.target.closest('#stPhotos button');
    if (px) { photos.splice(+px.dataset.p, 1); drawPhotos(); return; }
    const act = e.target.closest('.stAct button');
    const card = e.target.closest('.stCard');
    if (act && card) {
      const p = posts.find(x => x.id === card.dataset.id);
      if (act.dataset.a === 'edit') form(p);
      else if (act.dataset.a === 'del') {
        if (card.dataset.confirm) {
          try { await getBe().stories.del(p.id); posts = posts.filter(x => x !== p); drawList(); toast('삭제했어요'); }
          catch { toast('삭제하지 못했어요', 'bad'); }
        } else { card.dataset.confirm = 1; act.textContent = '한 번 더 누르면 삭제'; act.classList.add('warn'); }
      }
      return;
    }
    if (card) { open = open === card.dataset.id ? null : card.dataset.id; drawList(); }
  });
  root.addEventListener('change', async e => {
    if (e.target.id !== 'stFile') return;
    const files = [...e.target.files].slice(0, 6 - photos.length);
    e.target.value = '';
    if (!files.length) { toast('사진은 6장까지 올릴 수 있어요'); return; }
    $('stErr').textContent = '사진 올리는 중…';
    for (const f of files) {
      try { photos.push(await getBe().stories.photo(f)); drawPhotos(); }
      catch (err) { $('stErr').textContent = err.message || '사진을 올리지 못했어요'; return; }
    }
    $('stErr').textContent = '';
  });
  root.addEventListener('submit', async e => {
    if (e.target.id !== 'stForm') return;
    e.preventDefault();
    const f = e.target, v = n => f[n]?.value?.trim() ?? '';
    const post = { ...editing, title: v('title'), text: f.text.value, photos };
    for (const n of ['item', 'where', 'price', 'place', 'region', 'date', 'mood']) if (f[n]) post[n] = v(n);
    if (post.kind === 'diary') delete post.rating;
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await getBe().stories.put(post);
      posts = [post, ...(posts || []).filter(x => x.id !== post.id)].sort((a, b) => b.at - a.at);
      closeForm(); open = post.id; drawList(); toast('저장했어요');
    } catch (err) { btn.disabled = false; $('stErr').textContent = err.message || '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.'; }
  });

  return { show() { if (!posts && !loading) load(); else drawList(); } };
}
