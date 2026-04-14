# 릴리스 가이드

`상권스캔` 출시·업데이트는 모두 `app-meta.json` 한 곳에서 시작합니다.

## 1회 셋업 (최초)

```bash
# 1) gh CLI 로그인 (정책 문서 GitHub Pages 배포용)
gh auth login

# 2) app-meta.json 편집
#    - developer.name / developer.email 채우기
#    - 사업자 등록 후에는 developer.type을 "business"로 변경

# 3) 정책 문서 검토
npm run docs:build
open docs/build/privacy.html   # 내용 확인
git add docs/ app-meta.json
git commit -m "chore: initial app metadata + policy docs"
```

## 정기 릴리스

```bash
# 전체 파이프라인 한 줄
npm run release
```

이 명령은 다음 6단계를 순차 실행합니다.

| 단계 | 내용 |
|---|---|
| 1/6 Tests | `vitest` 단위 테스트 |
| 2/6 Sync metadata | `app-meta.json` → `granite.config.ts`, `package.json` |
| 3/6 Build .ait | `npx ait build` → `상권스캔.ait` |
| 4/6 Build & publish docs | 마크다운 → HTML → GitHub Pages 배포 |
| 5/6 Screenshots | Playwright로 5장 캡처 → `release/screenshots/` |
| 6/6 Console submit | 토스 콘솔 자동 입력 (검수 제출 직전까지) |

### 6/6 단계 (콘솔)
- **1회차**: 브라우저가 열리면 직접 토스 로그인. 이후 `.ait-session/`에 쿠키 저장.
- **2회차+**: 자동으로 메타/번들/스크린샷 입력 후 30초 대기 → 사람이 콘솔에서 검수 제출 클릭.

### 부분 실행

```bash
npm run release -- --skip=test,docs    # 테스트·문서 단계 건너뛰기
npm run release:dry                    # 실행 없이 단계만 출력
```

## 개별 명령

```bash
npm run meta:sync         # app-meta.json → 설정 동기화
npm run docs:build        # docs/*.md.tmpl → docs/build/*.html
npm run docs:publish      # 위 + GitHub Pages 배포
npm run screenshots       # release/screenshots/*.png 5장 생성
npm run console:submit    # 콘솔 자동 입력만
```

## CI/CD

태그 푸시 시 GitHub Actions가 `.ait` + 스크린샷을 자동 빌드해 GitHub Release 생성:

```bash
git tag v1.0.0
git push origin v1.0.0
```

콘솔 제출은 CI에서 제외되어 있습니다 (세션 쿠키 로컬 저장).

## 자동화 한계 (정직)

- ❗ **토스 로그인** — SMS/생체인증 → 첫 1회만 직접 로그인 필요
- ❗ **검수 제출 클릭** — 사고 방지를 위해 마지막 클릭은 사람이 직접
- ❗ **정책 문서 법적 검토** — 템플릿은 초안. 법률 자문 후 사용 권장
- ❗ **개인사업자 정보** — 등록 후 `app-meta.json.developer.type`을 `"business"`로 변경

## 트러블슈팅

### `gh CLI not installed`
→ https://cli.github.com 에서 설치 후 `gh auth login`

### 콘솔 자동화 실패
→ `release/debug-*.png` 확인. 셀렉터가 변경되었을 수 있음 → `scripts/console-submit.ts`의 후보 셀렉터 배열에 새 셀렉터 추가.

### 스크린샷 시나리오 실패
→ `release/screenshots/debug-*.png` 확인. UI 변경 시 `scripts/lib/scenarios.ts` 수정.

### 토스 로그인 세션 만료
→ `rm -rf .ait-session/` 후 `npm run console:submit` 다시 실행하여 재로그인.
