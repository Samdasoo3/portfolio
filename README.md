# 삼다수 Portfolio

HTML, CSS, JavaScript의 기초를 학습하기 위한 반응형 포트폴리오 웹사이트입니다. 작가이자 웹 개발을 배우는 삼다수를 소개하고, GitHub의 공개 저장소를 API로 불러옵니다.

- GitHub 계정: [Samdasoo3](https://github.com/Samdasoo3)
- [GitHub 저장소](https://github.com/Samdasoo3/portfolio)
- [GitHub Pages](https://samdasoo3.github.io/portfolio/)
- 프레임워크 및 외부 라이브러리: 없음

## 실행 방법

1. ZIP을 압축 해제하고 VS Code에서 `portfolio` 폴더를 엽니다.
2. 확장 프로그램 탭(`Ctrl+Shift+X`)에서 **Live Server** (Ritwick Dey)를 설치합니다. `.vscode/extensions.json`에 추천 확장으로 등록되어 있습니다.
3. `index.html` 파일을 우클릭하고 **Open with Live Server**를 누릅니다.
4. `http://127.0.0.1:5500/` 주소로 접속합니다.

> Live Server가 아직 없다면 설치가 필요합니다. 임시 확인은 `index.html`을 브라우저로 직접 열어도 됩니다.

## 파일 구조

```text
portfolio/
├── index.html          # 페이지 구조
├── css/
│   └── style.css       # 레이아웃, 테마, 미디어 쿼리, 애니메이션
├── js/
│   └── script.js       # DOM 이벤트, 상태, API, 폼 검증
├── images/
│   └── profile.png     # 이니셜로 만든 임시 프로필 이미지
├── tests/
│   └── check.mjs       # Node.js 내장 모듈을 이용한 모의 DOM 테스트
├── .vscode/            # Live Server 추천 및 설정
└── README.md
```

## 사용 기술

- HTML5: `header`, `nav`, `main`, `section`, `article`, `footer`와 폼 label
- CSS3: CSS 변수, Flexbox(네비게이션), Grid(프로젝트 카드), 반응형 미디어 쿼리, transition, box-shadow
- JavaScript ES6+: `const`, `let`, 화살표 함수, 구조분해 할당, 템플릿 리터럴, `map`, `filter`, `forEach`, `fetch`, `async/await`, `try/catch`
- Web APIs: DOM, Local Storage, Intersection Observer, GitHub REST API

## 인터랙션 설정값

| 항목 | 기준 |
|---|---|
| 네비게이션 스크롤 변화 | 60px 이상 |
| 맨 위로 이동 버튼 표시 | 300px 이상 |
| Intersection Observer threshold | 0.2 (20%) |
| 모바일 퍼스트 브레이크포인트 | 768px, 1024px |
| GitHub API | `/users/Samdasoo3/repos?sort=updated&per_page=100` |
| 테마 우선순위 | localStorage에 저장된 사용자 선택 → 시스템 설정 |

## 핵심 개념: 이벤트 → 상태 → 렌더링

| 이벤트 | 변경하는 상태 | 화면 갱신 |
|---|---|---|
| 테마 버튼 클릭 | `theme` | `renderTheme()`에서 `data-theme`와 버튼 표시 변경 |
| API 호출 | `projectState.status`, `repos` | `renderProjects()`에서 로딩/성공/에러/빈 화면 전환 |
| 언어 필터 클릭 | `projectState.filter` | `filter()`로 배열을 좁힌 뒤 카드 갱신 |
| 입력/제출 | `formState.errors`, `submitted` | `renderField()`에서 오류 메시지와 `aria-invalid` 변경 |

### 왜 시맨틱 태그를 사용했는가?

태그가 내용의 역할을 나타내므로 유지보수에 편리하고, 스크린 리더가 페이지의 탐색 구조를 파악하기 쉽습니다. `section`은 페이지의 주제별 영역, `article`은 각각 독립적으로 의미를 갖는 저장소 카드에 사용했습니다. `label`의 `for` 속성과 입력 요소의 `id`를 연결했습니다.

### Flexbox와 Grid의 차이

- Flexbox: 주로 가로 또는 세로 한 방향으로 요소를 정렬합니다. 로고와 메뉴, 버튼 그룹에 사용했습니다.
- Grid: 가로와 세로의 행·열을 함께 제어하기 좋습니다. 프로젝트 카드 배치를 `repeat(auto-fit, minmax(min(100%, 260px), 1fr))`로 만들었습니다. 모바일에서는 한 열, 넓은 화면에서는 가능한 만큼 열이 생깁니다.

### GitHub API 처리 흐름

1. `projectState.status = 'loading'` 후 `renderProjects()`를 호출합니다.
2. `await fetch()`로 공개 저장소 데이터를 요청합니다.
3. `response.ok`와 HTTP 상태 코드를 검사합니다. 서버가 403/429를 반환해도 `fetch` 자체는 예외를 던지지 않으므로 직접 처리합니다.
4. `await response.json()`으로 객체 배열을 읽습니다.
5. 배열 길이가 0인지 판단하고, 데이터가 있으면 `map()`으로 카드를 생성합니다.
6. 실패하면 `catch`에서 에러 상태를 설정하고 재시도 버튼을 제공합니다.

### 폼 처리 원리

제출 시 기본 페이지 이동을 막고 이름, 이메일, 메시지를 검사합니다. 유효한 경우에만 FormData를 만들어 Formspree로 POST 요청을 보냅니다. 전송 중에는 입력과 중복 제출을 잠시 막습니다. 서버가 성공 응답을 보낸 뒤에만 폼을 비웁니다. 실패하거나 15초 안에 응답이 오지 않으면 입력 내용을 유지합니다. 접수 성공은 수신함 도착을 보장하지 않습니다.

## 선택 과제

- Hero의 ‘구현합니다.’를 글자별로 나누고 0.1초 간격으로 표시합니다. 동작 줄이기를 켜면 문장 전체를 즉시 표시합니다.
- Projects의 언어 버튼으로 저장소를 필터링합니다. 전체를 선택하면 모든 카드가 다시 보입니다.
- 테마 저장값이 없으면 운영체제의 색상 설정을 따릅니다.
- 문의 폼은 Formspree를 사용합니다. 복제해서 사용할 때는 `index.html`의 `data-endpoint` 값을 본인이 만든 양식 주소로 교체하세요. 주소가 비어 있으면 제출을 차단합니다. 수신 이메일과 비밀 키는 코드에 넣지 않습니다.

## 테스트 케이스

Node.js가 설치된 경우 다음 명령으로 모의 DOM 및 응답 기반 로직 테스트를 실행할 수 있습니다. 브라우저의 실제 화면 검사는 별도로 수행합니다.

```powershell
node tests/check.mjs
```

| 테스트 | 확인 방법 / 기대 결과 |
|---|---|
| 데스크톱 | Chrome에서 1024px 이상: 가로 네비게이션, 다열 카드 |
| 태블릿 | 768px 이상: 네비게이션 표시, 레이아웃 조정 |
| 모바일 | 390px: 햄버거 표시, 프로젝트 카드 1열, 가로 넘침 없음 |
| 햄버거 | 모바일에서 클릭 두 번: 열림 → 닫힘 |
| 앵커 | Projects 메뉴 클릭: Projects 위치로 스크롤, 모바일 메뉴 닫힘 |
| 테마 유지 | 테마 버튼 클릭 → 새로고침: 선택한 테마 유지 |
| 스크롤 | 60px 이상 헤더 변경, 300px 이상 위로 이동 버튼 표시 |
| API 로딩 및 성공 | 느린 네트워크 설정: 로딩 표시 후 공개 저장소 카드 렌더링 |
| API 에러 | 개발자 도구 오프라인 설정 후 새로고침: 오류 및 재시도 버튼 표시 |
| API 복구 | 온라인 복구 후 다시 시도: 성공 카드 또는 빈 상태로 갱신 |
| API 빈 응답 | 모의 테스트 `[]`: 빈 상태 메시지 표시 |
| API 403 | 모의 테스트 HTTP 403: 요청 한도 또는 접근 제한 메시지 표시 |
| 언어 필터 | Python 선택: Python 저장소 카드만 표시 |
| 필수값 검증 | 양식을 비운 채 제출: 3개 필드 근처에 에러 표시 |
| 이메일 검증 | `wrong-email` 입력: 이메일 형식 에러 표시 |
| 폼 성공 | 유효한 이름, 이메일, 메시지 입력 후 제출: 서버 접수 성공 후 메시지 표시 및 초기화 |
| 폼 실패 | 오프라인 상태에서 제출하면 입력 유지, 재시도 가능 |
| 타이핑 | 첫 화면에서 한 글자씩 나타나며 동작 줄이기 설정 시 즉시 표시 |

## GitHub API 주의사항

- 인증 없는 요청 제한은 시간당 60회입니다. 짧은 시간 내 반복적인 새로고침을 피하세요.
- 공개 저장소만 표시됩니다. 비공개 저장소를 보여주기 위해 액세스 토큰을 HTML/JS에 저장하면 안 됩니다.
- 최근 업데이트 순으로 최대 100개를 표시합니다.
- GitHub API가 반환한 문자를 HTML에 직접 삽입하기 전 이스케이프 처리합니다.

## 화면 미리보기

### 데스크톱
![데스크톱 첫 화면](screenshots/desktop.png)

### 모바일
<img src="screenshots/mobile.png" alt="모바일 화면과 햄버거 메뉴 버튼" width="390">

### 다크 모드
![다크 모드 첫 화면](screenshots/dark.png)
