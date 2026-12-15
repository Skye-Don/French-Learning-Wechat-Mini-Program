/**
 * 创建 CloudBase 数据库集合
 *
 * 为什么需要：node-sdk 没有暴露建集合接口，只能走 CloudBase HTTP API
 * （CreateCollection），这里复用 create-indexes.js 的 TC3 签名实现。
 *
 * 用法：
 *   node scripts/create-collection.js alphabet_letters
 *   node scripts/create-collection.js alphabet_letters flashcard_progress   # 多个
 *   node scripts/create-collection.js --check alphabet_letters             # 只查
 */
'use strict'

const path = require('path')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()
const sid = KEY.secretId
const skey = KEY.secretKey
const ENV = KEY.envId
const REGION = KEY.region
const HOST = 'tcb-api.tencentcloudapi.com'

if (!sid || !skey) {
  console.error('缺少密钥：请配置 ~/.francetude-cloudbase.json 或设置 TCB_SECRET_ID / TCB_SECRET_KEY')
  process.exit(1)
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

function req(action, body) {
  return new Promise((resolve) => {
    const ts = Math.floor(Date.now() / 1000)
    const payload = JSON.stringify(body)
    const auth = sign(sid, skey, 'tcb', HOST, action, body, ts)
    const r = https.request({
      hostname: HOST, path: '/', method: 'POST', headers: {
        'Content-Type': 'application/json', Host: HOST, 'X-TC-Action': action,
        'X-TC-Version': '2018-06-08', 'X-TC-Timestamp': String(ts), 'X-TC-Region': REGION,
        Authorization: auth, 'Content-Length': Buffer.byteLength(payload),
      },
    }, (res) => {
      let d = ''
      res.on('data', (c) => { d += c })
      res.on('end', () => resolve({ status: res.statusCode, body: d }))
    })
    r.on('error', (e) => resolve({ status: 0, body: String(e.message) }))
    r.write(payload)
    r.end()
  })
}

/* 用 SDK 的 db.createCollection —— 它走的是正确的内部接口。
   （此前试过 CloudBase HTTP API 的 CreateCollection，返回「成功」但集合并不存在。） */
const tcb = require(path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'))
const app = tcb.init({
  env: KEY.envId, secretId: KEY.secretId, secretKey: KEY.secretKey, region: KEY.region,
})
const db = app.database()

;(async () => {
  const args = process.argv.slice(2)
  const checkOnly = args.includes('--check')
  const names = args.filter((a) => !a.startsWith('--'))

  if (!names.length) {
    console.error('用法：node scripts/create-collection.js [--check] <集合名> [更多...]')
    process.exit(1)
  }

  for (const name of names) {
    if (checkOnly) {
      try {
        const res = await db.collection(name).limit(1).get()
        console.log(`  ✓ ${name} 已存在（读到 ${(res.data || []).length} 条）`)
      } catch (e) {
        console.log(`  ✗ ${name} 不存在`)
      }
      continue
    }

    try {
      await db.createCollection(name)
      console.log(`  + ${name} 创建成功`)
    } catch (e) {
      const code = String(e.code || '')
      const msg = String(e.message || e)
      /* 只有「集合已存在」才算成功。
         注意不能用 /exist/i 匹配整条消息 —— 环境不存在的报错里同样含 Exist。 */
      if (code === 'DATABASE_COLLECTION_EXIST' || /collection.*already|already.*collection/i.test(msg)) {
        console.log(`  · ${name} 已存在`)
      } else {
        console.log(`  ! ${name}: ${code} ${msg.slice(0, 100)}`)
      }
    }
  }
})()
