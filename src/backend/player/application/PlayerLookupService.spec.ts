import { Result } from "@praha/byethrow";
import { expect, it } from "vitest";
import { Player } from "@/backend/player/domain/Player";
import { RiotId } from "@/backend/player/domain/RiotId.VO";
import { PlayerLookupError } from "./errors/PlayerLookupError";
import { PlayerNotFoundError } from "./errors/PlayerNotFoundError";
import { PlayerLookupService } from "./PlayerLookupService";

it("Riot ID로 계정을 찾으면 해당 플레이어를 반환한다", async () => {
  // Arrange
  const riotId = Result.unwrap(RiotId.create("Hide on bush", "KR1"));
  const player = new Player("example-puuid", riotId);
  const service = new PlayerLookupService({
    findByRiotId: async (requestedId) =>
      Result.succeed(requestedId.equals(riotId) ? player : null),
  });

  // Act
  const result = await service.findByRiotId(riotId);

  // Assert
  expect(result).toEqual(Result.succeed(player));
});

it("계정 조회 결과가 없으면 PlayerNotFoundError를 반환한다", async () => {
  // Arrange
  const riotId = Result.unwrap(RiotId.create("Hide on bush", "KR1"));
  const service = new PlayerLookupService({
    findByRiotId: async () => Result.succeed(null),
  });

  // Act
  const result = await service.findByRiotId(riotId);

  // Assert
  expect(result).toEqual(Result.fail(expect.any(PlayerNotFoundError)));
});

it("계정 조회에 실패하면 원래 오류를 그대로 반환한다", async () => {
  // Arrange
  const riotId = Result.unwrap(RiotId.create("Hide on bush", "KR1"));
  const error = new PlayerLookupError({
    cause: new Error("Connection failed"),
  });
  const service = new PlayerLookupService({
    findByRiotId: async () => Result.fail(error),
  });

  // Act
  const result = await service.findByRiotId(riotId);

  // Assert
  expect(result).toEqual(Result.fail(error));
});
