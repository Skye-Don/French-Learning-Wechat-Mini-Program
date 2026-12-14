#!/usr/bin/env bash
#
# 恢复被清理掉的重型依赖
#
# 为什么需要这个：
#   scripts/node_modules 有 300MB（miniprogram-ci 拉了整套 Babel/SWC/sass/jimp），
#   云函数各自的一份 node_modules 又是 4×41MB。
#   这些都不进小程序代码包（ci.js 的 ignores 已排除），云函数部署时也在云端装依赖，
#   所以本地产物属于「随时可重建」而非「必须常驻」。
#
#   日常开发/上传不需要它们；只在要跑上传或云端脚本时才恢复。
#
# 用法：
#   bash scripts/restore-deps.sh          # 恢复 scripts 依赖（上传/运维用）
#   bash scripts/restore-deps.sh --full   # 连 4 个云函数的依赖一起恢复（一般不需要）
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> 恢复 scripts/node_modules（miniprogram-ci + cloudbase sdk）"
cd "$ROOT/scripts"
npm install --no-audit --no-fund --loglevel=error

# @swc/core 会装 musl 与 gnu 两个平台变体，只留本机的（省 60MB）
if [ -d node_modules/@swc/core-linux-x64-musl ] && ldd --version 2>&1 | grep -qi "glibc"; then
  echo "==> 移除 musl 平台变体（本机为 glibc，省 ~60MB）"
  rm -rf node_modules/@swc/core-linux-x64-musl
fi

if [ "${1:-}" = "--full" ]; then
  echo "==> 恢复云函数本地依赖（一般不需要，部署时云端会装）"
  for fn in admin auth corpus study; do
    echo "  - $fn"
    (cd "$ROOT/cloudfunctions/$fn" && npm install --no-audit --no-fund --loglevel=error)
  done
fi

echo
echo "完成。当前占用："
du -sh "$ROOT" 2>/dev/null || true
