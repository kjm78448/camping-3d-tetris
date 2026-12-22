# 관리자 모드 켜기 (한 번만, 약 3분)

관리자 모드는 사이트(https://campfit.co.kr/)에서만 열려요. 관리자 이메일을 공개 코드에 적지 않도록,
Firebase에 "관리자 명단(admins)"을 만들고 관리자 계정만 넣는 방식이에요.

## 1. 새 규칙 붙여 넣기
1. https://console.firebase.google.com/project/web-e6daf/firestore/databases/camping/rules 열기
2. 편집 칸의 내용을 모두 지우고 `firebase/firestore.rules` 파일 내용을 그대로 붙여 넣기
3. **게시** 누르기

## 2. 내 UID 찾기
1. https://console.firebase.google.com/project/web-e6daf/authentication/users 열기
2. 사이트에 로그인했던 내 구글 계정 줄에서 **사용자 UID**(영문·숫자 28자 정도)를 복사

## 3. 관리자 명단에 나를 넣기
1. https://console.firebase.google.com/project/web-e6daf/firestore/databases/camping/data 열기
2. **컬렉션 시작** → 컬렉션 ID에 `admins` 입력 → 다음
3. 문서 ID에 2번에서 복사한 UID 붙여 넣기
4. 필드: 이름 `role`, 유형 string, 값 `admin` → **저장**

## 4. 확인
campfit.co.kr 을 새로고침하면 "관리자 계정으로 들어왔어요" 알림이 떠요.
**내 정보 → 🛠 관리자 모드**에서 회원정보, 등록차량, 캠핑장비를 관리할 수 있어요.

다른 사람을 관리자로 더하려면 3번처럼 그 사람의 UID로 문서를 하나 더 만들고,
빼려면 그 문서를 지우면 돼요.

## 차량·캠핑장비 목록 바꾸기
1. 관리자 모드 → 등록차량 또는 캠핑장비 → **📥 양식 내려받기** (지금 목록이 채워진 엑셀)
2. 첫 시트를 고치거나 줄을 더하고 지우기 (칸 설명은 "작성 안내" 시트)
3. **📤 고친 파일 올리기** → 미리보기에서 추가·변경·삭제와 오류 확인 → **적용하기**
4. 모든 회원에게 다음 접속부터 반영돼요. 문제가 있으면 "기본 목록으로 되돌리기".
