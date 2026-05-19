# GitHub 업로드 체크리스트

GitHub Pages에서 화면이 기본 글자와 기본 버튼만 보이면 `styles.css`가 불러와지지 않은 것입니다.

## 올바른 파일 위치

repository 첫 화면에 아래 파일들이 바로 보여야 합니다.

```text
index.html
styles.css
app.js
supabase-config.js
manifest.webmanifest
sw.js
icon.svg
README.md
```

## 잘못된 위치

아래처럼 폴더 안에 한 번 더 들어가 있으면 GitHub Pages 주소에서 CSS가 안 잡힐 수 있습니다.

```text
weekly-planner-github/index.html
weekly-planner-github/styles.css
```

## 해결 방법

1. GitHub repository에서 `Add file > Upload files`를 누릅니다.
2. `weekly-planner-github` 폴더 자체를 올리지 말고, 폴더 안에 있는 파일들을 모두 선택해서 올립니다.
3. `Settings > Pages`에서 branch를 `main`, folder를 `/root`로 둡니다.
4. 배포가 끝난 뒤 브라우저에서 새로고침합니다.

