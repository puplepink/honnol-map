# 혼놀지도

혼자 노는 사람을 위한 지도. 서울 25개 구를 다 볼 수 있어요.

## 다른 사람도 들어올 수 있게 만들기

### 1. 사이트 켜기 (약 5분)
1. 이 저장소 위쪽 **Settings** → 왼쪽 **Pages** → **Source** 를 **GitHub Actions** 로 바꿔요.
   (저장소가 **Public** 이어야 무료예요. Settings 맨 아래 Danger Zone에서 바꿀 수 있어요.)
2. 위쪽 **Actions** → **혼놀지도 올리기** → **Run workflow** 를 눌러요.
3. 초록 체크가 뜨면 끝. 주소는 `https://내아이디.github.io/저장소이름/` 이에요. 이 주소를 친구에게 보내면 돼요.

### 2. 진짜 카카오맵 붙이기
1. https://developers.kakao.com 에 카카오 계정으로 로그인하고 앱을 하나 만들어요. 무료 사용량은 **처음 카카오맵을 켠 앱 하나에만** 주어지니 연습용 앱에서 켜지 마세요.
2. **[앱] → [제품 설정] → [카카오맵]** 에서 **사용 설정**을 켜요.
3. **JavaScript 키** 설정에서 **JavaScript SDK 도메인**에 `https://내아이디.github.io` 를 등록해요. (뒤에 저장소 이름은 빼요)
4. JavaScript 키를 복사해서 `js/config.js` 의 따옴표 안에 붙여넣고 저장(Commit)해요.
   REST API 키와 어드민 키는 절대 넣지 마세요.

### 3. 서울시 행사 매일 자동으로 받기
1. https://data.seoul.go.kr 에 가입하고 **인증키 신청**에서 일반 인증키를 받아요.
2. 저장소 **Settings → Secrets and variables → Actions → New repository secret** 에서
   이름은 `SEOUL_API_KEY`, 값은 받은 키를 넣어요. 매일 아침 자동으로 새로 받아와요.

### 4. 입소문 지수 켜기 (선택)
네이버 클라우드의 **NAVER API HUB** 에서 검색 API를 신청하고 `NAVER_KEY_ID`, `NAVER_KEY` 두 개를 3번처럼 등록해요.
최근 30일 블로그 후기를 세고, 협찬·체험단 표시가 있는 글은 빼요. 절반 넘게 광고면 점수를 안 매겨요.

## 내용 고치기
| 하고 싶은 것 | 파일 |
|---|---|
| 팝업, 행사 추가 | `data/events.json` |
| 식당 추가 | `js/data.js` 의 `EATS` |
| 재개발, 공사 구역 추가 | `js/data.js` 의 `ZONES` |
| 새 동네 추가 | `js/data.js` 의 `AREAS` |
| 장소 추가 | `js/data.js` 의 `PLACES` |
| 코스 모음 주제 추가 | `js/data.js` 의 `THEMES` |
| 색, 모양 | `css/style.css` 맨 위 |

저장소가 60일 동안 조용하면 GitHub가 매일 자동 업데이트를 멈춰요. Actions 화면에서 다시 켤 수 있어요.

지도 경계: 통계청 2013 자료, [southkorea/seoul-maps](https://github.com/southkorea/seoul-maps) (Apache-2.0). 날씨: [Open-Meteo](https://open-meteo.com) (CC BY 4.0, 비상업용 무료).
