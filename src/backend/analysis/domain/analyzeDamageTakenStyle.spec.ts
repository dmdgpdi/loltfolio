import { Result } from "@praha/byethrow";
import { expect, it } from "vitest";
import { analyzeDamageTakenStyle } from "./analyzeDamageTakenStyle";
import { InvalidAnalysisValueError } from "./errors/InvalidAnalysisValueError";
import type { DamageTakenRecord } from "./types/DamageTakenRecord.type";

it("받은 피해와 경감량은 각각 확보된 경기로 평균을 내고, 팀 피해 비중은 경기별 비율을 평균 내어 백분율로 표시한다", () => {
  // Arrange
  const records: DamageTakenRecord[] = [
    {
      damageTaken: { status: "AVAILABLE", value: 100 },
      damageMitigated: { status: "NOT_PROVIDED" },
      teamDamageTakenRatio: { status: "AVAILABLE", value: 0.2 },
    },
    {
      damageTaken: { status: "UNKNOWN" },
      damageMitigated: { status: "AVAILABLE", value: 20.5 },
      teamDamageTakenRatio: { status: "AVAILABLE", value: 0.8 },
    },
  ];

  // Act
  const result = analyzeDamageTakenStyle(records);

  // Assert
  expect(result).toEqual(
    Result.succeed({
      matchCount: 2,
      averageDamageTaken: {
        status: "AVAILABLE",
        sampleCount: 1,
        notProvidedCount: 0,
        unknownCount: 1,
        value: 100,
      },
      averageDamageMitigated: {
        status: "AVAILABLE",
        sampleCount: 1,
        notProvidedCount: 1,
        unknownCount: 0,
        value: 20.5,
      },
      averageTeamDamageTakenPercentage: {
        status: "AVAILABLE",
        sampleCount: 2,
        notProvidedCount: 0,
        unknownCount: 0,
        value: 50,
      },
    }),
  );
});

it.each([
  0, 1,
])("팀 피해 비율이 경계값 %s이면 유효한 표본으로 집계하고 백분율로 표시한다", (value) => {
  // Arrange
  const input = zeroRecord();
  Reflect.set(input.teamDamageTakenRatio, "value", value);

  // Act
  const result = analyzeDamageTakenStyle([input]);

  // Assert
  expect(result).toMatchObject({
    value: {
      averageTeamDamageTakenPercentage: {
        status: "AVAILABLE",
        value: value * 100,
      },
    },
  });
});

it("경기가 없거나 모든 값이 미제공이면 경기 수를 구분하고 피해 지표는 계산하지 않는다", () => {
  // Arrange
  const input = zeroRecord();

  for (const key of Object.keys(input)) {
    Reflect.set(input, key, { status: "NOT_PROVIDED" });
  }

  // Act
  const empty = analyzeDamageTakenStyle([]);
  const missing = analyzeDamageTakenStyle([input]);

  if (Result.isFailure(empty)) {
    throw empty.error;
  }

  if (Result.isFailure(missing)) {
    throw missing.error;
  }

  // Assert
  expect(empty.value.matchCount).toBe(0);
  expect(missing.value.matchCount).toBe(1);
  expect(JSON.stringify(empty.value)).not.toContain('"status":"AVAILABLE"');
  expect(JSON.stringify(missing.value)).not.toContain('"status":"AVAILABLE"');
});

it("피해 분석 결과는 중첩 값까지 변경할 수 없고, 경기 기록을 바꿔 다시 분석해도 기존 결과를 유지한다", () => {
  // Arrange
  const input = zeroRecord();

  // Act
  const result = analyzeDamageTakenStyle([input]);

  if (Result.isFailure(result)) {
    throw result.error;
  }

  const before = JSON.stringify(result.value);
  Reflect.set(input.damageTaken, "value", 1);
  analyzeDamageTakenStyle([input]);

  // Assert
  expectFrozen(result.value);
  expect(JSON.stringify(result.value)).toBe(before);
});

it.each([
  -0.1,
  1.1,
  NaN,
  Infinity,
])("팀 피해 비율 %s가 0에서 1 사이의 유한한 수가 아니면 InvalidAnalysisValueError를 반환한다", (value) => {
  // Arrange
  const record: DamageTakenRecord = {
    damageTaken: { status: "NOT_PROVIDED" },
    damageMitigated: { status: "NOT_PROVIDED" },
    teamDamageTakenRatio: { status: "AVAILABLE", value },
  };

  // Act
  const result = analyzeDamageTakenStyle([record]);

  // Assert
  expect(result).toEqual(Result.fail(expect.any(InvalidAnalysisValueError)));
});

it.each([
  "damageTaken",
  "damageMitigated",
  "teamDamageTakenRatio",
] as const)("확보된 %s에 음수를 입력하면 InvalidAnalysisValueError를 반환한다", (key) => {
  // Arrange
  const input = zeroRecord();
  Reflect.set(input[key], "value", -1);

  // Act
  const result = analyzeDamageTakenStyle([input]);

  // Assert
  expect(result).toEqual(Result.fail(expect.any(InvalidAnalysisValueError)));
});

/** @description 모든 원천이 실제 0으로 확보된 입력이며 각 테스트가 독립적으로 변경한다. */
function zeroRecord(): DamageTakenRecord {
  return {
    damageTaken: { status: "AVAILABLE", value: 0 },
    damageMitigated: { status: "AVAILABLE", value: 0 },
    teamDamageTakenRatio: { status: "AVAILABLE", value: 0 },
  };
}

/** @description 반환 그래프 전체를 확인해 중첩 지표의 런타임 불변성 누락을 검출한다. */
function expectFrozen(value: unknown): void {
  if (value === null || typeof value !== "object") {
    return;
  }

  expect(Object.isFrozen(value)).toBe(true);

  for (const child of Object.values(value)) {
    expectFrozen(child);
  }
}
