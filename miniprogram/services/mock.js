/**
 * Mock 数据实现 —— 仅用于「未配置云环境 ID」的开发/演示期
 *
 * 与 cloud.js 保持完全一致的函数签名与返回结构，页面层无感知。
 * 数据存在 wx.setStorageSync('fm_mock_db_v1')，这是**刻意为之的开发替身**；
 * 正式上线前请确认 cloudEnvId 已填，届时本文件不会被任何页面调用，
 * 也可整体删除（见 README「上线前检查」）。
 */

const seed = require('./seed')
const { beijingDate, recentDays } = require('../utils/date')

const DB_KEY = 'fm_mock_db_v1'
const SESSION_KEY = 'fm_mock_session_v1'

function nowISO() {
  return new Date().toISOString()
}

function buildInitialDB() {
  const ts = nowISO()
  return {
    corpora: seed.corpora.map((c) => ({
      ...c,
      /* 演示数据默认已放行；与真云 status 口径对齐 */
      status: c.status || 'approved',
      review_status: c.review_status || 'published',
      created_at: ts,
      updated_at: ts,
    })),
    lessons: seed.lessons,
    flashcards: seed.flashcards.map((c) => ({ ...c, status: c.status || 'approved' })),
    users: [
      {
        _id: 'u_demo',
        openid: 'mock_openid_demo',
        nickName: 'Étudiant',
        avatarUrl: '',
        role: 'learner',
        level: 'A1',
        created_at: ts,
        last_active_at: ts,
      },
    ],
    prefs: {
      sensitive_opt_in: false,
      daily_goal: 10,
      reminder_enabled: false,
      reminder_time: '20:00',
      subscribe_quota: 0,
      subscribe_total: 0,
      onboarded: false,
    },
    checkins: [],
    records: [],
    card_progress: {},
  }
}

function readDB() {
  try {
    const raw = wx.getStorageSync(DB_KEY)
    if (raw && raw.corpora) return raw
  } catch (e) {
    console.warn('[mock] 读取失败，重建', e)
  }
  const db = buildInitialDB()
  writeDB(db)
  return db
}

function writeDB(db) {
  try {
    wx.setStorageSync(DB_KEY, db)
  } catch (e) {
    console.error('[mock] 写入失败', e)
  }
}

/** 模拟网络延迟，让加载态可见 */
function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function pageOf(list, page = 1, pageSize = 20) {
  const start = (page - 1) * pageSize
  return {
    list: list.slice(start, start + pageSize),
    total: list.length,
    hasMore: start + pageSize < list.length,
    page,
  }
}

/* ---------------------------- 认证与用户 ---------------------------- */

async function login(payload) {
  await delay(180)
  const db = readDB()
  const user = db.users[0]
  if (payload && typeof payload === 'object') {
    if (payload.nickName) user.nickName = payload.nickName
    if (payload.avatarUrl) user.avatarUrl = payload.avatarUrl
  }
  const session = { openid: user.openid, role: user.role, nickName: user.nickName }
  try {
    wx.setStorageSync(SESSION_KEY, session)
  } catch (e) { /* ignore */ }
  db.users[0].last_active_at = nowISO()
  writeDB(db)
  return { code: 0, data: { session, user, prefs: db.prefs } }
}

async function getUserProfile() {
  await delay(120)
  const db = readDB()
  return { code: 0, data: { user: db.users[0], prefs: db.prefs } }
}

/** 保存用户主动填写/授权的昵称与头像（Mock 存本地） */
async function updateProfile(patch) {
  await delay(160)
  const db = readDB()
  const allow = ['nickName', 'avatarUrl']
  allow.forEach((k) => {
    if (typeof patch[k] === 'string' && patch[k]) db.users[0][k] = patch[k]
  })
  writeDB(db)
  return { code: 0, data: { user: db.users[0], prefs: db.prefs } }
}

/** 本地会话是否还在（Mock 模式下等同于「已登录过」） */
function hasSession() {
  try {
    return !!wx.getStorageSync(SESSION_KEY)
  } catch (e) {
    return false
  }
}

function clearSession() {
  try {
    wx.removeStorageSync(SESSION_KEY)
  } catch (e) { /* ignore */ }
}

async function updatePreferences(patch) {
  await delay(120)
  const db = readDB()
  db.prefs = { ...db.prefs, ...patch }
  writeDB(db)
  return { code: 0, data: db.prefs }
}

async function optInSensitive(value) {
  return updatePreferences({ sensitive_opt_in: !!value, onboarded: true })
}

/* 订阅消息：本地仅累计额度计数，真实下发在云端定时函数 */
async function recordSubscribe(delta) {
  await delay(80)
  const db = readDB()
  db.prefs.subscribe_quota = (db.prefs.subscribe_quota || 0) + (delta || 1)
  db.prefs.subscribe_total = (db.prefs.subscribe_total || 0) + (delta || 1)
  writeDB(db)
  return { code: 0, data: db.prefs }
}

const LEVEL_ORDER = { A1: 0, A2: 1, B1: 2, B2: 3 }
async function claimLevel(level) {
  await delay(100)
  const want = String(level || '').toUpperCase()
  if (typeof LEVEL_ORDER[want] === 'undefined') return { code: 400, message: '无效的等级' }
  const db = readDB()
  const cur = LEVEL_ORDER[String((db.user && db.user.level) || 'A1').toUpperCase()]
  if (LEVEL_ORDER[want] > (cur == null ? 0 : cur) && LEVEL_ORDER[want] !== cur + 1) {
    return { code: 403, message: '请先通过前一级的测试' }
  }
  db.user = db.user || {}
  db.user.level = want
  writeDB(db)
  return { code: 0, data: { level: want } }
}

/* ---------------------------- 课程与闪卡 ---------------------------- */

async function getLevels() {
  await delay(120)
  const db = readDB()
  const levels = ['A1', 'A2', 'B1', 'B2'].map((code) => {
    const lessons = db.lessons.filter((l) => l.level === code)
    const learned = lessons.reduce((acc, l) => {
      const ids = db.flashcards.filter((f) => f.lesson_id === l._id).map((f) => f._id)
      return acc + ids.filter((id) => db.card_progress[id]).length
    }, 0)
    const total = lessons.reduce(
      (acc, l) => acc + db.flashcards.filter((f) => f.lesson_id === l._id).length,
      0
    )
    return {
      code,
      labels: {
        A1: '入门', A2: '初级', B1: '进阶', B2: '高阶',
      }[code],
      desc: {
        A1: '打招呼、点单、问路',
        A2: '办事、购物、约时间',
        B1: '职场、俚语、地区变体',
        B2: '新闻、论证、书面表达',
      }[code],
      lessonCount: lessons.length,
      cardCount: total,
      learnedCount: learned,
      published: total > 0,
    }
  })
  return { code: 0, data: levels }
}

async function getLessons(level) {
  await delay(140)
  const db = readDB()
  const list = db.lessons
    .filter((l) => !level || l.level === level)
    .sort((a, b) => a.order - b.order)
    .map((l) => {
      const cards = db.flashcards.filter((f) => f.lesson_id === l._id)
      const learned = cards.filter((f) => db.card_progress[f._id]).length
      return { ...l, card_count: cards.length, learned_count: learned }
    })
  return { code: 0, data: list }
}

async function getFlashcards(lessonId) {
  await delay(160)
  const db = readDB()
  const cards = db.flashcards.filter((f) => f.lesson_id === lessonId)
  const enriched = cards.map((c) => {
    const corpus = db.corpora.find((x) => x._id === c.corpus_id)
    return {
      ...c,
      progress: db.card_progress[c._id] || null,
      corpus: corpus
        ? { _id: corpus._id, original_text: corpus.original_text, translation: corpus.translation }
        : null,
    }
  })
  return { code: 0, data: enriched }
}

/* 学习模块用：按 column（word/phrase）+ level 取卡（Mock） */
async function getModuleCards(column, level) {
  await delay(160)
  const db = readDB()
  const lessonLevel = {}
  const lessonTitle = {}
  const lessonSub = {}
  ;(db.lessons || []).forEach((l) => {
    lessonLevel[l._id] = l.level || 'A1'
    lessonTitle[l._id] = l.title || l._id
    lessonSub[l._id] = l.subtitle || ''
  })
  let list = (db.flashcards || [])
    .filter((c) => (c.status || 'approved') === 'approved')
    .map((c) => ({
    id: c._id,
    lemma: c.lemma || '',
    pos: c.pos || '',
    ipa: c.ipa || '',
    zh: c.zh || '',
    column: c.pos === 'phrase' ? 'phrase' : 'word',
    lessonId: c.lesson_id || '',
    lessonTitle: lessonTitle[c.lesson_id] || '',
    lessonSub: lessonSub[c.lesson_id] || '',
    level: c.level || lessonLevel[c.lesson_id] || 'A1',
    audio: c.audio || '',
  }))
  if (column === 'word' || column === 'phrase') list = list.filter((c) => c.column === column)
  if (level) list = list.filter((c) => c.level === level)

  const groups = []
  const gMap = {}
  list.forEach((c) => {
    const key = c.lessonId || '__custom__'
    if (!gMap[key]) {
      gMap[key] = {
        id: key,
        title: c.lessonId ? (c.lessonTitle || key) : '自主添加',
        subtitle: c.lessonId ? c.lessonSub : '教师后台直接录入的卡片',
        level: c.level,
        custom: !c.lessonId,
        cards: [],
      }
      groups.push(gMap[key])
    }
    gMap[key].cards.push(c)
  })
  return { code: 0, data: { list, groups, total: list.length } }
}

/* 及时复习：真实待复习卡片（Mock）
   数据源 = db.card_progress（已学过的卡）。
   排序：「上次答错」优先 → 「已到期」→ 「最近学过」。
   首页计数与复习页共用本函数，保证两处数字一致。 */
async function getDueCards(limit) {
  await delay(140)
  const db = readDB()
  const progress = db.card_progress || {}
  const ids = Object.keys(progress)
  if (!ids.length) return { code: 0, data: { list: [], total: 0, learnedTotal: 0 } }

  const now = Date.now()
  const rows = []
  ids.forEach((cardId) => {
    const card = (db.flashcards || []).find((c) => c._id === cardId && (c.status || 'approved') === 'approved')
    if (!card) return
    const p = progress[cardId] || {}
    const dueAt = p.next_review_at ? new Date(p.next_review_at).getTime() : 0
    const isDue = !dueAt || dueAt <= now
    const wrong = p.known === false
    const rank = wrong ? 0 : (isDue ? 1 : 2)
    const corpus = (db.corpora || []).find((x) => x._id === card.corpus_id)
    rows.push({
      rank,
      updatedAt: p.updated_at ? new Date(p.updated_at).getTime() : 0,
      card: {
        ...card,
        corpus: corpus ? { _id: corpus._id, original_text: corpus.original_text, translation: corpus.translation } : null,
      },
    })
  })

  rows.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : b.updatedAt - a.updatedAt))

  let picked = rows.filter((r) => r.rank <= 1)
  if (!picked.length) picked = rows
  const cap = Math.min(Number(limit) || 50, 100)
  const list = picked.slice(0, cap).map((r) => ({
    ...r.card,
    weak: r.rank === 0,
    tag: r.rank === 0 ? '上次答错 · 优先复习' : (r.rank === 1 ? '已到期 · 该复习了' : '最近学过'),
  }))

  return { code: 0, data: { list, total: list.length, learnedTotal: rows.length } }
}

async function submitReview(cardId, known) {
  await delay(90)
  const db = readDB()
  const prev = db.card_progress[cardId] || { ease: 2.5, interval: 0, reps: 0 }
  // SM-2 简化版：V0 只记录，不驱动排期（PRD 9.5 明确 V0 不做间隔重复）
  db.card_progress[cardId] = {
    known: !!known,
    ease: known ? Math.min(prev.ease + 0.1, 3.0) : Math.max(prev.ease - 0.2, 1.3),
    interval: known ? Math.max(1, Math.round(prev.interval * prev.ease || 1)) : 1,
    reps: prev.reps + 1,
    updated_at: nowISO(),
  }
  db.records.push({
    _id: 'r_' + Date.now(),
    user_id: db.users[0]._id,
    type: 'flashcard',
    target_id: cardId,
    action: known ? 'known' : 'unknown',
    created_at: nowISO(),
  })
  writeDB(db)
  return { code: 0, data: db.card_progress[cardId] }
}

/* ---------------------------- 打卡 ---------------------------- */

async function checkin() {
  await delay(160)
  const db = readDB()
  const today = beijingDate()
  const exists = db.checkins.find((c) => c.date === today)
  if (exists) {
    return { code: 0, data: { already: true, date: today, streak: computeStreak(db.checkins) } }
  }
  db.checkins.push({
    _id: 'ck_' + Date.now(),
    user_id: db.users[0]._id,
    date: today,
    created_at: nowISO(),
  })
  writeDB(db)
  return { code: 0, data: { already: false, date: today, streak: computeStreak(db.checkins) } }
}

function computeStreak(checkins) {
  const dates = checkins.map((c) => c.date).sort().reverse()
  if (!dates.length) return 0
  const today = beijingDate()
  const set = new Set(dates)
  let streak = 0
  let cursor = new Date(today + 'T00:00:00')
  // 今天没打卡则从昨天开始算
  if (!set.has(today)) cursor = new Date(cursor.getTime() - 86400000)
  while (true) {
    const key = cursor.toISOString().slice(0, 10)
    if (set.has(key)) {
      streak++
      cursor = new Date(cursor.getTime() - 86400000)
    } else break
  }
  return streak
}

async function getTodaySummary() {
  await delay(140)
  const db = readDB()
  const today = beijingDate()
  const todayRecords = db.records.filter((r) => (r.created_at || '').slice(0, 10) === today)
  const learnedToday = new Set(todayRecords.filter((r) => r.type === 'flashcard').map((r) => r.target_id))
  const week = recentDays(7).map((d) => ({
    date: d,
    count: db.records.filter((r) => (r.created_at || '').slice(0, 10) === d).length,
  }))
  return {
    code: 0,
    data: {
      date: today,
      goal: db.prefs.daily_goal,
      learnedToday: learnedToday.size,
      totalLearned: Object.keys(db.card_progress).length,
      streak: computeStreak(db.checkins),
      checkedIn: db.checkins.some((c) => c.date === today),
      week,
      checkinDates: db.checkins.map((c) => c.date),
    },
  }
}

async function getCheckins() {
  return getTodaySummary()
}

/* ---------------------------- 真实语料 ---------------------------- */

async function getAuthenticCorpora(params = {}) {
  await delay(200)
  const db = readDB()
  const { sourceType, level, variety, keyword, page = 1, pageSize = 10 } = params
  let list = db.corpora.filter((c) => (c.status || 'approved') === 'approved')
  if (!db.prefs.sensitive_opt_in) list = list.filter((c) => !c.is_sensitive)
  if (sourceType) list = list.filter((c) => c.source_type === sourceType)
  if (level) list = list.filter((c) => c.cefr_level === level)
  if (variety) list = list.filter((c) => c.language_variety === variety)
  if (keyword) {
    const k = keyword.toLowerCase()
    list = list.filter(
      (c) =>
        c.original_text.toLowerCase().includes(k) ||
        (c.translation || '').includes(keyword)
    )
  }
  list = list.slice().sort((a, b) => (b.publish_date || '').localeCompare(a.publish_date || ''))
  return { code: 0, data: pageOf(list, page, pageSize) }
}

async function getCorpusDetail(id) {
  await delay(160)
  const db = readDB()
  const item = db.corpora.find((c) => c._id === id)
  if (!item) return { code: 404, message: '语料不存在' }
  const related = db.corpora
    .filter((c) => c._id !== id && (c.status || 'approved') === 'approved' && c.source_type === item.source_type)
    .slice(0, 3)
  return { code: 0, data: { corpus: item, related } }
}

async function dailyCorpus() {
  await delay(140)
  const db = readDB()
  const pool = db.corpora.filter((c) => (c.status || 'approved') === 'approved')
  if (!pool.length) return { code: 0, data: null }
  // 以日期为种子，保证当天稳定
  const seedNum = Number(beijingDate().replace(/-/g, ''))
  return { code: 0, data: pool[seedNum % pool.length] }
}

/* 语法点：mock 模式直接用本地全集 */
async function getGrammarPoints(lv) {
  await delay(120)
  const { GRAMMAR_DEMO } = require('./grammar-data')
  const list = lv ? GRAMMAR_DEMO.filter((g) => g.lv === lv) : GRAMMAR_DEMO
  return { code: 0, data: list.map((g, i) => ({ ...g, i })) }
}

/* 发音规则音频：mock 模式全部未录制 */
async function getPronRules() {
  await delay(100)
  return { code: 0, data: [] }
}

/* 26 个字母：mock 模式没有云存储音频，只给字母与音标 */
async function getAlphaLetters() {
  await delay(100)
  const D = require('./v1-data')
  return {
    code: 0,
    data: (D.ALPHA_DEMO || []).map(([letter, ipa], i) => ({
      letter, ipa, order: i, audio: '',
    })),
  }
}

/* ---------------------------- 管理端 ---------------------------- */

const ADMIN_KEY = 'fm_mock_admin_v1'

/* 闪卡管理（Mock）：教师端轻量版 CRUD */
async function adminListCards() {
  await delay(160)
  const db = readDB()
  const lessonLevel = {}
  const lessonTitle = {}
  ;(db.lessons || []).forEach((l) => {
    lessonLevel[l._id] = l.level || 'A1'
    lessonTitle[l._id] = l.title || l._id
  })
  const list = (db.flashcards || []).map((c) => ({
    id: c._id,
    lemma: c.lemma || '',
    pos: c.pos || '',
    ipa: c.ipa || '',
    zh: c.zh || '',
    column: c.pos === 'phrase' ? 'phrase' : 'word',
    lessonId: c.lesson_id || '',
    lessonTitle: lessonTitle[c.lesson_id] || (c.lesson_id || ''),
    level: c.level || lessonLevel[c.lesson_id] || 'A1',
    audio: c.audio || '',
    status: c.status || 'pending',
    topic: c.topic || '',
  }))
  const counts = { all: list.length, word: 0, phrase: 0 }
  const levelCounts = {}
  list.forEach((c) => {
    counts[c.column] = (counts[c.column] || 0) + 1
    levelCounts[c.level] = (levelCounts[c.level] || 0) + 1
  })
  return { code: 0, data: { list, total: list.length, counts, levelCounts } }
}

async function adminGetCard(id) {
  await delay(120)
  const db = readDB()
  const c = (db.flashcards || []).find((x) => x._id === id)
  if (!c) return { code: 404, message: '闪卡不存在' }
  return {
    code: 0,
    data: {
      id: c._id, lemma: c.lemma || '', pos: c.pos || '', ipa: c.ipa || '',
      zh: c.zh || '', column: c.pos === 'phrase' ? 'phrase' : 'word',
      lessonId: c.lesson_id || '', level: c.level || '', audio: c.audio || '',
    },
  }
}

async function adminSaveCard(payload) {
  await delay(140)
  const db = readDB()
  const { id, lemma, pos, ipa, zh, column, level, lessonId, audio } = payload
  if (!lemma || !String(lemma).trim()) return { code: 400, message: '法语内容不能为空' }
  if (!level) return { code: 400, message: '请选择级别' }
  const isPhrase = column === 'phrase'
  const rec = {
    lemma: String(lemma).trim(),
    ipa: ipa || '',
    zh: zh || '',
    pos: isPhrase ? 'phrase' : (pos || ''),
    column: isPhrase ? 'phrase' : 'word',
    level,
    lesson_id: lessonId || '',
  }
  if (audio !== undefined) rec.audio = audio
  if (id) {
    const i = (db.flashcards || []).findIndex((x) => x._id === id)
    if (i > -1) db.flashcards[i] = { ...db.flashcards[i], ...rec }
    writeDB(db)
    return { code: 0, data: { id } }
  }
  const newId = 'f' + Date.now().toString(36)
  db.flashcards.push({ _id: newId, status: 'pending', ...rec })
  writeDB(db)
  return { code: 0, data: { id: newId } }
}

async function adminDeleteCard(id) {
  await delay(120)
  const db = readDB()
  db.flashcards = (db.flashcards || []).filter((x) => x._id !== id)
  writeDB(db)
  return { code: 0, data: true }
}

async function adminReviewCard(id, decision = 'pass') {
  await delay(140)
  const db = readDB()
  const card = (db.flashcards || []).find((x) => x._id === id)
  if (!card) return { code: 404, message: '闪卡不存在' }
  const from = card.status || 'pending'
  const to = decision === 'pass' ? 'approved' : 'pending'
  card.status = to
  card.reviewed_at = nowISO()
  writeDB(db)
  return { code: 0, data: { _id: id, status: to, from } }
}

/* 音频（mock）：本地内存模拟，值为 { url, at } */
const MOCK_AUDIO = {}

async function adminAudioList() {
  await delay(200)
  const { PRON_RULES } = require('./pronunciation-data')
  const { ALPHA_DEMO } = require('./v1-data')
  const rules = PRON_RULES.map((r) => ({
    kind: 'rule', cat: 'rule', id: r.key, text: r.say || r.g, ipa: r.ipa,
    level: 'A1', audio: (MOCK_AUDIO[r.key] || {}).url || '',
    audioAt: (MOCK_AUDIO[r.key] || {}).at || 0, fileId: r.key,
  }))
  const letters = (ALPHA_DEMO || []).map(([l, ipa], i) => ({
    kind: 'letter', cat: 'letter', id: l, text: l, ipa,
    level: 'A1', audio: (MOCK_AUDIO['alpha-' + l] || {}).url || '',
    audioAt: (MOCK_AUDIO['alpha-' + l] || {}).at || 0, fileId: l,
  }))
  /* 按录音时间倒序，与云端一致 */
  const list = rules.concat(letters).sort((a, b) => (b.audioAt || 0) - (a.audioAt || 0))
  return {
    code: 0,
    data: { list, total: list.length, recorded: list.filter((x) => x.audio).length },
  }
}

async function adminSaveAudio(kind, id, audio) {
  await delay(160)
  MOCK_AUDIO[id] = { url: audio, at: Date.now() }
  return { code: 0, data: { kind, id, audio, audioAt: MOCK_AUDIO[id].at } }
}

async function adminLogin(password) {
  await delay(200)
  /* 演示占位口令 → 角色映射（mock 仅用于本地演示，非真实口令） */
  const MOCK_PASSWORDS = { DEMO_SUPER_PW: 'super_admin', DEMO_ADMIN_PW: 'admin' }
  const role = MOCK_PASSWORDS[password]
  if (!role) {
    return { code: 401, message: '口令不正确' }
  }
  try {
    wx.setStorageSync(ADMIN_KEY, { password, role, at: Date.now() })
  } catch (e) { /* ignore */ }
  return { code: 0, data: { role, name: role === 'super_admin' ? '超级管理员' : '教师账号' } }
}

function isAdmin() {
  try {
    return !!wx.getStorageSync(ADMIN_KEY)
  } catch (e) {
    return false
  }
}

async function adminDashboard() {
  await delay(200)
  const db = readDB()
  const byStatus = {}
  db.corpora.forEach((c) => {
    byStatus[c.review_status] = (byStatus[c.review_status] || 0) + 1
  })
  const byType = {}
  db.corpora.forEach((c) => {
    byType[c.source_type] = (byType[c.source_type] || 0) + 1
  })
  const today = beijingDate()
  const week = recentDays(7).map((d) => ({
    date: d,
    count: db.records.filter((r) => (r.created_at || '').slice(0, 10) === d).length,
  }))
  return {
    code: 0,
    data: {
      corpusTotal: db.corpora.length,
      published: byStatus.published || 0,
      pendingReview: db.corpora.filter((c) => c.review_status === 'pending').length,
      learners: db.users.length,
      activeToday: new Set(db.records.filter((r) => (r.created_at || '').slice(0, 10) === today).map((r) => r.user_id)).size,
      byStatus,
      byType,
      week,
      recent: db.corpora.slice(-5).reverse(),
    },
  }
}

async function adminListCorpora(params = {}) {
  await delay(180)
  const db = readDB()
  const { status, keyword, page = 1, pageSize = 20 } = params
  let list = db.corpora.slice()
  if (status) list = list.filter((c) => c.review_status === status)
  if (keyword) {
    const k = keyword.toLowerCase()
    list = list.filter((c) => c.original_text.toLowerCase().includes(k))
  }
  list.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))
  return { code: 0, data: pageOf(list, page, pageSize) }
}

async function adminGetCorpus(id) {
  await delay(120)
  const db = readDB()
  const item = db.corpora.find((c) => c._id === id)
  return item ? { code: 0, data: item } : { code: 404, message: '不存在' }
}

async function adminSaveCorpus(payload) {
  await delay(260)
  const db = readDB()
  const ts = nowISO()
  if (payload._id) {
    const idx = db.corpora.findIndex((c) => c._id === payload._id)
    if (idx < 0) return { code: 404, message: '不存在' }
    db.corpora[idx] = { ...db.corpora[idx], ...payload, updated_at: ts }
    writeDB(db)
    return { code: 0, data: db.corpora[idx] }
  }
  const item = {
    _id: 'c_' + Date.now(),
    ...payload,
    review_status: payload.review_status || 'draft',
    status: 'pending',
    created_at: ts,
    updated_at: ts,
  }
  db.corpora.unshift(item)
  writeDB(db)
  return { code: 0, data: item }
}

async function adminDeleteCorpus(id) {
  await delay(160)
  const db = readDB()
  db.corpora = db.corpora.filter((c) => c._id !== id)
  writeDB(db)
  return { code: 0, data: true }
}

/* V1.1.7 简化审核：与云端 admin/index.js 保持一致，4 态一步到位。
   draft 草稿 / pending 待审核 / published 审核通过 / archived 归档。
   保留此常量仅为兼容旧代码引用；实际审核决策见下方 adminAdvanceStatus。 */
const STATUS_FLOW = ['draft', 'pending', 'published', 'archived']

async function adminAdvanceStatus(id, decision = 'pass', comment = '') {
  await delay(220)
  const db = readDB()
  const item = db.corpora.find((c) => c._id === id)
  if (!item) return { code: 404, message: '不存在' }
  const from = item.review_status
  let to = from
  /* 单层审核：pass 直接发布，return 退回草稿，reject 归档（归档后可物理删除）。 */
  if (decision === 'return') {
    to = 'draft'
  } else if (decision === 'reject') {
    to = 'archived'
  } else {
    to = 'published'
  }
  item.review_status = to
  /* 统一审核口径：审核通过即放行（学员端可见），否则隐藏 */
  item.status = to === 'published' ? 'approved' : 'pending'
  item.updated_at = nowISO()
  item.reviewer_id = 'admin_demo'
  item.review_basis = comment || `人工${decision === 'pass' ? '通过' : decision === 'reject' ? '驳回' : '退回'}`
  if (!db.reviews) db.reviews = []
  db.reviews.push({
    _id: 'rv_' + Date.now(),
    corpus_id: id,
    from_status: from,
    to_status: to,
    reviewer_id: 'admin_demo',
    decision,
    comment,
    created_at: nowISO(),
  })
  writeDB(db)
  return { code: 0, data: item }
}

async function adminListUsers() {
  await delay(140)
  const db = readDB()
  const list = db.users.map((u) => {
    const recs = db.records.filter((r) => r.user_id === u._id)
    return {
      ...u,
      learnCount: recs.length,
      lastActive: (recs.length ? recs[recs.length - 1].created_at : u.last_active_at || '').slice(0, 10),
    }
  })
  return { code: 0, data: list }
}

/** 演示用：重置所有 Mock 数据 */
async function resetMockData() {
  try {
    wx.removeStorageSync(DB_KEY)
  } catch (e) { /* ignore */ }
  readDB()
  return { code: 0, data: true }
}

module.exports = {
  updateProfile, hasSession, clearSession,
  login,
  getUserProfile,
  updatePreferences,
  optInSensitive,
  recordSubscribe,
  claimLevel,
  getLevels,
  getLessons,
  getFlashcards,
  getModuleCards,
  adminListCards,
  adminGetCard,
  adminSaveCard,
  adminDeleteCard,
  adminReviewCard,
  submitReview,
  getDueCards,
  checkin,
  getTodaySummary,
  getCheckins,
  getAuthenticCorpora,
  getCorpusDetail,
  dailyCorpus,
  getGrammarPoints,
  getPronRules,
  getAlphaLetters,
  adminAudioList,
  adminSaveAudio,
  adminLogin,
  isAdmin,
  adminDashboard,
  adminListCorpora,
  adminGetCorpus,
  adminSaveCorpus,
  adminDeleteCorpus,
  adminAdvanceStatus,
  adminListUsers,
  resetMockData,
}
