#!/usr/bin/env node
/**
 * 恢复/设置 admin 云函数教师口令环境变量
 *
 * 口令来自项目外本地文件 ~/.francetude-admin-env.json（权限 600），
 * 绝不写进代码/仓库/对话。通过 CloudBase UpdateFunctionConfiguration API
 * 把 FR_ADMIN_PW / FR_ADMIN_SUPER_PW 注入云端 admin 函数并同步发布。
 *
 * 用法：
 *   node scripts/set-admin-env.js              # 设置环境变量并发布
 *   node scripts/set-admin-env.js --csv "..."  # 指定云密钥 CSV
 */
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const https = require('https')

const ENV_FILE = path.join(require('os').homedir(), '.francetude-admin-env.json')
const CSV_DEFAULT = '/root/uploads/wb-agentserver-3f97adb4-1be0-4889-a518-99cd331fe48a-uploads-1797826/SecretKey (1).csv'
const ENV_ID = 'skyeapp-d4g7ivrabe7822734'
const REGION = 'ap-shanghai'
const HOST = 'tcb.tencentcloudapi.com'

function loadKey() {
  let sid = process.env.TCB_SECRET_ID
  let skey = process.env.TCB_SECRET_KEY
  if (!sid || !skey) {
    const i = process.argv.indexOf('--csv')
    const csv = (i > -1 && process.argv[i + 1]) ? process.argv[i + 1] : CSV_DEFAULT
    const cells = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/)[1].split(',').map((c) => c.replace(/^"|"$/g, '').trim())
    sid = sid || cells[0]
    skey = skey || cells[1]
  }
  return { sid, skey }
}

function sign(secretId, secretKey, service, host, action, body, timestamp) {
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10)
  const payload = JSON.stringify(body)
  const canonicalRequest = ['POST', '/', '', `content-type:application/json\nhost:${host}\n`, 'content-type;host',
    crypto.createHash('sha256').update(payload).digest('hex')].join('\n')
  const scope = `${date}/${service}/tc3_request`
  const stringToSign = ['TC3-HMAC-SHA256', timestamp, scope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n')
  const kDate = crypto.createHmac('sha256', 'TC3' + secretKey).update(date).digest()
  const kService = crypto.createHmac('sha256', kDate).update(service).digest()
  const kSigning = crypto.createHmac('sha256', kService).update('tc3_request').digest()
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex')
  return `TC3-HMAC-SHA256 Credential=${secretId}/${scope}, SignedHeaders=content-type;host, Signature=${signature}`
}

function req(credentials, action, body) {
  return new Promise((resolve) => {
    const ts = Math.floor(Date.now() / 1000)
    const payload = JSON.stringify(body)
    const auth = sign(credentials.sid, credentials.skey, 'tcb', HOST, action, body, ts)
    const r = https.request({
      hostname: HOST, path: '/', method: 'POST',
      headers: {
        'Content-Type': 'application/json', 'Host': HOST, 'X-TC-Action': action,
        'X-TC-Version': '2018-06-08', 'X-TC-Timestamp': String(ts), 'X-TC-Region': REGION,
        'Authorization': auth, 'Content-Length': Buffer.byteLength(payload),
      },
    }, res => {
      let d = ''
      res.on('data', c => d += c)
      res.on('end', () => resolve({ status: res.statusCode, body: d }))
    })
    r.on('error', e => resolve({ status: 0, body: String(e.message) }))
    r.write(payload)
    r.end()
  })
}

async function main() {
  const cfg = JSON.parse(fs.readFileSync(ENV_FILE, 'utf8'))
  if (!cfg.FR_ADMIN_PW || !cfg.FR_ADMIN_SUPER_PW) {
    throw new Error(`口令文件 ${ENV_FILE} 缺少 FR_ADMIN_PW / FR_ADMIN_SUPER_PW`)
  }
  const credentials = loadKey()
  const variables = [
    { Key: 'FR_ADMIN_PW', Value: cfg.FR_ADMIN_PW },
    { Key: 'FR_ADMIN_SUPER_PW', Value: cfg.FR_ADMIN_SUPER_PW },
  ]
  const body = {
    EnvId: ENV_ID,
    FunctionName: 'admin',
    Environment: { Variables: variables },
    Publish: 'TRUE',
  }
  const res = await req(credentials, 'UpdateFunctionConfiguration', body)
  let j = {}
  try { j = JSON.parse(res.body) } catch (e) {}
  const err = j.Response && j.Response.Error
  if (err) {
    console.error('[失败]', err.Code, err.Message)
    process.exit(1)
  }
  console.log('[OK] admin 云函数环境变量已设置并同步发布 (FR_ADMIN_PW, FR_ADMIN_SUPER_PW)')
  console.log('     RequestId:', j.Response && j.Response.RequestId)
}

main().catch((e) => { console.error('[致命错误]', e); process.exit(1) })
