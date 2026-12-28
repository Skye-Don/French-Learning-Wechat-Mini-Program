/**
 * 学习云函数
 * 对应 PRD 11 章：getLevels / getLessons / getFlashcards / submitReview / checkin / getTodaySummary / getCheckins
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const ok = (data) => ({ code: 0, data })
const fail = (code, message) => ({ code, message })

/** 以服务端时间为准计算北京时间日期（PRD 7.3） */
function beijingToday() {
  const now = new Date(Date.now() + 8 * 3600 * 1000)
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return `${now.getUTCFullYear()}-${p(now.getUTCMonth() + 1)}-${p(now.getUTCDate())}`
}

async function findUser(openid) {
  const hit = await db.collection('users').where({ openid }).limit(1).get()
  return hit.data[0] || null
}

async function computeStreak(openid) {
  const res = await db
    .collection('checkins')
    .where({ openid })
    .orderBy('date', 'desc')
    .limit(400)
    .get()
  const set = new Set(res.data.map((c) => c.date))
  const today = beijingToday()
  let cursor = new Date(today + 'T00:00:00Z')
  if (!set.has(today)) cursor = new Date(cursor.getTime() - 86400000)
  let streak = 0
  while (true) {
    const key = cursor.toISOString().slice(0, 10)
    if (set.has(key)) {
      streak++
      cursor = new Date(cursor.getTime() - 86400000)
    } else break
  }
  return streak
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return fail(401, '缺少登录态')
  const action = event.action || 'levels'

  try {
    switch (action) {
      case 'levels': {
        const levels = await db.collection('levels').orderBy('order', 'asc').get()
        const lessonsRes = await db.collection('lessons').get()
        const cardsRes = await db.collection('flashcards').where({ status: 'approved' }).get()
        const progressRes = await db.collection('flashcard_progress').where({ openid: OPENID }).get()
        const learnedIds = new Set(progressRes.data.map((p) => p.card_id))

        const data = levels.data.map((lv) => {
          const lessons = lessonsRes.data.filter((l) => l.level === lv.code)
          const lessonIds = new Set(lessons.map((l) => l._id))
          const cards = cardsRes.data.filter((c) => lessonIds.has(c.lesson_id))
          return {
            code: lv.code,
            labels: lv.labels,
            desc: lv.desc,
            lessonCount: lessons.length,
            cardCount: cards.length,
            learnedCount: cards.filter((c) => learnedIds.has(c._id)).length,
            published: cards.length > 0,
          }
        })
        return ok(data)
      }

      case 'lessons': {
        let q = db.collection('lessons')
        if (event.level) q = q.where({ level: event.level })
        const lessonsRes = await q.orderBy('order', 'asc').get()
        const cardsRes = await db.collection('flashcards').where({ status: 'approved' }).get()
        const progressRes = await db.collection('flashcard_progress').where({ openid: OPENID }).get()
        const learnedIds = new Set(progressRes.data.map((p) => p.card_id))

        const data = lessonsRes.data.map((l) => {
          const cards = cardsRes.data.filter((c) => c.lesson_id === l._id)
          return {
            ...l,
            card_count: cards.length,
            learned_count: cards.filter((c) => learnedIds.has(c._id)).length,
          }
        })
        return ok(data)
      }

      case 'flashcards': {
        const { lessonId } = event
        if (!lessonId) return fail(400, '缺少 lessonId')
        const cardsRes = await db.collection('flashcards').where({ lesson_id: lessonId, status: 'approved' }).get()
        const progressRes = await db.collection('flashcard_progress').where({ openid: OPENID }).get()
        const pMap = {}
        progressRes.data.forEach((p) => { pMap[p.card_id] = p })

        const corpusIds = cardsRes.data.map((c) => c.corpus_id).filter(Boolean)
        let corpusMap = {}
        if (corpusIds.length) {
          const cRes = await db
            .collection('authentic_corpora')
            .where({ _id: _.in(corpusIds), status: 'approved' })
            .field({ original_text: true, translation: true })
            .get()
          cRes.data.forEach((c) => { corpusMap[c._id] = c })
        }

        return ok(
          cardsRes.data.map((c) => ({
            ...c,
            progress: pMap[c._id] || null,
            corpus: corpusMap[c.corpus_id] || null,
          }))
        )
      }

      /* 学习模块用：按 column（word/phrase）+ level 取卡。
         不传 column 返回全部；不传 level 返回该列全部等级。 */
      case 'moduleCards': {
        const { column, level } = event
        const where = { status: 'approved' }
        if (column === 'word' || column === 'phrase') where.column = column
        const cardsRes = await db.collection('flashcards').where(where).limit(1000).get()
        const lessonsRes = await db.collection('lessons').limit(200).get()

        const lessonLevel = {}
        const lessonTitle = {}
        const lessonSub = {}
        ;(lessonsRes.data || []).forEach((l) => {
          lessonLevel[l._id] = l.level || 'A1'
          lessonTitle[l._id] = l.title || l._id
          lessonSub[l._id] = l.subtitle || ''
        })

        let list = (cardsRes.data || []).map((c) => ({
          id: c._id,
          lemma: c.lemma || '',
          pos: c.pos || '',
          ipa: c.ipa || '',
          zh: c.zh || '',
          column: c.column === 'phrase' ? 'phrase' : 'word',
          lessonId: c.lesson_id || '',
          lessonTitle: lessonTitle[c.lesson_id] || '',
          lessonSub: lessonSub[c.lesson_id] || '',
          /* level 直接存在闪卡上（V1.1.3）；老数据兜底走 lessons 关联 */
          level: c.level || lessonLevel[c.lesson_id] || 'A1',
          audio: c.audio || '',
        }))

        if (level) list = list.filter((c) => c.level === level)

        /* 分组：优先按课程（单词模块要看课程列表）；
           没有 lesson_id 的卡片（教师自主添加）归入「自主添加」组。 */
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

        return ok({ list, groups, total: list.length })
      }

      /* 及时复习：取真实待复习卡片（V1.1.7）
         数据源 = 用户自己的 flashcard_progress（已学过的卡）。
         排序：「上次答错」优先 → 「已到期」→ 「最近学过」。
         首页计数与复习页共用本接口，保证两处数字永远一致。 */
      case 'dueCards': {
        const limit = Math.min(Number(event.limit) || 50, 100)
        const progressRes = await db
          .collection('flashcard_progress')
          .where({ openid: OPENID })
          .limit(1000)
          .get()
        const progress = progressRes.data || []
        if (!progress.length) return ok({ list: [], total: 0 })

        const cardIds = progress.map((p) => p.card_id)
        const cardsRes = await db
          .collection('flashcards')
          .where({ _id: _.in(cardIds), status: 'approved' })
          .limit(1000)
          .get()
        const cardMap = {}
        ;(cardsRes.data || []).forEach((c) => { cardMap[c._id] = c })

        const corpusIds = (cardsRes.data || []).map((c) => c.corpus_id).filter(Boolean)
        const corpusMap = {}
        if (corpusIds.length) {
          const cRes = await db
            .collection('authentic_corpora')
            .where({ _id: _.in(corpusIds), status: 'approved' })
            .field({ original_text: true, translation: true })
            .limit(1000)
            .get()
          ;(cRes.data || []).forEach((c) => { corpusMap[c._id] = c })
        }

        const now = Date.now()
        const rows = []
        progress.forEach((p) => {
          const card = cardMap[p.card_id]
          if (!card) return
          const dueAt = p.next_review_at ? new Date(p.next_review_at).getTime() : 0
          const isDue = !dueAt || dueAt <= now
          const wrong = p.known === false
          /* 优先级：答错(0) → 已到期(1) → 其余(2) */
          const rank = wrong ? 0 : (isDue ? 1 : 2)
          rows.push({
            rank,
            dueAt: dueAt || 0,
            updatedAt: p.updated_at ? new Date(p.updated_at).getTime() : 0,
            card: {
              ...card,
              corpus: corpusMap[card.corpus_id] || null,
              progress: {
                known: p.known,
                reps: p.reps || 0,
                next_review_at: p.next_review_at || null,
              },
            },
          })
        })

        rows.sort((a, b) => {
          if (a.rank !== b.rank) return a.rank - b.rank
          return b.updatedAt - a.updatedAt
        })

        /* 只给「答错」和「已到期」的卡；没有就回落到最近学过的，保证复习页不为空 */
        let picked = rows.filter((r) => r.rank <= 1)
        if (!picked.length) picked = rows
        const list = picked.slice(0, limit).map((r) => ({
          ...r.card,
          weak: r.rank === 0,
          tag: r.rank === 0 ? '上次答错 · 优先复习' : (r.rank === 1 ? '已到期 · 该复习了' : '最近学过'),
        }))

        return ok({ list, total: list.length, learnedTotal: rows.length })
      }

      case 'review': {
        const { cardId, known } = event
        if (!cardId) return fail(400, '缺少 cardId')
        const user = await findUser(OPENID)
        const prevRes = await db
          .collection('flashcard_progress')
          .where({ openid: OPENID, card_id: cardId })
          .limit(1)
          .get()
        const prev = prevRes.data[0]

        const ease = known
          ? Math.min((prev ? prev.ease : 2.5) + 0.1, 3.0)
          : Math.max((prev ? prev.ease : 2.5) - 0.2, 1.3)
        const interval = known ? Math.max(1, Math.round((prev ? prev.interval : 0) * (prev ? prev.ease : 2.5) || 1)) : 1
        const reps = (prev ? prev.reps : 0) + 1

        const payload = {
          openid: OPENID,
          user_id: user ? user._id : '',
          card_id: cardId,
          known: !!known,
          ease,
          interval,
          reps,
          // SM-2 字段预留，V0 不参与排期（PRD 9.5）
          next_review_at: db.serverDate({ offset: interval * 86400000 }),
          updated_at: db.serverDate(),
        }

        if (prev) {
          await db.collection('flashcard_progress').doc(prev._id).update({ data: payload })
        } else {
          await db.collection('flashcard_progress').add({ data: payload })
        }

        await db.collection('learning_records').add({
          data: {
            openid: OPENID,
            user_id: user ? user._id : '',
            type: 'flashcard',
            target_id: cardId,
            action: known ? 'known' : 'unknown',
            created_at: db.serverDate(),
          },
        })

        return ok({ known: !!known, ease, interval, reps })
      }

      case 'checkin': {
        const today = beijingToday()
        const user = await findUser(OPENID)
        // 唯一性：先查再写，配合 checkins 表 (openid, date) 唯一索引双保险
        const hit = await db.collection('checkins').where({ openid: OPENID, date: today }).limit(1).get()
        if (hit.data.length) {
          return ok({ already: true, date: today, streak: await computeStreak(OPENID) })
        }
        await db.collection('checkins').add({
          data: {
            openid: OPENID,
            user_id: user ? user._id : '',
            date: today,
            created_at: db.serverDate(),
          },
        })
        return ok({ already: false, date: today, streak: await computeStreak(OPENID) })
      }

      case 'summary':
      case 'checkins': {
        const today = beijingToday()
        const [progressRes, checkinRes, prefsRes, recordRes] = await Promise.all([
          db.collection('flashcard_progress').where({ openid: OPENID }).count(),
          db.collection('checkins').where({ openid: OPENID }).orderBy('date', 'desc').limit(400).get(),
          db.collection('user_preferences').where({ openid: OPENID }).limit(1).get(),
          db.collection('learning_records').where({ openid: OPENID }).orderBy('created_at', 'desc').limit(500).get(),
        ])

        const dateOf = (d) => {
          const dt = new Date(new Date(d).getTime() + 8 * 3600 * 1000)
          const p = (n) => (n < 10 ? '0' + n : '' + n)
          return `${dt.getUTCFullYear()}-${p(dt.getUTCMonth() + 1)}-${p(dt.getUTCDate())}`
        }

        const todayRecords = recordRes.data.filter((r) => dateOf(r.created_at) === today)
        const learnedToday = new Set(todayRecords.filter((r) => r.type === 'flashcard').map((r) => r.target_id))

        const week = []
        for (let i = 6; i >= 0; i--) {
          const d = new Date(Date.now() + 8 * 3600 * 1000 - i * 86400000)
          const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
          week.push({ date: key, count: recordRes.data.filter((r) => dateOf(r.created_at) === key).length })
        }

        const prefs = prefsRes.data[0] || {}
        return ok({
          date: today,
          goal: prefs.daily_goal || 10,
          learnedToday: learnedToday.size,
          totalLearned: progressRes.total,
          streak: await computeStreak(OPENID),
          checkedIn: checkinRes.data.some((c) => c.date === today),
          week,
          checkinDates: checkinRes.data.map((c) => c.date),
        })
      }

      default:
        return fail(400, `未知 action: ${action}`)
    }
  } catch (e) {
    console.error('[study]', action, e)
    return fail(500, '服务异常，请稍后重试')
  }
}
