# 개발 도구와 스킬 도입 검토

검토일: 2026-12-06. Codex 전용 프로젝트 설정이다. Chrome DevTools MCP와 프로젝트 한정 gstack Core를 설치했다. pstack은 네 가지 프로젝트 스킬로 선별 적용했고, 추가 MCP·스킬은 도입 후보로만 검토했다.

## Chrome DevTools MCP 사용

`.codex/config.toml`에서 `chrome-devtools-mcp@1.15.0`을 `npx`로 실행한다. Node.js는 프로젝트 기준인 24.x, npm/npx와 설치된 Google Chrome stable이 필요하다. 첫 실행에는 npm 패키지 다운로드를 위한 네트워크가 필요하다. 전역 설치나 앱의 package.json 변경은 없다.

저장소를 신뢰할 수 있는 프로젝트로 승인한 뒤 저장소 디렉터리에서 새 Codex 세션을 시작한다. `codex mcp get chrome-devtools --json`으로 enabled, command, args를 확인한다. 기존 대화에는 새 도구가 즉시 노출되지 않을 수 있다. MCP 설정은 실행 권한이나 프로젝트 신뢰를 우회하지 않는다. 개인 전역 설정에 같은 이름이 있다면 최종 적용값을 확인한다.

- `--isolated`: MCP가 별도 임시 Chrome 프로필을 만든다. 개인 Chrome의 탭·로그인 상태를 자동으로 공유하지 않으며 브라우저 종료 시 프로필을 정리한다.
- `--no-usage-statistics`, `--no-performance-crux`: MCP 사용 통계와 성능 도구의 CrUX 조회를 끈다. 방문 페이지 자체의 네트워크 통신까지 차단하는 옵션은 아니다.
- `startup_timeout_sec = 30`: 서버 초기화 제한이다. 첫 다운로드가 지연되면 패키지 접근과 실행 로그를 확인한다. 브라우저는 최초 브라우저 도구 호출 때 시작된다.

개발 서버는 별도로 `pnpm run dev`로 시작한다. 에이전트에게 정확한 로컬 URL과 확인할 동작을 지정한다. 예: “Chrome DevTools MCP로 http://localhost:3000 을 열고 스냅샷·스크린샷·콘솔 오류·실패한 네트워크 요청을 확인해 줘.” 페이지 ID는 `list_pages`나 `new_page` 결과에서 얻고 요소 조작에는 최신 스냅샷을 사용한다. 화면·네트워크 증거는 browser_debugger 또는 qa_verifier가 수집하고, 제품 코드는 배정된 구현자가 수정한다.

API 키는 필요 없다. 인증이 필요한 페이지는 별도 프로필 안에서 로그인해야 한다. 토큰·개인 프로필 경로·개인 로그인 정보는 공유 설정에 넣지 않는다. 스크린샷·추적 자료는 임시 산출물로 제공하고 기본적으로 커밋하지 않는다. 서버의 workspace 출력 경로 제한에 걸리면 허용 경로나 도구의 이미지 응답을 사용한다.

업데이트할 때 고정 버전의 릴리스·옵션·도구 스키마와 함께 아래 검증을 다시 확인한다. `@latest`로 바꾸거나 글로벌 플러그인을 중복 설치하지 않는다. 제거할 때는 프로젝트의 해당 MCP 테이블만 제거하고 새 세션을 시작한다.

공식 근거: [설정 옵션](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/dff6128a7aca57ad2b8655285adeacd00a1b4d5f/docs/configuration.md), [사용법·스킬 목록](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/dff6128a7aca57ad2b8655285adeacd00a1b4d5f/README.md). 검토한 서버 소스 커밋은 `dff6128a7aca57ad2b8655285adeacd00a1b4d5f`, 배포 패키지는 `1.15.0`이다. 서로 다른 식별자이며 실제 도구 검증은 npm 배포본을 대상으로 한다.

## 스킬 설명 언어

프로젝트 스킬의 `description`과 목록용 `short_description`은 한국어로 제공한다. 이름·호출명·본문·호출 정책은 유지한다. gstack 12개와 Drizzle의 번역은 `scripts/skill-descriptions.ko.json`에서 관리하고 pstack 네 스킬은 원래 한국어 설명을 사용한다.

`pnpm install`의 postinstall과 `pnpm run setup:gstack` 마지막 단계에서 번역을 적용한다. 설치하지 않은 스킬은 건너뛴다. 별도 갱신으로 설명이 초기화되면 `pnpm run skills:localize` 후 새 턴/세션에서 목록을 확인한다. 개인 전역 스킬과 내장·연결 플러그인의 설명은 이 저장소에서 수정하지 않는다.

## 프로젝트 gstack과 Bun

`package.json`의 개발 의존성으로 Bun `1.4.4`를 고정하고 pnpm lockfile로 공유한다. 패키지 매니저는 계속 `pnpm@12.14.0`이다. Bun npm 패키지는 바이너리 준비에 postinstall이 필요하므로 기존 `pnpm-workspace.yaml`의 `allowBuilds`에서 bun만 허용했다. `pnpm exec bun --version`으로 확인한다. 전역 Bun 없이 CLI 스킬을 실행하려면 저장소에서 `pnpm exec codex`로 시작해 프로젝트 Bun 경로를 전달한다. 앱에서 직접 실행하는 셸은 같은 PATH가 자동 전달되는지 별도 확인이 필요하다.

다른 체크아웃에서는 `pnpm install` 후 `pnpm run setup:gstack`을 실행한다. 설치 스크립트는 공식 커밋 `905a8917c62ab39b13b3b05160fe8b9ab04ce75a`를 확인하고 `setup --host codex --pack core --no-team`을 실행한다. 설치된 버전 표기는 `1.109.0.0`이다. 기존 원본의 커밋·origin이 다르면 덮어쓰지 않고 중단한다. 설치·업데이트에는 다운로드와 로컬 빌드가 필요하다.

- 원본·빌드: `.claude/skills/gstack`. upstream이 프로젝트 한정 Codex 설치를 인식하는 경로이며, Claude용 setup은 실행하지 않는다. 향후 이 저장소를 Claude Code에서도 열면 이 경로의 원본 스킬이 발견될 수 있다.
- Codex 노출: `.agents/skills/gstack`의 최소 런타임과 `gstack-*` 생성 링크. 원본 전체를 이 폴더에 넣으면 Codex가 테스트 fixture까지 재귀 탐색하므로 분리했다.
- 원본·로컬 빌드·생성 링크는 Git에서 제외하고 설치 스크립트만 공유한다. 다른 팀원에게 자동 설치되는 것은 아니다. Vitest에서는 이 외부 원본과 생성 런타임의 테스트만 제외하고 기본 제외 목록과 프로젝트 테스트 수집은 유지한다. 원본의 MIT 라이선스는 내려받은 소스에 유지된다.
- 스크립트는 프로젝트 `node_modules/.bin`의 Bun을 우선 사용하고, 전역 Bun 자동 설치와 선택적 Homebrew coreutils 설치는 끈다. gstack의 별도 Chromium·폰트·상태 캐시는 사용자 홈에 생성될 수 있다. 첫 설치 시 이전 공식 setup이 사용자 홈에도 Bun을 설치했지만, 현재 재현 명령은 그 전역 Bun을 필요로 하지 않는다.
- 사용자 전역 Codex config·hooks는 변경하지 않았다. 프로젝트 한정 설치에서는 전역 Codex 훅을 등록하지 않는다. 따라서 careful·freeze를 설치했다는 이유만으로 훅 차원의 강제 차단이 된다고 보장하지 않는다.

기본 Core 10개는 `office-hours`, `autoplan`, `plan-ceo-review`, `plan-eng-review`, `review`, `qa`, `gstack-ship`, `careful`, `freeze`, `unfreeze`이며 안내 `gstack`과 `gstack-upgrade`가 함께 인식된다. 예: `$office-hours 분석 결과 화면을 만들기 전에 사용자 문제와 가정을 검토해 줘`. 실제 호출명은 폴더명 대신 Codex의 스킬 이름을 사용한다. 다음 턴/새 세션에서 갱신된 목록을 사용한다.

원본 스킬을 설치했어도 PR 사전 이해 확인·자유 형식 본문·PR 개선 3회·자동 병합 금지·역할별 수정 경계는 계속 적용한다. ship이나 upgrade 설치 자체는 PR 생성·병합·업데이트 실행 허가가 아니다. 버전 갱신은 원본 커밋과 설치 스크립트를 함께 검토해 변경한다. 제거할 때는 생성 링크와 런타임, 원본 폴더를 확인 후 제거하고 새 세션에서 목록을 다시 확인한다. 사용자 홈의 공유 캐시는 자동 삭제하지 않는다.

Codex app-server의 `skills/list`에서 프로젝트 scope의 gstack 스킬 12개와 기존 Drizzle 스킬을 확인했고 fixture alpha/beta는 노출되지 않았다. 공식 setup 완료와 등록은 확인했으며 실제 모델이 각 워크플로를 수행하는 품질은 별도다.

## gstack·pstack 비교

### pstack 선별 적용

- 2026-12-06 사용자 합의: 전체 pstack과 Codex 플러그인은 설치하지 않고 `tdd`·`how`·`why`·`interrogate` 네 가지를 프로젝트 스킬로 재구성해 적용했다. `.agents/skills/<name>`의 실제 파일을 Git으로 공유하므로 별도 marketplace 등록이나 setup이 필요 없다.
- 원본의 `allow_implicit_invocation: false`를 유지한다. `$tdd`(회귀 테스트), `$how`(동작 경로), `$why`(기록에 근거한 이유), `$interrogate`(반례 검증)로 명시 호출한다. 새 턴/세션에서 목록을 갱신한다.
- `how`·`why`는 읽기 전용, `tdd`는 승인된 버그·테스트만 수정, `interrogate`는 제품 코드를 고치지 않고 임시 공간에서 재현한다. 조사는 기본적으로 메인이 한 차례 수행한다. `interrogate`는 독립 검토를 명시 요청할 때만 기존 code_reviewer 한 명을 사용한다.
- `poteto-mode`, arena·swarm·다중 모델 경쟁·반복 리뷰·자동화·원본 PR 운영 절차는 가져오지 않았다. 추가 에이전트 프로필·훅·계정 설정도 없다. 기존 gstack과 13개 역할, 저장소 검증·PR 규칙을 유지한다.
- 출처는 pstack-for-codex `8d21ce03235e59f4cd3b7f3c5ea1bec11c16c96a`의 같은 이름 스킬이며 원본 기준은 pstack `bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7`이다. 한국어로 압축하고 필수 하위 스킬·강제 위임을 제거했다. 각 폴더의 LICENSE에 Lauren Tan과 pstack-for-codex 기여자의 MIT 고지를 보존한다.
- 검증: 공식 스킬 validator 네 건 통과, Codex app-server에서 repo scope 네 스킬 인식·로드 오류 없음. 독립 임시 예제로 how의 읽기 흐름, why의 커밋 근거, tdd의 수정 전 실패·수정 후 3개 통과, interrogate의 같은 경계 결함 두 번 재현과 제품 코드 미수정을 확인했다. 예제는 실제 제품 전체에 대한 품질 보장이 아니다.
- 토큰 절감량을 측정하지 않았으므로 정량 효과는 주장하지 않는다. 짧은 지침과 필요한 범위 조사, 명시 호출로 불필요한 자동 실행을 줄이는 구성이다. 앱의 자동 선택 동작이나 실제 제품 변경 전체 품질을 설치만으로 보장하지 않는다.


에이전트는 작업 담당 역할이고 스킬은 필요할 때 읽는 실행 절차다. 기존 [13개 역할](agent-workflow.md)에 필요한 절차를 보강하는 후보로 검토했으며, 별도의 팀 운영 체계를 그대로 중첩하지 않는다. 아래 추천은 문서·소스 분석에 따른 판단이며 실제 수행 품질 비교 실험은 하지 않았다.

| 후보 | 가져올 가치와 담당 역할 | 의존성·중복·조정할 점 | 판단 |
| --- | --- | --- | --- |
| gstack office-hours | 사용자 문제·가정을 먼저 확인하는 기획 질문, product_planner | 자체 상태·공통 preamble·실행 도구 의존. 질문을 모든 작은 작업에 강제하지 않기 | 기획이 구체화될 때 선별 재구성 후보 |
| gstack plan-eng-review | 데이터 흐름·실패·테스트를 함께 검토, contract_architect·code_reviewer | 현재 계획 모드와 중복. 공유 섹션·bin 실행·상태 파일을 단독 SKILL.md 복사로 해결할 수 없음 | 설계 검토 절차 후보 |
| gstack review·qa | 변경 위험 검토와 브라우저 검증, code_reviewer·browser_debugger·qa_verifier | 자체 브라우저 도구·리뷰 실행 체계와 겹침. qa의 제품 수정 책임은 우리 QA 역할과 다름 | 근거 수집 절차만 선별 후보 |
| gstack ship 계열 | 검증 근거를 PR에 전달, 메인 에이전트 | 기존 PR 준비 절차와 중복. 원본 ship 흐름이 프로젝트의 사전 질문을 대체하면 안 됨 | 원본 실행 체계 도입 보류 |
| pstack tdd | 수정 전 실패·수정 후 통과의 회귀 증거, test_engineer·구현 담당 | 테스트 경로가 저렴하고 명확할 때 사용. 모든 문서·도구 작업에 테스트를 강제하지 않음 | 선별 재구성 적용 |
| pstack interrogate | 반례를 실제 실행으로 확인, code_reviewer·test_engineer | arena·의도 재진술 스킬·다중 모델·worktree 운영 의존. 실행 불가능한 정적 위험까지 누락하지 않도록 근거 종류를 구분해야 함 | 의존성을 제거한 검증 리뷰 적용 |
| pstack poteto-mode | 작업 유형별 절차 선택, 메인 에이전트 | 기존 메인·13개 역할과 중복. Cursor 기능·모델 설정·타 플러그인 명령·자동 PR/병합 경로 포함 | 통째 설치 보류 |

### Codex 호환성과 운영 경계

- gstack은 공식 Codex 호스트 설치를 제공하지만, 자체 도구 빌드와 호스트별 생성 파일이 포함된다. 검토한 호스트 문서에서 Codex 훅의 강제 집행은 0.170+를 전제로 한다. 현재 로컬 CLI는 0.146.0이므로 전체 지원이라는 문구만 보고 훅 동작을 보장하지 않는다. 현재는 공식 프로젝트 setup을 실행했고 Bun은 프로젝트 devDependency로 관리한다.
- pstack의 공개 설치 안내는 Cursor와 Claude Code 중심이다. Cursor의 generalPurpose, 모델 패널, Bugbot·자동화 같은 기능을 현재 Codex 호출 계약으로 치환해야 한다. 스킬 하나가 참조하는 다른 스킬·플레이북까지 추적해야 하며 단일 파일 복사만으로 호환된다고 보지 않는다.
- 원본의 자동 PR 생성·병합 절차보다 저장소의 PR 사전 이해 확인 질문 3~5개, 답변 대기, 자유 형식 본문, 자동 병합 금지 규칙을 유지한다. pstack opening-a-pr의 본문 형식과 타 플러그인 deslop 실행은 그대로 가져오지 않는다.
- 원본의 장시간 자율 실행·반복 절차를 가져오더라도 PR 피드백 자동 개선은 같은 PR에서 최대 3회를 공유한다. 로컬 개발·검증에는 이 제한을 적용하지 않는다. 역할별 파일 수정 경계도 유지한다.
- 프로젝트 `.agents/skills`에는 gstack Core와 선별 재구성한 pstack 네 가지를 제공하고 기존 Drizzle 스킬 연결을 보존한다. 모델 선택·권한·훅은 추가하지 않았다.

### 출처와 라이선스

| 원본 | 검토 커밋 | 라이선스와 보존 항목 |
| --- | --- | --- |
| [gstack](https://github.com/garrytan/gstack/tree/905a8917c62ab39b13b3b05160fe8b9ab04ce75a) | `905a8917c62ab39b13b3b05160fe8b9ab04ce75a` | MIT, Copyright (c) 2026 Garry Tan |
| [pstack](https://github.com/cursor/plugins/tree/ab87fbc2134ca71833bfb23e44ac4cb398960053/pstack) | `ab87fbc2134ca71833bfb23e44ac4cb398960053` | MIT, Copyright (c) 2026 Lauren Tan |

향후 원문이나 상당 부분을 복사·수정해 배포하면 각 원본의 저작권·MIT 허가문을 함께 보존하고 수정 범위를 기록한다. 이번에는 비교 문서와 원본 설치 스크립트를 공유하고 원본 소스는 로컬에 내려받았다.

검토한 주요 파일: gstack [호스트 지원](https://github.com/garrytan/gstack/blob/905a8917c62ab39b13b3b05160fe8b9ab04ce75a/docs/hosts.md), [설계 검토](https://github.com/garrytan/gstack/blob/905a8917c62ab39b13b3b05160fe8b9ab04ce75a/plan-eng-review/SKILL.md), [QA](https://github.com/garrytan/gstack/blob/905a8917c62ab39b13b3b05160fe8b9ab04ce75a/qa/SKILL.md); pstack [TDD](https://github.com/cursor/plugins/blob/ab87fbc2134ca71833bfb23e44ac4cb398960053/pstack/skills/tdd/SKILL.md), [검증 리뷰](https://github.com/cursor/plugins/blob/ab87fbc2134ca71833bfb23e44ac4cb398960053/pstack/skills/interrogate/SKILL.md), [PR 작성](https://github.com/cursor/plugins/blob/ab87fbc2134ca71833bfb23e44ac4cb398960053/pstack/skills/poteto-mode/playbooks/opening-a-pr.md).

## 추가 도구 후보: 아직 설치하지 않음

| 후보 | 우리 프로젝트에서의 용도 | 겹침·준비 조건 | 우선순위 |
| --- | --- | --- | --- |
| [Next DevTools MCP](https://nextjs.org/docs/app/guides/mcp) | Next.js 개발 서버의 오류·라우트·로그 조사, frontend_developer·browser_debugger | 로컬 dev 서버 필요. Chrome MCP의 화면 증거와 역할 구분. 설치된 Next 16.4.3과 도구 버전의 실제 지원 확인 필요 | 화면 연결 작업 시 우선 검토 |
| [Context7 MCP](https://context7.com/docs/installation) | 라이브러리 문서 조회, docs_researcher | 설치된 Next 문서·공식 웹 조회와 중복. 서비스 로그인/인증 방식·이용 조건을 도입 시 확인하고 개인 인증은 공유하지 않음 | 문서 조회가 반복될 때 검토 |
| [Chrome 공식 chrome-devtools 스킬](https://github.com/ChromeDevTools/chrome-devtools-mcp/tree/dff6128a7aca57ad2b8655285adeacd00a1b4d5f/skills/chrome-devtools) | 페이지 선택·스냅샷·증거 수집 절차, browser_debugger | 이번 MCP와 맞는 버전으로 선택. slim 전용 구성이 아님 | 스킬 설치를 결정하면 우선 후보 |
| Chrome 공식 a11y-debugging·debug-optimize-lcp | 접근성·LCP 진단, ux_ui_designer·frontend_developer | 화면 구현과 측정할 대상 필요. 일반 QA 때 매번 실행하지 않음 | UI 구현 후 검토 |
| Chrome 공식 cookie-debugging·memory-leak-debugging·troubleshooting | 인증·누수·도구 연결 문제 진단 | 현재 미구현 흐름 또는 증상이 생겼을 때 필요 | 문제 발생 시 선별 |

Chrome 공식 스킬은 동일 저장소의 Apache-2.0 라이선스와 배포 시 고지 조건을 확인해 도입한다. Chrome CLI 스킬은 별도 CLI 실행을 전제로 하므로 현재 MCP 구성과 중복 설치하지 않는다. GitHub는 기존 연결 도구·gh가 있어 별도 MCP를 추가하지 않았고, DB MCP도 로컬 PostgreSQL·기존 도구로 해결되지 않는 필요가 확인된 뒤 검토한다.

## 이번 검증

- Codex CLI 0.146.0의 `mcp get`과 app-server `config/read`에서 프로젝트 서버·고정 인자·30초 초기화 제한을 확인했다. 기존 에이전트 13개 설정은 유지했다.
- 실제 npm MCP 서버 1.15.0을 초기화하고 도구 33개를 조회했다. 별도 임시 로컬 페이지에서 탐색·스냅샷·스크린샷·콘솔·네트워크 조회를 확인했다.
- 새 Codex 대화에서 모델이 도구를 선택하는 품질과 제품의 실제 화면 QA는 별도다. 현재 제품 화면은 초기 상태이며 이번에는 검증용 페이지를 사용했다.

- 최종 fmt → lint → 전체 테스트 통과(987개 통과, DB 통합 36개 생략). 실행 전 의존성 재확인만 끄는 일회성 `pnpm --config.verifyDepsBeforeRun=false run …`을 사용했으며 프로젝트 설정은 바꾸지 않았다. 독립 리뷰에서 확인된 결함은 없었다.
