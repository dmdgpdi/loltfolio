import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

/** @description 프로젝트 별칭을 맞추고 로컬 설치한 외부 gstack 테스트를 프로젝트 검증에서 제외한다. */
export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude,
      ".claude/skills/gstack/**",
      ".agents/skills/gstack*/**",
    ],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
