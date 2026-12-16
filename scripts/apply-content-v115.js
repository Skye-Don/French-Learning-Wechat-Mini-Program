#!/usr/bin/env node
/**
 * @deprecated 已废弃 —— 请改用 scripts/export-seed.js
 *
 * 本脚本是 V1.1.5 第一批为修补「运行时/云端双数据路径分叉」写的临时补丁，
 * 逻辑是「把运行时多出来的内容补进云端 JSON」。该方向已反转：
 *
 *   现在 scripts/seed/*.json 是由 scripts/export-seed.js 从运行时
 *   miniprogram/services/seed.js 单向导出的**派生产物**。
 *   云端多了内容应「先搬回运行时，再重新导出」，而不是用本脚本单独补云端。
 *
 * 保留本文件仅作历史参考，**不要在新流程中调用**。
 */
'use strict'
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const SEED_DIR = path.join(ROOT, 'scripts', 'seed')
const dry = process.argv.includes('--dry')

const seed = require(path.join(ROOT, 'miniprogram/services/seed'))

const lessonsPath = path.join(SEED_DIR, 'lessons.json')
const cardsPath = path.join(SEED_DIR, 'flashcards.json')

const lessons = JSON.parse(fs.readFileSync(lessonsPath, 'utf8'))
const cards = JSON.parse(fs.readFileSync(cardsPath, 'utf8'))

const lessonIds = new Set(lessons.map((l) => l._id))
const cardIds = new Set(cards.map((c) => c._id))

/* 1) 补课程 */
const newLessons = []
seed.lessons.forEach((l) => {
  if (lessonIds.has(l._id)) return
  lessonIds.add(l._id)
  newLessons.push({
    _id: l._id,
    level: l.level,
    order: l.order,
    title: l.title,
    subtitle: l.subtitle || '',
    card_count: l.card_count || 0,
    corpus_ids: l.corpus_ids || [],
  })
})

/* 2) 补词卡 */
const levelOf = {}
newLessons.concat(lessons).forEach((l) => { levelOf[l._id] = l.level })

const newCards = []
seed.flashcards.forEach((c) => {
  if (cardIds.has(c._id)) return
  cardIds.add(c._id)
  newCards.push({
    _id: c._id,
    lesson_id: c.lesson_id,
    lemma: c.lemma,
    pos: c.pos,
    ipa: c.ipa,
    zh: c.zh,
    corpus_id: c.corpus_id || '',
    column: c.pos === 'phrase' ? 'phrase' : 'word',
    level: c.level || levelOf[c.lesson_id] || 'A1',
  })
})

console.log(`课程：补 ${newLessons.length} 门`)
newLessons.forEach((l) => console.log(`  + ${l._id}  ${l.level}  ${l.title}`))
console.log(`词卡：补 ${newCards.length} 张`)
const byBucket = {}
newCards.forEach((c) => {
  const k = `${c.level}/${c.column}`
  byBucket[k] = (byBucket[k] || 0) + 1
})
Object.keys(byBucket).sort().forEach((k) => console.log(`  ${k}: ${byBucket[k]}`))

if (dry) {
  console.log('\n--dry 模式，未写入')
  process.exit(0)
}

lessons.push(...newLessons)
cards.push(...newCards)
fs.writeFileSync(lessonsPath, JSON.stringify(lessons, null, 2), 'utf8')
fs.writeFileSync(cardsPath, JSON.stringify(cards, null, 2), 'utf8')
console.log(`\n✓ 已写入：lessons.json ${lessons.length} 条 / flashcards.json ${cards.length} 条`)
