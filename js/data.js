// 게임용 시작 데이터셋
// 모든 치수는 cm, 무게는 kg 입니다.
// 차량 적재공간은 [폭(휠하우스 사이), 깊이(바닥 길이), 높이(바닥~천장)] 순서이며
// 공식 제원(L) 과 실측 리뷰를 바탕으로 박스 형태로 단순화한 "추정치"입니다.
// 캠핑용품 포장 크기·무게도 제조사 공개값과 판매 페이지를 참고한 "추정치"입니다.

import { VEHICLES, COLORS, foldsOf } from './suv.js?v=1223k';

export const CELL = 10; // 게임 격자 1칸 = 10cm

// 국내 대표 SUV 12종 (지민님이 보내 주신 3D 뷰어의 제원). 적재 공간은 모델의 실내 치수와 시트 위치로 계산해요.
const mkCar = v => ({
  id: v.id, maker: v.brand, model: v.name.split(' (')[0], full: v.name, type: `${v.seats} SUV`,
  color: v.defaultColor, v, folds: foldsOf(v),
});
export const CARS = VEHICLES.map(mkCar);
export { COLORS as CAR_COLORS };

// 캠핑용품 카테고리
// d: 포장 크기 [가로, 세로, 높이] cm, kg: 무게, n: 개수(의자·침낭처럼 여러 개일 때)
export const GEAR = [
  { id: 'tent', name: '텐트', required: true, color: 0x2e7d5b, glyph: 'tent', brands: [
    { brand: '스노우피크', products: [
      { name: '어메니티돔', options: [
        { label: 'S (2~3인)', d: [58, 22, 25], kg: 6.5 },
        { label: 'M (4~5인)', d: [74, 22, 25], kg: 8 },
        { label: 'L (5~6인)', d: [76, 28, 28], kg: 10 } ] },
      { name: '랜드락', options: [
        { label: '4~6인 거실형', d: [78, 38, 34], kg: 22 } ] } ] },
    { brand: '콜맨', products: [
      { name: '터프스크린 2룸 하우스', options: [
        { label: '4~5인', d: [75, 33, 33], kg: 17 },
        { label: 'LDX+ 5~6인', d: [78, 36, 36], kg: 20 } ] },
      { name: '터프돔', options: [
        { label: '3~4인', d: [70, 24, 24], kg: 10 } ] } ] },
    { brand: '노르디스크', products: [
      { name: '아스가르드', options: [
        { label: '7.1 (3~4인)', d: [75, 30, 30], kg: 15 },
        { label: '12.6 (4~6인)', d: [85, 35, 35], kg: 23 },
        { label: '19.6 (6~8인)', d: [100, 40, 40], kg: 33 } ] } ] },
    { brand: 'DOD', products: [
      { name: '카마보코 텐트', options: [
        { label: '3M (4~5인)', d: [68, 38, 34], kg: 17 } ] } ] },
    { brand: '네이처하이크', products: [
      { name: '클라우드 업', options: [
        { label: '2인 백패킹', d: [45, 15, 15], kg: 1.8 } ] } ] },
  ] },
  { id: 'tarp', name: '타프', required: true, color: 0x8a6d3b, glyph: 'tarp', brands: [
    { brand: '콜맨', products: [
      { name: '헥사 타프 MDX', options: [ { label: '폴대 포함', d: [72, 18, 18], kg: 7.5 } ] } ] },
    { brand: '스노우피크', products: [
      { name: 'HD 타프 헥사', options: [
        { label: 'M (원단)', d: [55, 20, 15], kg: 3.2 },
        { label: 'M + 폴대세트', d: [75, 22, 18], kg: 6.5 } ] } ] },
    { brand: 'DD 해먹', products: [
      { name: 'DD 타프', options: [
        { label: '3x3 (원단)', d: [25, 15, 10], kg: 0.8 },
        { label: '4x4 (원단)', d: [30, 18, 12], kg: 1.2 } ] } ] },
  ] },
  { id: 'table', name: '테이블', required: true, color: 0xb07a43, glyph: 'table', brands: [
    { brand: '헬리녹스', products: [
      { name: '테이블원', options: [
        { label: '소프트탑', d: [42, 13, 13], kg: 0.7 },
        { label: '하드탑 L', d: [60, 15, 15], kg: 1.6 } ] } ] },
    { brand: '스노우피크', products: [
      { name: '원액션 테이블', options: [ { label: '롱', d: [85, 50, 7], kg: 6.3 } ] } ] },
    { brand: '콜맨', products: [
      { name: '내추럴우드 롤테이블', options: [
        { label: '110', d: [60, 20, 15], kg: 6 },
        { label: '65', d: [45, 18, 13], kg: 3.4 } ] } ] },
    { brand: '캡틴스태그', products: [
      { name: '알루미늄 롤테이블', options: [ { label: '컴팩트', d: [45, 16, 12], kg: 2.4 } ] } ] },
  ] },
  { id: 'chair', name: '의자', required: true, color: 0x3d5a80, glyph: 'chair', brands: [
    { brand: '헬리녹스', products: [
      { name: '체어원', options: [
        { label: '2개', d: [35, 12, 12], kg: 0.9, n: 2 },
        { label: '4개', d: [35, 12, 12], kg: 0.9, n: 4 } ] },
      { name: '선셋체어', options: [
        { label: '2개', d: [50, 14, 14], kg: 1.7, n: 2 },
        { label: '4개', d: [50, 14, 14], kg: 1.7, n: 4 } ] } ] },
    { brand: '스노우피크', products: [
      { name: '로우체어 30', options: [ { label: '2개', d: [88, 56, 10], kg: 3.7, n: 2 } ] } ] },
    { brand: '콜맨', products: [
      { name: '레이 체어', options: [
        { label: '2개', d: [65, 60, 15], kg: 3.8, n: 2 },
        { label: '3개', d: [65, 60, 15], kg: 3.8, n: 3 } ] } ] },
  ] },
  { id: 'fire', name: '화롯대', required: true, color: 0x9c3d2e, glyph: 'fire', brands: [
    { brand: '스노우피크', products: [
      { name: '화로대', options: [
        { label: 'M', d: [45, 40, 5], kg: 3.5 },
        { label: 'L', d: [52, 46, 5], kg: 5.5 } ] } ] },
    { brand: '유니프레임', products: [
      { name: '파이어그릴', options: [ { label: '수납케이스 포함', d: [45, 45, 10], kg: 2.7 } ] } ] },
    { brand: '솔로스토브', products: [
      { name: '본파이어 2.0', options: [ { label: '스탠다드', d: [50, 50, 36], kg: 9.5 } ] } ] },
  ] },
  { id: 'bed', name: '침구', required: true, color: 0x6a4c93, glyph: 'bed', brands: [
    { brand: '엑스페드', products: [
      { name: '메가매트 듀오', options: [ { label: '10 (2인)', d: [70, 30, 30], kg: 4.3 } ] } ] },
    { brand: '헬리녹스', products: [
      { name: '코트원 컨버터블', options: [
        { label: '1개', d: [54, 16, 16], kg: 2.4 },
        { label: '2개', d: [54, 16, 16], kg: 2.4, n: 2 } ] } ] },
    { brand: '콜맨', products: [
      { name: '동계 침낭', options: [
        { label: '2개', d: [45, 30, 30], kg: 2.4, n: 2 },
        { label: '4개', d: [45, 30, 30], kg: 2.4, n: 4 } ] } ] },
  ] },
  { id: 'kitchen', name: '식기·키친', required: true, color: 0x4f7c8a, glyph: 'pot', brands: [
    { brand: '코베아', products: [
      { name: '구이바다', options: [ { label: '가방 포함', d: [45, 35, 14], kg: 3.3 } ] } ] },
    { brand: '스노우피크', products: [
      { name: '필드쿠커 프로', options: [ { label: '3', d: [25, 25, 18], kg: 2 } ] } ] },
    { brand: '수납', products: [
      { name: '식기 수납박스', options: [
        { label: '50L', d: [60, 40, 30], kg: 8 },
        { label: '30L', d: [45, 32, 25], kg: 5 } ] } ] },
  ] },
  { id: 'cooler', name: '쿨러', required: true, color: 0x2f6fb0, glyph: 'cooler', brands: [
    { brand: '콜맨', products: [
      { name: '스틸벨트 쿨러', options: [ { label: '54QT', d: [64, 42, 41], kg: 10 } ] } ] },
    { brand: '예티', products: [
      { name: '툰드라', options: [
        { label: '45', d: [65, 41, 40], kg: 10.4 },
        { label: '35', d: [55, 41, 38], kg: 9.5 } ] } ] },
    { brand: '이글루', products: [
      { name: '랠리 쿨러', options: [ { label: '25QT', d: [48, 32, 34], kg: 3.5 } ] } ] },
  ] },
  { id: 'storage', name: '수납박스', required: true, color: 0x5f6b3a, glyph: 'box', brands: [
    { brand: '에이치엠티', products: [
      { name: '트렁크 정리함', options: [
        { label: '36L', d: [48, 31, 31], kg: 2.0 },
        { label: '55L', d: [53, 36, 34], kg: 2.6 } ] } ] },
    { brand: '원스위크라이프', products: [
      { name: '스태킹 카고박스 플랫', options: [
        { label: '50L 카키', d: [60, 40, 33], kg: 3.2 },
        { label: '30L', d: [50, 34, 28], kg: 2.2 } ] } ] },
    { brand: '트렁크카고', products: [
      { name: '스태킹 컨테이너', options: [
        { label: '50L', d: [60, 39, 37], kg: 3.4 },
        { label: '30L 2개', d: [50, 33, 29], kg: 2.3, n: 2 } ] } ] },
    { brand: '코멧', products: [
      { name: '폴딩 컨테이너', options: [ { label: '46L', d: [53, 37, 30], kg: 2.4 } ] } ] },
  ] },
  { id: 'climate', name: '냉방·온열', required: true, color: 0xd9822b, glyph: 'heat', brands: [
    { brand: '파세코', products: [
      { name: '캠핑 난로 CAMP-25', options: [ { label: '가방 포함', d: [44, 44, 55], kg: 11.6 } ] } ] },
    { brand: '알파카', products: [
      { name: '석유난로 TS-77A', options: [ { label: '가방 포함', d: [40, 40, 55], kg: 10 } ] } ] },
    { brand: '클레이모어', products: [
      { name: '팬 V600+', options: [
        { label: '1개', d: [20, 12, 20], kg: 0.8 },
        { label: '2개', d: [20, 12, 20], kg: 0.8, n: 2 } ] } ] },
  ] },
];

// 선택 장비 (실으면 보너스)
export const OPTIONAL = [
  { brand: '페트로맥스', name: 'HK500 랜턴', d: [22, 22, 42], kg: 2.4, glyph: 'lantern', color: 0xc9a227 },
  { brand: '클레이모어', name: '울트라 3.0 랜턴', d: [15, 15, 20], kg: 0.6, glyph: 'lantern', color: 0xc9a227 },
  { brand: '콜맨', name: '아웃도어 왜건', d: [77, 45, 18], kg: 11, glyph: 'cart', color: 0x34495e },
  { brand: '스탠리', name: '워터저그 7.5L', d: [25, 25, 40], kg: 2.2, glyph: 'jug', color: 0x2e8b57 },
  { brand: '에코플로우', name: '델타 2 파워뱅크', d: [40, 21, 28], kg: 12, glyph: 'power', color: 0x444444 },
  { brand: '장작', name: '참나무 장작 1망', d: [40, 30, 25], kg: 10, glyph: 'wood', color: 0x7a5230 },
  { brand: '스노우피크', name: '셸프 컨테이너 25', d: [50, 35, 30], kg: 5.4, glyph: 'box', color: 0x6d6d6d },
  { brand: 'JBL', name: '블루투스 스피커', d: [25, 12, 12], kg: 1, glyph: 'box', color: 0x222222 },
];

export const SHOP = [
  { id: 'lite', name: '경량 장비 교환', desc: '가장 큰 장비 1개를 경량 버전으로 바꿔요 (크기 -25%, 무게 -40%)', cost: 80 },
  { id: 'roof', name: '루프박스 장착', desc: '지붕에 130×80×40cm 루프박스를 달아요', cost: 150 },
  { id: 'fold', name: '시트 추가 폴딩', desc: '한 단계 더 접어서 적재공간을 늘려요', cost: 100 },
  { id: 'time', name: '시간 +30초', desc: '제한시간을 30초 늘려요', cost: 50 },
];

export const ROOFBOX = [13, 8, 4]; // 칸 (폭, 길이, 높이)

/* ---------- 관리자가 올린 목록(Firestore catalog) 반영 ---------- */
// 기본 목록은 코드에 있고, 관리자가 엑셀로 올린 목록이 있으면 접속할 때 그걸로 바꿔요.
export const BASE = {
  vehicles: VEHICLES.map(v => ({ ...v })),
  gear: Object.fromEntries(GEAR.map(c => [c.id, JSON.parse(JSON.stringify(c.brands))])),
};
// 캠핑장비 한 줄 = 옵션 하나 → 분류별 브랜드/제품/옵션 묶음
export function gearRowsToBrands(rows) {
  const out = {};
  for (const r of rows) {
    const cat = (out[r.cat] ||= []);
    let b = cat.find(x => x.brand === r.brand); if (!b) cat.push(b = { brand: r.brand, products: [] });
    let p = b.products.find(x => x.name === r.product); if (!p) b.products.push(p = { name: r.product, options: [] });
    const o = { label: r.option || '기본', d: [r.w, r.d, r.h], kg: r.kg };
    if (r.n > 1) o.n = r.n;
    p.options.push(o);
  }
  return out;
}
export function gearBrandsToRows(byCat) {
  const rows = [];
  for (const c of GEAR) for (const b of byCat[c.id] || []) for (const p of b.products) for (const o of p.options)
    rows.push({ cat: c.id, brand: b.brand, product: p.name, option: o.label, w: o.d[0], d: o.d[1], h: o.d[2], kg: o.kg, n: o.n || 1 });
  return rows;
}
export function applyCatalog(cat = {}) {
  if (cat.gear?.rows?.length) {
    const by = gearRowsToBrands(cat.gear.rows);
    for (const c of GEAR) if (by[c.id]?.length) c.brands = by[c.id];
  }
  if (cat.cars?.rows?.length) {
    VEHICLES.length = 0; VEHICLES.push(...cat.cars.rows);
    CARS.length = 0; CARS.push(...VEHICLES.map(mkCar));
  }
}

