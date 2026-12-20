# 캠핑 3D 테트리스 — Firebase 설정 (약 5분)

나는여기(hellohereiam.com)에서 쓰는 Firebase 프로젝트 **web-e6daf** 를 같이 써요.
구글 로그인과 요금제는 이미 되어 있어서, 아래 3가지만 하면 돼요.

## 1. 데이터베이스 만들기
1. https://console.firebase.google.com → **web-e6daf** 프로젝트 열기
2. 왼쪽 **빌드 → Firestore Database** → 위쪽 데이터베이스 목록(지금은 `movie360`)에서 **데이터베이스 추가(만들기)**
3. 데이터베이스 ID: **camping** (꼭 이 이름), 위치: **asia-northeast3 (서울)**, **프로덕션 모드**로 만들기
4. 만든 `camping` 데이터베이스의 **규칙** 탭 → 내용을 모두 지우고 `firebase/firestore.rules` 내용을 붙여 넣고 **게시**

## 2. 사진 저장 규칙 추가
1. 왼쪽 **빌드 → Storage → 규칙** 탭
2. 지금 있는 규칙은 그대로 두고, 맨 아래 닫는 괄호 `}` `}` 두 줄 **바로 위**에 `firebase/storage.rules.add` 내용을 붙여 넣기
3. **게시**

## 3. 로그인 허용 주소 확인
1. 왼쪽 **빌드 → Authentication → 설정 → 승인된 도메인**
2. `campfit.co.kr`, `www.campfit.co.kr`, `kjm78448.github.io` 가 없으면 **도메인 추가**로 넣기
   (나중에 내 도메인을 쓰게 되면 그 주소도 여기에 추가)

끝! 사이트 주소: https://campfit.co.kr/ (예전 주소 https://kjm78448.github.io/camping-3d-tetris/ 는 자동으로 넘어가요)
