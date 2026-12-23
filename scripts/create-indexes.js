/**
 * 批量创建数据库索引
 *
 * 用法：
 *   export TCB_SECRET_ID=你的SecretId
 *   export TCB_SECRET_KEY=你的SecretKey
 *   node create-indexes.js
 *
 * 为什么单独一个脚本：@cloudbase/node-sdk 没有暴露建索引的接口，
 * 只能走 CloudBase 的 HTTP API（UpdateIndex），这里手写了 TC3 签名。
 */
const crypto = require('crypto')
const https = require('https')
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

const INDEXES = [
  ['authentic_corpora','idx_review_status',[{name:'review_status',direction:'1'}]],
  ['authentic_corpora','idx_source_type',[{name:'source_type',direction:'1'}]],
  ['authentic_corpora','idx_cefr_level',[{name:'cefr_level',direction:'1'}]],
  ['authentic_corpora','idx_topic_tags',[{name:'topic_tags',direction:'1'}]],
  ['authentic_corpora','idx_publish_date',[{name:'publish_date',direction:'-1'}]],
  ['flashcards','idx_lesson_id',[{name:'lesson_id',direction:'1'}]],
  ['flashcards','idx_status_level_topic',[{name:'status',direction:'1'},{name:'level',direction:'1'},{name:'topic',direction:'1'}]],
  ['authentic_corpora','idx_status_cefr_topic',[{name:'status',direction:'1'},{name:'cefr_level',direction:'1'},{name:'topic',direction:'1'}]],
  ['lessons','idx_level_order',[{name:'level',direction:'1'},{name:'order',direction:'1'}]],
  ['checkins','idx_openid_date',[{name:'openid',direction:'1'},{name:'date',direction:'1'}]],
  ['flashcard_progress','idx_openid_card',[{name:'openid',direction:'1'},{name:'card_id',direction:'1'}]],
  ['learning_records','idx_openid_created',[{name:'openid',direction:'1'},{name:'created_at',direction:'-1'}]],
]

function sign(secretId, secretKey, service, host, action, body, timestamp) {
  const date = new Date(timestamp*1000).toISOString().slice(0,10)
  const payload = JSON.stringify(body)
  const canonicalRequest = ['POST','/','',`content-type:application/json\nhost:${host}\n`, 'content-type;host', crypto.createHash('sha256').update(payload).digest('hex')].join('\n')
  const scope = `${date}/${service}/tc3_request`
  const stringToSign = ['TC3-HMAC-SHA256', timestamp, scope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n')
  const kDate = crypto.createHmac('sha256','TC3'+secretKey).update(date).digest()
  const kService = crypto.createHmac('sha256',kDate).update(service).digest()
  const kSigning = crypto.createHmac('sha256',kService).update('tc3_request').digest()
  const signature = crypto.createHmac('sha256',kSigning).update(stringToSign).digest('hex')
  return `TC3-HMAC-SHA256 Credential=${secretId}/${scope}, SignedHeaders=content-type;host, Signature=${signature}`
}

function req(action, body) {
  return new Promise((resolve) => {
    const ts = Math.floor(Date.now()/1000)
    const payload = JSON.stringify(body)
    const auth = sign(sid, skey, 'tcb', HOST, action, body, ts)
    const r = https.request({ hostname: HOST, path: '/', method: 'POST', headers: {
      'Content-Type':'application/json', 'Host':HOST, 'X-TC-Action':action,
      'X-TC-Version':'2018-06-08','X-TC-Timestamp':String(ts),'X-TC-Region':REGION,
      'Authorization':auth, 'Content-Length':Buffer.byteLength(payload)
    }}, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve({status:res.statusCode, body:d})) })
    r.on('error', e=>resolve({status:0, body:String(e.message)}))
    r.write(payload); r.end()
  })
}

;(async()=>{
  for (const [coll, name, keys] of INDEXES) {
    const res = await req('UpdateIndex', { EnvId: ENV, CollectionName: coll, CreateIndexes: [{ Name: name, Keys: keys, Unique: false }] })
    let j = {}
    try { j = JSON.parse(res.body) } catch(e){}
    const err = j.Response && j.Response.Error
    if (!err) console.log(`  + ${coll}.${name}`)
    else if (/exist|Duplicate/i.test(err.Message||'')) console.log(`  · ${coll}.${name} 已存在`)
    else console.log(`  ! ${coll}.${name}: ${(err.Code||'')} ${(err.Message||'').slice(0,80)}`)
  }
})()
