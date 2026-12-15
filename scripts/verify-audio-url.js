/**
 * 验证：真实 fileID 能否换成 https 临时链接，以及文件是否真在云存储里。
 */
'use strict'

const path = require('path')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()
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
  // 1. 列出所有集合
  console.log('===== 集合列表 =====')
  try {
    const r = await db.collection('__all__').limit(1).get().catch(() => null)
    void r
  } catch (e) { /* ignore */ }

  // 2. 取几条真实 fileID 换临时链接
  console.log('\n===== 真实 fileID → 临时链接 =====')
  const cards = await db.collection('flashcards').limit(5).get()
  const ids = (cards.data || []).map((d) => d.audio).filter(Boolean)
  const res = await app.getTempFileURL({ fileList: ids })
  ;(res.fileList || []).forEach((f) => {
    console.log(`  fileID : ${f.fileID}`)
    console.log(`  code   : ${f.code || '(ok)'}`)
    console.log(`  tempURL: ${f.tempFileURL ? f.tempFileURL.slice(0, 110) + '...' : '(无)'}`)
    console.log('')
  })

  // 3. 真正发一个 HEAD 请求，验证链接可下载
  const ok = (res.fileList || []).find((f) => f.tempFileURL)
  if (ok) {
    console.log('===== 真实 HTTP 下载测试 =====')
    try {
      const resp = await fetch(ok.tempFileURL, { method: 'HEAD' })
      console.log(`  HTTP ${resp.status}  content-type=${resp.headers.get('content-type')}  length=${resp.headers.get('content-length')}`)
    } catch (e) {
      console.log(`  下载失败: ${e.message}`)
    }
  }

  // 4. 探测真实集合名
  console.log('\n===== 探测集合名 =====')
  for (const name of ['corpus_items', 'corpus_library', 'corpus_entries', 'pron', 'pronunciation', 'phonics', 'pronunciation_rules', 'grammar', 'grammar_points', 'flashcards', 'users', 'checkins', 'reviews']) {
    try {
      const r = await db.collection(name).limit(1).get()
      console.log(`  ✅ ${name}  存在，样本 ${(r.data || []).length} 条`)
    } catch (e) {
      const msg = String(e.message || e)
      if (/not exist/i.test(msg)) {
        console.log(`  ❌ ${name}`)
      } else {
        console.log(`  ⚠️  ${name} → ${msg.slice(0, 90)}`)
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
