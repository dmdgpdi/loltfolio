# 백엔드 계약과 회귀 테스트 검토

기준일: 2026-12-05. `player → match → analysis` 순서로 문서의 규칙, 공개 인터페이스, 테스트 입력과 기대값을 대조했다. 이번 변경은 테스트와 문서이며 공개 API와 실행 코드는 변경하지 않았다.

## 읽는 방법

- **보호됨**: 아래 명시한 규칙을 구별하는 입력과 assertion이 있다. 모든 가능한 입력을 검증했다는 뜻은 아니다.
- **검증 부족**: 계약 일부를 검증하지 못하거나 입력이 제목의 범위를 다루지 않는다.
- **테스트 없음**: 해당 규칙에 대응하는 테스트를 찾지 못했다.
- **정책 불명확**: 문서·구현의 불일치 또는 결정할 정책이 남아 있다.

테스트 경로는 `src/backend/` 기준이다. 제품 정책은 기존 콘텐츠·수집·조회 문서를 따르며 이 문서에는 검토 근거와 미결정 사항만 유지한다.

## player: 식별과 계정 조회

`RiotId`는 이름·태그의 필수 조건과 동등성을, `Player`는 PUUID·Riot ID 보유를 담당한다. 서비스는 계정 부재와 조회 실패를 구분하고, 어댑터와 Controller가 각각 Riot 응답·HTTP 계약을 변환한다.

| 규칙 | 판정과 근거 |
| --- | --- |
| 이름·태그가 비어 있거나 공백뿐이면 오류, 값 객체의 불변성 | 보호됨 — `player/domain/RiotId.VO.spec.ts` |
| 유효한 값은 앞뒤 공백을 포함해 보존하고 대소문자·공백까지 정확하게 비교 | 보호됨 — 사용자 확인 후 `RiotId.VO.spec.ts` 보강 |
| PUUID·Riot ID 보유, 계정 부재와 조회 실패 구분 | 보호됨 — `Player.spec.ts`, `PlayerLookupService.spec.ts` |
| 지역별 요청·인코딩·인증·캐시 금지, 응답 Riot ID 우선 | 보호됨 — `player/infrastructure/riot/RiotAccountAdapter.spec.ts` |
| 응답 이름·태그 누락은 해당 필드만 요청 값으로 보완 | 보호됨 — 두 필드 동시 누락에 더해 개별 누락 보강 |
| 외부 HTTP 오류 분류·응답 검증·자동 재시도 금지·Retry-After 보존 | 보호됨 — `RiotAccountAdapter.spec.ts` |
| 이름·태그 누락·빈 값·공백·중복은 조회 없이 400 | 보호됨 — `player/presentation/PlayerLookupController.spec.ts` 보강. 호출 횟수도 직접 검증 |
| 부재 404, 제한 429, 조회 실패 503, 예외 500, 내부 원인 비공개 | 보호됨 — 503 대상 실패 6종을 모두 검증하도록 보강 |

## match: 경기 표본과 수집 작업

`PlayerMatch`는 한 경기의 플레이어 기록과 분석 포함 조건을 표현한다. `MatchSync`는 플레이어·큐별 제한과 최신 완료 표본을 보존한다. `MatchCollectionJob`은 작업 한 건의 고정 목록·시도 한도·종료 결과를 지킨다. 실행 권한의 토큰·만료와 원자적 저장은 인프라 계약이다.

| 규칙 | 판정과 근거 |
| --- | --- |
| 정상 완료·초반 항복 여부가 확인된 경기만 분석, 일반 항복은 제외 사유 아님 | 보호됨 — `match/domain/PlayerMatch.spec.ts` |
| 실제 값·미제공·판별 불가 보존, 칼바람 역할 NONE, Date·통계 입력 변경과 분리 | 보호됨 — `PlayerMatch.spec.ts`, `match/infrastructure/riot/parsePlayerMatch.spec.ts` |
| Timeline 10·15분, 5초 허용 경계, 상대 불명 시 본인 표본 보존 | 보호됨 — `parseLaningSnapshots.spec.ts`의 실제 시각·수치 assertion |
| 성공·부분 성공 후 20분, API 제한 시각, 정확한 경계부터 시작, 실패 시 이전 표본 보존 | 보호됨 — `MatchSync.spec.ts`, `application/matchCollectionJobFlow.spec.ts` |
| 최대 20개 한 페이지·최대 두 경기 동시 조회·캐시 재사용·원래 순서·부분 성공 | 보호됨 — `application/StoredMatchCollectionSource.spec.ts`, `MatchCollectionService.spec.ts` |
| 고정 목록·복구 시도 한도·종료 후 변경 거부·복원 불변식 | 보호됨 — `MatchCollectionJob.spec.ts`, `MatchCollectionJob.restore.spec.ts` |
| 최초 목록의 일시 장애만 복구, 429·인증·설정·응답 오류는 실패 | 보호됨 — `StoredMatchCollectionSource.spec.ts`의 최초 목록 영구 실패 분류 보강 |
| 대상·큐·고정 목록 밖·중복 결과는 저장 금지 | 보호됨 — `RunMatchCollection.spec.ts`의 기존 다른 플레이어 사례에 큐·목록 밖·중복 사례 보강 |
| 결과 기록 후에는 종료만 재시도, 취소·다른 작업·상태·결과 없는 종료 요청은 저장 금지 | 보호됨 — `RunMatchCollection.spec.ts`, `FinalizeMatchCollection.spec.ts` 보강 |
| 워커 종료 신호·권한 상실·결과 저장 응답 유실·기록된 429의 재수집 금지 | 보호됨 — `infrastructure/worker/MatchCollectionWorker.spec.ts` |
| 공개 상태 투영·입력 오류·조회 오류·내부 원인 비공개, Query가 실행하지 않음 | 보호됨 — `ProjectedMatchCollectionJobReader.spec.ts`, `presentation/MatchCollectionController.spec.ts` |
| 실제 DB의 중복 접수·선점·오래된 권한 거부·완료 원자성 | 테스트 있음·이번 실행 생략 — `repositories.integration.spec.ts`, `DrizzleMatchCollectionJobs.integration.spec.ts`의 트랜잭션·실제 행 assertion을 확인 |

마지막 행은 메모리 저장소 테스트 통과로 DB 동시성·원자성까지 검증했다는 뜻이 아니다. 이번 환경에서 해당 DB 테스트는 생략되었다.

## analysis: 독립 지표와 읽기 계약

분석 도메인은 분석 소유 Record에서 순수 계산한다. 조회 Application은 저장된 완료 범위를 읽고 19개 계산의 데이터만 DTO로 반환한다. 경기 식별·수집·저장은 각 계산기의 책임이 아니다.

| 계산 | 대조한 주요 규칙과 테스트 근거 |
| --- | --- |
| 핑 `CommunicationStyle` | 보호됨 — 7종 독립 표본, 실제 0, 정수·합계 범위, 반올림 없음 |
| 시야 `VisionStyle` | 보호됨 — 구매·설치·제거·20분 전 관여 구분, 미제공을 미구매로 세지 않음 |
| 구조물 `StructureStyle` | 보호됨 — 독립 표본과 첫 포탑 OR 판정 16조합, 미확정 표본 제외 |
| 솔로킬 `SoloKillStyle` | 보호됨 — 독립 횟수와 공통 표본의 합계 비중 구분, 분모 0 사유, 전체 킬 초과 거부 |
| 첫 킬 `FirstBloodStyle` | 검증 부족 (별도 변경에서 결정) — 유효 입력의 관여 16조합·개별 분모·불변성은 보호됨. 런타임 불리언 검증은 아래 별도 결정 사항 |
| 포지션 `PositionDistribution` | 보호됨 — 6종·미제공·판별 불가의 합계, 잘못된 확보 역할 거부 |
| 정글 `analyzeJungleStyle` | 보호됨 — 정글 경기만 선정, 두 적 정글 원천 구분, 소수 양과 정수 횟수 구분 |
| 라인전 `analyzeLaningStyle` | 보호됨 — 랭크 라이너만 선정, 우위 0·1 판별, 시점별 독립 표본·음수 격차·시간 허용 범위 |
| 열세 후 승리 `analyzeComebackStyle` | 보호됨 — 음수 골드만 열세, 승패 미확보 분모 제외, 최대 열세 크기와 음수 평균 구분 |
| 수적 열세 처치 `analyzeOutnumberedKillStyle` | 보호됨 — 실제 0 포함 횟수·최다·발생 경기 수와 상태별 표본 |
| 적 포탑 처치 `analyzeEnemyTowerKillStyle` | 보호됨 — 독립 처치 통계와 공통 표본 합계 비중, 미확보와 분모 0 구분 |
| 아군 포탑 처치 `analyzeOwnTowerKillStyle` | 보호됨 — 횟수·평균·최다·발생 경기 수, 빈 입력과 누락에서 수치를 만들지 않음 |
| 회피 `analyzeSkillshotDodgeStyle` | 보호됨 — 횟수와 상태별 표본, 빈 입력·입력 오류·반환 불변성 |
| 받은 피해 `analyzeDamageTakenStyle` | 보호됨 — 피해·경감의 독립 평균, 팀 비율 0~1 검증과 백분율 변환 |
| 생존 `analyzeSurvivalStyle` | 보호됨 — 실제 0데스만 무데스, 겹치는 생존 지표와 시간의 독립 표본 |
| 아군 보호 `analyzeAllyProtectionStyle` | 보호됨 — 회복·보호막 양의 평균과 구출 횟수 구분 |
| CC `analyzeCrowdControlStyle` | 보호됨 — 이동 불가 횟수·CC 시간·연계 처치의 독립 계산 |
| 선택 `analyzeChampionPreference` | 보호됨 — 횟수 내림차순·챔피언 동률 ID 순서, 공동 최다, NONE을 최다 역할에서 제외 |
| 승패 `analyzeWinLossComparison` | 보호됨 — 지표별 승패 독립 평균과 승리−패배 차이, 승패 미확보를 패배로 바꾸지 않음 |

각 행의 근거는 `analysis/domain/<계산 이름>.spec.ts`다. 공통 집계의 빈 입력과 실제 0 한 건 구분은 `averageAnalysisValues.spec.ts`, `summarizeAnalysisCounts.spec.ts`에 직접 보강했다.

읽기 경계의 별도 회귀는 다음과 같다.

- `toAnalysisMatchInput.spec.ts`: 비슷한 원천·단위·경험치 이름 변환을 검증한다. 맵·게임 규칙의 미제공·판별 불가·비대상 값 각각을 추가하여 랭크 큐만으로 라인전 대상이라 추정하지 못하게 했다.
- `StoredAnalysisInputReader.spec.ts`, `CalculatedAnalysisReader.spec.ts`: 완료 목록 null과 정상 빈 완료 구분, 원래·실제 표본, DTO 동결·직렬화, 원천 오류를 검증한다. 기본·전투·지원 각 계산 그룹의 입력 오류가 전체 계산 실패로 전달되는지 보강했다.
- `AnalysisController.spec.ts`: 정규 숫자 큐·필수/중복 입력, 부재 404·읽기 503·계산 500·예외 500, no-store·원인 비공개를 검증한다.

## 별도 변경에서 결정할 결함 후보

**첫 킬의 런타임 불리언 검증 부족**: `FirstBloodStyle.analyze`에 `kill: { status: "AVAILABLE", value: "false" }`, `assist: { status: "AVAILABLE", value: false }`를 직접 전달하면 관여 1회·100%를 반환한다. 타입을 위반한 값을 참으로 집계하는 동작을 로컬 직접 호출로 재현했다. 첫 포탑·승패 분석은 확보 값의 불리언 자료형을 검증한다.

사용자는 2026-12-05에 이번에는 결함 후보로 기록하고 별도 변경에서 결정하기로 했다. 현재 잘못된 동작을 정답으로 고정하는 테스트나 공개 반환 타입 변경은 추가하지 않았다. 후속 변경에서는 불리언 검증·오류 타입·Result 반환과 `CalculatedAnalysisReader` 호출부 변경 여부를 함께 결정해야 한다. 이 재현은 도메인 직접 호출이며 외부 HTTP 입력으로 같은 값이 통과함을 증명한 것은 아니다.

## 검증과 변경 단위

리뷰할 변경 단위는 player 계약, match 수집·작업 계약, analysis 집계·조회 계약이다. PR 생성은 별도로 루트 지침의 이해 확인 절차를 따른다.

- fmt → lint → 전체 테스트를 순서대로 실행해 통과했다. 일반 테스트 987개 통과·DB 테스트 36개 생략이며 TypeScript 검사와 `git diff --check`도 통과했다. pnpm 실행 전 의존성 확인이 네트워크 오류로 지연되어 이번 환경에서는 `/Users/malone/Library/pnpm/bin/pnpm --config.verifyDepsBeforeRun=false`로 같은 패키지 스크립트를 실행한다. 저장소와 전역 설정은 바꾸지 않았다.
- 회귀 감지 확인: 임시 소스 복사본에서 원문 보존, 다른 큐 거부, 중복 경기 거부, 취소된 종료 차단, 라인전 게임 규칙 확인, 지원 계산 오류 전달을 하나씩 제거했을 때 해당 보강 테스트 6건이 각각 assertion 실패하는 것을 확인했다. 원본 구현은 변경하지 않았다.
- 실제 DB 통합 테스트 36개는 `MATCH_DB_TEST_URL` 미설정으로 생략했다. Docker 데몬에도 연결되지 않아 이번 실행에서 실제 DB 동시성·원자성을 재검증하지 못했다. 기존 검증 이력과 이번 결과를 구분한다.
