# 사진으로 담기: 구글 AI(Gemini) 켜기 (웹사이트 campfit.co.kr 용)

PC에서 하시는 것을 권해요. 약 5분 걸려요.

## 1. AI Logic 켜기 (필수)
1. https://console.firebase.google.com/project/web-e6daf/ailogic 를 열어요.
2. **시작하기(Get started)** 를 누르고, 제공자를 고르는 화면에서 **Gemini Developer API** 를 골라요(무료로 시작).
3. 안내대로 **계속 / API 사용 설정** 을 눌러 끝까지 진행해요. 웹 앱을 고르라고 하면 이미 있는 앱을 골라요.
4. 마지막에 **App Check** 이야기가 나오면 일단 넘어가요. (아래 3번)

## 2. 웹 검색(크기 찾기)용 결제 등록 (선택, 권장)
- 사진으로 장비 이름 알아보기는 무료 등급으로 돼요.
- 인터넷에서 수납 크기를 찾는 "구글 검색 연결"은 유료(Blaze) 요금제가 필요할 수 있어요. 결제 등록 전에는 사진으로 추정한 크기만 채워져요.
- 등록: https://console.firebase.google.com/project/web-e6daf/usage/details → **요금제 수정 → Blaze**
- 예산 알림: https://console.cloud.google.com/billing/budgets 에서 예: 월 1만 원 알림을 만들어 두세요.

## 3. App Check (남이 키를 가져다 쓰는 것 막기)
1. AI Logic 화면이나 https://console.firebase.google.com/project/web-e6daf/appcheck 에서 **AI Logic** 이 "적용(Enforced)"으로 되어 있으면, 처음에는 **적용 해제(Unenforce)** 로 두세요. 적용 상태면 사이트에서 "구글 AI 설정이 아직 끝나지 않았어요"가 떠요.
2. 결제(Blaze)를 켰다면 App Check 도 켜는 게 안전해요. reCAPTCHA 사이트 키를 만들어 알려 주시면 코드(js/account.js의 appCheckKey)에 넣고 다시 "적용"으로 바꾸면 돼요.

## 4. 확인
campfit.co.kr → My캠핑 → 나의 창고 → 📷 사진으로 담기 에서 사진을 넣고 "무슨 장비인지 알아보기"를 눌러요.
