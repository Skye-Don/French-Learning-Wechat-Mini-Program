/**
 * 上传 26 个字母音频到云存储，并回写 alphabet_letters 集合。
 *
 * 为什么单独一个集合（不复用 pronunciation_rules）：
 *   pronunciation_rules 是 33 条「组合音规则」，字母是 26 个「字母」，
 *   两者结构与教学含义都不同。教师端也分开展示与录音，互不干扰。
 *
 * 教师可覆盖：教师在后台给某个字母录了新音，audio 字段被覆盖即可，
 *              本脚本只在首次生成时写入（--force 才覆盖已有音频）。
 *
 * 用法：
 *   node scripts/upload-alpha-audio.js          # 上传（已有音频不覆盖）
 *   node scripts/upload-alpha-audio.js --dry    # 只打印计划
 *   node scripts/upload-alpha-audio.js --force  # 强制覆盖已有音频
 */
'use strict'

const fs = require('fs')
const path = require('path')
const { loadCloudKey } = require('./cloud-key.js')

const ROOT = path.join(__dirname, '..')
const AUDIO_DIR = path.join(ROOT, 'assets', 'audio-temp', 'alpha')
const MANIFEST = path.join(AUDIO_DIR, 'manifest.json')

const tcb = require(path.join(ROOT, 'scripts/node_modules/@cloudbase/node-sdk'))

async function upload(localPath, cloudPath) {
  const app = global.__app
  const m = await app.getUploadMetadata({ cloudPath })
  const d = m.data
  const fd = new FormData()
  fd.append('Signature', d.authorization)
  fd.append('x-cos-security-token', d.token)
  fd.append('x-cos-meta-fileid', d.cosFileId)
  fd.append('key', cloudPath)
  fd.append('file', new Blob([fs.readFileSync(localPath)]), cloudPath.split('/').pop())
  const resp = await fetch(d.url, { method: 'POST', body: fd })
  if (!resp.ok) {
    throw new Error(`${resp.status} ${(await resp.text()).slice(0, 200)}`)
  }
  return d.fileId
}

async function main() {
  const dry = process.argv.includes('--dry')
  const force = process.argv.includes('--force')

  if (!fs.existsSync(MANIFEST)) {
    console.error('[x] 找不到 manifest.json，请先运行 python3 scripts/gen-alpha-audio.py')
    process.exit(1)
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf-8'))

  const k = loadCloudKey()
  const app = tcb.init({
    env: k.envId, secretId: k.secretId, secretKey: k.secretKey, region: k.region,
  })
  global.__app = app
  const db = app.database()

  console.log('环境:', k.envId, dry ? '(DRY)' : force ? '(强制覆盖)' : '(跳过已有音频)')

  // 已有的记录（教师可能已经录过音）
  const existing = {}
  try {
    const res = await db.collection('alphabet_letters').limit(100).get()
    ;(res.data || []).forEach((r) => { existing[r.letter] = r })
  } catch (e) {
    console.log('集合尚不存在，将新建')
  }

  let uploaded = 0
  let skipped = 0
  const rows = []

  for (const m of manifest) {
    const local = path.join(AUDIO_DIR, m.file)
    if (!fs.existsSync(local)) {
      console.log(`[skip] ${m.letter} —— 本地文件缺失`)
      continue
    }

    const prev = existing[m.letter]
    if (prev && prev.audio && !force) {
      skipped++
      rows.push({ ...m, audio: prev.audio, fromCloud: true })
      console.log(`[keep] ${m.letter} —— 已有音频，保留`)
      continue
    }

    const cloudPath = `audio/alpha/${m.file}`
    if (dry) {
      console.log(`[dry] ${cloudPath}`)
      continue
    }

    try {
      const fileId = await upload(local, cloudPath)
      uploaded++
      rows.push({ ...m, audio: fileId, fromCloud: false })
      console.log(`[OK] ${m.letter} → ${cloudPath}`)
    } catch (e) {
      console.error(`[ERR] ${m.letter} —— ${e.message}`)
    }
  }

  if (dry) {
    console.log('\n[dry] 未写入数据库')
    return
  }

  // 回写数据库：letter / ipa / text / audio
  const coll = db.collection('alphabet_letters')
  for (const r of rows) {
    const doc = {
      letter: r.letter,
      ipa: r.ipa,
      text: r.text,
      audio: r.audio,
      order: ALPHABET_ORDER.indexOf(r.letter),
    }
    if (r.fromCloud) {
      await coll.doc(r.letter).set(doc)
    } else {
      await coll.doc(r.letter).set(doc)
    }
  }

  const check = await coll.limit(100).get()
  const withAudio = (check.data || []).filter((x) => x.audio).length
  console.log(`\nalphabet_letters 共 ${(check.data || []).length} 条，其中 ${withAudio} 条有音频`)
  console.log(`本次上传 ${uploaded} 条，保留 ${skipped} 条`)
  console.log('✅ 完成')
}

const ALPHABET_ORDER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

main().catch((e) => {
  console.error('❌ 失败：', e.message || e)
  process.exit(1)
})
