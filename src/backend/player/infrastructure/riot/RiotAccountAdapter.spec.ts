import { Result } from "@praha/byethrow";
import { expect, it, vi } from "vitest";
import { PlayerLookupAuthenticationError } from "@/backend/player/application/errors/PlayerLookupAuthenticationError";
import { PlayerLookupConfigurationError } from "@/backend/player/application/errors/PlayerLookupConfigurationError";
import { PlayerLookupRateLimitError } from "@/backend/player/application/errors/PlayerLookupRateLimitError";
import { PlayerLookupRequestError } from "@/backend/player/application/errors/PlayerLookupRequestError";
import { PlayerLookupResponseError } from "@/backend/player/application/errors/PlayerLookupResponseError";
import { PlayerLookupUnavailableError } from "@/backend/player/application/errors/PlayerLookupUnavailableError";
import { PlayerNotFoundError } from "@/backend/player/application/errors/PlayerNotFoundError";
import { PlayerLookupService } from "@/backend/player/application/PlayerLookupService";
import { RiotId } from "@/backend/player/domain/RiotId.VO";
import { RiotAccountAdapter } from "./RiotAccountAdapter";

const riotId = Result.unwrap(RiotId.create("플레이어 / 이름", "KR1"));

it.each([
  "ASIA",
  "AMERICAS",
  "EUROPE",
])("%s에서 Riot ID로 계정을 찾으면 응답의 플레이어 정보를 반환한다", async (region) => {
  // Arrange
  const request = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      puuid: "test-puuid",
      gameName: "응답 이름",
      tagLine: "KR2",
    }),
  );
  const adapter = createAdapter(request, { region });

  // Act
  const result = await adapter.findByRiotId(riotId);

  const player = Result.unwrap(result);

  // Assert
  expect(player).toMatchObject({
    puuid: "test-puuid",
    riotId: { name: "응답 이름", tagLine: "KR2" },
  });
  expect(request).toHaveBeenCalledOnce();
  const sentRequest = request.mock.calls[0][0] as Request;

  // Assert
  expect(sentRequest.url).toBe(
    `https://${region.toLowerCase()}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(riotId.name)}/KR1`,
  );
  expect(sentRequest.method).toBe("GET");
  expect(sentRequest.headers.get("X-Riot-Token")).toBe("test-key");
  expect(sentRequest.cache).toBe("no-store");
});

it("응답에서 이름과 태그가 생략되면 검색에 사용한 Riot ID를 유지한다", async () => {
  // Arrange
  const adapter = createAdapter(async () =>
    Response.json({ puuid: "test-puuid" }),
  );

  const player = Result.unwrap(await adapter.findByRiotId(riotId));

  // Act
  const isEqual = player?.riotId.equals(riotId);

  // Assert
  expect(isEqual).toBe(true);
});

it.each([
  {
    body: { puuid: "test-puuid", gameName: "응답 이름" },
    name: "응답 이름",
    tagLine: "KR1",
  },
  {
    body: { puuid: "test-puuid", tagLine: "KR2" },
    name: "플레이어 / 이름",
    tagLine: "KR2",
  },
])("이름이나 태그 하나만 생략되면 해당 값만 요청 값으로 보완한다 (%j)", async ({
  body,
  name,
  tagLine,
}) => {
  const adapter = createAdapter(async () => Response.json(body));

  const player = Result.unwrap(await adapter.findByRiotId(riotId));

  expect(player?.puuid).toBe("test-puuid");
  expect(player?.riotId.name).toBe(name);
  expect(player?.riotId.tagLine).toBe(tagLine);
});

it("Riot이 계정을 찾지 못해 404를 반환하면 조회 결과는 null이다", async () => {
  // Arrange
  const adapter = createAdapter(
    async () => new Response(null, { status: 404 }),
  );

  // Act
  const lookupResult = await adapter.findByRiotId(riotId);

  // Assert
  expect(lookupResult).toEqual(Result.succeed(null));
});

it.each(
  (
    [
      [400, PlayerLookupRequestError],
      [401, PlayerLookupAuthenticationError],
      [403, PlayerLookupAuthenticationError],
      [405, PlayerLookupRequestError],
      [415, PlayerLookupRequestError],
      [429, PlayerLookupRateLimitError],
      [500, PlayerLookupUnavailableError],
      [502, PlayerLookupUnavailableError],
      [503, PlayerLookupUnavailableError],
      [504, PlayerLookupUnavailableError],
    ] as const
  ).map(([status, ErrorClass]) => ({
    status,
    ErrorClass,
    errorName: ErrorClass.name,
  })),
)("Riot 계정 조회가 $status로 실패하면 $errorName을 반환한다", async ({
  status,
  ErrorClass,
}) => {
  // Arrange
  const adapter = createAdapter(async () => new Response(null, { status }));

  // Act
  const lookupResult = await adapter.findByRiotId(riotId);

  // Assert
  expect(lookupResult).toEqual(Result.fail(expect.any(ErrorClass)));
});

it.each([
  null,
  [],
  {},
  { puuid: " " },
  { puuid: "id", gameName: 123 },
  { puuid: "" },
  { puuid: 123 },
  { puuid: "id", gameName: "" },
  { puuid: "id", tagLine: null },
])("계정 정보가 올바르지 않으면 PlayerLookupResponseError를 반환한다 (%j)", async (body) => {
  // Arrange
  const adapter = createAdapter(async () => Response.json(body));

  // Act
  const lookupResult = await adapter.findByRiotId(riotId);

  // Assert
  expect(lookupResult).toEqual(
    Result.fail(expect.any(PlayerLookupResponseError)),
  );
});

it("Riot에 연결하지 못하면 원래 예외를 실패 원인으로 남긴다", async () => {
  // Arrange
  const cause = new Error("network failure");
  const adapter = createAdapter(async () => {
    throw cause;
  });

  // Act
  const lookupResult = await adapter.findByRiotId(riotId);

  // Assert
  expect(lookupResult).toMatchObject({
    error: { cause },
  });
});

it.each([
  { apiKey: "", region: "ASIA" },
  { apiKey: "test-key", region: "INVALID" },
])("조회 설정이 잘못되면 Riot에 요청하기 전에 설정 오류를 반환한다", async (options) => {
  // Arrange
  const request = vi.fn<typeof fetch>();
  const adapter = createAdapter(request, options);

  // Act
  const lookupResult = await adapter.findByRiotId(riotId);

  // Assert
  expect(lookupResult).toEqual(
    Result.fail(expect.any(PlayerLookupConfigurationError)),
  );
  expect(request).not.toHaveBeenCalled();
});

it.each(
  (
    [
      [401, PlayerLookupAuthenticationError],
      [404, PlayerNotFoundError],
      [429, PlayerLookupRateLimitError],
      [503, PlayerLookupUnavailableError],
    ] as const
  ).map(([status, ErrorClass]) => ({
    status,
    ErrorClass,
    errorName: ErrorClass.name,
  })),
)("Riot 응답이 $status이면 서비스에서 $errorName으로 확인할 수 있다", async ({
  status,
  ErrorClass,
}) => {
  // Arrange
  const adapter = createAdapter(async () => new Response(null, { status }));
  const service = new PlayerLookupService(adapter);

  // Act
  const result = await service.findByRiotId(riotId);

  // Assert
  expect(result).toEqual(Result.fail(expect.any(ErrorClass)));
});

it("Riot이 성공으로 응답해도 JSON을 읽을 수 없으면 PlayerLookupResponseError를 반환한다", async () => {
  // Arrange
  const adapter = createAdapter(
    async () => new Response("invalid json", { status: 200 }),
  );

  // Act
  const lookupResult = await adapter.findByRiotId(riotId);

  // Assert
  expect(lookupResult).toEqual(
    Result.fail(expect.any(PlayerLookupResponseError)),
  );
});

it.each([429, 503])("HTTP %i 응답을 자동 재시도하지 않는다", async (status) => {
  // Arrange
  const request = vi
    .fn<typeof fetch>()
    .mockImplementation(async () => new Response(null, { status }));
  const adapter = createAdapter(request);

  // Act
  await adapter.findByRiotId(riotId);

  // Assert
  expect(request).toHaveBeenCalledOnce();
});

it("Riot이 호출을 제한하면 재요청 대기 시간을 서비스 오류에 보존한다", async () => {
  // Arrange
  const adapter = createAdapter(
    async () =>
      new Response(null, { status: 429, headers: { "Retry-After": "120" } }),
  );
  const service = new PlayerLookupService(adapter);

  // Act
  const result = await service.findByRiotId(riotId);

  // Assert
  expect(result).toEqual(Result.fail(expect.any(PlayerLookupRateLimitError)));
  expect(result).toMatchObject({ error: { retryAfter: "120" } });
});

function createAdapter(
  request: typeof fetch,
  options: { apiKey?: string; region?: string } = {},
) {
  return new RiotAccountAdapter({
    apiKey: "test-key",
    region: "ASIA",
    ...options,
    fetch: request,
  });
}
