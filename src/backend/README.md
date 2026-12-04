# 백엔드 구조

백엔드는 Riot ID로 계정을 찾고, 경기 수집 작업을 접수·실행하며, 저장된 완료 표본에서 플레이 성향을 계산합니다.

| 모듈 | 책임 | 코드에서 시작할 곳 |
| --- | --- | --- |
| `player` | Riot ID를 검증하고 계정의 PUUID를 조회합니다. | [PlayerLookupService](player/application/PlayerLookupService.ts) |
| `match` | 수집 작업의 상태와 실행 권한을 관리하고 Riot 경기 데이터를 저장합니다. 분석에는 완료 표본을 읽는 계약을 제공합니다. | [MatchCollectionJob](match/domain/MatchCollectionJob.ts), [RunMatchCollection](match/application/RunMatchCollection.ts) |
| `analysis` | 완료 표본을 분석 입력으로 변환하고 지표를 계산해 DTO를 반환합니다. | [CalculatedAnalysisReader](analysis/application/CalculatedAnalysisReader.ts) |

## 도메인별 핵심 규칙

### 플레이어 `player`

[Player](player/domain/Player.ts)는 계정의 PUUID와 Riot ID를 보유합니다. [RiotId](player/domain/RiotId.VO.ts)는 이름과 태그라인으로 구성된 값 객체입니다. 두 값 모두 비어 있거나 공백뿐일 수 없으며, 두 값이 모두 같을 때 같은 Riot ID로 판단합니다. 계정 검색은 이 Riot ID를 받아 Riot에서 PUUID를 확인합니다.

Riot ID는 유효한 이름·태그의 앞뒤 공백을 포함한 원문을 보존하고 대소문자·공백까지 정확하게 비교합니다. 모듈별 계약과 테스트 대응은 [백엔드 계약 검토](../../docs/backend-contract-review.md)를 따릅니다.

### 경기 수집 `match`

- [PlayerMatch](match/domain/PlayerMatch.ts)는 특정 경기에서 한 플레이어의 기록을 표현합니다. 경기 ID와 PUUID로 해당 기록을 구분합니다.
- [MatchCollectionJob](match/domain/MatchCollectionJob.ts)은 수집 요청 한 건의 생명주기를 관리합니다. 최초로 선택한 경기 목록은 재시도에서도 유지하고, 결과가 기록된 뒤에는 종료 확정으로 넘어갑니다.
- [MatchSync](match/domain/MatchSync.ts)는 플레이어·큐별 마지막 성공 시각과 완료 표본을 관리합니다. 성공 또는 부분 성공 후 20분 동안 새 수집을 제한하고, 이후 최신화가 실패해도 직전 완료 표본을 유지합니다.

### 플레이 성향 분석 `analysis`

분석 도메인은 완료 표본에서 지표를 계산합니다. 예를 들어 [VisionStyle](analysis/domain/VisionStyle.ts)은 경기 기록에서 시야 관련 행동을 집계합니다. 실제 0·false와 미제공·판별 불가를 구분하고, 지표별로 계산에 사용한 유효 표본 수를 보존합니다. 저장 경기에서 분석 입력을 만드는 과정은 아래 의존 방향에서 설명합니다.

## 계층과 의존 방향

Route Handler는 Controller에 위임합니다. Controller는 HTTP 입력과 응답을 변환하고 Application을 호출합니다. Application은 Domain 규칙을 사용하고 외부 데이터 접근에는 인터페이스를 사용합니다. Composition은 실행에 필요한 실제 구현을 골라 주입합니다.

아래 화살표는 코드의 의존 방향입니다. 실행 시 Application에 주입된 Infrastructure 구현이 외부 시스템을 호출합니다.

```mermaid
flowchart LR
    Route["Route Handler"] --> Presentation["Presentation"]
    Presentation --> Application["Application 및 접근 계약"]
    Application --> Domain["Domain"]
    Infrastructure["Infrastructure"] --> Application
    Composition["Composition"] --> Presentation
    Composition --> Application
    Composition --> Infrastructure
    AnalysisAdapter["analysis: StoredAnalysisInputReader"] --> MatchReader["match: CompletedMatchReader"]
```

`analysis`가 저장된 경기를 읽는 지점은 [StoredAnalysisInputReader](analysis/infrastructure/match/StoredAnalysisInputReader.ts)입니다. 이 어댑터는 [CompletedMatchReader](match/application/CompletedMatchReader.ts)로 읽은 완료 표본을 분석 입력으로 변환합니다. DB 구현은 [분석 Composition](analysis/composition/getAnalysisController.ts)에서 주입합니다.

## 계정 검색부터 분석 조회까지

계정 검색에서 얻은 PUUID와 선택한 큐를 기준으로 분석을 조회합니다. 분석 API는 해당 조합의 최신 완료 표본이 있는지 확인합니다.

```mermaid
flowchart TD
    Search["Riot ID 검색 → PUUID 확보"] --> Read["분석 조회"]
    Read -->|"200: 완료 표본 있음"| Show["기존 분석 결과 반환"]
    Read -->|"404: ANALYSIS_NOT_FOUND"| Collect["수집 접수"]
    Read -->|"503 등 조회 실패"| Retry["분석 조회 오류 처리"]
    Show -->|"최신화 요청"| Collect
    Collect --> Status["작업 상태 조회"]
    Status -->|"성공 또는 부분 성공"| Read
    Status -->|"실패"| Failure["수집 실패 사유 확인"]
```

최초 수집과 최신화는 모두 `POST /api/match-collection-jobs`로 접수합니다. `ANALYSIS_NOT_FOUND`는 완료 표본이 없다는 뜻이며, 정상적으로 완료된 0경기 표본은 분석 결과로 반환됩니다. 분석 조회 장애가 발생하면 분석 조회만 다시 시도할 수 있습니다.

아래는 최초 수집 또는 최신화를 요청한 뒤의 실행 흐름입니다.

```mermaid
sequenceDiagram
    participant Client as 클라이언트
    participant API as HTTP API
    participant DB as PostgreSQL
    participant Worker as 독립 워커
    participant Riot as Riot API

    Client->>API: 경기 수집 접수
    API->>DB: 작업 저장 또는 활성 작업 확인
    API-->>Client: 202와 작업 ID
    Worker->>DB: 실행할 작업 선점
    Worker->>Riot: 필요한 경기 조회
    Worker->>DB: 경기 저장과 작업 결과 확정
    Client->>API: 작업 상태 조회
    API->>DB: 작업 상태 읽기
    API-->>Client: 공개 상태
    opt 성공 또는 부분 성공
        Client->>API: 분석 조회
        API->>DB: 최신 완료 표본 읽기
        API-->>Client: 계산한 분석 DTO
    end
```

상태 조회는 작업 실행 중에도 반복할 수 있습니다. 수집을 요청하는 명령과 분석 조회는 별도이며, 분석 요청은 완료 표본을 읽어 계산합니다. 독립 워커 진입점은 [match-collection-worker.ts](../../scripts/match-collection-worker.ts)입니다.

- HTTP 상태와 성공·실패 본문은 [공개 API 계약](../api-contracts/README.md)에서 확인합니다.
- 작업 상태, 재시도, 권한 만료 규칙은 [비동기 수집 설계](../../docs/match-collection-jobs.md)에서 확인합니다.
- 분석 입력과 지표는 [조회 계약](../../docs/analysis-read-contracts.md)과 [분석 콘텐츠](../../docs/analysis-content.md)에서 확인합니다.
- 백엔드 변경 규칙은 [백엔드 AGENTS.md](AGENTS.md)를 따릅니다.
