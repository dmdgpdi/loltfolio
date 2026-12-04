import { Result } from "@praha/byethrow";
import { expect, it } from "vitest";
import { PlayerNameRequiredError } from "./errors/PlayerNameRequiredError";
import { TagLineRequiredError } from "./errors/TagLineRequiredError";
import { RiotId } from "./RiotId.VO";

it("이름과 태그라인으로 Riot ID를 생성한다", () => {
  // Arrange
  const name = "Hide on bush";
  const tagLine = "KR1";

  // Act
  const result = RiotId.create(name, tagLine);
  const riotId = Result.unwrap(result);

  // Assert
  expect(Result.isSuccess(result)).toBe(true);
  expect(riotId.name).toBe("Hide on bush");
  expect(riotId.tagLine).toBe("KR1");
});

it("공백뿐인 값은 거부하지만 유효한 이름과 태그의 앞뒤 공백은 보존한다", () => {
  const riotId = Result.unwrap(RiotId.create(" Hide on bush ", " KR1 "));

  expect(riotId.name).toBe(" Hide on bush ");
  expect(riotId.tagLine).toBe(" KR1 ");
});

it.each([
  {
    title: "이름과 태그라인이 모두 같으면 같은 Riot ID로 판단한다",
    name: "Hide on bush",
    tagLine: "KR1",
    expected: true,
  },
  {
    title: "태그라인이 같아도 이름이 다르면 다른 Riot ID로 판단한다",
    name: "Other player",
    tagLine: "KR1",
    expected: false,
  },
  {
    title: "이름이 같아도 태그라인이 다르면 다른 Riot ID로 판단한다",
    name: "Hide on bush",
    tagLine: "KR2",
    expected: false,
  },
  {
    title: "이름의 대소문자가 다르면 다른 Riot ID로 판단한다",
    name: "hide on bush",
    tagLine: "KR1",
    expected: false,
  },
  {
    title: "태그라인의 대소문자가 다르면 다른 Riot ID로 판단한다",
    name: "Hide on bush",
    tagLine: "kr1",
    expected: false,
  },
  {
    title: "이름의 앞뒤 공백이 다르면 다른 Riot ID로 판단한다",
    name: " Hide on bush ",
    tagLine: "KR1",
    expected: false,
  },
  {
    title: "태그라인의 앞뒤 공백이 다르면 다른 Riot ID로 판단한다",
    name: "Hide on bush",
    tagLine: " KR1 ",
    expected: false,
  },
])("$title", ({ name, tagLine, expected }) => {
  // Arrange
  const riotId = Result.unwrap(RiotId.create("Hide on bush", "KR1"));

  // Act
  const isEqual = riotId.equals(Result.unwrap(RiotId.create(name, tagLine)));

  // Assert
  expect(isEqual).toBe(expected);
});

it("생성한 값은 런타임에서도 변경할 수 없다", () => {
  // Arrange
  const riotId = Result.unwrap(RiotId.create("Hide on bush", "KR1"));

  // Act
  const nameChanged = Reflect.set(riotId, "name", "Other player");
  const tagLineChanged = Reflect.set(riotId, "tagLine", "KR2");

  // Assert
  expect(nameChanged).toBe(false);
  expect(tagLineChanged).toBe(false);
  expect(riotId.name).toBe("Hide on bush");
  expect(riotId.tagLine).toBe("KR1");
});

it.each([
  "",
  " ",
  "   ",
  "\t\n",
])("플레이어 이름이 비어 있거나 공백뿐이면 PlayerNameRequiredError를 반환한다 (%j)", (name) => {
  // Arrange: 테스트 인자와 명시한 입력을 사용한다.

  // Act
  const result = RiotId.create(name, "KR1");

  // Assert
  expect(result).toEqual(Result.fail(expect.any(PlayerNameRequiredError)));
});

it.each([
  "",
  " ",
  "   ",
  "\t\n",
])("태그라인이 비어 있거나 공백뿐이면 TagLineRequiredError를 반환한다 (%j)", (tagLine) => {
  // Arrange: 테스트 인자와 명시한 입력을 사용한다.

  // Act
  const result = RiotId.create("Hide on bush", tagLine);

  // Assert
  expect(result).toEqual(Result.fail(expect.any(TagLineRequiredError)));
});
