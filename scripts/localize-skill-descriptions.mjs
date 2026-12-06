import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @description 기존 스킬 본문과 호출 정책을 보존하고 지정한 YAML 설명 필드만 한국어로 교체한다. */
function replaceDescription(
  content,
  key,
  description,
  frontmatterOnly = false,
) {
  const match = frontmatterOnly
    ? content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
    : null;
  if (frontmatterOnly && !match) throw new Error("Missing skill frontmatter");
  const section = frontmatterOnly ? match[1] : content;
  const lines = section.split("\n");
  const start = lines.findIndex((line) =>
    line.trimStart().startsWith(`${key}:`),
  );
  if (start < 0) throw new Error(`Missing description field: ${key}`);
  const indent = lines[start].match(/^\s*/)[0];
  let end = start + 1;
  while (
    end < lines.length &&
    (lines[end].trim() === "" || lines[end].startsWith(`${indent} `))
  )
    end += 1;
  lines.splice(
    start,
    end - start,
    `${indent}${key}: ${JSON.stringify(description)}`,
  );
  const translated = lines.join("\n");
  return frontmatterOnly
    ? content.replace(match[0], () => `---\n${translated}\n---`)
    : translated;
}

const projectRoot = new URL("../", import.meta.url);
const descriptions = JSON.parse(
  readFileSync(new URL("skill-descriptions.ko.json", import.meta.url), "utf8"),
);
let updated = 0;
for (const [directory, entry] of Object.entries(descriptions)) {
  const skill = new URL(`.agents/skills/${directory}/SKILL.md`, projectRoot);
  if (!existsSync(skill)) continue;
  const before = readFileSync(skill, "utf8");
  const after = replaceDescription(
    before,
    "description",
    entry.description,
    true,
  );
  if (after !== before) {
    writeFileSync(skill, after);
    updated += 1;
  }
  const metadata = new URL(
    `.agents/skills/${directory}/agents/openai.yaml`,
    projectRoot,
  );
  if (!existsSync(metadata)) continue;
  const metadataBefore = readFileSync(metadata, "utf8");
  const metadataAfter = replaceDescription(
    metadataBefore,
    "short_description",
    entry.shortDescription,
  );
  if (metadataAfter !== metadataBefore) writeFileSync(metadata, metadataAfter);
}
console.log(
  `Localized ${updated} installed skill descriptions in ${fileURLToPath(projectRoot)}`,
);
