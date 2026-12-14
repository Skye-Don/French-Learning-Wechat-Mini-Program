#!/usr/bin/env node
/**
 * backfill-column.js —— 给云端 flashcards 表回填 column 字段
 *
 * 背景：闪卡要区分「单词」与「短语」。不新建表，只在 flashcards 上加一列 column。
 *   column = 'phrase'  ← 原 pos === 'phrase'
 *   column = 'word'    ← 其余（pos 是 n.m. / v.f. / adj. / loc. / interj. 等词性）
 *
 * 用法：
 *   node scripts/backfill-column.js          # 直接写库
 *   node scripts/backfill-column.js --dry    # 只查不改，打印将变更的内容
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
  const col = db.collection('flashcards')

  const res = await col.limit(1000).get()
  const list = res.data || []
  console.log(`flashcards 共 ${list.length} 条`)

  const updates = []
  let phrase = 0
  let word = 0
  let already = 0

  list.forEach((c) => {
    const want = c.pos === 'phrase' ? 'phrase' : 'word'
    if (c.column === want) { already++; return }
    if (want === 'phrase') phrase++
    else word++
    updates.push({ _id: c._id, column: want })
  })

  console.log(`已正确：${already} 条`)
  console.log(`需更新：${updates.length} 条（word ${word} / phrase ${phrase}）`)

  if (!updates.length) {
    console.log('✅ 无需变更')
    return
  }

  if (DRY) {
    console.log('\n[dry] 前 20 条示例：')
    updates.slice(0, 20).forEach((u) => console.log('  ', u._id, '→', u.column))
    console.log('\n[dry] 未写入数据库')
    return
  }

  const CHUNK = 20
  let done = 0
  for (let i = 0; i < updates.length; i += CHUNK) {
    const chunk = updates.slice(i, i + CHUNK)
    await Promise.all(
      chunk.map((u) => col.doc(u._id).update({ column: u.column }))
    )
    done += chunk.length
    console.log(`  已更新 ${done}/${updates.length}`)
  }

  // 复核
  const check = await col.limit(1000).get()
  const cnt = {}
  ;(check.data || []).forEach((c) => {
    cnt[c.column || '(空)'] = (cnt[c.column || '(空)'] || 0) + 1
  })
  console.log('\n复核结果：', cnt)
  console.log('✅ 回填完成')
}

main().catch((e) => {
  console.error('❌ 失败：', e.message || e)
  process.exit(1)
})
