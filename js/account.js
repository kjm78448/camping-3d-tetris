// 계정과 진행 기록
// - Claude 앱/웹에서 열면: 로그인된 Claude 계정으로 자동 로그인, 기록은 계정별 비공개 저장소(db)에 저장
// - 그 밖의 곳(로컬 테스트 등): 이 기기에만 저장되는 닉네임 + 비밀번호 계정
export const MAX_LEVEL = 10;

export function blankProgress(nick) {
  return { nick, cleared: [], best: {}, coins: 300, createdAt: Date.now(), certAt: 0 };
}
export const nextLevel = p => {
  for (let l = 1; l <= MAX_LEVEL; l++) if (!p.cleared.includes(l)) return l;
  return MAX_LEVEL;
};
export const unlocked = (p, l) => l === 1 || p.cleared.includes(l) || p.cleared.includes(l - 1);
export const allCleared = p => p.cleared.length >= MAX_LEVEL;

/* ---------- 사진 줄이기 ---------- */
async function shrink(file, max, q) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Claude 계정 (artifact db) ---------- */
function cloudBackend() {
  if (!window.claude?.use) return null;
  let ns = null;
  const ready = (async () => {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    ns = { db, ref: db.doc(`data/users/${id}/progress`) };
    ns.stories = ns.ref.collection('stories');
    return ns;
  })().catch(() => null);
  return {
    kind: 'cloud',
    ready,
    // 저장된 기록을 읽어요. 캐시만 보고 '없음'으로 판단하지 않도록 몇 번 다시 읽어요.
    async load() {
      for (let i = 0; i < 4; i++) {
        const snap = await ns.ref.get();
        if (snap.exists) return { ...snap.data() };
        if (!snap.metadata?.fromCache) return null;
        await new Promise(r => setTimeout(r, 1200));
      }
      throw new Error('기록을 불러오지 못했어요');
    },
    async save(p) { await ns.ref.set(JSON.parse(JSON.stringify(p))); },
    // 스토리 (내 계정에만 비공개 저장)
    stories: {
      async list() { const q = await ns.stories.get(); return q.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => b.at - a.at); },
      async put(post) { const { id, ...body } = post; await ns.stories.doc(id).set(JSON.parse(JSON.stringify(body))); },
      async del(id) { await ns.stories.doc(id).delete(); },
      async canPhoto() { return !!(await window.claude.use('assets')); },
      async photo(file) {
        const assets = await window.claude.use('assets');
        if (!assets) throw new Error('사진은 이 링크의 주인과 편집자만 올릴 수 있어요');
        const cv = await shrink(file, 1600, .85);
        const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85));
        const a = await assets.upload(blob);
        return { id: a.id, url: a.url || '/_blob/' + a.id };
      },
    },
  };
}

/* ---------- 이 기기 계정 (localStorage) ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('c3t_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('c3t_' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('c3t_' + k); } catch { } },
};
async function hash(s) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('c3t:' + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch { let h = 0; for (const c of 'c3t:' + s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + h; }
}
function localBackend() {
  let nick = null;
  return {
    kind: 'local',
    session: () => LS.get('session', null),
    async signup(n, pw) {
      const acc = LS.get('accounts', {});
      if (acc[n]) throw new Error('이미 있는 닉네임이에요. 로그인해 주세요.');
      acc[n] = { pw: await hash(n + ':' + pw), progress: blankProgress(n) };
      if (!LS.set('accounts', acc)) throw new Error('이 브라우저는 저장을 막고 있어요.');
      LS.set('session', n); nick = n;
      return acc[n].progress;
    },
    async login(n, pw) {
      const a = LS.get('accounts', {})[n];
      if (!a) throw new Error('없는 닉네임이에요. 회원가입을 먼저 해 주세요.');
      if (a.pw !== await hash(n + ':' + pw)) throw new Error('비밀번호가 맞지 않아요.');
      LS.set('session', n); nick = n;
      return a.progress;
    },
    resume() { const n = LS.get('session', null); const a = n && LS.get('accounts', {})[n]; if (!a) return null; nick = n; return a.progress; },
    async save(p) { const acc = LS.get('accounts', {}); if (!acc[nick]) return; acc[nick].progress = p; LS.set('accounts', acc); },
    logout() { LS.del('session'); nick = null; },
    // 스토리 (이 기기에만 저장, 사진은 작게 줄여서)
    stories: {
      async list() { return LS.get('stories_' + nick, []).sort((a, b) => b.at - a.at); },
      async put(post) { const l = LS.get('stories_' + nick, []).filter(x => x.id !== post.id); l.push(post); if (!LS.set('stories_' + nick, l)) throw new Error('이 기기의 저장 공간이 가득 찼어요. 사진을 줄여 주세요.'); },
      async del(id) { LS.set('stories_' + nick, LS.get('stories_' + nick, []).filter(x => x.id !== id)); },
      async canPhoto() { return true; },
      async photo(file) { const cv = await shrink(file, 720, .7); const u = cv.toDataURL('image/jpeg', .7); return { id: 'local', url: u }; },
    },
  };
}

/* ---------- 로그인 화면 ---------- */
// onIn(progress, backend) 는 로그인/가입이 끝나면 불려요.
export function startAccount({ el, onIn, toast }) {
  const cloud = cloudBackend();
  const local = localBackend();
  let done = false, mode = 'login';
  const $ = s => el.querySelector(s);
  const show = html => { el.hidden = false; $('.acBody').innerHTML = html; };
  const finish = (p, be) => { if (done) return; done = true; el.hidden = true; onIn(p, be); };

  const localForm = (note) => {
    show(`
      <div class="tabs"><button data-m="login" class="${mode === 'login' ? 'on' : ''}">로그인</button><button data-m="signup" class="${mode === 'signup' ? 'on' : ''}">회원가입</button></div>
      <form class="acForm" autocomplete="on">
        <label>닉네임<input name="nick" maxlength="12" required autocomplete="username" placeholder="수료증에 들어갈 이름"></label>
        <label>비밀번호 (숫자 4자리 이상)<input name="pw" type="password" inputmode="numeric" minlength="4" maxlength="16" required autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}"></label>
        <p class="acErr" role="alert"></p>
        <button class="big" type="submit">${mode === 'signup' ? '가입하고 1단계 시작' : '로그인'}</button>
      </form>
      <p class="acNote">${note}</p>`);
    $('.tabs').onclick = e => { const b = e.target.closest('button[data-m]'); if (b) { mode = b.dataset.m; localForm(note); } };
    $('.acForm').onsubmit = async e => {
      e.preventDefault();
      const f = e.target, n = f.nick.value.trim(), pw = f.pw.value;
      if (!n) return;
      try { finish(await local[mode](n, pw), local); }
      catch (err) { $('.acErr').textContent = err.message; }
    };
  };

  const cloudSignup = () => {
    show(`
      <p class="acHi">Claude 계정으로 로그인되어 있어요.<br>처음이시군요! 닉네임을 정하면 가입이 끝나요.</p>
      <form class="acForm">
        <label>닉네임<input name="nick" maxlength="12" required placeholder="수료증에 들어갈 이름"></label>
        <p class="acErr" role="alert"></p>
        <button class="big" type="submit">가입하고 1단계 시작</button>
      </form>
      <p class="acNote">기록은 내 계정에만 비공개로 저장돼서, 휴대폰이나 컴퓨터 어디서 열어도 이어서 할 수 있어요.</p>`);
    $('.acForm').onsubmit = async e => {
      e.preventDefault();
      const n = e.target.nick.value.trim(); if (!n) return;
      const btn = e.target.querySelector('button'); btn.disabled = true;
      const p = blankProgress(n);
      try { await cloud.save(p); finish(p, cloud); }
      catch { btn.disabled = false; $('.acErr').textContent = '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.'; }
    };
  };

  const cloudGo = async () => {
    show('<p class="acHi">기록을 불러오는 중…</p>');
    try {
      const p = await cloud.load();
      if (p) { finish(p, cloud); toast?.(`${p.nick}님, 다시 오셨네요!`); }
      else cloudSignup();
    } catch {
      show('<p class="acHi">기록을 불러오지 못했어요.</p><button class="big" id="acRetry">다시 시도</button>');
      $('#acRetry').onclick = cloudGo;
    }
  };

  // 이미 이 기기에서 로그인해 둔 계정이면 바로 이어서
  if (!cloud) {
    const p = local.resume();
    if (p) { finish(p, local); toast?.(`${p.nick}님, 다시 오셨네요!`); return { local }; }
    localForm('이 계정과 기록은 지금 쓰는 이 기기(브라우저)에만 저장돼요.');
    return { local };
  }
  show('<p class="acHi">로그인 확인 중…</p>');
  let fellBack = false;
  const fb = setTimeout(() => {
    fellBack = true;
    const p = local.resume();
    if (p) { finish(p, local); return; }
    localForm('Claude 계정 연결이 늦어지고 있어요. 지금은 이 기기에만 저장되는 계정으로 시작할 수 있어요.');
  }, 9000);
  cloud.ready.then(ns => {
    clearTimeout(fb);
    if (done) return;
    if (ns) cloudGo();
    else if (!fellBack) {
      const p = local.resume();
      if (p) finish(p, local);
      else localForm('Claude 계정을 쓸 수 없어서, 이 기기에만 저장되는 계정으로 시작해요.');
    }
  });
  return { local };
}
