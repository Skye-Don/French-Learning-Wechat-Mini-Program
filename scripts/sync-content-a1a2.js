#!/usr/bin/env node
/**
 * V1.1.4 内容扩充：把本地语法点与词卡同步到云端数据库（幂等）
 *
 *   - 语法点：grammar-data.js 的 50 条 → grammar_points 集合
 *       按 (lv, t) 匹配：已存在则更新（补 exAudio 结构），不存在则新增。
 *       同等级内按 order 排序。
 *   - 词卡：seed/flashcards.json 的 270 条 → flashcards 集合
 *       按 _id 匹配：已存在跳过（不覆盖教师录入的 audio），不存在则新增。
 *
 * 用法：node scripts/sync-content-a1a2.js
 *       node scripts/sync-content-a1a2.js --dry
 */
'use strict'
const path = require('path')
const fs = require('fs')
const { loadCloudKey } = require('./cloud-key')

const ROOT = path.join(__dirname, '..')
const tcb = require(path.join(ROOT, 'scripts/node_modules/@cloudbase/node-sdk'))
const dry = process.argv.includes('--dry')

async function main() {
  const k = loadCloudKey()
  const app = tcb.init({ env: k.envId, secretId: k.secretId, secretKey: k.secretKey, region: k.region })
  const db = app.database()

  /* ---------- 1. 语法点 ---------- */
  const { GRAMMAR_DEMO } = require(path.join(ROOT, 'miniprogram/services/grammar-data.js'))
  const gpColl = db.collection('grammar_points')
  const gpAll = await gpColl.limit(1000).get()
  const gpByLT = {}
  ;(gpAll.data || []).forEach((d) => { gpByLT[`${d.lv}|${d.t}`] = d })

  // 按等级内顺序编号
  const orderCounter = {}
  let gpAdd = 0, gpUpd = 0
  for (const g of GRAMMAR_DEMO) {
    const key = `${g.lv}|${g.t}`
    orderCounter[g.lv] = (orderCounter[g.lv] || 0) + 1
    const doc = {
      lv: g.lv, t: g.t, zh: g.zh, f: g.f || '',
      p: g.p || [], ex: g.ex || [],
      exAudio: Array.isArray(g.exAudio) ? g.exAudio : (g.ex || []).map(() => ''),
      order: orderCounter[g.lv],
      updated_at: new Date(),
    }
    if (gpByLT[key]) {
      // 保留云端已有的整体 audio 字段；只更新内容与 exAudio 结构
      const patch = { ...doc }
      if (gpByLT[key].audio !== undefined) patch.audio = gpByLT[key].audio
      if (!dry) await gpColl.doc(gpByLT[key]._id).update(patch)
      gpUpd++
    } else {
      if (!dry) await gpColl.add({ ...doc, created_at: new Date() })
      gpAdd++
    }
  }
  console.log(`语法点：新增 ${gpAdd}，更新 ${gpUpd}（共 ${GRAMMAR_DEMO.length}）`)

  /* ---------- 2. 词卡 ---------- */
  const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/seed/flashcards.json'), 'utf8'))
  const fcColl = db.collection('flashcards')
  const fcAll = await fcColl.limit(1000).get()
  const fcIds = new Set((fcAll.data || []).map((d) => d._id))
  let fcAdd = 0
  for (const c of cards) {
    if (fcIds.has(c._id)) continue
    const doc = { ...c, created_at: new Date() }
    if (!dry) await fcColl.add(doc)
    fcAdd++
  }
  console.log(`词卡：新增 ${fcAdd}（seed 共 ${cards.length}，云端已有 ${fcIds.size}）`)

  if (dry) { console.log('\n[dry] 未写云端'); return }

  /* ---------- 3. 校验 ---------- */
  const gpCheck = await gpColl.limit(1000).get()
  const byLv = {}
  ;(gpCheck.data || []).forEach((d) => { byLv[d.lv] = (byLv[d.lv] || 0) + 1 })
  console.log('\n[校验] 云端语法点分布:', JSON.stringify(byLv))
  const fcCheck = await fcColl.limit(1000).get()
  const fcBy = {}
  ;(fcCheck.data || []).forEach((d) => { const kk = `${d.level}/${d.column}`; fcBy[kk] = (fcBy[kk] || 0) + 1 })
  console.log('[校验] 云端词卡分布:', JSON.stringify(fcBy))
  console.log('\n[完成]')
}

main().catch((e) => { console.error('[x] 失败:', e.message || e); process.exit(1) })
