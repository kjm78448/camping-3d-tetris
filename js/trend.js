// 트랜드: 분야별 인기 순위, 가격 비교, 리뷰 요약, 나에게 맞는 추천
import { TREND, TREND_UPDATED } from './trenddata.js?v=1222k';

const PEOPLE = [{ k: 2, t: '1~2인' }, { k: 4, t: '3~4인' }, { k: 6, t: '5인 이상' }];
const BUDGET = [{ k: 'value', t: '가성비' }, { k: 'mid', t: '적당히' }, { k: 'premium', t: '좋은 걸로' }];
const FOCUS = [{ k: 'light', t: '가벼움·작은 부피' }, { k: 'comfort', t: '편안함' }, { k: 'easy', t: '설치 쉬움' }, { k: 'mood', t: '감성' }];
const SNAME = { light: '가벼움', comfort: '편안함', easy: '쉬움', mood: '감성', value: '가성비' };

export function initTrend({ CARS, getProg, save }) {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const root = $('trend');
  let cat = TREND[0].id, open = -1;

  const pref = () => {
    const p = getProg();
    if (!p) return { ppl: 4, budget: 'mid', focus: 'easy' };
    return p.trendPref || (p.trendPref = { ppl: 4, budget: 'mid', focus: 'easy' });
  };
  const myCar = () => {
    const c = getProg()?.my?.car; if (!c) return null;
    const car = CARS.find(x => x.maker === c.maker && x.model === c.model); if (!car) return null;
    const f = car.folds[c.fold] || car.folds[0], [W, D, H] = f.dims;
    return { name: `${car.model} ${f.label}`, L: W * D * H / 1000 };
  };
  const owned = it => (getProg()?.my?.gear || []).some(g => g.brand === it.b && (it.n.startsWith(g.product) || g.product.startsWith(it.n)));
  const won = n => `${n}만`;
  const price = it => it.p[0] === it.p[1] ? `${it.p[0]}만 원` : `${it.p[0]}~${it.p[1]}만 원`;
  const revN = n => n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}천` : String(n);
  const stars = r => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));

  // 추천 점수: 인원 맞춤 + 예산 + 중요하게 보는 점 + 인기 + 내 차 트렁크
  function score(it, i, list, pr, car) {
    let s = (list.length - i) * .4 + it.r;
    const why = [];
    const need = pr.ppl;
    if (it.ppl) {
      const [a, b] = it.ppl;
      if (b >= need && a <= need + 1) { s += 2; if (it.ppl[1] > 1) why.push(`${PEOPLE.find(x => x.k === need).t}에 맞는 크기`); }
      else if (b < need) s -= it.ppl[1] === 1 ? 0 : 3;
      else s -= 1;
    }
    const lo = Math.min(...list.map(x => x.p[0])), hi = Math.max(...list.map(x => x.p[1]));
    const rel = ((it.p[0] + it.p[1]) / 2 - lo) / Math.max(1, hi - lo);
    if (pr.budget === 'value') { s += it.s.value * 1.2 - rel * 3; if (it.s.value >= 5) why.push('가성비가 좋아요'); }
    if (pr.budget === 'mid') s += it.s.value * .5 - Math.abs(rel - .45) * 2;
    if (pr.budget === 'premium') { s += (it.s.mood + it.s.comfort) * .5 + rel * 2; if (rel > .6) why.push('품질·만족도 상위 제품이에요'); }
    s += it.s[pr.focus] * 1.6;
    if (it.s[pr.focus] >= 4) why.push(`${SNAME[pr.focus]} ${it.s[pr.focus]}/5`);
    if (car) {
      const pct = it.L / car.L * 100;
      if (pct > 12) s -= (pct - 12) * .15;
      why.push(`내 차 트렁크의 약 ${Math.max(1, Math.round(pct))}%`);
    }
    if (it.up === 'up') s += .4;
    return { s, why };
  }

  function draw() {
    if (!root.classList.contains('on')) return;
    const C = TREND.find(c => c.id === cat), pr = pref(), car = myCar();
    $('trCats').innerHTML = TREND.map(c => `<button data-c="${c.id}" class="${c.id === cat ? 'cur' : ''}">${c.ico} ${esc(c.name)}</button>`).join('');
    const pill = (arr, key) => arr.map(o => `<button data-k="${key}" data-v="${o.k}" class="${pr[key] === o.k ? 'on' : ''}">${esc(o.t)}</button>`).join('');
    $('trPrefPpl').innerHTML = pill(PEOPLE, 'ppl');
    $('trPrefBudget').innerHTML = pill(BUDGET, 'budget');
    $('trPrefFocus').innerHTML = pill(FOCUS, 'focus');

    const scored = C.items.map((it, i) => ({ it, i, ...score(it, i, C.items, pr, car) })).sort((a, b) => b.s - a.s);
    const best = scored[0], second = scored[1];
    $('trPick').innerHTML = `
      <div class="trPickTop"><span class="trMedal">추천</span><div><small>${esc(best.it.b)}</small><b>${esc(best.it.n)}</b></div><em>${price(best.it)}</em></div>
      <ul>${best.why.slice(0, 3).map(w => `<li>${esc(w)}</li>`).join('')}<li>${esc(best.it.pros[0])}</li></ul>
      <p class="trAlt">다른 선택: <b>${esc(second.it.b)} ${esc(second.it.n)}</b> (${price(second.it)})</p>
      ${car ? '' : '<p class="trAlt">My캠핑에 내 차를 등록하면 트렁크 크기도 반영해요.</p>'}`;

    const lo = Math.min(...C.items.map(x => x.p[0])), hi = Math.max(...C.items.map(x => x.p[1]));
    const pos = v => (v - lo) / Math.max(1, hi - lo) * 100;
    $('trList').innerHTML = C.items.map((it, i) => {
      const own = owned(it), isOpen = open === i, q = encodeURIComponent(`${it.b} ${it.n}`);
      return `<article class="trCard${isOpen ? ' open' : ''}${best.i === i ? ' best' : ''}" data-i="${i}">
        <div class="trHead">
          <span class="trRank r${i + 1}">${i + 1}</span>
          <div class="trName"><small>${esc(it.b)}${it.up === 'up' ? ' <i class="trUp">▲ 상승</i>' : it.up === 'new' ? ' <i class="trNew">NEW</i>' : ''}${own ? ' <i class="trOwn">보유 중</i>' : ''}</small><b>${esc(it.n)}</b>
            <span class="trRate"><em>${stars(it.r)}</em> ${it.r.toFixed(1)} · 리뷰 ${revN(it.rv)}</span></div>
          <div class="trPrice">${price(it)}</div>
        </div>
        <div class="trBar"><i style="left:${pos(it.p[0])}%;width:${Math.max(3, pos(it.p[1]) - pos(it.p[0]))}%"></i></div>
        <div class="trSpec"><span>⚖️ ${it.kg}kg</span><span>📦 약 ${it.L}L</span>${it.ppl && it.ppl[1] > 1 ? `<span>👪 ${it.ppl[0] === it.ppl[1] ? it.ppl[0] : it.ppl.join('~')}인</span>` : ''}${car ? `<span>🚙 트렁크 ${Math.max(1, Math.round(it.L / car.L * 100))}%</span>` : ''}</div>
        ${isOpen ? `<div class="trMore">
          <div class="trPC"><div><h4>👍 좋은 점</h4><ul>${it.pros.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div><h4>👎 아쉬운 점</h4><ul>${it.cons.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
          <div class="trScore">${Object.keys(SNAME).map(k => `<label><span>${SNAME[k]}</span><i><b style="width:${it.s[k] * 20}%"></b></i></label>`).join('')}</div>
          <div class="trBuy"><a href="https://search.shopping.naver.com/search/all?query=${q}" target="_blank" rel="noopener">네이버쇼핑 가격 보기</a><a href="https://www.coupang.com/np/search?q=${q}" target="_blank" rel="noopener">쿠팡 가격 보기</a></div>
        </div>` : '<div class="trTap">눌러서 리뷰 요약 보기 ▾</div>'}
      </article>`;
    }).join('');
    $('trAxis').innerHTML = `<span>${won(lo)}원</span><span>가격대 비교 (막대)</span><span>${won(hi)}원</span>`;
  }

  root.addEventListener('click', e => {
    const c = e.target.closest('#trCats button');
    if (c) { cat = c.dataset.c; open = -1; draw(); c.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' }); return; }
    const p = e.target.closest('.trPills button');
    if (p) { const pr = pref(); pr[p.dataset.k] = isNaN(+p.dataset.v) ? p.dataset.v : +p.dataset.v; save(); draw(); return; }
    if (e.target.closest('a')) return;
    const card = e.target.closest('.trCard');
    if (card) { const i = +card.dataset.i; open = open === i ? -1 : i; draw(); }
  });
  $('trUpdated').textContent = `${TREND_UPDATED.replace('-', '년 ')}월 기준`;
  return { show: draw };
}
