/**
 * 音频数据诊断：查云端各集合里 audio 字段的实际值，
 * 判断是「空值（未录制）」还是「cloud:// fileID（需转临时链接）」还是「http 链接」。
 *
 * 用法：node scripts/diag-audio.js
 */
'use strict'

const path = require('path')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()

function loadSDK() {
  const candidates = [
    '@cloudbase/node-sdk',
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'node_modules', '@cloudbase', 'node-sdk'),
  ]
  for (const c of candidates) {
    try { return require(c) } catch (e) { /* next */ }
  }
  throw new Error('找不到 @cloudbase/node-sdk')
}

const tcb = loadSDK()
const app = tcb.init({
  env: KEY.envId,
  secretId: KEY.secretId,
  secretKey: KEY.secretKey,
  region: KEY.region,
})
const db = app.database()

function classify(v) {
  if (v === undefined || v === null || v === '') return '空（未录制）'
  if (typeof v === 'string') {
    if (v.startsWith('cloud://')) return 'cloud:// fileID'
    if (v.startsWith('http://') || v.startsWith('https://')) return 'http 链接'
    if (v.startsWith('wxfile://') || v.startsWith('http://tmp/')) return '本地临时文件'
    return `其它字符串: ${v.slice(0, 60)}`
  }
  if (Array.isArray(v)) return `数组(${v.length})`
  return `类型 ${typeof v}`
}

async function scan(coll, fields) {
  console.log(`\n===== ${coll} =====`)
  try {
    const r = await db.collection(coll).limit(200).get()
    const docs = r.data || []
    console.log(`文档总数(取样): ${docs.length}`)
    for (const f of fields) {
      const tally = {}
      let sample = ''
      docs.forEach((d) => {
        const c = classify(d[f])
        tally[c] = (tally[c] || 0) + 1
        if (!sample && c === 'cloud:// fileID') sample = d[f]
      })
      console.log(`  字段 ${f}:`)
      Object.entries(tally).forEach(([k, v]) => console.log(`     ${k} → ${v} 条`))
      if (sample) console.log(`     示例: ${sample}`)
    }
  } catch (e) {
    console.log(`  查询失败: ${e.message}`)
  }
}

async function scanStorage() {
  console.log('\n===== 云存储文件列表 =====')
  try {
    const r = await app.getStorage().listFiles({ limit: 100 })
    const files = r.fileList || r.files || []
    console.log(`云存储文件数: ${files.length}`)
    files.slice(0, 40).forEach((f) => {
      console.log(`  ${f.name}  ${f.size || '?'} bytes  ${f.fileID || ''}`)
    })
    if (!files.length) console.log('  （云存储为空 —— 说明音频还没上传过）')
  } catch (e) {
    console.log(`  查询失败: ${e.message}`)
  }
}

async function testTempURL() {
  console.log('\n===== getTempFileURL 连通性测试 =====')
  try {
    const r = await app.getTempFileURL({ fileList: ['cloud://dummy-test'] })
    console.log('  返回:', JSON.stringify(r).slice(0, 300))
  } catch (e) {
    console.log(`  调用异常: ${e.message}`)
    console.log('  （这里预期会报错，只为确认 SDK 通路本身是通的）')
  }
}

;(async () => {
  console.log('环境:', KEY.envId, KEY.region)
  await scan('flashcards', ['audio'])
  await scan('grammar_points', ['audio'])
  await scan('pron_rules', ['audio'])
  await scan('corpus', ['media_urls'])
  await scanStorage()
  await testTempURL()
  console.log('\n完成。')
})().catch((e) => {
  console.error('诊断失败:', e)
  process.exit(1)
})
