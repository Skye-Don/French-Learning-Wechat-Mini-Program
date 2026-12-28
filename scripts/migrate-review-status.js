#!/usr/bin/env node
/**
 * 审核状态迁移（V1.1.7 单层审核简化）
 *
 * 背景：旧版审核是多层的
 *   draft → collected → authenticity_check → expert_review → culture_review → copyright_check → published
 * 管理员只有一人，无需多层；新状态收敛为 4 态：
 *   draft / pending / published / archived
 *
 * 本脚本把云端 authentic_corpora 里所有「旧中间态」统一映射为 pending：
 *   collected / authenticity_check / expert_review / culture_review / copyright_check → pending
 *   draft / published / archived 保持不变
 *   archived 里再删除 = 物理删除（remove），本脚本不删任何数据。
 *
 * 幂等：重复执行不会造成额外变化；每批写入带审计日志。
 *
 * 用法：
 *   node scripts/migrate-review-status.js --dry     # 只看分布与待改清单，不写入
 *   node scripts/migrate-review-status.js --csv "/path/to/SecretKey.csv"
 *                                                   # 执行迁移（密钥从 CSV 读）
 *   也可设环境变量 TCB_SECRET_ID / TCB_SECRET_KEY / TCB_ENV_ID / TCB_REGION 覆盖。
 *
 * 密钥只在运行时读取，不写进脚本/仓库。CSV 格式：第一行表头 SecretId,SecretKey，第二行值。
 */
'use strict'

const path = require('path')
const fs = require('fs')

/* ---------- 密钥：环境变量优先，其次 CSV ---------- */
const CSV_DEFAULT = '/root/uploads/wb-agentserver-3f97adb4-1be0-4889-a518-99cd331fe48a-uploads-1797826/SecretKey (1).csv'

function csvArg() {
  const i = process.argv.indexOf('--csv')
  if (i > -1 && process.argv[i + 1]) return process.argv[i + 1]
  return CSV_DEFAULT
}

function loadKey() {
  let secretId = process.env.TCB_SECRET_ID
  let secretKey = process.env.TCB_SECRET_KEY
  if (!secretId || !secretKey) {
    const csv = csvArg()
    if (!fs.existsSync(csv)) {
      throw new Error(`找不到密钥 CSV：${csv}（或用 --csv 指定 / 设环境变量）`)
    }
    const lines = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/)
    const cells = lines[1].split(',').map((c) => c.replace(/^"|"$/g, '').trim())
    secretId = secretId || cells[0]
    secretKey = secretKey || cells[1]
  }
  return {
    secretId,
    secretKey,
    envId: process.env.TCB_ENV_ID || 'skyeapp-d4g7ivrabe7822734',
    region: process.env.TCB_REGION || 'ap-shanghai',
  }
}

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

/* ---------- 状态映射 ---------- */
const TO_PENDING = [
  'collected',
  'authenticity_check',
  'expert_review',
  'culture_review',
  'copyright_check',
]
const KEEP = ['draft', 'pending', 'published', 'archived']
const MAP = {}
TO_PENDING.forEach((s) => { MAP[s] = 'pending' })

const DRY = process.argv.includes('--dry')

async function main() {
  const KEY = loadKey()
  console.log(`\n环境：${KEY.envId}　地域：${KEY.region}`)
  console.log(`密钥来源：${process.env.TCB_SECRET_ID ? '环境变量' : 'CSV ' + csvArg()}`)
  if (DRY) console.log('【dry-run】只统计，不写入云端\n')

  const tcb = loadSDK()
  const app = tcb.init({
    env: KEY.envId,
    secretId: KEY.secretId,
    secretKey: KEY.secretKey,
    region: KEY.region,
  })
  const db = app.database()
  const coll = db.collection('authentic_corpora')

  /* 1) 拉全量（只取必要字段），统计状态分布 */
  const rows = []
  const PAGE = 100
  for (let skip = 0; ; skip += PAGE) {
    const res = await coll.field({ review_status: true, original_text: true }).skip(skip).limit(PAGE).get()
    if (!res.data.length) break
    rows.push(...res.data)
    if (res.data.length < PAGE) break
  }
  console.log(`云端语料总数：${rows.length}`)

  const dist = {}
  rows.forEach((r) => {
    const s = r.review_status || '(无状态)'
    dist[s] = (dist[s] || 0) + 1
  })
  console.log('\n[迁移前] 状态分布：')
  Object.keys(dist).sort().forEach((s) => {
    const flag = TO_PENDING.indexOf(s) > -1 ? '  → 将改为 pending' : (KEEP.indexOf(s) > -1 ? '  (保持)' : '  → 未知状态，将改为 pending')
    console.log(`  ${s.padEnd(20)} ${String(dist[s]).padStart(4)}${flag}`)
  })

  const todo = rows.filter((r) => TO_PENDING.indexOf(r.review_status) > -1)

  if (DRY) {
    console.log(`\n[结束 dry-run] 需迁移 ${todo.length} 条，未写入。`)
    if (todo.length) {
      console.log('  样例：' + todo.slice(0, 5).map((r) => `${r._id}(${r.review_status})`).join(', '))
    }
    return
  }

  if (!todo.length) {
    console.log('\n[完成] 没有需要迁移的旧状态语料，无需写入。')
    return
  }

  /* 2) 批量更新，每批 20，失败不中断 */
  const AUDIT = db.collection('admin_audit_logs')
  const BATCH = 20
  let done = 0
  let failed = 0
  for (let i = 0; i < todo.length; i += BATCH) {
    const chunk = todo.slice(i, i + BATCH)
    await Promise.all(
      chunk.map(async (doc) => {
        try {
          await coll.doc(doc._id).update({
            data: {
              review_status: 'pending',
              updated_at: db.serverDate(),
              review_basis: 'migrate-review-status: 多层审核简化为单层，旧态→pending',
            },
          })
          await AUDIT.add({
            data: {
              openid: 'migration_script',
              action: 'corpus.review_status.migrate',
              detail: { id: doc._id, from: doc.review_status, to: 'pending' },
              created_at: db.serverDate(),
            },
          })
        } catch (e) {
          failed++
          console.log(`\n  ! ${doc._id} 迁移失败：${e.message || e}`)
        }
      })
    )
    done = Math.min(i + BATCH, todo.length)
    process.stdout.write(`  ↻ 已处理 ${done}/${todo.length}\r`)
  }
  console.log(`\n  ↻ 迁移完成：成功 ${todo.length - failed} / 失败 ${failed}`)

  /* 3) 校验：旧中间态应清零 */
  let left = 0
  for (const s of TO_PENDING) {
    const c = await coll.where({ review_status: s }).count()
    left += c.total
  }
  const pending = await coll.where({ review_status: 'pending' }).count()
  console.log(`\n[校验] 残留旧中间态 ${left} 条（应为 0）；pending ${pending.total} 条（含全部历史待审）`)
  console.log('\n[完成] 审核状态迁移已执行。\n')
}

main().catch((e) => {
  console.error('\n[失败]', e && e.message ? e.message : e)
  process.exit(1)
})
