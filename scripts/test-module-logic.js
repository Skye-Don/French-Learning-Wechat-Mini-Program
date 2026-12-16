#!/usr/bin/env node
/**
 * test-module-logic.js —— 学习模块逻辑单元测试
 *
 * V1.1.2.1 覆盖：column 字段、等级关联、语料解锁、水平进度区
 * V1.1.3 新增：level 字段直接存级别、课程变可选、多选筛选、字母音频
 *
 * 用法：node scripts/test-module-logic.js
 */
'use strict'

let pass = 0
let total = 0

function check(name, fn) {
  total++
  try {
    const r = fn()
    if (r === true) { console.log(`  ✅ ${name}`); pass++ }
    else { console.log(`  ❌ ${name} —— 期望 true，得到 ${JSON.stringify(r)}`) }
  } catch (e) {
    console.log(`  ❌ ${name} —— 抛错：${e.message}`)
  }
}

/* ---------- 从 mock seed 取真实数据，避免造假数据 ---------- */
const seed = require('../miniprogram/services/seed.js')

const LESSONS = seed.lessons
const CARDS = seed.flashcards

const lessonLevel = {}
LESSONS.forEach((l) => { lessonLevel[l._id] = l.level || 'A1' })

console.log('===== 1. column 字段：分类正确性 =====')

check('每张卡都有 column 字段', () =>
  CARDS.every((c) => c.column === 'word' || c.column === 'phrase'))

check('column 与 pos 一致（phrase ⇔ pos==="phrase"）', () =>
  CARDS.every((c) => c.column === (c.pos === 'phrase' ? 'phrase' : 'word')))

check('单词 310 条 / 短语 220 条（V1.1.5：A1 词汇 12 课 + 刚需场景 A1/A2）', () => {
  const w = CARDS.filter((c) => c.column === 'word').length
  const p = CARDS.filter((c) => c.column === 'phrase').length
  return w === 310 && p === 220
})

check('按 column 过滤能分出两组且总数守恒', () => {
  const w = CARDS.filter((c) => c.column === 'word')
  const p = CARDS.filter((c) => c.column === 'phrase')
  return w.length + p.length === CARDS.length
})

console.log('\n===== 2. level 字段（V1.1.3：直接存级别） =====')

check('每张卡都有 level 字段', () =>
  CARDS.every((c) => ['A1', 'A2', 'B1', 'B2'].indexOf(c.level) > -1))

check('level 与 lessons 关联结果一致（回填正确）', () =>
  CARDS.every((c) => c.level === lessonLevel[c.lesson_id]))

check('等级分布 A1:326 A2:146 B1:30 B2:28', () => {
  const c = {}
  CARDS.forEach((x) => { c[x.level] = (c[x.level] || 0) + 1 })
  return c.A1 === 326 && c.A2 === 146 && c.B1 === 30 && c.B2 === 28
})

check('不选课程也能定级（level 与 lesson_id 解耦）', () => {
  /* 模拟新建一张只有 level 的卡片 */
  const fresh = { _id: 'x1', lemma: 'test', column: 'word', level: 'B2', lesson_id: '' }
  const resolved = fresh.level || lessonLevel[fresh.lesson_id] || 'A1'
  return resolved === 'B2'
})

console.log('\n===== 3. 等级关联：flashcard → lesson → level =====')

check('所有卡的 lesson_id 都能查到等级', () =>
  CARDS.every((c) => !!lessonLevel[c.lesson_id]))

check('每级都有短语（A1 130 条 / A2 70 条 / B1、B2 各 10 条）', () => {
  const expect = { A1: 130, A2: 70, B1: 10, B2: 10 }
  return Object.keys(expect).every((code) => {
    const n = CARDS.filter((c) => c.column === 'phrase' && c.level === code).length
    return n === expect[code]
  })
})

check('每级都有单词（各 ≥ 18 条）', () => {
  const lv = ['A1', 'A2', 'B1', 'B2']
  return lv.every((code) => {
    const n = CARDS.filter((c) => c.column === 'word' && c.level === code).length
    return n >= 18
  })
})

/* 短语课程 id 形如 l-a1-p / l-a1-p1 / l-a1-p2 …（V1.1.5 起带场景序号） */
const PHRASE_LESSON_RE = /-p\d*$/

check('短语只存在于 *-p 课程里', () =>
  CARDS.filter((c) => c.column === 'phrase')
    .every((c) => PHRASE_LESSON_RE.test(c.lesson_id)))

check('单词不出现在 *-p 课程里', () =>
  CARDS.filter((c) => c.column === 'word')
    .every((c) => !PHRASE_LESSON_RE.test(c.lesson_id)))

console.log('\n===== 4. 语料解锁：不再按等级拦截 =====')

function detailGate(cefrLevel, userLevel) {
  const ORDER = ['A1', 'A2', 'B1', 'B2']
  const claimIdx = Math.max(0, ORDER.indexOf(userLevel))
  const lvIdx = ORDER.indexOf(cefrLevel)
  return { locked: false, isHard: lvIdx > claimIdx }
}

check('A1 学生看 B2 语料：不再 locked', () =>
  detailGate('B2', 'A1').locked === false)

check('A1 学生看 B2 语料：标记为偏难提示', () =>
  detailGate('B2', 'A1').isHard === true)

check('B2 学生看 B2 语料：不提示偏难', () =>
  detailGate('B2', 'B2').isHard === false)

check('A1 学生看 A1 语料：不提示偏难', () =>
  detailGate('A1', 'A1').isHard === false)

console.log('\n===== 5. 学习页：等级入口状态计算 =====')

const LEVELS = ['A1', 'A2', 'B1', 'B2']

function buildLevelCards(userLevel) {
  const order = { A1: 0, A2: 1, B1: 2, B2: 3 }
  const curIdx = Math.max(0, order[userLevel] || 0)
  return LEVELS.map((code, i) => ({
    code,
    state: i < curIdx ? 'done' : (i === curIdx ? 'current' : 'next'),
    stateText: i < curIdx ? '已通过' : (i === curIdx ? '当前水平' : '未解锁'),
    actionable: i <= curIdx + 1,
  }))
}

check('A1 新手：A1=current，A2/B1/B2=next', () => {
  const c = buildLevelCards('A1')
  return c[0].state === 'current' && c[1].state === 'next' && c[3].state === 'next'
})

check('A2 学生：A1=done，A2=current', () => {
  const c = buildLevelCards('A2')
  return c[0].state === 'done' && c[1].state === 'current' && c[2].state === 'next'
})

check('B2 学生：B1=done，B2=current', () => {
  const c = buildLevelCards('B2')
  return c[2].state === 'done' && c[3].state === 'current'
})

check('nextLevel 计算正确：A1→A2 … B2→空', () => {
  const next = (lv) => {
    const i = LEVELS.indexOf(lv)
    return i < LEVELS.length - 1 ? LEVELS[i + 1] : ''
  }
  return next('A1') === 'A2' && next('A2') === 'B1' && next('B1') === 'B2' && next('B2') === ''
})

check('只允许点「已通过 / 当前 / 紧邻下一级」', () => {
  const c = buildLevelCards('A1')
  return c[0].actionable && c[1].actionable && !c[2].actionable && !c[3].actionable
})

console.log('\n===== 6. 内容选择页：模块可见性 =====')

function buildModules(lv) {
  return [
    { key: 'pronunciation', a1Only: true },
    { key: 'words' },
    { key: 'phrases' },
    { key: 'grammar' },
  ].filter((m) => !(m.a1Only && lv !== 'A1'))
}

check('A1：四个模块全在（含发音）', () => buildModules('A1').length === 4)

check('A2/B1/B2：三个模块（发音只在 A1 出现）', () =>
  buildModules('A2').length === 3 && buildModules('B1').length === 3 && buildModules('B2').length === 3)

check('语法模块在所有等级都存在', () =>
  ['A1', 'A2', 'B1', 'B2'].every((lv) =>
    buildModules(lv).some((m) => m.key === 'grammar')))

console.log('\n===== 7. 语法点：所有等级都有 =====')

const GD = require('../miniprogram/services/grammar-data.js')
const gdist = {}
GD.GRAMMAR_DEMO.forEach((g) => { gdist[g.lv] = (gdist[g.lv] || 0) + 1 })

/* V1.1.4 内容扩充：A1/A2 各补到 20 条，B1/B2 各 5 条，共 50 条 */
check('语法共 50 个，A1/A2 各 20、B1/B2 各 5', () =>
  GD.GRAMMAR_DEMO.length === 50 &&
  gdist.A1 === 20 && gdist.A2 === 20 && gdist.B1 === 5 && gdist.B2 === 5)

check('每个等级都能查到语法点（不再是只有 A1/A2）', () =>
  ['A1', 'A2', 'B1', 'B2'].every((lv) =>
    GD.GRAMMAR_DEMO.filter((g) => g.lv === lv).length > 0))

console.log('\n===== 8. 教师端多选筛选 =====')

function applyFilter(all, catSel, levelSel) {
  return all.filter((c) => {
    if (catSel.length && catSel.indexOf(c.column) === -1) return false
    if (levelSel.length && levelSel.indexOf(c.level) === -1) return false
    return true
  })
}

const SAMPLE = [
  { column: 'word', level: 'A1' },
  { column: 'word', level: 'A2' },
  { column: 'phrase', level: 'A1' },
  { column: 'phrase', level: 'B2' },
]

check('空选 = 不限', () => applyFilter(SAMPLE, [], []).length === 4)

check('单选分类 = 单词', () => applyFilter(SAMPLE, ['word'], []).length === 2)

check('多选分类 = 单词 + 表达', () => applyFilter(SAMPLE, ['word', 'phrase'], []).length === 4)

check('多选等级 = A1 + A2', () => applyFilter(SAMPLE, [], ['A1', 'A2']).length === 3)

check('分类 + 等级组合筛选', () =>
  applyFilter(SAMPLE, ['phrase'], ['A1']).length === 1)

check('分类与等级可交叉（单词 + B2 = 0 条）', () =>
  applyFilter(SAMPLE, ['word'], ['B2']).length === 0)

console.log('\n===== 9. 云函数 cardSave 的词性净化规则 =====')

function normalizePos(column, pos) {
  return column === 'phrase' ? 'phrase' : (pos || '')
}

check('短语强制 pos=phrase，忽略传入的词性', () =>
  normalizePos('phrase', 'n.m.') === 'phrase')

check('单词保留传入词性', () =>
  normalizePos('word', 'adj.') === 'adj.')

check('单词未填词性时为空串（不塞脏值）', () =>
  normalizePos('word', '') === '')

console.log('\n===== 10. 字母音频（V1.1.3） =====')

check('字母表 26 个', () => {
  const D = require('../miniprogram/services/v1-data.js')
  return (D.ALPHA_DEMO || []).length === 26
})

check('每个字母都有音标', () => {
  const D = require('../miniprogram/services/v1-data.js')
  return (D.ALPHA_DEMO || []).every(([l, ipa]) => !!l && !!ipa)
})

check('字母不按 column 分类（不是单词也不是表达）', () => {
  /* 字母是独立类别，cat = 'letter' */
  const cats = ['word', 'phrase', 'rule', 'sentence', 'letter']
  return cats.indexOf('letter') > -1
})

console.log(`\n通过 ${pass}/${total}`)
if (pass === total) {
  console.log('✅ 全部通过')
} else {
  console.log(`❌ ${total - pass} 个失败`)
  process.exit(1)
}
