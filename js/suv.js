// 국내 SUV 12종 3D 모델 (지민님이 보내 주신 'SUV 3D 스케일 뷰어' 코드를 옮겨 왔어요)
// 단위: 미터, +Z 가 차 앞쪽. 게임에서는 10배(1칸=10cm)로 키우고 뒤로 돌려 써요.
import * as THREE from '../vendor/three.module.min.js';

  export const VEHICLES = [
    {
      id: 'santafe',
      brand: '현대',
      name: '싼타페 (MX5)',
      year: '2023~2026년형',
      L: 4830, W: 1900, H: 1720, WB: 2815,
      ground: 0.21, wheelR: 0.38, wheelW: 0.25,
      frontOH: 0.89,
      defaultColor: '#8d6448',
      roofType: 'boxy',
      rails: true, sunroof: 'dual',
      frontStyle: 'santafe', rearStyle: 'santafe',
      trunk: '725 L', seats: '5·6·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '파노라믹 커브드 (ccNC)',
      wheelArchIn: 0.14, hasShelf: false,
      note: '수직에 가까운 테일게이트와 대형 후면 창문, 전·후면 H형 램프 시그니처와 듀얼 선루프를 반영했습니다.',
      trunkNote: '실사 반영: 뒷바퀴 축 위쪽에 정렬된 좌우 휠하우스, 50:50 분할 3열 및 2열 폴딩 시 풀플랫 공간.'
    },
    {
      id: 'palisade',
      brand: '현대',
      name: '팰리세이드 (LX3)',
      year: '2025~2027년형',
      L: 5060, W: 1980, H: 1805, WB: 2970,
      ground: 0.22, wheelR: 0.40, wheelW: 0.26,
      frontOH: 0.94,
      defaultColor: '#1f3a31',
      roofType: 'grandbox',
      rails: true, sunroof: 'pano',
      frontStyle: 'palisade', rearStyle: 'palisade',
      trunk: '615 L (보도)', seats: '7·9인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 3,
      disp: '파노라믹 커브드 (ccNC)',
      wheelArchIn: 0.15, hasShelf: false,
      note: '최장 전장(5,060mm)·전고(1,805mm)의 3열 대형 차체에 후면 트렁크 창문과 수직 적층형 주간주행등·리어램프를 구현했습니다.',
      trunkNote: '실사 반영: 외관 뒷바퀴 축과 일치하는 휠하우스, 3열·2열 순차 폴딩으로 확장되는 대형 적재 공간.'
    },
    {
      id: 'sorento',
      brand: '기아',
      name: '쏘렌토 (MQ4 PE)',
      year: '2024~2027년형',
      L: 4815, W: 1900, H: 1695, WB: 2815,
      ground: 0.20, wheelR: 0.375, wheelW: 0.25,
      frontOH: 0.91,
      defaultColor: '#6f7478',
      roofType: 'suv',
      rails: true, sunroof: 'pano',
      frontStyle: 'sorento', rearStyle: 'sorento',
      trunk: '705 L*', seats: '5·6·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '12.3" 커브드 (ccNC)',
      wheelArchIn: 0.16, hasShelf: false,
      note: '정통 중형 SUV 비율 위에 스타맵 시그니처 전면 라이트와 후면 세로형 리어 콤비램프를 적용했습니다. (*초기형 기준)',
      trunkNote: '실사 반영: 뒷바퀴 축 정렬 휠하우스, 평탄한 카고 플로어, 3열·2열 폴딩 지원.'
    },
    {
      id: 'gv80',
      brand: '제네시스',
      name: 'GV80 (JX1 PE)',
      year: '2024~2026년형',
      L: 4945, W: 1975, H: 1715, WB: 2955,
      ground: 0.20, wheelR: 0.395, wheelW: 0.27,
      frontOH: 0.90,
      defaultColor: '#d7d5ce',
      roofType: 'lux',
      rails: true, sunroof: 'pano',
      frontStyle: 'genesis', rearStyle: 'genesis',
      trunk: '727 L', seats: '5·6·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '27" 통합형 (ccIC27)',
      wheelArchIn: 0.18, hasShelf: false,
      note: '후륜 기반의 긴 후드와 2,955mm 축거, 방패형 크레스트 그릴과 두 줄 쿼드램프(전·후)가 특징입니다.',
      trunkNote: '실사 반영: 넓은 크롬 스커프 플레이트, 뒷바퀴 축 위쪽 휠하우스, 3열·2열 분할 폴딩.'
    },
    {
      id: 'tucson',
      brand: '현대',
      name: '투싼 (NX4 PE)',
      year: '2024~2026년형',
      L: 4640, W: 1865, H: 1665, WB: 2755,
      ground: 0.19, wheelR: 0.365, wheelW: 0.24,
      frontOH: 0.89,
      defaultColor: '#b7bdc4',
      roofType: 'compact',
      rails: true, sunroof: 'pano',
      frontStyle: 'tucson', rearStyle: 'tucson',
      trunk: '622 L', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '12.3"+12.3" 커브드',
      wheelArchIn: 0.20, hasShelf: false,
      note: '날렵한 준중형 비율에 파라메트릭 그릴 라이팅과 일자형 리어램프, 루프 스포일러를 반영했습니다.',
      trunkNote: '실사 반영: 5인승 2열 전용 구조, 뒷바퀴 축 위쪽의 뚜렷한 곡면 휠하우스와 2열 풀플랫 폴딩.'
    },
    {
      id: 'gv70',
      brand: '제네시스',
      name: 'GV70 (JK1 PE)',
      year: '2025~2026년형',
      L: 4715, W: 1910, H: 1630, WB: 2875,
      ground: 0.19, wheelR: 0.375, wheelW: 0.255,
      frontOH: 0.86,
      defaultColor: '#8d1d2c',
      roofType: 'coupe',
      rails: false, sunroof: 'pano',
      frontStyle: 'genesis', rearStyle: 'genesis',
      trunk: '542 L', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '27" OLED 통합형',
      wheelArchIn: 0.22, hasShelf: false,
      note: '낮은 전고(1,630mm)와 쿠페형 C필러, 이중 메쉬 크레스트 그릴과 두 줄 쿼드램프를 살렸습니다.',
      trunkNote: '실사 반영: 5인승 쿠페형 해치 개구부, 뒷바퀴 축 위쪽 곡면 휠하우스와 2열 폴딩.'
    },
    {
      id: 'koleos',
      brand: '르노코리아',
      name: '그랑 콜레오스',
      year: '2024~2026년형',
      L: 4780, W: 1880, H: 1680, WB: 2820,
      ground: 0.20, wheelR: 0.375, wheelW: 0.245,
      frontOH: 0.92,
      defaultColor: '#9c7863',
      roofType: 'suv',
      rails: true, sunroof: 'pano',
      frontStyle: 'koleos', rearStyle: 'koleos',
      trunk: '633 L', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: 'openR (12.3" × 3)',
      wheelArchIn: 0.17, hasShelf: false,
      note: '안정적인 중형 비율에 다이아몬드 패턴 그릴, 좌우로 길게 뻗은 후면 일자형 라이트바를 반영했습니다.',
      trunkNote: '실사 반영: 5인승 중형 SUV 구조, 뒷바퀴 축 위쪽 휠하우스와 2열 폴딩 확장 공간.'
    },
    {
      id: 'modely',
      brand: '테슬라',
      name: '모델 Y 주니퍼',
      year: '2025~2026년형 (수입)',
      L: 4790, W: 1980, H: 1625, WB: 2890,
      ground: 0.17, wheelR: 0.37, wheelW: 0.255,
      frontOH: 0.89,
      defaultColor: '#2c3440',
      roofType: 'fastback',
      rails: false, sunroof: 'fullglass',
      frontStyle: 'modely', rearStyle: 'modely',
      trunk: '822 L (+프렁크 116L)', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '중앙 터치스크린 + 2열 8"',
      wheelArchIn: 0.19, hasShelf: true,
      note: '유선형 패스트백 루프라인과 매끈한 전면부, 풀 와이드 전·후면 라이트바가 핵심입니다.',
      trunkNote: '실사 반영: 5인승 해치백, 뒷바퀴 축 위쪽 휠하우스·중단 파셀 쉘프(2열 폴딩 시 자동 탈거).'
    },
    {
      id: 'sportage',
      brand: '기아',
      name: '스포티지 (NQ5 PE)',
      year: '2024~2026년형',
      L: 4685, W: 1865, H: 1660, WB: 2755,
      ground: 0.19, wheelR: 0.365, wheelW: 0.24,
      frontOH: 0.90,
      defaultColor: '#546575',
      roofType: 'compact',
      rails: true, sunroof: 'pano',
      frontStyle: 'sorento', rearStyle: 'sportage',
      trunk: '637 L', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '파노라믹 커브드 (ccNC)',
      wheelArchIn: 0.19, hasShelf: false,
      note: '부분변경(NQ5 PE)으로 25mm 늘어난 전장(4,685mm)에 스타맵 시그니처 전면 DRL과 수평 연결형 리어램프를 반영했습니다.',
      trunkNote: '실사 반영: 5인승 준중형 SUV 구조, 뒷바퀴 축 위쪽 휠하우스와 2열 6:4 폴딩 확장 공간.'
    },
    {
      id: 'ioniq9',
      brand: '현대',
      name: '아이오닉 9 (ME1)',
      year: '2025~2026년형',
      L: 5060, W: 1980, H: 1790, WB: 3130,
      ground: 0.18, wheelR: 0.40, wheelW: 0.265,
      frontOH: 0.96,
      defaultColor: '#2f4844',
      roofType: 'grandbox',
      rails: true, sunroof: 'pano',
      frontStyle: 'ioniq9', rearStyle: 'ioniq9',
      trunk: '620 L (최대 2,462 L)', seats: '6·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '파노라믹 커브드 (ccNC)',
      wheelArchIn: 0.16, hasShelf: false,
      note: '3,130mm의 최장 축거를 갖춘 대형 전기 SUV로 전면 파라메트릭 픽셀 라이트바와 후면 수직 픽셀 아치 램프를 구현했습니다.',
      trunkNote: '실사 반영: 3열·2열 풀플랫 폴딩 시 최대 2,462L 평탄화 공간과 뒷바퀴 축 정렬 휠하우스.'
    },
    {
      id: 'qm6',
      brand: '르노코리아',
      name: 'QM6 (더 뉴 QM6)',
      year: '2023~2026년형',
      L: 4675, W: 1845, H: 1670, WB: 2705,
      ground: 0.19, wheelR: 0.36, wheelW: 0.23,
      frontOH: 0.96,
      defaultColor: '#34527a',
      roofType: 'suv',
      rails: true, sunroof: 'pano',
      frontStyle: 'qm6', rearStyle: 'qm6',
      trunk: '676 L (폴딩 2,000 L)', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '9.3" 세로형 EASY LIFE',
      wheelArchIn: 0.18, hasShelf: false,
      note: '균형 잡힌 중형 SUV 비례에 와이드 크롬 그릴·C자형 전면 주간주행등과 중앙으로 길게 뻗은 3D 리어램프를 반영했습니다.',
      trunkNote: '실사 반영: 도넛 탱크 하부 수납 구조의 평탄한 5인승 플로어와 뒷바퀴 축 정렬 휠하우스.'
    },
    {
      id: 'torres',
      brand: 'KG모빌리티',
      name: '토레스 (J116)',
      year: '2024~2026년형',
      L: 4705, W: 1890, H: 1720, WB: 2680,
      ground: 0.20, wheelR: 0.375, wheelW: 0.245,
      frontOH: 0.98,
      defaultColor: '#465242',
      roofType: 'boxy',
      rails: true, sunroof: 'pano',
      frontStyle: 'torres', rearStyle: 'torres',
      trunk: '703 L (폴딩 1,662 L)', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '12.3" 듀얼 파노라마',
      wheelArchIn: 0.18, hasShelf: false,
      note: '정통 오프로더 감성의 각진 차체와 6슬롯 수직 프론트 그릴, 후면 육각형 스페어타이어 형상 가니쉬를 반영했습니다.',
      trunkNote: '실사 반영: 703L 기본 적재공간, 뒷바퀴 축 정렬 휠하우스 및 2열 폴딩 시 1,662L 확장.'
    },
    {
      id: 'defender110',
      brand: '랜드로버',
      name: '디펜더 110 (L663)',
      year: '2024~2026년형 (수입)',
      L: 5018, W: 1996, H: 1967, WB: 3022,
      ground: 0.27, wheelR: 0.42, wheelW: 0.27,
      frontOH: 0.88,
      defaultColor: '#48544c',
      roofType: 'boxy',
      rails: true, sunroof: 'pano',
      frontStyle: 'defender', rearStyle: 'defender',
      trunk: '972 L (최대 2,277 L)', seats: '5·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '11.4" Pivi Pro',
      wheelArchIn: 0.16, hasShelf: false,
      note: '전고 1,967mm의 정통 오프로더 비례에 원형 포인트 헤드램프, 테일게이트 풀사이즈 스페어타이어와 사각 큐브 리어램프를 구현했습니다.',
      trunkNote: '실사 반영: 높은 실내 헤드룸과 뒷바퀴 축 정렬 휠하우스, 3열·2열 풀플랫 확장 공간.'
    },
    {
      id: 'wrangler',
      brand: '지프',
      name: '랭글러 4도어 (JL)',
      year: '2024~2026년형 (수입)',
      L: 4910, W: 1940, H: 1865, WB: 3010,
      ground: 0.27, wheelR: 0.43, wheelW: 0.285,
      frontOH: 0.82,
      defaultColor: '#2e4c36',
      roofType: 'boxy',
      rails: false, sunroof: 'none',
      frontStyle: 'wrangler', rearStyle: 'wrangler',
      trunk: '최대 2,050 L', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '12.3" Uconnect 5',
      wheelArchIn: 0.20, hasShelf: false,
      note: '지프 고유의 7슬롯 수직 그릴·원형 헤드램프, 대구경 오프로드 타이어와 후면 스페어타이어를 반영했습니다.',
      trunkNote: '실사 반영: 5인승 직각 적재함 구조, 뒷바퀴 축 위쪽 휠하우스와 2열 폴딩(최대 2,050L).'
    },
    {
      id: 'bronco',
      brand: '포드',
      name: '브롱코 4도어 (U725)',
      year: '2024~2026년형 (수입)',
      L: 4810, W: 1930, H: 1930, WB: 2950,
      ground: 0.28, wheelR: 0.43, wheelW: 0.285,
      frontOH: 0.82,
      defaultColor: '#b89f7d',
      roofType: 'boxy',
      rails: true, sunroof: 'none',
      frontStyle: 'bronco', rearStyle: 'bronco',
      trunk: '5인승 오프로더', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '12" SYNC 4',
      wheelArchIn: 0.20, hasShelf: false,
      note: '높은 지상고와 레트로 원형+수평 바 헤드램프, 후면 풀사이즈 스페어타이어와 세로 블록 리어램프를 살렸습니다.',
      trunkNote: '실사 반영: 5인승 오버랜딩 적재 구조, 뒷바퀴 축 정렬 휠하우스 및 2열 폴딩 지원.'
    },
    {
      id: 'explorer',
      brand: '포드',
      name: '익스플로러 (더 뉴)',
      year: '2025~2026년형 (수입)',
      L: 5050, W: 2005, H: 1780, WB: 3025,
      ground: 0.21, wheelR: 0.40, wheelW: 0.265,
      frontOH: 0.90,
      defaultColor: '#3d5a73',
      roofType: 'grandbox',
      rails: true, sunroof: 'pano',
      frontStyle: 'explorer', rearStyle: 'explorer',
      trunk: '대형 3열 풀플랫', seats: '6·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '13.2" 터치스크린',
      wheelArchIn: 0.16, hasShelf: false,
      note: '전장 5,050mm·전폭 2,005mm의 미국식 대형 SUV 차체에 대형 메쉬 그릴과 좌우로 길게 뻗은 리어램프를 구현했습니다.',
      trunkNote: '실사 반영: 패밀리 오토캠핑에 적합한 3열·2열 풀플랫 적재공간과 뒷바퀴 축 정렬 휠하우스.'
    },
    {
      id: 'xc90',
      brand: '볼보',
      name: 'XC90 (2차 F/L)',
      year: '2025~2026년형 (수입)',
      L: 4955, W: 1960, H: 1775, WB: 2984,
      ground: 0.22, wheelR: 0.40, wheelW: 0.265,
      frontOH: 0.88,
      defaultColor: '#b0a69c',
      roofType: 'lux',
      rails: true, sunroof: 'pano',
      frontStyle: 'volvo', rearStyle: 'volvo',
      trunk: '640 L (최대 1,959 L)', seats: '7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '11.2" 세로형 센터',
      wheelArchIn: 0.17, hasShelf: false,
      note: '북유럽 플래그십 비율에 토르의 망치(T형) 주간주행등과 볼보 고유의 수직형 리어램프 시그니처를 반영했습니다.',
      trunkNote: '실사 반영: 7인승 패밀리 차박용 3열·2열 평탄화 공간(최대 1,959L)과 뒷바퀴 축 정렬 휠하우스.'
    },
    {
      id: 'pilot',
      brand: '혼다',
      name: '파일럿 (4세대)',
      year: '2023~2026년형 (수입)',
      L: 5090, W: 1995, H: 1805, WB: 2890,
      ground: 0.21, wheelR: 0.40, wheelW: 0.26,
      frontOH: 0.98,
      defaultColor: '#2e465c',
      roofType: 'grandbox',
      rails: true, sunroof: 'pano',
      frontStyle: 'pilot', rearStyle: 'pilot',
      trunk: '대형 3열 풀플랫', seats: '8인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 3,
      disp: '9" 디스플레이 + 디지털',
      wheelArchIn: 0.16, hasShelf: false,
      note: '전장 5,090mm의 8인승 대형 차체에 육각 대형 그릴, 날렵한 상단 DRL과 각진 후면 테일램프를 반영했습니다.',
      trunkNote: '실사 반영: 3열 3인승 벤치 시트와 2열 폴딩으로 확장되는 가족 캠핑용 대형 적재 공간.'
    },
    {
      id: 'carnival',
      brand: '기아',
      name: '카니발 (KA4 PE)',
      year: '2024~2026년형',
      L: 5155, W: 1995, H: 1785, WB: 3090,
      ground: 0.17, wheelR: 0.365, wheelW: 0.24,
      frontOH: 0.96,
      defaultColor: '#e5e7eb',
      roofType: 'mpv',
      rails: true, sunroof: 'dual',
      frontStyle: 'sorento', rearStyle: 'carnival',
      trunk: '대형 MPV (3열 싱킹)', seats: '7·9인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 3,
      disp: '파노라믹 커브드 (ccNC)',
      wheelArchIn: 0.15, hasShelf: false,
      note: '전장 5,155mm의 대형 MPV 비례(짧은 후드·긴 캐빈)에 스타맵 시그니처 전·후면 램프와 듀얼 선루프를 구현했습니다.',
      trunkNote: '실사 반영: 낮은 지상고의 넓은 MPV 테일게이트 개구부, 뒷바퀴 축 정렬 휠하우스 및 3열·2열 폴딩.'
    },
    {
      id: 'tivoli',
      brand: 'KG모빌리티',
      name: '티볼리 (X170)',
      year: '2024~2026년형',
      L: 4225, W: 1810, H: 1615, WB: 2600,
      ground: 0.17, wheelR: 0.34, wheelW: 0.215,
      frontOH: 0.78,
      defaultColor: '#b7bdc4',
      roofType: 'compact',
      rails: true, sunroof: 'none',
      frontStyle: 'tivoli', rearStyle: 'tivoli',
      trunk: '427 L', seats: '5인승',
      has3rdRow: false, row2Cols: 2, row3Cols: 0,
      disp: '9" 인포콘 + 10.25" 클러스터',
      wheelArchIn: 0.18, hasShelf: false,
      note: '컴팩트한 전장(4,225mm)의 소형 SUV 비례에 와이드 하단 범퍼 인테이크와 각진 리어램프를 반영했습니다.',
      trunkNote: '실사 반영: 5인승 소형 SUV 구조(427L), 뒷바퀴 축 정렬 휠하우스와 2열 폴딩 확장.'
    },
    {
      id: 'grandcherokee',
      brand: '지프',
      name: '그랜드 체로키 L',
      year: '2024~2026년형 (수입)',
      L: 5220, W: 1975, H: 1795, WB: 3090,
      ground: 0.215, wheelR: 0.40, wheelW: 0.265,
      frontOH: 0.96,
      defaultColor: '#1f232b',
      roofType: 'grandbox',
      rails: true, sunroof: 'pano',
      frontStyle: 'grandcherokee', rearStyle: 'grandcherokee',
      trunk: '490~2,390 L', seats: '6·7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 2,
      disp: '10.1" Uconnect 5',
      wheelArchIn: 0.16, hasShelf: false,
      note: '전장 5,220mm의 플래그십 3열 SUV로 슬림한 7슬롯 크롬 그릴과 수평형 LED 전·후면 램프를 구현했습니다.',
      trunkNote: '실사 반영: 3열·2열 풀플랫 시 최대 2,390L 대형 적재 공간과 뒷바퀴 축 정렬 휠하우스.'
    },
    {
      id: 'sienna',
      brand: '토요타',
      name: '시에나 하이브리드',
      year: '2024~2026년형 (수입)',
      L: 5175, W: 1995, H: 1775, WB: 3060,
      ground: 0.165, wheelR: 0.365, wheelW: 0.235,
      frontOH: 0.98,
      defaultColor: '#4a535e',
      roofType: 'mpv',
      rails: true, sunroof: 'pano',
      frontStyle: 'sienna', rearStyle: 'sienna',
      trunk: '대형 하이브리드 MPV', seats: '7인승',
      has3rdRow: true, row2Cols: 2, row3Cols: 3,
      disp: '9" 터치스크린 + 2열 모니터',
      wheelArchIn: 0.15, hasShelf: false,
      note: '전장 5,175mm의 일본 수입 대형 MPV 비례에 대형 사다리꼴 하단 그릴과 날렵한 부메랑형 리어램프를 반영했습니다.',
      trunkNote: '실사 반영: 7인승 패밀리 캠핑용 MPV 적재 구조, 뒷바퀴 축 정렬 휠하우스와 3열·2열 폴딩.'
    }
  ];

  export const COLORS = [
    { name: '어스 브라스', hex: '#8d6448' },
    { name: '미드나잇 그린', hex: '#1f3a31' },
    { name: '클레이 실버', hex: '#b7bdc4' },
    { name: '우유니 화이트', hex: '#e5e7eb' },
    { name: '옵시디언 블랙', hex: '#1f232b' },
    { name: '마우나 레드', hex: '#8d1d2c' },
    { name: '스틸 블루', hex: '#34527a' }
  ];

  function makeRoundedShape(pts, defaultR) {
    const shape = new THREE.Shape();
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const r = curr.length > 2 ? curr[2] : (defaultR || 0.08);

      const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
      const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const rr = Math.min(r, l1 * 0.44, l2 * 0.44);

      const p1x = curr[0] + (v1x / l1) * rr;
      const p1y = curr[1] + (v1y / l1) * rr;
      const p2x = curr[0] + (v2x / l2) * rr;
      const p2y = curr[1] + (v2y / l2) * rr;

      if (i === 0) shape.moveTo(p1x, p1y);
      else shape.lineTo(p1x, p1y);
      shape.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
    }
    shape.closePath();
    return shape;
  }

  function createRoundedSideExtrude(pts, width, bevel, cornerR) {
    const shape = makeRoundedShape(pts, cornerR || 0.07);
    const bv = bevel !== undefined ? bevel : 0.032;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.04, width - bv * 2),
      bevelEnabled: bv > 0,
      bevelThickness: bv,
      bevelSize: bv,
      bevelSegments: 4,
      curveSegments: 14
    });
    geo.translate(0, 0, -(width - bv * 2) / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

export function buildBodyPoints(v) {
    const L = v.L / 1000;
    const H = v.H / 1000;
    const g = v.ground;
    const hL = L / 2;
    const beltY = g + (H - g) * 0.56;
    const hoodFrontY = g + (H - g) * (v.roofType === 'fastback' ? 0.36 : v.roofType === 'coupe' ? 0.43 : 0.48);

    if (v.roofType === 'mpv') {
      const hZ = -hL + 0.16;
      const midZ = -hL + 0.03;
      const mpvHoodY = g + (H - g) * 0.41;
      return {
        body: [
          [-hL, g, 0.05], [hL, g, 0.05], [hL, mpvHoodY, 0.06], [hL - 0.10, beltY - 0.08, 0.09],
          [hL - 0.78, beltY - 0.02, 0.11], [hL - 1.38, H, 0.12],
          [hZ, H, 0.08], [midZ, beltY + 0.03, 0.06], [-hL, g + 0.28, 0.05], [-hL, g + 0.10, 0.05]
        ],
        glass: [
          [midZ + 0.16, beltY + 0.03, 0.04], [hL - 0.80, beltY + 0.02, 0.04],
          [hL - 1.36, H - 0.07, 0.05], [hZ + 0.14, H - 0.07, 0.05]
        ],
        hingeZ: hZ, hingeY: H, winBotZ: midZ, winBotY: beltY + 0.03, bumpZ: -hL, bumpY: g + 0.28, openAngle: 1.46
      };
    }
    if (v.roofType === 'boxy' || v.roofType === 'grandbox') {
      const hZ = -hL + (v.roofType === 'boxy' ? 0.14 : 0.18);
      const midZ = -hL + 0.03;
      return {
        body: [
          [-hL, g, 0.05], [hL, g, 0.05], [hL, hoodFrontY, 0.06], [hL - 0.08, beltY - 0.02, 0.08],
          [hL - 1.00, beltY + 0.02, 0.10], [hL - 1.48, H, 0.10],
          [hZ, H, 0.08], [midZ, beltY + 0.04, 0.06], [-hL, g + 0.30, 0.05], [-hL, g + 0.12, 0.05]
        ],
        glass: [
          [midZ + 0.18, beltY + 0.04, 0.04], [hL - 1.00, beltY + 0.05, 0.04],
          [hL - 1.46, H - 0.07, 0.05], [hZ + 0.14, H - 0.07, 0.05]
        ],
        hingeZ: hZ, hingeY: H, winBotZ: midZ, winBotY: beltY + 0.04, bumpZ: -hL, bumpY: g + 0.30, openAngle: 1.46
      };
    }
    if (v.roofType === 'fastback') {
      const hZ = -hL + 1.18;
      const midZ = -hL + 0.14;
      return {
        body: [
          [-hL, g + 0.02, 0.07], [hL, g + 0.02, 0.07], [hL, g + 0.28, 0.10], [hL - 0.22, hoodFrontY + 0.06, 0.14],
          [hL - 0.98, beltY - 0.01, 0.16], [hL - 1.66, H, 0.28],
          [hZ, H, 0.28], [midZ, beltY + 0.12, 0.09], [-hL, beltY - 0.04, 0.06], [-hL, g + 0.26, 0.06]
        ],
        glass: [
          [midZ + 0.28, beltY + 0.12, 0.06], [hL - 1.00, beltY + 0.03, 0.06],
          [hL - 1.62, H - 0.07, 0.16], [hZ + 0.02, H - 0.07, 0.16]
        ],
        hingeZ: hZ, hingeY: H, winBotZ: midZ, winBotY: beltY + 0.12, bumpZ: -hL, bumpY: g + 0.32, openAngle: 1.08
      };
    }
    if (v.roofType === 'coupe') {
      const hZ = -hL + 0.88;
      const midZ = -hL + 0.12;
      return {
        body: [
          [-hL, g, 0.06], [hL, g, 0.06], [hL, hoodFrontY, 0.08], [hL - 0.14, beltY - 0.01, 0.10],
          [hL - 1.20, beltY + 0.02, 0.12], [hL - 1.78, H, 0.16],
          [hZ, H, 0.18], [midZ, beltY + 0.08, 0.08], [-hL, beltY - 0.04, 0.06], [-hL, g + 0.28, 0.06]
        ],
        glass: [
          [midZ + 0.26, beltY + 0.07, 0.05], [hL - 1.18, beltY + 0.04, 0.05],
          [hL - 1.74, H - 0.07, 0.09], [hZ + 0.06, H - 0.07, 0.10]
        ],
        hingeZ: hZ, hingeY: H, winBotZ: midZ, winBotY: beltY + 0.08, bumpZ: -hL, bumpY: g + 0.30, openAngle: 1.18
      };
    }
    if (v.roofType === 'lux') {
      const hZ = -hL + 0.56;
      const midZ = -hL + 0.08;
      return {
        body: [
          [-hL, g, 0.06], [hL, g, 0.06], [hL, hoodFrontY, 0.08], [hL - 0.12, beltY - 0.01, 0.09],
          [hL - 1.24, beltY + 0.02, 0.11], [hL - 1.76, H, 0.12],
          [hZ, H, 0.12], [midZ, beltY + 0.07, 0.07], [-hL, beltY - 0.04, 0.06], [-hL, g + 0.28, 0.06]
        ],
        glass: [
          [midZ + 0.22, beltY + 0.06, 0.05], [hL - 1.22, beltY + 0.05, 0.05],
          [hL - 1.72, H - 0.07, 0.07], [hZ + 0.08, H - 0.07, 0.07]
        ],
        hingeZ: hZ, hingeY: H, winBotZ: midZ, winBotY: beltY + 0.07, bumpZ: -hL, bumpY: g + 0.30, openAngle: 1.28
      };
    }
    const hZ = -hL + (v.roofType === 'compact' ? 0.44 : 0.38);
    const midZ = -hL + 0.06;
    return {
      body: [
        [-hL, g, 0.06], [hL, g, 0.06], [hL, hoodFrontY, 0.07], [hL - 0.12, beltY - 0.02, 0.09],
        [hL - 1.02, beltY + 0.02, 0.10], [hL - 1.56, H, 0.11],
        [hZ, H, 0.10], [midZ, beltY + 0.06, 0.06], [-hL, beltY - 0.04, 0.06], [-hL, g + 0.28, 0.06]
      ],
      glass: [
        [midZ + 0.20, beltY + 0.05, 0.04], [hL - 1.02, beltY + 0.05, 0.04],
        [hL - 1.54, H - 0.07, 0.06], [hZ + 0.10, H - 0.07, 0.06]
      ],
      hingeZ: hZ, hingeY: H, winBotZ: midZ, winBotY: beltY + 0.06, bumpZ: -hL, bumpY: g + 0.30, openAngle: 1.32
    };
  }

// opt: { color, fold2, fold3, shelf }
export function buildSuv(v, opt = {}) {
    const carRoot = new THREE.Group();
    const roofParts = [], wheels = [];
    let row3Pivot = null;
    const currentColor = opt.color || v.defaultColor;
    const wireframeMode = false;
    const foldRow2 = !!opt.fold2;

    const L = v.L / 1000;
    const W = v.W / 1000;
    const H = v.H / 1000;
    const WB = v.WB / 1000;
    const hL = L / 2;
    const hW = W / 2;
    const g = v.ground;
    const BV = 0.032;
    const beltY0 = g + (H - g) * 0.56;

    // Exact axle Z coordinates (+Z front, -Z rear)
    const frontZ = hL - v.frontOH;
    const rearZ = frontZ - WB;

    // Materials
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(currentColor),
      metalness: 0.38,
      roughness: 0.25,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
      wireframe: wireframeMode
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1524,
      metalness: 0.18,
      roughness: 0.06,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
      wireframe: wireframeMode
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x171b22,
      roughness: 0.74,
      metalness: 0.12,
      wireframe: wireframeMode
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.96,
      metalness: 0.02,
      wireframe: wireframeMode
    });
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x2f3643,
      roughness: 0.88,
      metalness: 0.05,
      wireframe: wireframeMode
    });
    const seatMat = new THREE.MeshStandardMaterial({
      color: 0x353d4b,
      roughness: 0.88,
      metalness: 0.04,
      wireframe: wireframeMode
    });
    const seatFrontMat = new THREE.MeshStandardMaterial({
      color: 0x2b313d,
      roughness: 0.88,
      metalness: 0.04,
      wireframe: wireframeMode
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd0d7e2,
      metalness: 0.88,
      roughness: 0.2,
      wireframe: wireframeMode
    });
    const ledFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xdbeafe,
      emissiveIntensity: 1.65,
      roughness: 0.2
    });
    const ledRearMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xe11d48,
      emissiveIntensity: 1.6,
      roughness: 0.2
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.88,
      metalness: 0.05,
      wireframe: wireframeMode
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xc5cdd8,
      metalness: 0.82,
      roughness: 0.26,
      wireframe: wireframeMode
    });

    // 1. TRUE HOLLOW-CABIN BODY ARCHITECTURE (extending forward to 1st-row seatback so 2nd & 3rd rows fold inside!)
    const pts = buildBodyPoints(v);
    const floorY = pts.bumpY;
    const wallT = 0.14;
    // Cabin hollow zone starts behind 1st row (just behind B-pillar)
    const row1Z = Math.min(pts.body[5][0] - 0.15, rearZ + 1.30);

    // (A) Seamless FULL-WIDTH forward nose & 1st-row cabin up to row1Z
    const fwdPts = [
      [row1Z, g, 0.03], [hL, g, 0.05], [hL, pts.body[2][1], 0.06], [pts.body[3][0], pts.body[3][1], 0.08],
      [pts.body[4][0], pts.body[4][1], 0.10], [pts.body[5][0], H, 0.10], [row1Z, H, 0.03]
    ];
    const fwdGeo = createRoundedSideExtrude(fwdPts, W, BV, 0.07);
    const fwdMesh = new THREE.Mesh(fwdGeo, paintMat);
    fwdMesh.castShadow = true;
    fwdMesh.receiveShadow = true;
    carRoot.add(fwdMesh);

    // (B) Left & right side walls behind row1Z (forming the hollow 2nd-row + 3rd-row + cargo cabin)
    const rearWallPts = [
      [-hL, g, 0.05], [row1Z + 0.04, g, 0.03], [row1Z + 0.04, H, 0.03],
      [pts.hingeZ, H, 0.07], [pts.winBotZ, pts.winBotY, 0.06], [pts.bumpZ, pts.bumpY, 0.05], [-hL, g + 0.12, 0.05]
    ];
    [-1, 1].forEach(side => {
      const sideGeo = createRoundedSideExtrude(rearWallPts, wallT, BV, 0.05);
      const sideMesh = new THREE.Mesh(sideGeo, paintMat);
      sideMesh.position.x = side * (hW - wallT / 2);
      sideMesh.castShadow = true;
      sideMesh.receiveShadow = true;
      carRoot.add(sideMesh);
    });

    // (C) Lower rear bumper & underfloor deck (solid below cargo floorY from row1Z to -hL)
    const centerW = W - wallT * 1.85;
    const lowerDeckPts = [
      [-hL, g, 0.05], [row1Z + 0.08, g, 0.04], [row1Z + 0.08, floorY, 0.03], [-hL, floorY, 0.05]
    ];
    const lowerDeckGeo = createRoundedSideExtrude(lowerDeckPts, centerW, BV, 0.04);
    const lowerDeckMesh = new THREE.Mesh(lowerDeckGeo, paintMat);
    lowerDeckMesh.castShadow = true;
    lowerDeckMesh.receiveShadow = true;
    carRoot.add(lowerDeckMesh);

    // (D) Solid roof span from row1Z back to hingeZ + inner headliner
    if (row1Z > pts.hingeZ) {
      const roofSpan = row1Z - pts.hingeZ + 0.08;
      const roofBridge = new THREE.Mesh(new THREE.BoxGeometry(centerW + 0.04, 0.065, roofSpan), paintMat);
      roofBridge.position.set(0, H, (row1Z + pts.hingeZ) / 2);
      roofBridge.castShadow = true;
      carRoot.add(roofBridge); roofParts.push(roofBridge);

      const headliner = new THREE.Mesh(
        new THREE.BoxGeometry(centerW, 0.025, roofSpan - 0.04),
        new THREE.MeshStandardMaterial({ color: 0x3a404c, roughness: 0.92 })
      );
      headliner.position.set(0, H - 0.042, (row1Z + pts.hingeZ) / 2);
      carRoot.add(headliner); roofParts.push(headliner);
    }

    // 2. Left & right side greenhouse glazing panels ONLY (never spanning across hollow interior/trunk!)
    const sideGlassT = 0.022;
    const sideGlassGeo = new THREE.ExtrudeGeometry(makeRoundedShape(pts.glass, 0.04), {
      depth: sideGlassT,
      bevelEnabled: false,
      curveSegments: 14
    });
    sideGlassGeo.translate(0, 0, -sideGlassT / 2);
    sideGlassGeo.rotateY(-Math.PI / 2);
    sideGlassGeo.computeVertexNormals();
    [-1, 1].forEach(side => {
      const gm = new THREE.Mesh(sideGlassGeo, glassMat);
      gm.position.x = side * (hW + 0.001);
      carRoot.add(gm);
    });

    // 3. Explicit sloped front windshield glass
    const wsBot = pts.body[4];
    const wsTop = pts.body[5];
    const wsDz = wsBot[0] - wsTop[0];
    const wsDy = wsTop[1] - wsBot[1];
    const wsLen = Math.hypot(wsDz, wsDy);
    const wsAngle = Math.atan2(wsDy, wsDz);
    const wsMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.025, wsLen * 0.94), glassMat);
    wsMesh.position.set(0, (wsBot[1] + wsTop[1]) / 2 + 0.048, (wsBot[0] + wsTop[0]) / 2 + 0.056);
    wsMesh.rotation.x = wsAngle;
    carRoot.add(wsMesh);

    // B-pillar and C-pillar vertical window dividers
    const pilH = (H - beltY0) * 0.82;
    [0.05, -0.92].forEach(pz => {
      [-1, 1].forEach(side => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.028, pilH, 0.085), trimMat);
        pil.position.set(side * (hW + 0.008), beltY0 + pilH / 2 + 0.04, pz);
        carRoot.add(pil);
      });
    });

    // Lower black cladding skirt + front/rear skid plates
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.024, 0.13, L - 0.22), trimMat);
    skirt.position.set(0, g + 0.055, 0);
    carRoot.add(skirt);

    const skidF = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.07, 0.05), chromeMat);
    skidF.position.set(0, g + 0.045, hL + BV + 0.006);
    carRoot.add(skidF);
    const skidR = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.07, 0.05), chromeMat);
    skidR.position.set(0, g + 0.045, -hL - BV - 0.006);
    carRoot.add(skidR);

    // 4. Exterior wheels at exact frontZ & rearZ
    const wheelXs = [hW - v.wheelW * 0.34, -(hW - v.wheelW * 0.34)];
    [frontZ, rearZ].forEach(z => {
      wheelXs.forEach(x => {
        const wg = new THREE.Group();
        wg.position.set(x, v.wheelR, z);

        const archGeo = new THREE.CylinderGeometry(v.wheelR + 0.055, v.wheelR + 0.055, v.wheelW + 0.06, 32, 1, false, 0, Math.PI);
        archGeo.rotateZ(Math.PI / 2);
        const arch = new THREE.Mesh(archGeo, trimMat);
        arch.position.set(x > 0 ? -0.02 : 0.02, 0.01, 0);
        wg.add(arch);

        const tGeo = new THREE.CylinderGeometry(v.wheelR, v.wheelR, v.wheelW, 36);
        tGeo.rotateZ(Math.PI / 2);
        const tire = new THREE.Mesh(tGeo, tireMat);
        tire.castShadow = true;
        tire.receiveShadow = true;
        wg.add(tire);

        const rGeo = new THREE.CylinderGeometry(v.wheelR * 0.68, v.wheelR * 0.68, v.wheelW + 0.016, 28);
        rGeo.rotateZ(Math.PI / 2);
        const rim = new THREE.Mesh(rGeo, rimMat);
        wg.add(rim);

        const spokeParent = new THREE.Group();
        spokeParent.position.x = x > 0 ? v.wheelW / 2 + 0.008 : -(v.wheelW / 2 + 0.008);
        for (let s = 0; s < 5; s++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, v.wheelR * 1.16, 0.042), chromeMat);
          sp.rotation.x = (s / 5) * Math.PI;
          spokeParent.add(sp);
        }
        wg.add(spokeParent);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(v.wheelR * 0.16, v.wheelR * 0.16, 0.03, 18), trimMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.x = x > 0 ? v.wheelW / 2 + 0.012 : -(v.wheelW / 2 + 0.012);
        wg.add(cap);

        carRoot.add(wg); wheels.push(wg);
      });
    });

    // Side mirrors & door handles
    const mirrorZ = frontZ - 0.56;
    const mirrorY = g + (H - g) * 0.56;
    [-1, 1].forEach(side => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.15), paintMat);
      m.position.set(side * (hW + 0.10), mirrorY + 0.04, mirrorZ);
      carRoot.add(m);
    });
    [frontZ - 1.05, frontZ - 2.02].forEach(hz => {
      [-1, 1].forEach(side => {
        const dh = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.17), chromeMat);
        dh.position.set(side * (hW + 0.012), g + (H - g) * 0.49, hz);
        carRoot.add(dh);
      });
    });

    // Roof rails & sunroof
    const roofY = H + BV;
    if (v.rails) {
      [-1, 1].forEach(side => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.052, L * 0.50), trimMat);
        rail.position.set(side * (hW - 0.25), roofY + 0.02, -0.28);
        carRoot.add(rail); roofParts.push(rail);
      });
    }
    if (v.sunroof === 'dual') {
      [-0.08, -1.04].forEach(rz => {
        const sr = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.02, 0.70), glassMat);
        sr.position.set(0, roofY + 0.004, rz);
        carRoot.add(sr); roofParts.push(sr); roofParts.push(sr);
      });
    } else if (v.sunroof === 'pano' || v.sunroof === 'fullglass') {
      const sr = new THREE.Mesh(new THREE.BoxGeometry(W * (v.sunroof === 'fullglass' ? 0.74 : 0.62), 0.02, L * 0.42), glassMat);
      sr.position.set(0, roofY + 0.004, -0.22);
      carRoot.add(sr); roofParts.push(sr);
    }

    // 5. Front signature fascia (+Z)
    const fz = hL + BV + 0.014;
    const fY = g + (H - g) * 0.28;
    if (v.frontStyle === 'santafe') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.80, 0.036, 0.022), ledFrontMat);
      bar.position.set(0, fY + 0.12, fz);
      carRoot.add(bar);
      [-1, 1].forEach(s => {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.022), ledFrontMat);
        vBar.position.set(s * (hW - 0.22), fY + 0.12, fz);
        carRoot.add(vBar);
        const outer = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.022), ledFrontMat);
        outer.position.set(s * (hW - 0.35), fY + 0.12, fz);
        carRoot.add(outer);
      });
      const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.15, 0.024), trimMat);
      grille.position.set(0, fY + 0.12, fz - 0.006);
      carRoot.add(grille);
    } else if (v.frontStyle === 'palisade') {
      const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.32, 0.028), trimMat);
      grille.position.set(0, fY + 0.06, fz - 0.006);
      carRoot.add(grille);
      for (let i = 0; i < 5; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.016, 0.032), chromeMat);
        slat.position.set(0, fY - 0.05 + i * 0.058, fz - 0.002);
        carRoot.add(slat);
      }
      [-1, 1].forEach(s => {
        for (let i = 0; i < 5; i++) {
          const blk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.034, 0.024), ledFrontMat);
          blk.position.set(s * (hW - 0.20), fY - 0.06 + i * 0.062, fz);
          carRoot.add(blk);
        }
      });
    } else if (v.frontStyle === 'genesis') {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.27, 0.028), chromeMat);
      crest.position.set(0, fY + 0.04, fz - 0.006);
      carRoot.add(crest);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(W * 0.38, 0.23, 0.032), trimMat);
      inner.position.set(0, fY + 0.04, fz - 0.004);
      carRoot.add(inner);
      [-1, 1].forEach(s => {
        [0.09, 0.16].forEach(dy => {
          const q = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.024), ledFrontMat);
          q.position.set(s * (hW - 0.28), fY + dy, fz);
          carRoot.add(q);
        });
      });
    } else if (v.frontStyle === 'modely') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.032, 0.022), ledFrontMat);
      bar.position.set(0, fY + 0.05, fz);
      carRoot.add(bar);
      const low = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 0.09, 0.022), trimMat);
      low.position.set(0, g + 0.16, fz - 0.005);
      carRoot.add(low);
    } else if (v.frontStyle === 'sorento') {
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, 0.17, 0.026), trimMat);
      gMesh.position.set(0, fY + 0.08, fz - 0.005);
      carRoot.add(gMesh);
      [-1, 1].forEach(s => {
        const vL = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.22, 0.024), ledFrontMat);
        vL.position.set(s * (hW - 0.22), fY + 0.06, fz);
        carRoot.add(vL);
        const hLbar = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.032, 0.024), ledFrontMat);
        hLbar.position.set(s * (hW - 0.29), fY + 0.16, fz);
        carRoot.add(hLbar);
      });
    } else if (v.frontStyle === 'tucson') {
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.20, 0.025), trimMat);
      gMesh.position.set(0, fY + 0.08, fz - 0.006);
      carRoot.add(gMesh);
      [-1, 1].forEach(s => {
        [0.14, 0.07, 0.00].forEach((dy, idx) => {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.13 - idx * 0.02, 0.032, 0.022), ledFrontMat);
          seg.position.set(s * (hW - 0.22 - idx * 0.03), fY + dy, fz);
          carRoot.add(seg);
        });
      });
    } else if (v.frontStyle === 'koleos') {
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.20, 0.026), trimMat);
      gMesh.position.set(0, fY + 0.05, fz - 0.006);
      carRoot.add(gMesh);
      [-1, 1].forEach(s => {
        const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.028, 0.022), ledFrontMat);
        d1.position.set(s * (hW - 0.26), fY + 0.13, fz);
        carRoot.add(d1);
        const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.022), ledFrontMat);
        d2.position.set(s * (hW - 0.24), fY + 0.08, fz);
        carRoot.add(d2);
      });
    } else if (v.frontStyle === 'ioniq9') {
      // Parametric Pixel full-width LED light bar + lower vertical pixel headlamp cubes
      for (let i = -7; i <= 7; i++) {
        const px = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.036, 0.024), ledFrontMat);
        px.position.set(i * (W * 0.056), fY + 0.14, fz);
        carRoot.add(px);
      }
      [-1, 1].forEach(s => {
        for (let j = 0; j < 4; j++) {
          const cube = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.042, 0.024), ledFrontMat);
          cube.position.set(s * (hW - 0.19), fY + 0.06 - j * 0.052, fz);
          carRoot.add(cube);
        }
      });
      const low = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.10, 0.022), trimMat);
      low.position.set(0, g + 0.17, fz - 0.005);
      carRoot.add(low);
    } else if (v.frontStyle === 'qm6') {
      // Wide chrome-accented grille + C-shaped LED DRLs
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.22, 0.026), trimMat);
      gMesh.position.set(0, fY + 0.06, fz - 0.006);
      carRoot.add(gMesh);
      const cBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, 0.028, 0.030), chromeMat);
      cBar.position.set(0, fY + 0.10, fz - 0.002);
      carRoot.add(cBar);
      [-1, 1].forEach(s => {
        const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.030, 0.024), ledFrontMat);
        hTop.position.set(s * (hW - 0.24), fY + 0.12, fz);
        carRoot.add(hTop);
        const vSide = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.17, 0.024), ledFrontMat);
        vSide.position.set(s * (hW - 0.14), fY + 0.04, fz);
        carRoot.add(vSide);
        const hBot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.024), ledFrontMat);
        hBot.position.set(s * (hW - 0.20), fY - 0.04, fz);
        carRoot.add(hBot);
      });
    } else if (v.frontStyle === 'torres') {
      // Rugged 6-slot vertical grille + sharp L-shaped LED DRLs
      const gBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.60, 0.19, 0.024), trimMat);
      gBack.position.set(0, fY + 0.10, fz - 0.008);
      carRoot.add(gBack);
      for (let i = 0; i < 6; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.16, 0.030), chromeMat);
        slot.position.set(-0.42 + i * 0.168, fY + 0.10, fz - 0.002);
        carRoot.add(slot);
      }
      [-1, 1].forEach(s => {
        const drlH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.024), ledFrontMat);
        drlH.position.set(s * (hW - 0.22), fY + 0.14, fz);
        carRoot.add(drlH);
        const drlV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.024), ledFrontMat);
        drlV.position.set(s * (hW - 0.12), fY + 0.09, fz);
        carRoot.add(drlV);
      });
    } else if (v.frontStyle === 'defender') {
      // Defender horizontal slatted grille + squared bezel with round-ring DRLs + rugged bash plate
      const gBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.18, 0.024), trimMat);
      gBack.position.set(0, fY + 0.10, fz - 0.006);
      carRoot.add(gBack);
      for (let i = 0; i < 3; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, 0.024, 0.028), chromeMat);
        slat.position.set(0, fY + 0.05 + i * 0.052, fz - 0.002);
        carRoot.add(slat);
      }
      [-1, 1].forEach(s => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.024), trimMat);
        housing.position.set(s * (hW - 0.22), fY + 0.10, fz - 0.004);
        carRoot.add(housing);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.028, 18).rotateX(Math.PI / 2), ledFrontMat);
        lamp.position.set(s * (hW - 0.22), fY + 0.10, fz + 0.004);
        carRoot.add(lamp);
      });
    } else if (v.frontStyle === 'wrangler') {
      // Iconic Jeep 7-slot vertical grille + classic round headlights
      const gBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.28, 0.026), paintMat);
      gBack.position.set(0, fY + 0.09, fz - 0.006);
      carRoot.add(gBack);
      for (let i = -3; i <= 3; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.22, 0.032), trimMat);
        slot.position.set(i * 0.13, fY + 0.09, fz - 0.001);
        carRoot.add(slot);
      }
      [-1, 1].forEach(s => {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.032, 20).rotateX(Math.PI / 2), ledFrontMat);
        lamp.position.set(s * (hW - 0.24), fY + 0.10, fz + 0.004);
        carRoot.add(lamp);
      });
    } else if (v.frontStyle === 'bronco') {
      // Bronco full-width dark grille + round headlights with horizontal inner DRL bar
      const gBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.22, 0.026), trimMat);
      gBack.position.set(0, fY + 0.10, fz - 0.006);
      carRoot.add(gBack);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.044, 0.030), chromeMat);
      badge.position.set(0, fY + 0.10, fz - 0.001);
      carRoot.add(badge);
      [-1, 1].forEach(s => {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.030, 20).rotateX(Math.PI / 2), ledFrontMat);
        lamp.position.set(s * (hW - 0.22), fY + 0.10, fz + 0.004);
        carRoot.add(lamp);
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.028), ledFrontMat);
        hBar.position.set(s * (hW - 0.34), fY + 0.10, fz + 0.004);
        carRoot.add(hBar);
      });
    } else if (v.frontStyle === 'explorer') {
      // Oversized bold mesh grille + swept LED headlamps
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.58, 0.28, 0.028), trimMat);
      gMesh.position.set(0, fY + 0.07, fz - 0.005);
      carRoot.add(gMesh);
      [-1, 1].forEach(s => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.024), ledFrontMat);
        hl.position.set(s * (hW - 0.24), fY + 0.14, fz);
        carRoot.add(hl);
      });
    } else if (v.frontStyle === 'volvo') {
      // Volvo grille with diagonal iron-mark bar + signature Thor's Hammer T-shaped DRLs
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.48, 0.25, 0.026), trimMat);
      gMesh.position.set(0, fY + 0.08, fz - 0.006);
      carRoot.add(gMesh);
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.032), chromeMat);
      diag.position.set(0, fY + 0.08, fz - 0.001);
      diag.rotation.z = 0.42;
      carRoot.add(diag);
      [-1, 1].forEach(s => {
        const tBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.024), ledFrontMat);
        tBar.position.set(s * (hW - 0.26), fY + 0.12, fz);
        carRoot.add(tBar);
        const tHead = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.095, 0.024), ledFrontMat);
        tHead.position.set(s * (hW - 0.14), fY + 0.12, fz);
        carRoot.add(tHead);
      });
    } else if (v.frontStyle === 'pilot') {
      // Wide hexagonal rugged mesh grille + slim upper brow LED DRLs
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(W * 0.60, 0.24, 0.026), trimMat);
      gMesh.position.set(0, fY + 0.08, fz - 0.006);
      carRoot.add(gMesh);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.028, 0.026), chromeMat);
      brow.position.set(0, fY + 0.19, fz - 0.002);
      carRoot.add(brow);
      [-1, 1].forEach(s => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.044, 0.024), ledFrontMat);
        hl.position.set(s * (hW - 0.22), fY + 0.15, fz);
        carRoot.add(hl);
      });
    } else if (v.frontStyle === 'tivoli') {
      // Compact slim upper grille + wide rugged lower intake + angled LED headlamps
      const upBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.50, 0.065, 0.024), trimMat);
      upBar.position.set(0, fY + 0.14, fz - 0.004);
      carRoot.add(upBar);
      const lowIntake = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.16, 0.026), trimMat);
      lowIntake.position.set(0, fY - 0.02, fz - 0.006);
      carRoot.add(lowIntake);
      [-1, 1].forEach(s => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.058, 0.024), ledFrontMat);
        hl.position.set(s * (hW - 0.22), fY + 0.14, fz);
        carRoot.add(hl);
      });
    } else if (v.frontStyle === 'grandcherokee') {
      // Luxury slim 7-slot chrome Jeep grille + sleek horizontal LED headlamps
      const gBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.16, 0.026), trimMat);
      gBack.position.set(0, fY + 0.13, fz - 0.006);
      carRoot.add(gBack);
      for (let i = -3; i <= 3; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.125, 0.032), chromeMat);
        slot.position.set(i * 0.135, fY + 0.13, fz - 0.001);
        carRoot.add(slot);
      }
      [-1, 1].forEach(s => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.024), ledFrontMat);
        hl.position.set(s * (hW - 0.22), fY + 0.14, fz);
        carRoot.add(hl);
      });
    } else if (v.frontStyle === 'sienna') {
      // Toyota wide lower trapezoidal grille + swept-back LED headlamps with upper chrome wing
      const lowG = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.24, 0.026), trimMat);
      lowG.position.set(0, fY - 0.02, fz - 0.006);
      carRoot.add(lowG);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 0.028, 0.028), chromeMat);
      wing.position.set(0, fY + 0.16, fz - 0.001);
      carRoot.add(wing);
      [-1, 1].forEach(s => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.046, 0.024), ledFrontMat);
        hl.position.set(s * (hW - 0.22), fY + 0.16, fz);
        carRoot.add(hl);
      });
    }

    const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.105, 0.015), chromeMat);
    plateF.position.set(0, g + 0.25, fz + 0.004);
    carRoot.add(plateF);

    // 6. FULL HOLLOW INTERIOR CABIN + EXACT AXLE-ALIGNED REAR WHEEL HOUSES + FOLDING 2ND & 3RD ROW SEATS
    const cavityW = W - wallT * 2 + 0.01;
    const cavH = (H - floorY) - 0.05;
    const cavBackZ = -hL + 0.02;
    const cabinLen = row1Z - cavBackZ;
    const winSlopeDz = pts.hingeZ - pts.winBotZ;
    const winSlopeDy = pts.hingeY - pts.winBotY;
    const winSlopeLen = Math.hypot(winSlopeDz, winSlopeDy);
    const winSlopeAng = Math.atan2(winSlopeDz, winSlopeDy);

    const cargoGroup = new THREE.Group();
    carRoot.add(cargoGroup);

    // Continuous dark carpeted cabin/cargo floor from rear bumper to 1st row
    const cFloor = new THREE.Mesh(new THREE.BoxGeometry(cavityW, 0.04, cabinLen), carpetMat);
    cFloor.position.set(0, floorY + 0.02, cavBackZ + cabinLen / 2);
    cFloor.receiveShadow = true;
    cargoGroup.add(cFloor);

    // Stainless bumper scuff plate at trunk threshold
    const scuff = new THREE.Mesh(new THREE.BoxGeometry(cavityW * 0.92, 0.03, 0.08), chromeMat);
    scuff.position.set(0, floorY + 0.03, cavBackZ + 0.04);
    cargoGroup.add(scuff);

    // Inner carpeted side trim walls (strictly inset inside the left & right outer quarter walls)
    [-1, 1].forEach(side => {
      const sWall = new THREE.Mesh(new THREE.BoxGeometry(0.032, cavH * 0.72, cabinLen - 0.06), carpetMat);
      sWall.position.set(side * (cavityW / 2 - 0.014), floorY + cavH * 0.36, cavBackZ + cabinLen / 2 + 0.02);
      cargoGroup.add(sWall);
    });

    // Rubber weatherstrip at bottom sill
    const sealBottom = new THREE.Mesh(new THREE.BoxGeometry(cavityW + 0.04, 0.032, 0.032), trimMat);
    sealBottom.position.set(0, floorY + 0.03, cavBackZ - 0.01);
    cargoGroup.add(sealBottom);

    // **EXACT EXTERIOR-ALIGNED INTERIOR REAR WHEEL HOUSES (뒷타이어 하우스)**
    // Centered at EXACT z = rearZ (right over the exterior rear tire!), NEVER near the rear bumper!
    const archW = v.wheelArchIn;
    const archR = v.wheelR + 0.05; // matches exterior wheel arch clearance
    const archTopY = v.wheelR + archR; // real top of tire housing in world Y
    const archRise = Math.max(0.18, Math.min(0.38, archTopY - floorY)); // height protruding above cargo floor
    [-1, 1].forEach(side => {
      // Smooth dome arch directly above the rear axle z = rearZ
      const awGeo = new THREE.CylinderGeometry(archR, archR, archW, 28, 1, false, 0, Math.PI);
      awGeo.rotateZ(Math.PI / 2);
      awGeo.scale(1, archRise / archR, 1.0);
      const wheelHouse = new THREE.Mesh(awGeo, archMat);
      wheelHouse.position.set(side * (cavityW / 2 - archW / 2 - 0.015), floorY + 0.03, rearZ);
      cargoGroup.add(wheelHouse);
    });

    // 1st-row (front) seatbacks at front end of hollow cabin (visible when 2nd & 3rd rows fold flat!)
    const fSeatH = Math.min(0.72, cavH * 0.68);
    [-0.36, 0.36].forEach(sx => {
      const fs = new THREE.Mesh(new THREE.BoxGeometry(0.54, fSeatH, 0.11), seatFrontMat);
      fs.position.set(sx, floorY + fSeatH / 2 + 0.04, row1Z - 0.08);
      fs.rotation.x = -0.14;
      cargoGroup.add(fs);
      const fh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.09), seatFrontMat);
      fh.position.set(sx, floorY + fSeatH + 0.14, row1Z - 0.03);
      cargoGroup.add(fh);
    });

    // **2ND ROW FOLDING SEATS (2열 시트 — positioned just in front of rear wheel arch)**
    const row2Z = rearZ + 0.44;
    const seat2H = Math.min(0.64, cavH * 0.60);
    const seat2W = cavityW - 0.12;
    const row2Pivot = new THREE.Group();
    row2Pivot.position.set(0, floorY + 0.05, row2Z);
    cargoGroup.add(row2Pivot);

    // 60:40 split 2nd-row seatbacks + headrests
    const r2Splits = [
      { w: seat2W * 0.58 - 0.015, x: -seat2W * 0.21 },
      { w: seat2W * 0.42 - 0.015, x: seat2W * 0.29 }
    ];
    r2Splits.forEach(sp => {
      const sb = new THREE.Mesh(new THREE.BoxGeometry(sp.w, seat2H, 0.09), seatMat);
      sb.position.set(sp.x, seat2H / 2, 0);
      sb.rotation.x = -0.10;
      row2Pivot.add(sb);
    });
    [-seat2W * 0.32, 0.0, seat2W * 0.32].forEach((hx, idx) => {
      const hr = new THREE.Mesh(new THREE.BoxGeometry(idx === 1 ? 0.19 : 0.23, 0.16, 0.08), seatMat);
      hr.position.set(hx, seat2H + 0.09, 0.04);
      hr.userData.hr = true; row2Pivot.add(hr);
    });

    // **3RD ROW FOLDING SEATS (3열 시트 — only on 3-row SUVs: Santa Fe, Palisade, Sorento, GV80)**
    if (v.has3rdRow) {
      const row3Z = rearZ - 0.38; // sits cleanly behind the rear wheel arch, leaving real 3rd-row cargo depth!
      const seat3H = Math.min(0.56, cavH * 0.52);
      const seat3W = cavityW - archW * 2 - 0.08;
      row3Pivot = new THREE.Group();
      row3Pivot.position.set(0, floorY + 0.05, row3Z);
      cargoGroup.add(row3Pivot);

      const n3 = v.row3Cols || 2;
      const colW = seat3W / n3;
      for (let i = 0; i < n3; i++) {
        const cx = -((n3 - 1) / 2) * colW + i * colW;
        const sb3 = new THREE.Mesh(new THREE.BoxGeometry(colW - 0.025, seat3H, 0.08), seatMat);
        sb3.position.set(cx, seat3H / 2, 0);
        sb3.rotation.x = -0.10;
        row3Pivot.add(sb3);

        const hr3 = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.22, colW * 0.54), 0.15, 0.075), seatMat);
        hr3.position.set(cx, seat3H + 0.08, 0.03);
        hr3.userData.hr = true; row3Pivot.add(hr3);
      }
    }

    // Parcel shelf for Model Y Juniper (auto-hides when 2nd row is folded)
    if (v.hasShelf) {
      const shelfLen = Math.max(0.45, row2Z - cavBackZ - 0.24);
      const shelfMesh = new THREE.Mesh(
        new THREE.BoxGeometry(cavityW - 0.10, 0.026, shelfLen),
        new THREE.MeshStandardMaterial({ color: 0x454b56, roughness: 0.9 })
      );
      shelfMesh.position.set(0, floorY + cavH * 0.52, (row2Z + cavBackZ) / 2 - 0.04);
      shelfMesh.visible = !foldRow2 && !!opt.shelf;
      cargoGroup.add(shelfMesh);
    }

    // Interior cargo LED point light

    const gatePaint = paintMat.clone(), gateGlass = glassMat.clone();
    // 7. FLUSH SLOPE-MATCHED HINGED TAILGATE
    const tailgatePivot = new THREE.Group();
    tailgatePivot.position.set(0, pts.hingeY, pts.hingeZ);
    carRoot.add(tailgatePivot);

    const doorW = W - 0.10;
    const localWinBotY = pts.winBotY - pts.hingeY;
    const localWinBotZ = pts.winBotZ - pts.hingeZ;
    const localBumpY = pts.bumpY - pts.hingeY;
    const localBumpZ = pts.bumpZ - pts.hingeZ;

    // Upper window frame & glass oriented along exact roof-to-beltline slope
    const uMidY = localWinBotY / 2;
    const uMidZ = localWinBotZ / 2 - BV - 0.008;
    const uGroup = new THREE.Group();
    uGroup.position.set(0, uMidY, uMidZ);
    uGroup.rotation.x = winSlopeAng;
    tailgatePivot.add(uGroup);

    const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW, winSlopeLen + 0.02, 0.036), gatePaint);
    uGroup.add(hatchFrame);

    const rearGlass = new THREE.Mesh(
      new THREE.BoxGeometry(doorW - 0.16, winSlopeLen * 0.80, 0.044),
      gateGlass
    );
    rearGlass.position.set(0, 0.01, -0.006);
    uGroup.add(rearGlass);

    const rWiper = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.018, 0.016), trimMat);
    rWiper.position.set(0.08, -winSlopeLen * 0.28, -0.032);
    rWiper.rotation.z = 0.07;
    uGroup.add(rWiper);

    // Lower body-color tailgate panel
    const lDz = localWinBotZ - localBumpZ;
    const lDy = localWinBotY - localBumpY;
    const lLen = Math.hypot(lDz, lDy);
    const lAng = Math.atan2(lDz, lDy);
    const lMidY = (localWinBotY + localBumpY) / 2;
    const lMidZ = (localWinBotZ + localBumpZ) / 2 - BV - 0.008;

    const lGroup = new THREE.Group();
    lGroup.position.set(0, lMidY, lMidZ);
    lGroup.rotation.x = lAng;
    tailgatePivot.add(lGroup);

    const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(doorW, lLen + 0.02, 0.038), gatePaint);
    lGroup.add(lowerPanel);
    const lowerInnerTrim = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.08, lLen - 0.06, 0.018), trimMat);
    lowerInnerTrim.position.set(0, 0, 0.022);
    lGroup.add(lowerInnerTrim);

    // Rear signature taillights
    const rLampY = v.rearStyle === 'santafe' ? -lLen * 0.06 : lLen * 0.34;
    const rLampZ = -0.026;
    if (v.rearStyle === 'santafe') {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.94, 0.056, 0.022), ledRearMat);
      bar.position.set(0, rLampY, rLampZ);
      lGroup.add(bar);
      [-1, 1].forEach(sd => {
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.13, 0.024), ledRearMat);
        h1.position.set(sd * (doorW * 0.36), rLampY, rLampZ);
        lGroup.add(h1);
      });
    } else if (v.rearStyle === 'palisade' || v.rearStyle === 'sorento') {
      [-1, 1].forEach(sd => {
        const vR = new THREE.Mesh(new THREE.BoxGeometry(0.085, lLen * 0.56, 0.022), ledRearMat);
        vR.position.set(sd * (doorW * 0.42), lLen * 0.08, rLampZ);
        lGroup.add(vR);
      });
    } else if (v.rearStyle === 'genesis') {
      [-1, 1].forEach(sd => {
        [0.035, -0.04].forEach(dy => {
          const qR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.022), ledRearMat);
          qR.position.set(sd * (doorW * 0.30), rLampY + dy, rLampZ);
          lGroup.add(qR);
        });
      });
    } else if (v.rearStyle === 'ioniq9') {
      // Full-height vertical Parametric Pixel LED columns on tailgate edges
      [-1, 1].forEach(sd => {
        for (let k = 0; k < 6; k++) {
          const px = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.068, 0.024), ledRearMat);
          px.position.set(sd * (doorW * 0.43), -lLen * 0.16 + k * (lLen * 0.115), rLampZ);
          lGroup.add(px);
        }
      });
    } else if (v.rearStyle === 'torres') {
      // Iconic hexagonal spare-tire cover garnish + vertical LED tail lamps
      const hexGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.065, 6);
      hexGeo.rotateX(Math.PI / 2);
      const hexCover = new THREE.Mesh(hexGeo, gatePaint);
      hexCover.position.set(0.06, -lLen * 0.02, rLampZ - 0.022);
      lGroup.add(hexCover);
      const hexRim = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.03, 6).rotateX(Math.PI / 2), trimMat);
      hexRim.position.set(0.06, -lLen * 0.02, rLampZ - 0.008);
      lGroup.add(hexRim);
      [-1, 1].forEach(sd => {
        const vT = new THREE.Mesh(new THREE.BoxGeometry(0.075, lLen * 0.44, 0.024), ledRearMat);
        vT.position.set(sd * (doorW * 0.43), lLen * 0.10, rLampZ);
        lGroup.add(vT);
      });
    } else if (v.rearStyle === 'qm6') {
      // Wide signature horizontal 3D LED tail lamps reaching toward center emblem
      [-1, 1].forEach(sd => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.39, 0.056, 0.024), ledRearMat);
        wing.position.set(sd * (doorW * 0.24), rLampY, rLampZ);
        lGroup.add(wing);
      });
    } else if (v.rearStyle === 'sportage') {
      // Connected Starmap horizontal LED bar with C-notch outer accents
      const bar = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.92, 0.036, 0.022), ledRearMat);
      bar.position.set(0, rLampY, rLampZ);
      lGroup.add(bar);
      [-1, 1].forEach(sd => {
        const notch = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.12, 0.024), ledRearMat);
        notch.position.set(sd * (doorW * 0.43), rLampY - 0.03, rLampZ);
        lGroup.add(notch);
      });
    } else if (v.rearStyle === 'defender' || v.rearStyle === 'wrangler' || v.rearStyle === 'bronco') {
      // Iconic tailgate-mounted full-size spare tire + brand-specific off-road taillights
      const spR = v.wheelR * 0.88;
      const spTire = new THREE.Mesh(
        new THREE.CylinderGeometry(spR, spR, 0.20, 28).rotateX(Math.PI / 2),
        tireMat
      );
      spTire.position.set(0, 0.02, rLampZ - 0.10);
      lGroup.add(spTire);
      const spRim = new THREE.Mesh(
        new THREE.CylinderGeometry(spR * 0.56, spR * 0.56, 0.215, 22).rotateX(Math.PI / 2),
        v.rearStyle === 'defender' ? gatePaint : rimMat
      );
      spRim.position.set(0, 0.02, rLampZ - 0.10);
      lGroup.add(spRim);

      if (v.rearStyle === 'defender') {
        [-1, 1].forEach(sd => {
          [0.10, -0.04].forEach(dy => {
            const cube = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.026), ledRearMat);
            cube.position.set(sd * (doorW * 0.43), dy, rLampZ);
            lGroup.add(cube);
          });
        });
      } else {
        [-1, 1].forEach(sd => {
          const boxL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.032), ledRearMat);
          boxL.position.set(sd * (doorW * 0.44), 0.04, rLampZ);
          lGroup.add(boxL);
        });
      }
    } else if (v.rearStyle === 'volvo') {
      // Signature tall vertical Volvo L-shaped taillights
      [-1, 1].forEach(sd => {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.075, lLen * 0.72, 0.024), ledRearMat);
        vBar.position.set(sd * (doorW * 0.43), lLen * 0.10, rLampZ);
        lGroup.add(vBar);
        const hFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.024), ledRearMat);
        hFoot.position.set(sd * (doorW * 0.35), -lLen * 0.22, rLampZ);
        lGroup.add(hFoot);
      });
    } else if (v.rearStyle === 'explorer' || v.rearStyle === 'pilot') {
      // Wide horizontal L-bracket LED taillights + dark center tailgate trim
      const midTrim = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.44, 0.068, 0.020), trimMat);
      midTrim.position.set(0, rLampY, rLampZ + 0.002);
      lGroup.add(midTrim);
      [-1, 1].forEach(sd => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.32, 0.068, 0.024), ledRearMat);
        wing.position.set(sd * (doorW * 0.31), rLampY, rLampZ);
        lGroup.add(wing);
      });
    } else if (v.rearStyle === 'carnival') {
      // KA4 PE Starmap full-width horizontal LED bar + vertical outer drop bars
      const bar = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.94, 0.038, 0.022), ledRearMat);
      bar.position.set(0, rLampY, rLampZ);
      lGroup.add(bar);
      [-1, 1].forEach(sd => {
        const drop = new THREE.Mesh(new THREE.BoxGeometry(0.052, lLen * 0.38, 0.024), ledRearMat);
        drop.position.set(sd * (doorW * 0.44), rLampY - lLen * 0.16, rLampZ);
        lGroup.add(drop);
      });
    } else if (v.rearStyle === 'tivoli') {
      // Compact boxy twin-block LED taillights
      [-1, 1].forEach(sd => {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.026), ledRearMat);
        blk.position.set(sd * (doorW * 0.36), rLampY, rLampZ);
        lGroup.add(blk);
      });
    } else if (v.rearStyle === 'grandcherokee') {
      // Sleek full-width dark trim with crisp horizontal LED tail lamps
      const trimB = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.92, 0.075, 0.020), trimMat);
      trimB.position.set(0, rLampY, rLampZ + 0.002);
      lGroup.add(trimB);
      [-1, 1].forEach(sd => {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.30, 0.044, 0.024), ledRearMat);
        lamp.position.set(sd * (doorW * 0.30), rLampY, rLampZ - 0.002);
        lGroup.add(lamp);
      });
    } else if (v.rearStyle === 'sienna') {
      // Sculpted boomerang horizontal LED taillights with outer vertical flick
      [-1, 1].forEach(sd => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.36, 0.058, 0.024), ledRearMat);
        wing.position.set(sd * (doorW * 0.28), rLampY, rLampZ);
        lGroup.add(wing);
        const flick = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.024), trimMat);
        flick.position.set(sd * (doorW * 0.45), rLampY - 0.07, rLampZ);
        lGroup.add(flick);
      });
    } else {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.92, 0.042, 0.022), ledRearMat);
      bar.position.set(0, rLampY, rLampZ);
      lGroup.add(bar);
    }

    const plateR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.014), chromeMat);
    plateR.position.set(0, -lLen * 0.18, rLampZ - 0.004);
    lGroup.add(plateR);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.06, 0.048, 0.15), gatePaint);
    spoiler.position.set(0, 0.01, -0.02);
    tailgatePivot.add(spoiler);

    
    // 접힌 시트는 바닥과 평평하게
    const FOLD = 1.46;
    const fold = pv => { pv.rotation.x = FOLD; pv.position.y -= 0.07; pv.children.forEach(c => { if (c.userData.hr) c.visible = false; }); };
    if (opt.fold2) fold(row2Pivot);
    if (opt.fold3 && row3Pivot) fold(row3Pivot);
    return { group: carRoot, tailgate: tailgatePivot, openAngle: pts.openAngle, wheels, roofParts, paintMat, gatePaint, gateGlass, row2Pivot, row3Pivot, cargoGroup };
}

/* ---------- 게임용 적재 공간 (모델과 같은 계산) ---------- */
// 차의 트렁크 안쪽 치수와 시트 위치를 모델 코드와 똑같이 계산해요 (미터)
export function cargoOf(v) {
  const L = v.L / 1000, W = v.W / 1000, H = v.H / 1000, WB = v.WB / 1000, hL = L / 2, g = v.ground;
  const pts = buildBodyPoints(v);
  const frontZ = hL - v.frontOH, rearZ = frontZ - WB;
  const floorY = pts.bumpY, wallT = 0.14;
  const row1Z = Math.min(pts.body[5][0] - 0.15, rearZ + 1.30);
  const cavityW = W - wallT * 2 + 0.01, cavBackZ = -hL + 0.02;
  const archW = v.wheelArchIn, archR = v.wheelR + 0.05;
  const archRise = Math.max(0.18, Math.min(0.38, v.wheelR + archR - floorY));
  const row2Z = rearZ + 0.44, row3Z = rearZ - 0.38;
  // 뒤쪽 유리 경사를 생각한 쓸 수 있는 높이 (트렁크 입구에서 25cm 안쪽 기준)
  const z = cavBackZ + 0.25;
  let top = H - 0.07;
  if (z < pts.hingeZ) top = z <= pts.winBotZ ? pts.winBotY : pts.winBotY + (pts.hingeY - pts.winBotY) * (z - pts.winBotZ) / (pts.hingeZ - pts.winBotZ) - 0.05;
  const floor = floorY + 0.04;
  return { pts, floorY, floor, cavityW, cavBackZ, rearZ, row1Z, row2Z, row3Z, archW, archR, archRise, useH: Math.min(H - 0.07, top) - floor, W, H, L };
}

// 시트 폴딩 상태별 적재 공간: dims [가로, 깊이, 높이] cm, wells 는 칸(10cm) 단위 바퀴 하우스
export function foldsOf(v) {
  const c = cargoOf(v);
  const Wc = Math.floor((c.cavityW - 0.064) * 10), Hc = Math.max(4, Math.floor(c.useH * 10));
  const mk = (label, endZ, fold2, fold3) => {
    const Dc = Math.max(4, Math.floor((endZ - c.cavBackZ) * 10));
    const d0 = (c.rearZ - c.archR * .85 - c.cavBackZ) * 10, d1 = (c.rearZ + c.archR * .85 - c.cavBackZ) * 10;
    const z0 = Math.max(0, Math.floor(Dc - d1)), z1 = Math.min(Dc, Math.ceil(Dc - d0));
    const sx = Math.max(1, Math.round((c.archW + 0.015) * 10)), sy = Math.max(1, Math.round(c.archRise * 10 * .8));
    const wells = z1 - z0 >= 1 ? [{ x: 0, y: 0, z: z0, sx, sy, sz: z1 - z0 }, { x: Wc - sx, y: 0, z: z0, sx, sy, sz: z1 - z0 }] : [];
    return { label, dims: [Wc * 10, Dc * 10, Hc * 10], wells, fold2, fold3 };
  };
  const front = c.row1Z - 0.22;
  return v.has3rdRow
    ? [mk('3열 사용', c.row3Z - 0.12, false, false), mk('3열 폴딩', c.row2Z - 0.12, false, true), mk('2·3열 폴딩', front, true, true)]
    : [mk('2열 사용', c.row2Z - 0.12, false, false), mk('2열 폴딩', front, true, false)];
}
