/** @description Riot ID 조회의 HTTP 상태와 대응하는 JSON 본문이다. 프론트는 상태로 성공과 실패 계약을 구분할 수 있다. */
export type PlayerLookupResponse =
  | {
      status: 200;
      body: { puuid: string; riotId: { name: string; tagLine: string } };
    }
  | { status: 400; body: { error: { code: "INVALID_RIOT_ID" } } }
  | { status: 404; body: { error: { code: "PLAYER_NOT_FOUND" } } }
  | {
      status: 429;
      body: { error: { code: "PLAYER_LOOKUP_RATE_LIMITED" } };
      retryAfter: string | null;
    }
  | { status: 503; body: { error: { code: "PLAYER_LOOKUP_FAILED" } } }
  | { status: 500; body: { error: { code: "INTERNAL_ERROR" } } };
