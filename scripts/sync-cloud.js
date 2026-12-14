/**
 * 云端闪卡同步（删除方言卡 + 更新课程 + 幂等补卡）
 *
 * 解决 init-db.js"只增不删"的局限：
 *   1) 删除指定 _id 的闪卡（方言卡）
 *   2) 按本地 seed 覆盖更新指定课程文档
 *   3) 幂等导入所有种子（补新增卡，跳过已存在）
 *
 * 用法：node scripts/sync-cloud.js
 * 密钥：自动读取 ~/.francetude-cloudbase.json（或环境变量）
 */
'use strict'

const path = require('path')
const fs = require('fs')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()
const ENV_ID = KEY.envId
const REGION = KEY.region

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

const tcb = loadSDK()
// node-sdk 不读自定义配置文件，必须显式传入密钥值（无论来源是环境变量还是固化文件）
const app = tcb.init({
  env: ENV_ID,
  secretId: KEY.secretId,
  secretKey: KEY.secretKey,
  region: REGION,
})
const db = app.database()

// 云端待删除的方言卡 _id（魁北克/比利时/瑞士明确地区词）
const REMOVE_CARD_IDS = ['f51', 'f52', 'f53', 'f56', 'f57', 'f58']
// 需要覆盖更新的课程（本地 seed 为准）
const UPDATE_LESSON_IDS = ['l-b1-2']

function resolveSeed(name) {
  const p = path.join(__dirname, 'seed', `${name}.json`)
  return fs.existsSync(p) ? p : null
}

async function deleteCards() {
  const coll = db.collection('flashcards')
  let removed = 0
  for (const id of REMOVE_CARD_IDS) {
    const r = await coll.where({ _id: id }).remove()
    const n = (r && r.deleted) || 0
    removed += n
    console.log(`  ${n ? '−' : '·'} ${id} ${n ? '已删除' : '云端不存在'}`)
  }
  console.log(`  方言卡删除合计：${removed} 张\n`)
}

async function updateLessons() {
  const local = JSON.parse(fs.readFileSync(resolveSeed('lessons'), 'utf8'))
  const coll = db.collection('lessons')
  for (const id of UPDATE_LESSON_IDS) {
    const doc = local.find((l) => l._id === id)
    if (!doc) { console.log(`  ! 本地找不到课程 ${id}`); continue }
    // 去掉 _id 后作为 update data（_id 不能更新）
    const data = { ...doc }
    delete data._id
    await coll.where({ _id: id }).update({ data })
    console.log(`  ↻ 课程 ${id} 已更新：${doc.title}（${doc.card_count} 张）`)
  }
  console.log('')
}

async function importSeed(name, title) {
  const file = resolveSeed(name)
  if (!file) { console.log(`  ! 跳过 ${name}`); return }
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'))
  const coll = db.collection(name)

  const existing = new Set()
  const PAGE = 100
  for (let skip = 0; ; skip += PAGE) {
    const res = await coll.field({ _id: true }).skip(skip).limit(PAGE).get()
    if (!res.data.length) break
    res.data.forEach((d) => existing.add(d._id))
    if (res.data.length < PAGE) break
  }
  const todo = rows.filter((r) => !existing.has(r._id))
  if (!todo.length) { console.log(`  · ${title} 已齐全（${rows.length}）`); return }

  const BATCH = 20
  for (let i = 0; i < todo.length; i += BATCH) {
    const chunk = todo.slice(i, i + BATCH)
    await Promise.all(chunk.map((doc) => coll.add(doc).catch((e) => {
      console.log(`\n  ! ${name} 写入失败 ${doc._id}：${e.message || e}`)
    })))
    process.stdout.write(`  + ${title} ${Math.min(i + BATCH, todo.length)}/${todo.length}\r`)
  }
  console.log(`  + ${title} 导入 ${todo.length} 条`)
}

async function verify() {
  const fc = await db.collection('flashcards').count()
  const lc = await db.collection('lessons').count()
  console.log(`\n[校验] 云端闪卡 ${fc.total} 张 / 课程 ${lc.total} 门`)
  const dialect = await db.collection('flashcards').where({ _id: db.command.in(REMOVE_CARD_IDS) }).count()
  console.log(`[校验] 残留方言卡 ${dialect.total} 张（应为 0）`)
}

async function main() {
  console.log(`\n环境：${ENV_ID}　地域：${REGION}`)
  console.log(`密钥来源：${KEY.source}\n`)
  console.log('① 删除方言卡')
  await deleteCards()
  console.log('② 更新受影响课程')
  await updateLessons()
  console.log('③ 幂等导入种子')
  await importSeed('levels', '等级')
  await importSeed('lessons', '课程')
  await importSeed('flashcards', '闪卡')
  await importSeed('authentic_corpora', '语料')
  await verify()
  console.log('\n[完成] 云端闪卡已同步。\n')
}

main().catch((e) => {
  console.error('\n[失败]', e && e.message ? e.message : e)
  process.exit(1)
})
