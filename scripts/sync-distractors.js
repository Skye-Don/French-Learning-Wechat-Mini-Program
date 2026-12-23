/**
 * 云端闪卡干扰项同步（V1.1.7 四选一）
 *
 * 作用：把 scripts/seed/flashcards.json 里新加的 distractors 字段
 *       幂等地写入云端 flashcards 集合的已有文档。
 *
 * 与 sync-cloud.js 的区别：
 *   sync-cloud.js 的 importSeed 是「只增不删」——已存在的 _id 会跳过，
 *   所以新加的 distractors 字段进不去云端。本脚本专门做「字段级更新」。
 *
 * 用法：
 *   node scripts/sync-distractors.js            # 同步全部
 *   node scripts/sync-distractors.js --dry      # 只看要改哪些，不写入
 *
 * 密钥：自动读 ~/.francetude-cloudbase.json，或环境变量
 *       TCB_SECRET_ID / TCB_SECRET_KEY / TCB_ENV_ID / TCB_REGION
 */
'use strict'

const path = require('path')
const fs = require('fs')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()
const ENV_ID = KEY.envId
const REGION = KEY.region
const DRY = process.argv.includes('--dry')

function loadSDK() {
  const candidates = [
    '@cloudbase/node-sdk',
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'node_modules', '@cloudbase', 'node-sdk'),
  ]
  for (const c of candidates) {
    try { return require(c) } catch (e) { /* next */ }
  }
  throw new Error('找不到 @cloudbase/node-sdk，请在 scripts/ 目录执行 npm install')
}

async function main() {
  const seedFile = path.join(__dirname, 'seed', 'flashcards.json')
  const rows = JSON.parse(fs.readFileSync(seedFile, 'utf8'))
  const withDist = rows.filter((r) => Array.isArray(r.distractors) && r.distractors.length === 3)

  console.log(`\n环境：${ENV_ID}　地域：${REGION}`)
  console.log(`密钥来源：${KEY.source}`)
  console.log(`本地闪卡 ${rows.length} 张，其中带 distractors 的 ${withDist.length} 张`)
  if (DRY) console.log('【dry-run 模式】只统计，不写入云端\n')

  const tcb = loadSDK()
  const app = tcb.init({
    env: ENV_ID,
    secretId: KEY.secretId,
    secretKey: KEY.secretKey,
    region: REGION,
  })
  const db = app.database()
  const coll = db.collection('flashcards')

  /* 1) 拉云端现有 _id，判断哪些需要更新 */
  const existing = new Set()
  const PAGE = 100
  for (let skip = 0; ; skip += PAGE) {
    const res = await coll.field({ _id: true }).skip(skip).limit(PAGE).get()
    if (!res.data.length) break
    res.data.forEach((d) => existing.add(d._id))
    if (res.data.length < PAGE) break
  }
  console.log(`云端闪卡 ${existing.size} 张`)

  const todo = withDist.filter((r) => existing.has(r._id))
  const missing = withDist.filter((r) => !existing.has(r._id))
  console.log(`需要更新 distractors：${todo.length} 张`)
  if (missing.length) {
    console.log(`云端缺失（需先跑 sync-cloud.js 导入）：${missing.length} 张 → ${missing.slice(0, 8).map((m) => m._id).join(', ')}${missing.length > 8 ? ' …' : ''}`)
  }

  if (DRY || !todo.length) {
    console.log('\n[结束] 未写入云端。\n')
    return
  }

  /* 2) 批量更新（每批 20，失败不中断） */
  const BATCH = 20
  let done = 0
  let failed = 0
  for (let i = 0; i < todo.length; i += BATCH) {
    const chunk = todo.slice(i, i + BATCH)
    await Promise.all(
      chunk.map((doc) =>
        coll
          .where({ _id: doc._id })
          .update({ data: { distractors: doc.distractors } })
          .catch((e) => {
            failed++
            console.log(`\n  ! ${doc._id} 更新失败：${e.message || e}`)
          })
      )
    )
    done = Math.min(i + BATCH, todo.length)
    process.stdout.write(`  ↻ 已更新 ${done}/${todo.length}\r`)
  }
  console.log(`\n  ↻ 更新完成：成功 ${todo.length - failed} / 失败 ${failed}`)

  /* 3) 校验 */
  const check = await coll.where({ distractors: db.command.exists(true) }).count()
  const total = await coll.count()
  console.log(`\n[校验] 云端闪卡 ${total.total} 张，其中带 distractors 的 ${check.total} 张`)
  console.log('\n[完成] 干扰项已同步到云端。\n')
}

main().catch((e) => {
  console.error('\n[失败]', e && e.message ? e.message : e)
  process.exit(1)
})
