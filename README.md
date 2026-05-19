# Weekly Planner / 주간일정표

모바일에서 앱처럼 사용할 수 있는 주간일정표 웹앱입니다.

## 주요 기능

- 월요일부터 일요일까지 관리하는 간단 주간 보기
- 06:00부터 24:00까지 관리하는 시간표 보기
- Supabase 로그인 및 여러 기기 동기화
- 오늘 일정 보기
- 일정 추가, 수정, 삭제, 완료 체크
- 공부, 업무, 운동, 수업, 약속, 휴식 등 색상 분류
- 매주 반복 일정
- 이번 주 목표와 NOTE 저장
- 자동 배치 기능
- PDF 저장 및 인쇄
- 휴대폰 홈 화면 추가를 위한 PWA 설정

## 바로 실행

파일을 내려받은 뒤 `index.html`을 열면 사용할 수 있습니다.

브라우저 주소로 실행하려면 아래 명령을 사용하세요.

```bash
node server.js
```

그다음 브라우저에서 아래 주소를 엽니다.

```text
http://127.0.0.1:4173
```

휴대폰에서 같은 Wi-Fi로 테스트하려면 Windows에서 `start-mobile-app.bat`을 실행한 뒤 표시되는 주소로 접속하세요.

## GitHub Pages 배포 방법

1. GitHub에서 새 repository를 만듭니다.
2. 이 폴더 안의 파일들을 repository의 가장 바깥 위치에 업로드합니다.
3. repository의 `Settings`로 이동합니다.
4. `Pages` 메뉴에서 `Deploy from a branch`를 선택합니다.
5. Branch는 `main`, 폴더는 `/root`를 선택하고 저장합니다.
6. 잠시 후 표시되는 GitHub Pages 주소로 접속합니다.

배포 주소 예시:

```text
https://사용자이름.github.io/저장소이름/
```

### 화면이 글자와 기본 버튼만 보일 때

이 경우는 거의 항상 `styles.css`가 불러와지지 않은 상태입니다.

GitHub repository의 첫 화면에 아래 파일들이 같은 위치에 보여야 합니다.

```text
index.html
styles.css
app.js
supabase-config.js
manifest.webmanifest
sw.js
icon.svg
```

다음처럼 폴더 안에 한 번 더 들어가 있으면 안 됩니다.

```text
weekly-planner-github/index.html
weekly-planner-github/styles.css
```

이렇게 올라갔다면 `weekly-planner-github` 폴더 안의 파일들을 모두 선택해서 repository의 가장 바깥 위치로 옮긴 뒤 다시 배포하세요.

## Supabase 동기화 설정

현재 Supabase 프로젝트 URL은 `supabase-config.js`에 들어가 있습니다.

```js
url: "https://pespqxjpwplltiginbjq.supabase.co"
```

Supabase에서 아래 순서로 설정하세요.

1. Supabase 프로젝트로 이동합니다.
2. `SQL Editor`에서 `supabase-schema.sql` 내용을 실행합니다.
3. `Project Settings > API`에서 `anon public` key를 복사합니다.
4. `supabase-config.js`의 `YOUR_SUPABASE_ANON_KEY`를 복사한 key로 바꿉니다.
5. GitHub에 다시 업로드합니다.

앱에서 `로그인`을 누른 뒤 이메일/비밀번호로 가입하면 여러 기기에서 같은 계정으로 일정이 동기화됩니다.

### Authentication 설정

GitHub Pages에서 사용할 경우 Supabase의 `Authentication > URL Configuration`에 배포 주소를 추가하세요.

예시:

```text
https://사용자이름.github.io/저장소이름/
```

## 휴대폰 앱처럼 사용하기

GitHub Pages 주소를 휴대폰 브라우저에서 연 뒤 브라우저 메뉴의 `홈 화면에 추가`를 누르면 앱처럼 사용할 수 있습니다.

## 저장 방식

Supabase 설정 전에는 일정 데이터가 사용자의 브라우저 안에 저장됩니다. Supabase 설정 후 로그인하면 클라우드에 저장되어 여러 기기에서 동기화됩니다.
