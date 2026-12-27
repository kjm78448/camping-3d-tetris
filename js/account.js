// 계정과 진행 기록
// - Claude 앱/웹에서 열면: 로그인된 Claude 계정으로 자동 로그인, 기록은 계정별 비공개 저장소(db)에 저장
// - 웹사이트: 구글 로그인(Firebase), 자동 로그인 선택, 기록·스토리·사진은 Firebase에 저장
// - 연결이 안 될 때나 ?local: 이 기기에만 저장되는 닉네임 + 비밀번호 계정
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


/* ---------- Firebase (웹사이트용: 구글 로그인 + Firestore + Storage) ---------- */
// 나는여기와 같은 Firebase 프로젝트를 쓰고, 데이터베이스만 'camping' 으로 따로 둬요.
export const FIREBASE = {
  apiKey: 'AIzaSyA3V4N87KzbnyEa6mMu9SVnEogbYvnV4xM', authDomain: 'web-e6daf.firebaseapp.com', projectId: 'web-e6daf',
  storageBucket: 'web-e6daf.firebasestorage.app', messagingSenderId: '95498581570', appId: '1:95498581570:web:9e7c6eefcf09e8b18b9fdb',
  firestoreDb: 'camping',
  // 사진으로 담기: 구글 AI(Firebase AI Logic, Gemini Developer API)
  aiModel: 'gemini-3.8-flash',
  // App Check(reCAPTCHA v3) 사이트 키를 만들면 여기에 넣어요. 비워 두면 App Check 없이 호출해요.
  appCheckKey: '',
};
const FBV = '13.4.0';
async function firebaseBackend(cfg) {
  const base = `https://www.gstatic.com/firebasejs/${FBV}/`;
  const [A, U, F, St] = await Promise.all(['app', 'auth', 'firestore', 'storage'].map(n => import(base + 'firebase-' + n + '.js')));
  const app = A.initializeApp(cfg, 'camping');
  const auth = U.getAuth(app); auth.languageCode = 'ko';
  const db = F.getFirestore(app, cfg.firestoreDb || '(default)');
  const st = St.getStorage(app);
  const auto = () => LS.get('autoLogin', true);
  try { await U.setPersistence(auth, auto() ? U.browserLocalPersistence : U.browserSessionPersistence); } catch { }
  const uid = () => auth.currentUser?.uid;
  const me = () => F.doc(db, 'users', uid());
  const posts = () => F.collection(db, 'users', uid(), 'stories');
  let aiP = null;
  const clean = o => JSON.parse(JSON.stringify(o));
  const provider = () => { const p = new U.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
  const be = {
    kind: 'firebase', U, auth,
    async ready() { await auth.authStateReady(); try { await U.getRedirectResult(auth); } catch { } return auth.currentUser; },
    async google(keep) {
      LS.set('autoLogin', !!keep);
      try { await U.setPersistence(auth, keep ? U.browserLocalPersistence : U.browserSessionPersistence); } catch { }
      try { await U.signInWithPopup(auth, provider()); }
      catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return U.signInWithRedirect(auth, provider());
        if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return null;
        throw e;
      }
      return auth.currentUser;
    },
    async setAuto(keep) { LS.set('autoLogin', !!keep); try { await U.setPersistence(auth, keep ? U.browserLocalPersistence : U.browserSessionPersistence); } catch { } },
    auto,
    user: () => auth.currentUser,
    async load() { const s = await F.getDoc(me()); return s.exists() ? s.data() : null; },
    async save(p) { await F.setDoc(me(), clean({ ...p, lastAt: Date.now() })); },
    // 관리자: Firestore 'admins/{uid}' 문서가 있는 계정만 (규칙에서도 같은 걸로 막아요)
    // 구글 AI(Gemini): 사진 식별용 모델과 구글 검색 연결 모델
    ai() {
      aiP ||= (async () => {
        const AI = await import(base + 'firebase-ai.js');
        if (cfg.appCheckKey) {
          const AC = await import(base + 'firebase-app-check.js');
          AC.initializeAppCheck(app, { provider: new AC.ReCaptchaV3Provider(cfg.appCheckKey), isTokenAutoRefreshEnabled: true });
        }
        const ai = AI.getAI(app, { backend: new AI.GoogleAIBackend() });
        return {
          vision: AI.getGenerativeModel(ai, { model: cfg.aiModel, generationConfig: { responseMimeType: 'application/json', temperature: .2 } }),
          search: AI.getGenerativeModel(ai, { model: cfg.aiModel, tools: [{ googleSearch: {} }] }),
        };
      })().catch(e => { aiP = null; throw e; });
      return aiP;
    },
    async isAdmin() {
      try { if ((await F.getDoc(F.doc(db, 'admins', uid()))).exists()) return true; } catch { }
      // 규칙의 관리자 UID 목록: 관리자만 adminCheck 읽기에 성공해요
      try { await F.getDoc(F.doc(db, 'adminCheck', 'me')); return !globalThis.__mockFb; } catch { return false; }
    },
    async listUsers() { const q = await F.getDocs(F.collection(db, 'users')); return q.docs.map(d => ({ ...d.data(), uid: d.id })); },
    async getCatalog() {
      const out = {};
      for (const k of ['gear', 'cars']) { try { const d = await F.getDoc(F.doc(db, 'catalog', k)); if (d.exists()) out[k] = d.data(); } catch { } }
      return out;
    },
    async setCatalog(k, rows) { await F.setDoc(F.doc(db, 'catalog', k), clean({ rows, at: Date.now(), by: uid() })); },
    async clearCatalog(k) { await F.deleteDoc(F.doc(db, 'catalog', k)); },
    async logout() { await U.signOut(auth); },
    async deleteAccount() {
      const q = await F.getDocs(posts());
      for (const d of q.docs) { await be.stories.del(d.id, d.data()); }
      await F.deleteDoc(me());
      try { await auth.currentUser.delete(); }
      catch (e) {
        if (e.code !== 'auth/requires-recent-login') throw e;
        await U.reauthenticateWithPopup(auth.currentUser, provider()); await auth.currentUser.delete();
      }
    },
    // 모두의 리뷰글 (장비·캠핑장)
    reviews: {
      async list(kind) {
        const q = await F.getDocs(F.collection(db, 'reviews'));
        return q.docs.map(d => ({ ...d.data(), rid: d.id, mine: d.data().uid === uid() })).filter(p => p.kind === kind).sort((a, b) => b.at - a.at).slice(0, 200);
      },
    },
    stories: {
      async list() { const q = await F.getDocs(posts()); return q.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => b.at - a.at); },
      async put(post) {
        const { id, ...body } = post; await F.setDoc(F.doc(posts(), id), clean(body));
        // 장비·캠핑장 리뷰는 모두가 보는 '리뷰글'에도 함께 올려요 (일기는 나만)
        if (body.kind === 'gear' || body.kind === 'site') await F.setDoc(F.doc(db, 'reviews', `${uid()}_${id}`), clean({ ...body, pid: id, uid: uid() })).catch(() => { });
      },
      async del(id, data) {
        const ref = F.doc(posts(), id);
        const post = data || (await F.getDoc(ref)).data() || {};
        await F.deleteDoc(F.doc(db, 'reviews', `${uid()}_${id}`)).catch(() => { });
        for (const ph of post.photos || []) if (String(ph.id).startsWith('camping/')) await St.deleteObject(St.ref(st, ph.id)).catch(() => { });
        await F.deleteDoc(ref);
      },
      async canPhoto() { return true; },
      async photo(file) {
        const cv = await shrink(file, 1600, .85);
        const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85));
        const path = `camping/${uid()}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`;
        const r = St.ref(st, path);
        await St.uploadBytes(r, blob, { contentType: 'image/jpeg' });
        return { id: path, url: await St.getDownloadURL(r) };
      },
    },
  };
  return be;
}

/* ---------- 약관 (요약) ---------- */
const TERMS = {
  terms: '3D Camp Fit은 캠핑 짐싣기 게임과 장비 관리, 기록 기능을 무료로 제공해요. 다른 사람의 권리를 침해하거나 법에 어긋나는 글·사진은 올릴 수 없고, 이런 내용은 예고 없이 지워질 수 있어요. 서비스 내용은 바뀌거나 중단될 수 있어요.',
  privacy: '수집 항목: 구글 계정의 고유 번호, 닉네임, 성명, 성별, 연령대, 주소(시·도, 시·군·구), 이메일, 게임 기록, 직접 등록한 장비·차량·스토리(글, 사진). 목적: 로그인과 기록 저장, 서비스 개선을 위한 통계·데이터 분석(회원 연령대·지역별 차량·장비 보유 현황 등). 보관: 탈퇴하면 바로 지워져요. 저장 위치: Google Firebase. 위 정보는 운영자만 볼 수 있고 다른 회원에게는 보이지 않아요.',
};

/* ---------- 회원 기본정보 (가입할 때 받는 성명·성별·연령대·주소·이메일) ---------- */
export const SIDO = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
export const AGES = ['10대', '20대', '30대', '40대', '50대', '60대 이상'];
const q = s => String(s ?? '').replace(/[<>"&]/g, '');
export function profileFields(pf = {}) {
  const opt = (list, v) => list.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  return `
    <label>성명<input name="pname" maxlength="20" required autocomplete="name" value="${q(pf.name)}"></label>
    <div class="acRow">
      <label>성별<select name="gender" required><option value="">선택</option>${opt(['남성', '여성'], pf.gender)}</select></label>
      <label>연령대<select name="ageGroup" required><option value="">선택</option>${opt(AGES, pf.ageGroup)}</select></label>
    </div>
    <div class="acRow">
      <label>시·도<select name="sido" required><option value="">선택</option>${opt(SIDO, pf.sido)}</select></label>
      <label>시·군·구<input name="sigungu" maxlength="15" required placeholder="예: 성남시" value="${q(pf.sigungu)}"></label>
    </div>
    <label>이메일<input name="email" type="email" maxlength="60" required autocomplete="email" value="${q(pf.email)}"></label>`;
}
export function readProfile(f) {
  const v = n => (f[n]?.value || '').trim();
  const pf = { name: v('pname'), gender: v('gender'), ageGroup: v('ageGroup'), sido: v('sido'), sigungu: v('sigungu'), email: v('email'), at: Date.now() };
  if (!pf.name) return { err: '성명을 적어 주세요.' };
  if (!pf.gender || !pf.ageGroup) return { err: '성별과 연령대를 골라 주세요.' };
  if (!pf.sido || !pf.sigungu) return { err: '주소(시·도, 시·군·구)를 적어 주세요.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pf.email)) return { err: '이메일 주소를 확인해 주세요.' };
  return { pf };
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
export function startAccount({ el, onIn, toast, onCatalog }) {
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
      <p class="acNote">${note}</p>
      ${fbe ? '<button class="acLink" id="acBack">구글 계정으로 로그인하기</button>' : ''}`);
    if (fbe) $('#acBack').onclick = () => fbLogin();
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

  /* ----- 웹사이트: 구글 로그인 ----- */
  const inApp = () => /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\//i.test(navigator.userAgent);
  let fbe = null;
  const fbLogin = (err = '') => {
    show(`
      <p class="acHi">구글 계정으로 3초 만에 시작해요.</p>
      ${inApp() ? `<p class="acWarn">카카오톡 같은 앱 안의 브라우저에서는 구글 로그인이 막혀 있어요. 오른쪽 위 메뉴에서 <b>다른 브라우저로 열기</b>를 눌러 주세요.</p>` : ''}
      <button class="gBtn" id="gIn"><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span>Google 계정으로 계속하기</span></button>
      <label class="acChk"><input type="checkbox" id="acAuto" ${fbe.auto() ? 'checked' : ''}> 이 기기에서 자동 로그인 <small>(다음부터 바로 시작)</small></label>
      <p class="acErr" role="alert">${err}</p>
      <p class="acNote">처음이면 로그인 뒤 닉네임만 정하면 가입이 끝나요. 기록은 계정에 저장돼서 휴대폰·컴퓨터 어디서든 이어서 할 수 있어요.</p>
      <button class="acLink" id="acLocal">구글 계정 없이 이 기기에서만 하기</button>`);
    $('#gIn').onclick = async () => {
      const b = $('#gIn'); b.disabled = true; $('.acErr').textContent = '';
      try { const u = await fbe.google($('#acAuto').checked); if (u) fbGo(); else b.disabled = false; }
      catch (e) { b.disabled = false; $('.acErr').textContent = '로그인하지 못했어요: ' + (e.code || e.message); }
    };
    $('#acLocal').onclick = () => localForm('이 계정과 기록은 지금 쓰는 이 기기(브라우저)에만 저장돼요.');
  };
  const fbSignup = () => {
    const u = fbe.user();
    show(`
      <p class="acHi">반가워요! 아래 정보를 적으면 가입이 끝나요.</p>
      <form class="acForm">
        <label>닉네임 <small>(수료증과 스토리에 쓰여요)</small><input name="nick" maxlength="12" required value="${(u?.displayName || '').replace(/[<>"&]/g, '').slice(0, 12)}"></label>
        ${profileFields({ name: u?.displayName || '', email: u?.email || '' })}
        <div class="acConsent">
          <label class="acChk all"><input type="checkbox" id="cAll"> <b>모두 동의해요</b></label>
          <label class="acChk"><input type="checkbox" class="cc" name="terms"> [필수] 서비스 이용약관 <button type="button" class="acView" data-d="terms">보기</button></label>
          <label class="acChk"><input type="checkbox" class="cc" name="privacy"> [필수] 개인정보 수집·이용 <button type="button" class="acView" data-d="privacy">보기</button></label>
          <label class="acChk"><input type="checkbox" class="cc" name="age"> [필수] 만 14세 이상이에요</label>
          <p class="acDoc" hidden></p>
        </div>
        <p class="acErr" role="alert"></p>
        <button class="big" type="submit">가입하고 1단계 시작</button>
      </form>
      <button class="acLink" id="acOut">다른 계정으로 로그인</button>`);
    const f = $('.acForm');
    $('#cAll').onchange = e => f.querySelectorAll('.cc').forEach(c => c.checked = e.target.checked);
    f.querySelectorAll('.cc').forEach(c => c.onchange = () => { $('#cAll').checked = [...f.querySelectorAll('.cc')].every(x => x.checked); });
    f.querySelectorAll('.acView').forEach(b => b.onclick = () => { const d = $('.acDoc'); const t = TERMS[b.dataset.d]; d.hidden = !d.hidden && d.textContent === t; d.textContent = t; });
    $('#acOut').onclick = async () => { await fbe.logout(); fbLogin(); };
    f.onsubmit = async e => {
      e.preventDefault();
      const n = f.nick.value.trim(); if (!n) return;
      const { pf, err } = readProfile(f); if (err) { $('.acErr').textContent = err; return; }
      if (![...f.querySelectorAll('.cc')].every(x => x.checked)) { $('.acErr').textContent = '필수 항목에 모두 동의해 주세요.'; return; }
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      const now = Date.now(), p = { ...blankProgress(n), profile: pf, consents: { terms: now, privacy: now, age: now, privacy2: now } };
      try { await fbe.save(p); finish(p, fbe); toast?.(`${n}님, 가입을 환영해요!`); }
      catch (err) { btn.disabled = false; $('.acErr').textContent = '저장하지 못했어요: ' + (err.code || err.message); }
    };
  };
  // 예전에 가입한 회원: 기본정보만 한 번 더 받아요
  const fbProfile = p => {
    const u = fbe.user();
    show(`
      <p class="acHi">${q(p.nick)}님, 다시 오셨네요!<br>회원 기본정보가 새로 생겼어요. 한 번만 적어 주세요.</p>
      <form class="acForm">
        ${profileFields({ name: u?.displayName || '', email: u?.email || '' })}
        <label class="acChk"><input type="checkbox" class="cc" name="privacy"> [필수] 개인정보 수집·이용 (바뀐 내용) <button type="button" class="acView" data-d="privacy">보기</button></label>
        <p class="acDoc" hidden></p>
        <p class="acErr" role="alert"></p>
        <button class="big" type="submit">저장하고 계속하기</button>
      </form>`);
    const f = $('.acForm');
    f.querySelector('.acView').onclick = () => { const d = $('.acDoc'); d.hidden = !d.hidden; d.textContent = TERMS.privacy; };
    f.onsubmit = async e => {
      e.preventDefault();
      const { pf, err } = readProfile(f); if (err) { $('.acErr').textContent = err; return; }
      if (!f.privacy.checked) { $('.acErr').textContent = '개인정보 수집·이용에 동의해 주세요.'; return; }
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      p.profile = pf; p.consents.privacy2 = Date.now();
      try { await fbe.save(p); finish(p, fbe); toast?.('기본정보를 저장했어요'); }
      catch (err2) { btn.disabled = false; $('.acErr').textContent = '저장하지 못했어요: ' + (err2.code || err2.message); }
    };
  };
  const fbGo = async () => {
    show('<p class="acHi">기록을 불러오는 중…</p>');
    try {
      const p = await fbe.load();
      if (p && p.consents && p.profile) { finish(p, fbe); toast?.(`${p.nick}님, 다시 오셨네요!`); }
      else if (p && p.consents) fbProfile(p);
      else fbSignup();
    } catch (e) {
      show(`<p class="acHi">기록을 불러오지 못했어요.</p><p class="acErr">${e.code || e.message}</p><button class="big" id="acRetry">다시 시도</button>`);
      $('#acRetry').onclick = fbGo;
    }
  };

  // 이미 이 기기에서 로그인해 둔 계정이면 바로 이어서
  if (!cloud) {
    const lp = local.resume();
    if (lp) { finish(lp, local); toast?.(`${lp.nick}님, 다시 오셨네요!`); return { local }; }
    if (FIREBASE && !/[?&]local\b/.test(location.search)) {
      show('<p class="acHi">로그인 확인 중…</p>');
      firebaseBackend(FIREBASE).then(async b => {
        fbe = b;
        const u = await b.ready();
        // 관리자가 올린 차량·장비 목록이 있으면 먼저 반영 (늦으면 3초 뒤 기본 목록으로)
        try { onCatalog?.(await Promise.race([b.getCatalog(), new Promise(r => setTimeout(() => r({}), 3000))])); } catch { }
        if (u) fbGo(); else fbLogin();
      }).catch(() => localForm('로그인 서버에 연결하지 못했어요. 지금은 이 기기에만 저장되는 계정으로 시작할 수 있어요.'));
      return { local };
    }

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
