#!/usr/bin/env node
/**
 * 语法点审核状态迁移（PR #7：两态审核 pending ⇄ approved）
 *
 * 背景：grammar_points 历史上没有 status 字段，学员端不设审核门槛。
 * 本轮补齐审核机制后：
 *   - 存量已上线语法点补 status='approved'（视为已审核，学员端不受影响）
 *   - 新建语法点由 admin.grammarSave 默认写 status='pending'
 *   - 学员端 corpus.grammarList 只读 status='approved'
 *
 * 幂等：只更新缺少 status 字段的文档，重复执行不会造成额外变化。
 *
 * 用法：
 *   node scripts/migrate-grammar-status.js --dry   # 只统计分布，不写入
 *   node scripts/migrate-grammar-status.js         # 执行迁移
 *
 * 密钥来源：环境变量 TCB_SECRET_ID/TCB_SECRET_KEY，或 ~/.francetude-cloudbase.json，
 * 或项目外云密钥 CSV（默认路径）。密钥绝不写进脚本或仓库。
 */
'use strict'

const fs = require('fs')
const path = require('path')
const os = require('os')
const { loadCloudKey } = require('./cloud-key')

const CSV_DEFAULT = '/root/uploads/wb-agentserver-3f97adb4-1be0-4889-a518-99cd331fe48a-uploads-1797826/SecretKey (1).csv'

function loadKey() {
  const cfg = loadCloudKey()
  if (cfg.secretId && cfg.secretKey) return cfg
  const cells = fs.readFileSync(CSV_DEFAULT, 'utf8').trim().split(/\r?\n/)[1]
    .split(',').map((c) => c.replace(/^"|"$/g, '').trim())
  return {
    secretId: cells[0],
    secretKey: cells[1],
    envId: cfg.envId,
    region: cfg.region,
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

async function main() {
  const dry = process.argv.includes('--dry')
  const KEY = loadKey()
  console.log(`\n环境：${KEY.envId}　地域：${KEY.region}`)
  if (dry) console.log('【dry-run】只统计，不写入云端\n')

  const tcb = loadSDK()
  const app = tcb.init({
    env: KEY.envId,
    region: KEY.region,
    secretId: KEY.secretId,
    secretKey: KEY.secretKey,
  })
  const db = app.database()

  /* 1. 语法点分布 */
  const grammarRes = await db.collection('grammar_points').limit(300).get()
  const grammar = grammarRes.data || []
  const missing = grammar.filter((g) => !g.status)
  const gDist = { approved: 0, pending: 0, missing: missing.length, other: 0 }
  grammar.forEach((g) => {
    if (!g.status) return
    if (g.status === 'approved' || g.status === 'pending') gDist[g.status] += 1
    else gDist.other += 1
  })
  console.log(`grammar_points：共 ${grammar.length} 条，approved=${gDist.approved} pending=${gDist.pending} 缺status=${gDist.missing} 其他=${gDist.other}`)

  /* 2. 闪卡分布（只读核对，本脚本不改闪卡） */
  const cardRes = await db.collection('flashcards').limit(1000).get()
  const cards = cardRes.data || []
  const cDist = { approved: 0, pending: 0, missing: 0, other: 0 }
  cards.forEach((c) => {
    if (!c.status) cDist.missing += 1
    else if (c.status === 'approved' || c.status === 'pending') cDist[c.status] += 1
    else cDist.other += 1
  })
  console.log(`flashcards：共 ${cards.length} 条，approved=${cDist.approved} pending=${cDist.pending} 缺status=${cDist.missing} 其他=${cDist.other}`)

  if (dry) {
    console.log('\n【dry-run 结束】未写入云端')
    return
  }

  /* 3. 逐条补 status='approved'（本环境 SDK 的 doc().update() 直接接收字段对象） */
  let updated = 0
  for (const g of missing) {
    await db.collection('grammar_points').doc(g._id).update({ status: 'approved' })
    updated += 1
  }
  console.log(`\n[OK] 已为 ${updated} 条存量语法点补 status='approved'（幂等）`)

  /* 4. 复验 */
  const verify = await db.collection('grammar_points').limit(300).get()
  const stillMissing = (verify.data || []).filter((g) => !g.status).length
  console.log(`[复验] 缺 status 的语法点：${stillMissing} 条`)
  if (stillMissing) process.exitCode = 1
}

main().catch((e) => {
  console.error('[致命错误]', e && e.message ? e.message : e)
  process.exit(1)
})
