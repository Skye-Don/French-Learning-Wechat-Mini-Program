#!/bin/bash
# 用 CloudBase CLI 部署全部云函数（无需微信开发者工具）
#
# 前置：
#   1. npm install -g @cloudbase/cli
#   2. tcb login --apiKeyId <SecretId> --apiKey <SecretKey>
#      （或用微信公众平台方式扫码登录那个绑了小程序的账号）
#   3. tcb env use skyeapp-d4g7ivrabe7822734
#
# 为什么必须用 --install-dependency true：
#   Nodejs22 不支持云端装依赖，但用 false 时 CLI 不会把 node_modules 打进包，
#   函数启动时 require('wx-server-sdk') 失败，报 "0 code exit unexpected" / 443。
#   实测 --install-dependency true 能让云端装依赖（CodeSize 从 17KB → 8.88MB），
#   函数恢复正常。运行时显示 Nodejs20.19 属正常（云端会自行选择）。
set -e
ENV_ID="${TCB_ENV_ID:-skyeapp-d4g7ivrabe7822734}"
for fn in auth study corpus admin; do
  echo "=== 部署 $fn ==="
  tcb fn deploy "$fn" \
    --dir "cloudfunctions/$fn" \
    --install-dependency true \
    --force
done
echo "全部部署完成。用 tcb fn list 确认状态为 Active。"
