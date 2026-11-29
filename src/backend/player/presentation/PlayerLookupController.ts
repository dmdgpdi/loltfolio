import { Result } from "@praha/byethrow";
import type { PlayerLookupResponse } from "@/api-contracts/player/PlayerLookupResponse.type";
import { PlayerLookupAuthenticationError } from "@/backend/player/application/errors/PlayerLookupAuthenticationError";
import { PlayerLookupConfigurationError } from "@/backend/player/application/errors/PlayerLookupConfigurationError";
import { PlayerLookupError } from "@/backend/player/application/errors/PlayerLookupError";
import type { PlayerLookupFailure } from "@/backend/player/application/errors/PlayerLookupFailure";
import { PlayerLookupRateLimitError } from "@/backend/player/application/errors/PlayerLookupRateLimitError";
import { PlayerLookupRequestError } from "@/backend/player/application/errors/PlayerLookupRequestError";
import { PlayerLookupResponseError } from "@/backend/player/application/errors/PlayerLookupResponseError";
import { PlayerLookupUnavailableError } from "@/backend/player/application/errors/PlayerLookupUnavailableError";
import { PlayerNotFoundError } from "@/backend/player/application/errors/PlayerNotFoundError";
import type { PlayerLookupService } from "@/backend/player/application/PlayerLookupService";
import { RiotId } from "@/backend/player/domain/RiotId.VO";

/** @description Riot ID 조회를 화면에서 사용할 HTTP 응답으로 변환한다. */
export class PlayerLookupController {
  /** @description 계정 조회는 기존 Application 서비스에 위임한다. */
  constructor(private readonly lookup: PlayerLookupService) {}

  /** @description 입력 오류와 계정 부재, 외부 조회 장애를 서로 다른 응답으로 반환한다. */
  async get(request: Request): Promise<PlayerLookupResponse> {
    try {
      const params = new URL(request.url).searchParams;
      const names = params.getAll("name");
      const tags = params.getAll("tagLine");
      if (names.length !== 1 || tags.length !== 1)
        return { status: 400, body: { error: { code: "INVALID_RIOT_ID" } } };

      const riotId = RiotId.create(names[0], tags[0]);
      if (Result.isFailure(riotId))
        return { status: 400, body: { error: { code: "INVALID_RIOT_ID" } } };

      const result = await this.lookup.findByRiotId(riotId.value);
      if (Result.isFailure(result)) return lookupFailure(result.error);

      const {
        puuid,
        riotId: { name, tagLine },
      } = result.value;
      return { status: 200, body: { puuid, riotId: { name, tagLine } } };
    } catch {
      return { status: 500, body: { error: { code: "INTERNAL_ERROR" } } };
    }
  }
}

/** @description Application 실패 타입을 공개 HTTP 실패 계약에 빠짐없이 대응시킨다. */
function lookupFailure(
  error: PlayerLookupFailure | PlayerNotFoundError,
): PlayerLookupResponse {
  if (error instanceof PlayerNotFoundError)
    return { status: 404, body: { error: { code: "PLAYER_NOT_FOUND" } } };
  if (error instanceof PlayerLookupRateLimitError)
    return {
      status: 429,
      body: { error: { code: "PLAYER_LOOKUP_RATE_LIMITED" } },
      retryAfter: error.retryAfter,
    };
  if (
    error instanceof PlayerLookupAuthenticationError ||
    error instanceof PlayerLookupConfigurationError ||
    error instanceof PlayerLookupError ||
    error instanceof PlayerLookupRequestError ||
    error instanceof PlayerLookupResponseError ||
    error instanceof PlayerLookupUnavailableError
  )
    return { status: 503, body: { error: { code: "PLAYER_LOOKUP_FAILED" } } };

  const unhandled: never = error;
  throw unhandled;
}
