#!/usr/bin/env bash
# @description 공식 gstack을 고정 커밋에서 프로젝트 한정 Codex 스킬로 설치한다.
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
gstack_dir="$project_root/.claude/skills/gstack"
export PATH="$project_root/node_modules/.bin:$PATH"

if [ ! -x "$project_root/node_modules/.bin/bun" ]; then
  echo "Run pnpm install to install the project Bun dependency first." >&2
  exit 1
fi
gstack_revision="905a8917c62ab39b13b3b05160fe8b9ab04ce75a"
gstack_repository="https://github.com/garrytan/gstack.git"

if [ ! -e "$gstack_dir" ]; then
  mkdir -p "$(dirname "$gstack_dir")"
  git clone --no-checkout --filter=blob:none "$gstack_repository" "$gstack_dir"
  git -C "$gstack_dir" fetch --depth 1 origin "$gstack_revision"
  git -C "$gstack_dir" checkout --detach "$gstack_revision"
fi

if [ ! -d "$gstack_dir/.git" ] ||
  [ "$(git -C "$gstack_dir" remote get-url origin)" != "$gstack_repository" ] ||
  [ "$(git -C "$gstack_dir" rev-parse HEAD)" != "$gstack_revision" ]; then
  echo "gstack source does not match the pinned official checkout: $gstack_dir" >&2
  echo "Inspect the existing directory before installing; it was not replaced." >&2
  exit 1
fi

cd "$gstack_dir"
# 프로젝트 Bun을 사용하고 전역 Bun·선택적 coreutils 설치는 하지 않는다.
# .claude/skills 아래의 원본에서 Codex만 선택하면 .agents/skills에 런타임과 스킬을 생성한다.
GSTACK_INSTALL_BUN=0 GSTACK_SKIP_COREUTILS=1 ./setup --host codex --pack core --no-team

node "$project_root/scripts/localize-skill-descriptions.mjs"
