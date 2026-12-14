/**
 * 云开发密钥加载器（项目内通用）
 *
 * 优先级：
 *   1. 环境变量 TCB_SECRET_ID / TCB_SECRET_KEY（临时覆盖用）
 *   2. 用户主目录下的固化配置 ~/.francetude-cloudbase.json（持久使用，不进代码包）
 *
 * 该配置文件放在项目【外】，不会被小程序 CI 打包，也不会进 git。
 */
'use strict'

const fs = require('fs')
const path = require('path')

const KEY_FILE = path.join(require('os').homedir(), '.francetude-cloudbase.json')

function loadCloudKey() {
  let secretId = process.env.TCB_SECRET_ID
  let secretKey = process.env.TCB_SECRET_KEY
  let envId = process.env.TCB_ENV_ID
  let region = process.env.TCB_REGION
  let source = '环境变量'

  if (!secretId || !secretKey) {
    if (fs.existsSync(KEY_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'))
      secretId = secretId || cfg.secretId
      secretKey = secretKey || cfg.secretKey
      envId = envId || cfg.envId
      region = region || cfg.region
      source = '固化配置 ' + KEY_FILE
    }
  }

  return {
    secretId,
    secretKey,
    envId: envId || 'skyeapp-d4g7ivrabe7822734',
    region: region || 'ap-shanghai',
    source,
  }
}

module.exports = { loadCloudKey, KEY_FILE }
