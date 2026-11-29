import { Result } from "@praha/byethrow";
import { expect, it } from "vitest";
import { PlayerLookupConfigurationError } from "@/backend/player/application/errors/PlayerLookupConfigurationError";
import { PlayerLookupRateLimitError } from "@/backend/player/application/errors/PlayerLookupRateLimitError";
import { PlayerLookupService } from "@/backend/player/application/PlayerLookupService";
import { Player } from "@/backend/player/domain/Player";
import { RiotId } from "@/backend/player/domain/RiotId.VO";
import { PlayerLookupController } from "./PlayerLookupController";
import { toPlayerLookupHttpResponse } from "./toPlayerLookupHttpResponse";

const url =
  "http://localhost/api/players/lookup?name=Test%20Player&tagLine=KR1";

it("계정 조회 결과를 캐시 없이 공개 DTO로 반환한다", async () => {
  const controller = new PlayerLookupController(
    new PlayerLookupService({
      findByRiotId: async (id) => {
        expect(id).toMatchObject({ name: "Test Player", tagLine: "KR1" });
        return Result.succeed(
          new Player(
            "puuid-1",
            Result.unwrap(RiotId.create("Canonical", "KR1")),
          ),
        );
      },
    }),
  );
  const reply = await controller.get(new Request(url));
  const response = toPlayerLookupHttpResponse(reply);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({
    puuid: "puuid-1",
    riotId: { name: "Canonical", tagLine: "KR1" },
  });
});

it("중복 입력은 외부 조회 없이 400으로 반환한다", async () => {
  const controller = new PlayerLookupController(
    new PlayerLookupService({
      findByRiotId: async () => {
        throw new Error("조회하면 안 됨");
      },
    }),
  );
  const reply = await controller.get(new Request(`${url}&name=Other`));
  const response = toPlayerLookupHttpResponse(reply);
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: { code: "INVALID_RIOT_ID" } });
});

it("계정이 없으면 404를 반환한다", async () => {
  const controller = new PlayerLookupController(
    new PlayerLookupService({
      findByRiotId: async () => Result.succeed(null),
    }),
  );
  const reply = await controller.get(new Request(url));
  const response = toPlayerLookupHttpResponse(reply);
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: { code: "PLAYER_NOT_FOUND" },
  });
});

it.each([
  ["60", "60"],
  ["Wed, 21 Oct 2015 07:28:00 GMT", "Wed, 21 Oct 2015 07:28:00 GMT"],
  ["invalid", null],
  [null, null],
])("호출 제한은 429로 반환하고 유효한 Retry-After만 전달한다 (%s)", async (retryAfter, expected) => {
  const controller = new PlayerLookupController(
    new PlayerLookupService({
      findByRiotId: async () =>
        Result.fail(new PlayerLookupRateLimitError({ retryAfter })),
    }),
  );
  const reply = await controller.get(new Request(url));
  const response = toPlayerLookupHttpResponse(reply);
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe(expected);
  expect(await response.json()).toEqual({
    error: { code: "PLAYER_LOOKUP_RATE_LIMITED" },
  });
});

it("조회 설정 오류는 내부 상세 없이 503을 반환한다", async () => {
  const controller = new PlayerLookupController(
    new PlayerLookupService({
      findByRiotId: async () =>
        Result.fail(
          new PlayerLookupConfigurationError({ cause: new Error("secret") }),
        ),
    }),
  );
  const reply = await controller.get(new Request(url));
  const response = toPlayerLookupHttpResponse(reply);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    error: { code: "PLAYER_LOOKUP_FAILED" },
  });
});

it("예상 밖 조회 예외는 내부 상세 없이 500으로 반환한다", async () => {
  const controller = new PlayerLookupController(
    new PlayerLookupService({
      findByRiotId: async () => {
        throw new Error("secret");
      },
    }),
  );
  const reply = await controller.get(new Request(url));
  const response = toPlayerLookupHttpResponse(reply);
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: { code: "INTERNAL_ERROR" } });
});
