# 공개 API 계약

프론트엔드와 백엔드가 공유하는 HTTP 응답 타입을 모아두는 곳입니다. 각 계약은 HTTP 상태별 JSON 본문과 공개 오류 코드를 정의합니다. 예를 들어 수집 접수에서 `202`는 작업 ID를 반환하고, `409`는 거절 코드와 재요청 가능 시각을 반환합니다.

| API | 응답 계약 |
| --- | --- |
| `GET /api/players/lookup` | [Riot ID 검색](player/PlayerLookupResponse.type.ts) |
| `POST /api/match-collection-jobs` | [수집 접수](match/MatchCollectionAdmissionResponse.type.ts) |
| `GET /api/match-collection-jobs/{jobId}` | [수집 상태 조회](match/MatchCollectionStatusResponse.type.ts) |
| `GET /api/analysis` | [분석 조회](analysis/AnalysisResponse.type.ts) |

백엔드 Controller는 Application의 성공과 실패를 공개 계약으로 변환합니다. 프론트엔드는 이 타입을 `import type`으로 참조해 성공 결과와 실패에 따른 화면 동작을 정의할 수 있습니다. 브라우저의 `fetch()`는 URL로 응답 타입을 추론하지 않으므로, 응답을 읽는 호출부에서 계약과 연결해야 합니다.

응답 상태나 본문을 바꿀 때는 계약 타입, Controller의 변환, 해당 응답을 사용하는 화면을 함께 확인합니다. 요청 형식과 실제 흐름은 [비동기 경기 수집 작업 설계](../../docs/match-collection-jobs.md)에 있습니다.
