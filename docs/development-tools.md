# 개발 도구와 스킬 도입 검토

검토일: 2026-12-06. Codex 전용 프로젝트 설정이다. 이번에는 Chrome DevTools MCP만 설정했으며, 아래 스킬과 추가 MCP는 설치하지 않았다.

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

## gstack·pstack 비교

에이전트는 작업 담당 역할이고 스킬은 필요할 때 읽는 실행 절차다. 기존 [13개 역할](agent-workflow.md)에 필요한 절차를 보강하는 후보로 검토했으며, 별도의 팀 운영 체계를 그대로 중첩하지 않는다. 아래 추천은 문서·소스 분석에 따른 판단이며 실제 수행 품질 비교 실험은 하지 않았다.

| 후보 | 가져올 가치와 담당 역할 | 의존성·중복·조정할 점 | 판단 |
| --- | --- | --- | --- |
| gstack office-hours | 사용자 문제·가정을 먼저 확인하는 기획 질문, product_planner | 자체 상태·공통 preamble·실행 도구 의존. 질문을 모든 작은 작업에 강제하지 않기 | 기획이 구체화될 때 선별 재구성 후보 |
| gstack plan-eng-review | 데이터 흐름·실패·테스트를 함께 검토, contract_architect·code_reviewer | 현재 계획 모드와 중복. 공유 섹션·bin 실행·상태 파일을 단독 SKILL.md 복사로 해결할 수 없음 | 설계 검토 절차 후보 |
| gstack review·qa | 변경 위험 검토와 브라우저 검증, code_reviewer·browser_debugger·qa_verifier | 자체 브라우저 도구·리뷰 실행 체계와 겹침. qa의 제품 수정 책임은 우리 QA 역할과 다름 | 근거 수집 절차만 선별 후보 |
| gstack ship 계열 | 검증 근거를 PR에 전달, 메인 에이전트 | 기존 PR 준비·템플릿과 중복. 원본 ship 흐름이 프로젝트의 사전 질문을 대체하면 안 됨 | 원본 실행 체계 도입 보류 |
| pstack tdd | 수정 전 실패·수정 후 통과의 회귀 증거, test_engineer·구현 담당 | 테스트 경로가 저렴하고 명확할 때 사용. 모든 문서·도구 작업에 테스트를 강제하지 않음 | 작은 독립 스킬로 재구성 우선 후보 |
| pstack interrogate | 반례를 실제 실행으로 확인, code_reviewer·test_engineer | arena·의도 재진술 스킬·다중 모델·worktree 운영 의존. 실행 불가능한 정적 위험까지 누락하지 않도록 근거 종류를 구분해야 함 | 의존성을 제거한 검증 리뷰 후보 |
| pstack poteto-mode | 작업 유형별 절차 선택, 메인 에이전트 | 기존 메인·13개 역할과 중복. Cursor 기능·모델 설정·타 플러그인 명령·자동 PR/병합 경로 포함 | 통째 설치 보류 |

### Codex 호환성과 운영 경계

- gstack은 공식 Codex 호스트 설치를 제공하지만, 자체 도구 빌드와 호스트별 생성 파일이 포함된다. 검토한 호스트 문서에서 Codex 훅의 강제 집행은 0.170+를 전제로 한다. 현재 로컬 CLI는 0.146.0이므로 전체 지원이라는 문구만 보고 훅 동작을 보장하지 않는다. 원본 setup이나 Bun 설치는 실행하지 않았다.
- pstack의 공개 설치 안내는 Cursor와 Claude Code 중심이다. Cursor의 generalPurpose, 모델 패널, Bugbot·자동화 같은 기능을 현재 Codex 호출 계약으로 치환해야 한다. 스킬 하나가 참조하는 다른 스킬·플레이북까지 추적해야 하며 단일 파일 복사만으로 호환된다고 보지 않는다.
- 원본의 자동 PR 생성·병합 절차보다 저장소의 PR 사전 이해 확인 질문 3~5개, 답변 대기, 지정 템플릿, 자동 병합 금지 규칙을 유지한다. pstack opening-a-pr의 본문 형식과 타 플러그인 deslop 실행은 그대로 가져오지 않는다.
- 원본의 장시간 자율 실행·반복 절차를 가져오더라도 PR 피드백 자동 개선은 같은 PR에서 최대 3회를 공유한다. 로컬 개발·검증에는 이 제한을 적용하지 않는다. 역할별 파일 수정 경계도 유지한다.
- 향후 재구성 스킬은 프로젝트 `.agents/skills`에 두고 기존 Drizzle 스킬 연결을 보존한다. 이번에는 스킬 파일·모델 선택·권한·훅을 추가하지 않았다.

### 출처와 라이선스

| 원본 | 검토 커밋 | 라이선스와 보존 항목 |
| --- | --- | --- |
| [gstack](https://github.com/garrytan/gstack/tree/905a8917c62ab39b13b3b05160fe8b9ab04ce75a) | `905a8917c62ab39b13b3b05160fe8b9ab04ce75a` | MIT, Copyright (c) 2026 Garry Tan |
| [pstack](https://github.com/cursor/plugins/tree/ab87fbc2134ca71833bfb23e44ac4cb398960053/pstack) | `ab87fbc2134ca71833bfb23e44ac4cb398960053` | MIT, Copyright (c) 2026 Lauren Tan |

향후 원문이나 상당 부분을 복사·수정해 배포하면 각 원본의 저작권·MIT 허가문을 함께 보존하고 수정 범위를 기록한다. 이번에는 비교 설명과 링크만 작성했다.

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
