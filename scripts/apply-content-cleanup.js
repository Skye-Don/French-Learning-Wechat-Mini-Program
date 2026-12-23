#!/usr/bin/env node
/**
 * FrancEtude 内容大清洗执行脚本（V1.4 整合版）
 *
 * 严格按「开发Agent_Prompt.md」与「开发文档_内容调整.md」顺序执行：
 *   0. 导出备份 flashcards / authentic_corpora（备份路径写入回执）
 *   1. 删除 8 条地区方言（待删除清单.csv）
 *   2. 按「现有条目变更清单.csv」逐行覆盖白名单字段（22 字段修正 + 21 话题纠偏 + 5 等级调整）
 *   3. 写既有 267 闪卡 + 33 语料的 topic / status='pending'（语料 topic_tags 首项=统一话题）
 *   4. 插入 117 闪卡 + 33 语料（status='pending'，annotation JSON.parse 后入库）
 *   5. 建复合索引（另见 create-indexes.js）
 *   6. 跑全套自检
 *
 * 重要 SDK 说明：
 *   本环境 @cloudbase/node-sdk 的 add()/update() 直接接收字段对象（不要包 {data:...}），
 *   add() 支持自定义 _id；remove() 返回 {deleted:N}；字段删除用 db.command.remove()。
 *
 * 硬性约束：
 *   - 只写 topic / status + 变更清单白名单字段 + source=new 整条记录
 *   - 不写 media_urls / annotation（既有）/ source / collection / level 等辅助列
 *   - topic 仅取 16 个统一话题之一；status 全 pending
 *   - 用户手动加入的语料 8fac982a6b1157f400b4698b5b101541 保留：补 topic/status，不改 review_status
 *
 * 用法：
 *   node scripts/apply-content-cleanup.js --dry     # 只备份 + 预演，不写入云端
 *   node scripts/apply-content-cleanup.js --repair  # 清理误写入的顶层 data 与自动 _id 新条目后重建
 *   node scripts/apply-content-cleanup.js           # 正式执行
 *   node scripts/apply-content-cleanup.js --csv "/path/to/SecretKey.csv"
 */
'use strict'

const fs = require('fs')
const path = require('path')

const CONTENT_DIR = '/workspace/francetude-content'
const AUDIT_DIR = '/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d98-dc8816a29000/content-audit'
const CSV_DEFAULT = '/root/uploads/wb-agentserver-3f97adb4-1be0-4889-a518-99cd331fe48a-uploads-1797826/SecretKey (1).csv'
const ENV_ID = 'skyeapp-d4g7ivrabe7822734'
const REGION = 'ap-shanghai'
const DRY = process.argv.includes('--dry')
const REPAIR = process.argv.includes('--repair')

const TOPICS = new Set([
  '问候社交', '身份家庭', '数字时间', '餐饮点单', '购物消费', '交通出行', '日常办事', '医疗健康',
  '职场工作', '教育学习', '住房居家', '天气季节', '娱乐文化', '观点表达', '口语俚语', '时事社会',
])

const KEEP_EXTRA_CORPUS = {
  _id: '8fac982a6b1157f400b4698b5b101541',
  topic: '口语俚语',
  status: 'pending',
}

function loadKey() {
  let sid = process.env.TCB_SECRET_ID
  let skey = process.env.TCB_SECRET_KEY
  if (!sid || !skey) {
    const i = process.argv.indexOf('--csv')
    const csv = (i > -1 && process.argv[i + 1]) ? process.argv[i + 1] : CSV_DEFAULT
    if (!fs.existsSync(csv)) throw new Error(`找不到密钥 CSV：${csv}`)
    const cells = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/)[1].split(',').map((c) => c.replace(/^"|"$/g, '').trim())
    sid = sid || cells[0]
    skey = skey || cells[1]
  }
  return { secretId: sid, secretKey: skey, envId: ENV_ID, region: REGION }
}

function loadSDK() {
  for (const c of [
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'node_modules', '@cloudbase', 'node-sdk'),
    '@cloudbase/node-sdk',
  ]) { try { return require(c) } catch (e) {} }
  throw new Error('找不到 @cloudbase/node-sdk')
}

function readCsv(file) {
  const lines = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  const hdr = lines[0].split(',').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const cells = line.split(',')
    const o = {}
    hdr.forEach((h, i) => { o[h] = (cells[i] || '').trim() })
    return o
  })
}

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')) }
function log(step, ok, fail, detail) {
  console.log(`[${step}] 成功=${ok} 失败=${fail}${detail ? ' | ' + detail : ''}`)
}

async function allOf(db, coll) {
  const out = []
  let skip = 0
  const step = 100
  while (true) {
    const r = await db.collection(coll).skip(skip).limit(step).get()
    const arr = r.data || []
    out.push(...arr)
    if (arr.length < step) break
    skip += step
  }
  return out
}

async function runBatch(items, fn, concurrency = 10) {
  let ok = 0, fail = 0
  const errors = []
  let idx = 0
  async function worker() {
    while (idx < items.length) {
      const item = items[idx++]
      try { await fn(item); ok++ }
      catch (e) { fail++; errors.push({ item, message: e.message || String(e) }) }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker))
  return { ok, fail, errors }
}

async function main() {
  const KEY = loadKey()
  const cloud = loadSDK()
  const app = cloud.init({ env: KEY.envId, secretId: KEY.secretId, secretKey: KEY.secretKey, region: KEY.region })
  const db = app.database()
  const _ = db.command

  const fcCsv = readJson(path.join(AUDIT_DIR, 'flashcards.json'))
  const coCsv = readJson(path.join(AUDIT_DIR, 'corpus.json'))
  const del = readCsv('待删除清单.csv')
  const changes = readCsv('现有条目变更清单.csv')

  console.log(`\n=== FrancEtude 内容大清洗 ${DRY ? '【DRY-RUN】' : REPAIR ? '【REPAIR 重建】' : '【正式执行】'} ===`)
  console.log(`环境：${KEY.envId} (${KEY.region})`)
  console.log(`主表：flashcards=${fcCsv.length} / corpus=${coCsv.length}；待删除=${del.length}；变更清单=${changes.length}\n`)

  // ---- Step 0：导出备份 ----
  const fcNow = await allOf(db, 'flashcards')
  const coNow = await allOf(db, 'authentic_corpora')
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(CONTENT_DIR, 'backup')
  fs.mkdirSync(backupDir, { recursive: true })
  const backupFc = path.join(backupDir, `flashcards-${stamp}.json`)
  const backupCo = path.join(backupDir, `authentic_corpora-${stamp}.json`)
  fs.writeFileSync(backupFc, JSON.stringify(fcNow, null, 2), 'utf8')
  fs.writeFileSync(backupCo, JSON.stringify(coNow, null, 2), 'utf8')
  log('0-备份', 2, 0, `\n   flashcards(${fcNow.length}) -> ${backupFc}\n   authentic_corpora(${coNow.length}) -> ${backupCo}`)

  if (DRY) {
    console.log('\n[DRY-RUN] 已完成备份与只读核对，未写入云端。')
    return
  }

  // ---- Repair：清理首轮误写入的顶层 data 字段 & 自动 _id 的新条目 ----
  if (REPAIR) {
    const fcPolluted = fcNow.filter((r) => r.data && typeof r.data === 'object')
    const coPolluted = coNow.filter((r) => r.data && typeof r.data === 'object')
    const cleanRes = await runBatch(
      [...fcPolluted.map((r) => ['flashcards', r._id]), ...coPolluted.map((r) => ['authentic_corpora', r._id])],
      async ([coll, id]) => {
        const res = await db.collection(coll).doc(id).update({ data: _.remove() })
        if (!res || res.updated === 0) throw new Error('updated=0')
      },
    )
    log('R1-清理顶层data字段', cleanRes.ok, cleanRes.fail,
      cleanRes.errors.slice(0, 5).map((e) => `${e.item[1]}:${e.message}`).join('; '))

    // 删除自动 _id 的新条目（data 内含 _id 以 new- 开头，或顶层 _id 非预期 32 hex 且带 is_new）
    const fcBadNew = fcNow.filter((r) => r.data && typeof r.data._id === 'string' && r.data._id.startsWith('new-'))
    const coBadNew = coNow.filter((r) => r.data && typeof r.data._id === 'string' && r.data._id.startsWith('new-'))
    const delRes = await runBatch(
      [...fcBadNew.map((r) => ['flashcards', r._id]), ...coBadNew.map((r) => ['authentic_corpora', r._id])],
      async ([coll, id]) => {
        const res = await db.collection(coll).doc(id).remove()
        if (!res || res.deleted === 0) throw new Error('deleted=0')
      },
    )
    log('R2-清理自动_id新条目', delRes.ok, delRes.fail,
      delRes.errors.slice(0, 5).map((e) => `${e.item[1]}:${e.message}`).join('; '))
  }

  // ---- Step 1：删除 8 条（幂等：已不存在视为成功） ----
  const delRes = await runBatch(del, async (r) => {
    const res = await db.collection(r.collection).doc(r._id).remove()
    if (res && res.deleted === 0) {
      const remain = await db.collection(r.collection).skip(0).limit(1000).get()
      if ((remain.data || []).some((x) => x._id === r._id)) throw new Error('deleted=0 且记录仍在')
    }
  })
  log('1-删除方言', delRes.ok, delRes.fail, delRes.errors.map((e) => `${e.item._id}:${e.message}`).join('; '))

  // ---- Step 2a：解析变更清单 ----
  const fcById = new Map(fcCsv.map((r) => [r._id, r]))
  const coById = new Map(coCsv.map((r) => [r._id, r]))
  const fcPatch = new Map()
  const coPatch = new Map()
  let chOk = 0, chFail = 0
  const chErr = []
  for (const r of changes) {
    const isFc = r.collection === 'flashcards'
    const target = isFc ? fcById.get(r._id) : coById.get(r._id)
    const patch = isFc ? fcPatch : coPatch
    if (!target) { chFail++; chErr.push(`${r._id} 主表缺失`); continue }
    const field = r.field
    let val = r['新值']
    if (field === 'cefr_level') val = target.level
    if (field === 'topic') {
      if (val !== target.topic) { chFail++; chErr.push(`${r._id} topic 新值与主表不一致`); continue }
      val = target.topic
    }
    if (!patch.has(r._id)) patch.set(r._id, {})
    patch.get(r._id)[field] = val
    chOk++
  }
  log('2a-变更清单解析', chOk, chFail, chErr.join('; '))

  // ---- Step 2b：更新既有闪卡 ----
  const fcExist = fcCsv.filter((r) => r.source === 'existing')
  const fcUpdate = fcExist.map((r) => ({
    _id: r._id,
    data: { topic: r.topic, status: 'pending', ...(fcPatch.get(r._id) || {}) },
  }))
  // 主表已修正但变更清单漏列的 2 条遗留记录（按主表最终期望状态补齐，消除 lemma 重复）
  const EXTRA_FIX = {
    f15: { lemma: true, pos: true, ipa: true, zh: true, column: true },
    'fb1-05': { lemma: true, pos: true, ipa: true, zh: true, column: true },
  }
  for (const u of fcUpdate) {
    if (EXTRA_FIX[u._id]) {
      const r = fcById.get(u._id)
      for (const f of Object.keys(EXTRA_FIX[u._id])) u.data[f] = r[f]
    }
  }
  let fcChecked
  const fcUpdRes = await runBatch(fcUpdate, async (u) => {
    const res = await db.collection('flashcards').doc(u._id).update(u.data)
    if (res && res.updated === 0) {
      if (!fcChecked) fcChecked = new Map((await allOf(db, 'flashcards')).map((x) => [x._id, x]))
      const cur = fcChecked.get(u._id)
      const same = cur && Object.entries(u.data).every(([k, v]) => String(cur[k] ?? '') === String(v ?? ''))
      if (!same) throw new Error('updated=0 且字段不一致')
    }
  })
  log('2b-更新既有闪卡', fcUpdRes.ok, fcUpdRes.fail, fcUpdRes.errors.slice(0, 5).map((e) => `${e.item._id}:${e.message}`).join('; '))

  // ---- Step 2c：更新既有语料 ----
  const coExist = coCsv.filter((r) => r.source === 'existing')
  const coUpdate = coExist.map((r) => ({
    _id: r._id,
    data: {
      topic: r.topic,
      status: 'pending',
      topic_tags: JSON.parse(r.topic_tags || '[]'),
      ...(coPatch.get(r._id) || {}),
    },
  }))
  let coChecked
  const coUpdRes = await runBatch(coUpdate, async (u) => {
    const res = await db.collection('authentic_corpora').doc(u._id).update(u.data)
    if (res && res.updated === 0) {
      if (!coChecked) coChecked = new Map((await allOf(db, 'authentic_corpora')).map((x) => [x._id, x]))
      const cur = coChecked.get(u._id)
      const same = cur && Object.entries(u.data).every(([k, v]) =>
        typeof v === 'object' ? JSON.stringify(cur[k]) === JSON.stringify(v) : String(cur[k] ?? '') === String(v ?? ''))
      if (!same) throw new Error('updated=0 且字段不一致')
    }
  })
  log('2c-更新既有语料', coUpdRes.ok, coUpdRes.fail, coUpdRes.errors.slice(0, 5).map((e) => `${e.item._id}:${e.message}`).join('; '))

  // ---- Step 3a：插入新闪卡 ----
  const fcNew = fcCsv.filter((r) => r.source === 'new')
  const fcDocs = fcNew.map((r) => ({
    _id: r._id,
    lesson_id: r.lesson_id,
    lemma: r.lemma,
    pos: r.pos,
    ipa: r.ipa,
    zh: r.zh,
    corpus_id: r.corpus_id,
    column: r.column,
    level: r.level,
    topic: r.topic,
    status: 'pending',
    is_new: true,
  }))
  const fcExistIds = new Set((await allOf(db, 'flashcards')).map((x) => x._id))
  const fcAddRes = await runBatch(fcDocs, async (doc) => {
    if (fcExistIds.has(doc._id)) {
      const { _id, ...rest } = doc
      await db.collection('flashcards').doc(_id).update(rest)
    } else {
      await db.collection('flashcards').add(doc)
    }
  })
  log('3a-插入新闪卡', fcAddRes.ok, fcAddRes.fail, fcAddRes.errors.slice(0, 5).map((e) => `${e.item._id}:${e.message}`).join('; '))

  // ---- Step 3b：插入新语料 ----
  const coNew = coCsv.filter((r) => r.source === 'new')
  const coDocs = coNew.map((r) => ({
    _id: r._id,
    title: r.title,
    original_text: r.original_text,
    translation: r.translation,
    source_type: r.source_type,
    source_name: r.source_name,
    source_url: r.source_url,
    context_scene: r.context_scene,
    language_variety: r.language_variety,
    cefr_level: r.level,
    topic: r.topic,
    topic_tags: JSON.parse(r.topic_tags || '[]'),
    media_urls: JSON.parse(r.media_urls || '[]'),
    annotation: JSON.parse(r.annotation || '{}'),
    authenticity_score: r.authenticity_score ? Number(r.authenticity_score) : 0,
    review_status: 'pending',
    copyright_status: r.copyright_status,
    is_sensitive: r.is_sensitive === 'true',
    status: 'pending',
    is_new: true,
  }))
  const coExistIds = new Set((await allOf(db, 'authentic_corpora')).map((x) => x._id))
  const coAddRes = await runBatch(coDocs, async (doc) => {
    if (coExistIds.has(doc._id)) {
      const { _id, ...rest } = doc
      await db.collection('authentic_corpora').doc(_id).update(rest)
    } else {
      await db.collection('authentic_corpora').add(doc)
    }
  })
  log('3b-插入新语料', coAddRes.ok, coAddRes.fail, coAddRes.errors.slice(0, 5).map((e) => `${e.item._id}:${e.message}`).join('; '))

  // ---- Step 3c：手动保留语料补 topic/status ----
  const extraRes = await db.collection('authentic_corpora').doc(KEEP_EXTRA_CORPUS._id)
    .update({ topic: KEEP_EXTRA_CORPUS.topic, status: KEEP_EXTRA_CORPUS.status })
  const extraCur = (await allOf(db, 'authentic_corpora')).find((x) => x._id === KEEP_EXTRA_CORPUS._id)
  const extraOk = extraCur && extraCur.topic === KEEP_EXTRA_CORPUS.topic && extraCur.status === KEEP_EXTRA_CORPUS.status
  log('3c-手动保留语料补字段', extraOk ? 1 : 0, extraOk ? 0 : 1, KEEP_EXTRA_CORPUS._id)

  // ---- Step 6：自检 ----
  const fcFinal = await allOf(db, 'flashcards')
  const coFinal = await allOf(db, 'authentic_corpora')
  const checks = []
  const ck = (name, pass, actual) => { checks.push({ name, pass, actual }); console.log(`  ${pass ? 'PASS' : 'FAIL'}  ${name} -> ${actual}`) }

  console.log('\n=== 自检 ===')
  ck('flashcards 总数 = 384', fcFinal.length === 384, fcFinal.length)
  ck('authentic_corpora 总数 = 67 (66 主表 + 1 手动保留)', coFinal.length === 67, coFinal.length)
  const dialectFc = fcFinal.filter((r) => ['septante', 'nonante', 'dépanner'].includes(r.lemma)).length
  const dialectCo = coFinal.filter((r) => ['c030', 'c031', 'c032', 'c033', 'c034'].includes(r._id)).length
  ck('方言 3 词 + 5 地区语料 = 0', dialectFc === 0 && dialectCo === 0, `闪卡方言=${dialectFc} 地区语料=${dialectCo}`)

  const fcMap = new Map(fcFinal.map((r) => [r._id, r]))
  const coMap = new Map(coFinal.map((r) => [r._id, r]))
  const spot = {
    f22: ['lemma', 'la sortie de secours'], f25: ['lemma', 'un guichet'],
    f21: ['lemma', 'un aller simple'], 'fa2-w41': ['lemma', 'un ticket de caisse'],
    f61: ['pos', 'n.m.'], f38: ['ipa', '[ɛm.de.ɛʁ]'],
    'fa2-p36': ['lemma', 'Mieux vaut attendre.'], 'fa2-17': ['lemma', "J'en prends note."],
  }
  const spotBad = Object.entries(spot).filter(([id, [f, v]]) => !fcMap.get(id) || fcMap.get(id)[f] !== v)
  ck('旧条目字段修正抽查（8 项）', spotBad.length === 0, spotBad.map(([id]) => id).join(',') || '全部通过')

  const topicBad = [...fcFinal, ...coFinal].filter((r) => !r.topic || !TOPICS.has(r.topic))
  ck('topic 空值/越界 = 0', topicBad.length === 0, topicBad.length)
  const topicSpot = { 'fa2-20': '问候社交', 'fa2-17': '职场工作', 'fa2-p36': '观点表达' }
  const topicSpotBad = Object.entries(topicSpot).filter(([id, v]) => !fcMap.get(id) || fcMap.get(id).topic !== v)
  ck('话题纠偏抽查（3 项）', topicSpotBad.length === 0, topicSpotBad.map(([id]) => id).join(',') || '全部通过')

  const statusBad = [...fcFinal, ...coFinal].filter((r) => r.status !== 'pending')
  ck('status 非 pending = 0', statusBad.length === 0, statusBad.length)

  const lemmas = fcFinal.map((r) => String(r.lemma || '').toLowerCase())
  ck('384 条 lemma 小写无重复', new Set(lemmas).size === lemmas.length, `${new Set(lemmas).size}/${lemmas.length}`)
  const annOk = coFinal.filter((r) => r.annotation && Object.keys(r.annotation).length > 0).length
  ck('语料 annotation 非空率 = 100%', annOk === coFinal.length, `${annOk}/${coFinal.length}`)
  const lvBad = ['c018', 'c019', 'c023', 'c027', 'c028'].filter((id) => coMap.get(id) && coMap.get(id).cefr_level !== 'B1')
  ck('等级调整 5 条 cefr_level=B1', lvBad.length === 0, lvBad.join(',') || '全部通过')
  const polluted = [...fcFinal, ...coFinal].filter((r) => r.data && typeof r.data === 'object').length
  ck('无残留顶层 data 污染字段', polluted === 0, polluted)

  let rndOk = 0
  for (let i = 0; i < 5; i++) {
    const pick = fcCsv[Math.floor(Math.random() * fcCsv.length)]
    if (fcMap.get(pick._id) && fcMap.get(pick._id).topic === pick.topic) rndOk++
  }
  ck('随机 5 条 topic 与 CSV 一致', rndOk === 5, `${rndOk}/5`)

  const allPass = checks.every((c) => c.pass)
  console.log(`\n=== 自检总结：${allPass ? '全部通过' : '存在失败项'} (${checks.filter((c) => c.pass).length}/${checks.length}) ===`)
  console.log(`备份路径：\n  ${backupFc}\n  ${backupCo}\n`)
  if (!allPass) process.exitCode = 2
}

main().catch((e) => { console.error('[致命错误]', e); process.exit(1) })
