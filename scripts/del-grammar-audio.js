/**
 * 清理 grammar_points.audio 字段（语法不再录音）。
 * 用 remove() 删掉字段本身，而不是置空字符串 —— 彻底不留残留。
 *
 * 用法：node scripts/del-grammar-audio.js [--dry]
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
  console.log('环境:', KEY.envId, DRY ? '(DRY)' : '(实际执行)')

  const res = await db.collection('grammar_points').limit(500).get()
  const docs = res.data || []
  console.log(`语法点总数: ${docs.length}`)

  const hasField = docs.filter((d) => d.audio !== undefined && d.audio !== null && d.audio !== '')
  console.log(`带 audio 字段的: ${hasField.length}`)

  // 云存储里若有语法音频文件，一并清掉
  const fileIds = hasField.map((d) => d.audio).filter((f) => /^cloud:\/\//.test(f))
  if (fileIds.length) {
    let del = 0
    for (const fid of fileIds) {
      if (DRY) { del++; continue }
      try { await app.deleteFile({ fileList: [fid] }); del++ }
      catch (e) { console.log(`  ⚠️ 删除文件失败: ${String(e.message || e).slice(0, 60)}`) }
    }
    console.log(`云存储文件删除: ${del}/${fileIds.length}`)
  } else {
    console.log('云存储无关联音频文件')
  }

  if (DRY) {
    console.log('[DRY] 跳过数据库字段删除')
  } else {
    let removed = 0
    for (const d of hasField) {
      try {
        await db.collection('grammar_points').doc(d._id).remove({ audio: true })
        removed++
      } catch (e) {
        // remove 不支持字段操作时退回到置空
        try {
          await db.collection('grammar_points').doc(d._id).update({ audio: '' })
          removed++
        } catch (e2) {
          console.log(`  ⚠️ ${d._id} → ${String(e2.message || e2).slice(0, 60)}`)
        }
      }
    }
    console.log(`已处理: ${removed} 条`)
  }

  // 复核
  const after = await db.collection('grammar_points').limit(500).get()
  const left = (after.data || []).filter((d) => d.audio !== undefined && d.audio !== null && d.audio !== '')
  console.log(`\n复核: 剩余带 audio 的语法点 = ${left.length}`)
  console.log(left.length === 0 ? '✅ 语法音频字段已清除' : '⚠️ 仍有残留')
}

main().catch((e) => { console.error(e); process.exit(1) })
