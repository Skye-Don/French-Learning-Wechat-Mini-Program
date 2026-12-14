/**
 * 删除组合音（pronunciation_rules）的 TTS 音频：
 *   1. 云存储删除 audio/rules/rule-*.mp3 文件
 *   2. 数据库 pronunciation_rules.audio 字段置空
 *
 * 字母（26 个）不在这张表里，不受影响。
 * 闪卡（flashcards）的音频不动 —— 用户只要求删组合音。
 *
 * 用法：node scripts/del-rule-audio.js [--dry]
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
const db = app.database()

async function main() {
  console.log('环境:', KEY.envId, DRY ? '(DRY 演练，不实际删除)' : '(实际执行)')

  // ---- 1. 读取组合音 ----
  const rulesRes = await db.collection('pronunciation_rules').limit(500).get()
  const rules = rulesRes.data || []
  console.log(`\n组合音总数: ${rules.length}`)

  const withAudio = rules.filter((r) => r.audio)
  console.log(`带音频的: ${withAudio.length}`)

  // 按 group 分组，看清都是哪些类型
  const groups = {}
  rules.forEach((r) => { groups[r.group] = (groups[r.group] || 0) + 1 })
  console.log('分组分布:', JSON.stringify(groups))

  // ---- 2. 删除云存储文件 ----
  const fileIds = withAudio.map((r) => r.audio).filter(Boolean)
  let deleted = 0
  let failed = 0
  for (const fid of fileIds) {
    if (DRY) { deleted++; continue }
    try {
      await app.deleteFile({ fileList: [fid] })
      deleted++
    } catch (e) {
      failed++
      console.log(`  ⚠️  删除失败 ${fid.slice(-40)} → ${String(e.message || e).slice(0, 80)}`)
    }
  }
  console.log(`\n云存储文件: 成功 ${deleted} / 失败 ${failed}`)

  // ---- 3. 清空数据库字段 ----
  if (DRY) {
    console.log('\n[DRY] 跳过数据库更新')
  } else {
    const ids = withAudio.map((r) => r._id)
    let cleared = 0
    for (const id of ids) {
      try {
        await db.collection('pronunciation_rules').doc(id).update({ audio: '' })
        cleared++
      } catch (e) {
        console.log(`  ⚠️  更新失败 ${id} → ${String(e.message || e).slice(0, 80)}`)
      }
    }
    console.log(`数据库 audio 字段已清空: ${cleared} 条`)
  }

  // ---- 4. 复核 ----
  const after = await db.collection('pronunciation_rules').limit(500).get()
  const stillWith = (after.data || []).filter((r) => r.audio)
  console.log(`\n复核: 剩余带音频的组合音 = ${stillWith.length}`)
  if (stillWith.length === 0) {
    console.log('✅ 组合音音频已全部清除')
  } else {
    console.log('⚠️  仍有残留：', stillWith.slice(0, 3).map((r) => r.key))
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
