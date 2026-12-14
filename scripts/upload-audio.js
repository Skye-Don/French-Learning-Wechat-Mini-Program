/**
 * 批量上传音频到云存储，并回写数据库。
 *
 * 为什么不用 SDK 的 app.uploadFile：
 *   node-sdk 依赖的 form-data 版本在 Node 18+ 下有兼容问题
 *   （_getContentDisposition 读取 path.basename 时 path 为 undefined）。
 *   这里改用 getUploadMetadata 拿签名 + 原生 fetch 直传 COS，字段格式与 SDK 一致：
 *     Signature / x-cos-security-token / x-cos-meta-fileid / key / file
 *
 * 用法：
 *   node scripts/upload-audio.js            # 上传全部并回写
 *   node scripts/upload-audio.js --dry      # 只打印计划，不上传
 */
const fs = require('fs')
const path = require('path')
const { loadCloudKey } = require('./cloud-key.js')

const ROOT = path.join(__dirname, '..')
const AUDIO_DIR = path.join(ROOT, 'assets', 'audio-temp')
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
  if (!fs.existsSync(MANIFEST)) {
    console.error('[x] 找不到 manifest.json，请先运行 python3 scripts/gen-audio.py')
    process.exit(1)
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf-8'))

  const k = loadCloudKey()
  const app = tcb.init({ env: k.envId, secretId: k.secretId, secretKey: k.secretKey, region: k.region })
  global.__app = app
  const db = app.database()

  /* ---------- 1. 发音规则 ---------- */
  const ruleRows = []
  for (const r of manifest.rules || []) {
    const local = path.join(AUDIO_DIR, r.file)
    if (!fs.existsSync(local)) continue
    const cloudPath = `audio/rules/${r.file}`
    let fileId = ''
    if (dry) {
      console.log(`[dry] ${cloudPath}`)
    } else {
      fileId = await upload(local, cloudPath)
      console.log(`[OK] ${cloudPath} → ${fileId.slice(-30)}`)
    }
    ruleRows.push({
      key: ruleKeyOf(r),
      group: r.group || '',
      g: r.g,
      ipa: r.ipa,
      ex: r.ex,
      say: r.say,
      audio: fileId || r.audio || '',
      updated_at: new Date(),
    })
  }

  /* ---------- 2. 闪卡 ---------- */
  const cardRows = []
  for (const c of manifest.cards || []) {
    const local = path.join(AUDIO_DIR, c.file)
    if (!fs.existsSync(local)) continue
    const cloudPath = `audio/cards/${c.file}`
    let fileId = ''
    if (dry) {
      console.log(`[dry] ${cloudPath}`)
    } else {
      fileId = await upload(local, cloudPath)
      console.log(`[OK] ${cloudPath}`)
    }
    cardRows.push({ _id: c._id, audio: fileId, audio_voice: c.level || '' })
  }

  if (dry) {
    console.log(`\n[dry] 规则 ${ruleRows.length} 条，闪卡 ${cardRows.length} 条，未实际上传`)
    return
  }

  /* ---------- 2.5 语法例句音频（V1.1.4） ---------- */
  const grammarRows = []
  for (const g of manifest.grammar || []) {
    const local = path.join(AUDIO_DIR, g.file)
    if (!fs.existsSync(local)) continue
    const cloudPath = `audio/grammar/${g.file}`
    let fileId = ''
    if (dry) {
      console.log(`[dry] ${cloudPath}`)
    } else {
      fileId = await upload(local, cloudPath)
    }
    grammarRows.push({ lv: g.lv, t: g.t, idx: g.idx, audio: fileId || '' })
  }
  if (dry) {
    console.log(`\n[dry] 语法例句 ${grammarRows.length} 条，未实际上传`)
  } else {
    console.log(`\n[OK] 语法例句音频上传 ${grammarRows.length} 条`)
  }

  /* ---------- 3. 回写数据库 ---------- */
  /* 注意：这个 SDK 的 update() 参数是「直接传字段」，不包 data。
     包一层会多出 data 子文档，导致云函数读不到。add() 才是包 data 的写法。 */
  // 3.1 发音规则 → pronunciation_rules 集合（按 key upsert）
  const pronColl = db.collection('pronunciation_rules')
  const existing = await pronColl.limit(500).get()
  const byKey = {}
  existing.data.forEach((d) => { byKey[d.key] = d })

  for (const r of ruleRows) {
    if (byKey[r.key]) {
      await pronColl.doc(byKey[r.key]._id).update(r)
    } else {
      await pronColl.add(r)
    }
  }
  console.log(`\n[OK] pronunciation_rules 已写入 ${ruleRows.length} 条`)

  // 3.2 闪卡 → flashcards 集合加 audio 字段
  const fcColl = db.collection('flashcards')
  for (const c of cardRows) {
    await fcColl.doc(c._id).update({ audio: c.audio, audio_voice: c.audio_voice })
  }
  console.log(`[OK] flashcards 已更新 ${cardRows.length} 条`)

  // 3.3 校验
  const checkRules = await pronColl.limit(500).get()
  const withAudio = checkRules.data.filter((d) => d.audio).length
  console.log(`\n校验：pronunciation_rules 共 ${checkRules.data.length} 条，其中 ${withAudio} 条有音频`)

  const checkCards = await fcColl.limit(500).get()
  const cardsWithAudio = checkCards.data.filter((d) => d.audio).length
  console.log(`校验：flashcards 共 ${checkCards.data.length} 条，其中 ${cardsWithAudio} 条有音频`)

  /* ---------- 3.4 语法例句 → grammar_points.exAudio 数组 ----------
     按 (lv|t) 把同一语法点的例句聚合，写入 exAudio[idx]。
     node-sdk 的 update() 直接传字段（不包 data），与上面保持一致。 */
  if (grammarRows.length) {
    const gpColl = db.collection('grammar_points')
    const gpAll = await gpColl.limit(500).get()
    const gpByLT = {}
    ;(gpAll.data || []).forEach((d) => { gpByLT[`${d.lv}|${d.t}`] = d })

    const grouped = {}
    grammarRows.forEach((g) => {
      const key = `${g.lv}|${g.t}`
      if (!grouped[key]) grouped[key] = { doc: gpByLT[key], exAudio: [] }
      grouped[key].exAudio[g.idx] = g.audio
    })

    let updated = 0
    for (const key of Object.keys(grouped)) {
      const { doc, exAudio } = grouped[key]
      if (!doc) { console.log(`  ! 云端找不到语法点 ${key}`); continue }
      // 补齐数组空洞（某些例句可能没生成）
      const filled = exAudio.map((a) => a || '')
      await gpColl.doc(doc._id).update({ exAudio: filled, updated_at: new Date() })
      updated++
    }
    console.log(`[OK] grammar_points.exAudio 已回写 ${updated} 条语法点`)
  }
}

/* 规则 key：与 pronunciation-data.js 的生成规则一致（组别_序号） */
function ruleKeyOf(r) {
  if (r.key) return r.key
  return r.g
}

main().catch((e) => {
  console.error('[x] 失败:', e.message || e)
  process.exit(1)
})
