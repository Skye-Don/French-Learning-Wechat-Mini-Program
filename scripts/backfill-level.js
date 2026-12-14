#!/usr/bin/env node
/**
 * backfill-level.js —— 给云端 flashcards 表回填 level 字段
 *
 * 背景（V1.1.3）：教师端新增闪卡时不再强制选「所属课程」，只选「级别」。
 * 但闪卡原本没有 level 字段，等级是靠 lesson_id → lessons.level 关联出来的，
 * 不选课程就拿不到等级。所以给 flashcards 加一列 level 直接存级别，
 * lesson_id 变成可选（有就用于课程分组，没有就归入「自主添加」组）。
 *
 * 回填规则：level = lessons[lesson_id].level
 *
 * 用法：
 *   node scripts/backfill-level.js          # 直接写库
 *   node scripts/backfill-level.js --dry    # 只查不改
 */
'use strict'

const path = require('path')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()
const DRY = process.argv.includes('--dry')

function loadSDK() {
  for (const c of [
    '@cloudbase/node-sdk',
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'node_modules', '@cloudbase', 'node-sdk'),
  ]) { try { return require(c) } catch (e) { /* next */ } }
  throw new Error('找不到 @cloudbase/node-sdk')
}

const tcb = loadSDK()
const app = tcb.init({
  env: KEY.envId, secretId: KEY.secretId, secretKey: KEY.secretKey, region: KEY.region,
})

async function main() {
  console.log('环境:', KEY.envId, DRY ? '(DRY 演练，不实际写入)' : '(实际执行)')
  const db = app.database()

  const [cardsRes, lessonsRes] = await Promise.all([
    db.collection('flashcards').limit(1000).get(),
    db.collection('lessons').limit(200).get(),
  ])

  const lessonLevel = {}
  ;(lessonsRes.data || []).forEach((l) => { lessonLevel[l._id] = l.level || 'A1' })

  const cards = cardsRes.data || []
  console.log(`flashcards 共 ${cards.length} 条，lessons 共 ${(lessonsRes.data || []).length} 条`)

  const updates = []
  let already = 0
  let orphan = 0

  cards.forEach((c) => {
    const want = lessonLevel[c.lesson_id] || 'A1'
    if (!c.lesson_id || !lessonLevel[c.lesson_id]) orphan++
    if (c.level === want) { already++; return }
    updates.push({ _id: c._id, level: want })
  })

  const dist = {}
  cards.forEach((c) => {
    const lv = lessonLevel[c.lesson_id] || 'A1'
    dist[lv] = (dist[lv] || 0) + 1
  })
  console.log('回填后等级分布:', JSON.stringify(dist))
  console.log(`已正确：${already} 条，需更新：${updates.length} 条`)
  if (orphan) console.log(`⚠️ ${orphan} 条没有可关联的 lesson_id，将归为 A1`)

  if (!updates.length) {
    console.log('✅ 无需变更')
    return
  }

  if (DRY) {
    console.log('\n[dry] 前 10 条示例：')
    updates.slice(0, 10).forEach((u) => console.log('  ', u._id, '→', u.level))
    console.log('\n[dry] 未写入数据库')
    return
  }

  const CHUNK = 20
  let done = 0
  for (let i = 0; i < updates.length; i += CHUNK) {
    const chunk = updates.slice(i, i + CHUNK)
    await Promise.all(chunk.map((u) => db.collection('flashcards').doc(u._id).update({ level: u.level })))
    done += chunk.length
    console.log(`  已更新 ${done}/${updates.length}`)
  }

  const check = await db.collection('flashcards').limit(1000).get()
  const cnt = {}
  ;(check.data || []).forEach((c) => { cnt[c.level || '(空)'] = (cnt[c.level || '(空)'] || 0) + 1 })
  console.log('\n复核结果:', cnt)
  console.log('✅ level 回填完成')
}

main().catch((e) => {
  console.error('❌ 失败：', e.message || e)
  process.exit(1)
})
