/**
 * 管理端云函数
 * 对应 PRD 11 章：corpusCRUD / mediaUpload / submitForReview / reviewCorpus / dashboard
 *
 * 权限模型（V1.0.4 起）：口令 → 角色 → 权限
 *   口令表 ADMIN_PASSWORDS 把教师口令映射到角色（从云函数环境变量读取）：
 *     FR_ADMIN_SUPER_PW → super_admin  全部权限 + 删用户 + 改口令
 *     FR_ADMIN_PW       → admin        管语料 / 语法 / 审核，不能删用户、不能改口令
 *   用口令进后台不再要求 users.role；users.role 仍是老账号的免口令通道。
 *
 *   ⚠️ 部署前必须在云函数控制台配置以上两个环境变量（详见 .env.example）。
 *      未配置时口令表为空，任何人无法用口令登录后台（fail-closed）。
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const ok = (data) => ({ code: 0, data })
const fail = (code, message) => ({ code, message })

/* 教师端口令表：口令 → 角色。
   口令来自云函数环境变量，绝不写进代码/仓库（前端也不硬编码）。
   - FR_ADMIN_SUPER_PW → super_admin
   - FR_ADMIN_PW       → admin
   未配置环境变量时为空表 —— 拒绝所有口令登录（fail-closed）。 */
function loadAdminPasswords() {
  const table = {}
  const superPw = process.env.FR_ADMIN_SUPER_PW
  const adminPw = process.env.FR_ADMIN_PW
  if (typeof superPw === 'string' && superPw) table[superPw] = 'super_admin'
  if (typeof adminPw === 'string' && adminPw) table[adminPw] = 'admin'
  return table
}
const ADMIN_PASSWORDS = loadAdminPasswords()

/* 角色权限表 */
const ROLE_CAPS = {
  super_admin: ['*'],
  admin: [
    'corpus.read', 'corpus.write', 'corpus.review', 'corpus.remove',
    'grammar.read', 'grammar.write', 'grammar.remove', 'grammar.review',
    'audio.read', 'audio.write',
    'card.read', 'card.write', 'card.remove', 'card.review',
    'dashboard.read', 'users.read', 'audit.read',
  ],
}

/* 该 action 需要哪个权限 */
const ACTION_CAPS = {
  list: 'corpus.read',
  get: 'corpus.read',
  save: 'corpus.write',
  remove: 'corpus.remove',
  review: 'corpus.review',
  dashboard: 'dashboard.read',
  users: 'users.read',
  // 语法点
  grammarList: 'grammar.read',
  grammarGet: 'grammar.read',
  grammarSave: 'grammar.write',
  grammarRemove: 'grammar.remove',
  grammarReview: 'grammar.review',
  // 一键放行全部待审（card / grammar），按 kind 在 case 内二次校验权限
  approveAll: 'card.review',
  // 音频
  audioList: 'audio.read',
  audioSave: 'audio.write',
  // 闪卡
  cardList: 'card.read',
  cardGet: 'card.read',
  cardSave: 'card.write',
  cardRemove: 'card.remove',
  cardReview: 'card.review',
  // 仅 super_admin
  removeUser: 'user.remove',
  setPassword: 'password.write',
  listAdmins: 'password.write',
}

function roleCan(role, cap) {
  const caps = ROLE_CAPS[role] || []
  return caps.indexOf('*') > -1 || caps.indexOf(cap) > -1
}

/* V1.1.7 简化审核：管理员只有一人，无需多层审核。
   状态仅 4 态：draft 草稿 / pending 待审核 / published 审核通过 / archived 归档。
   审核三档决策：pass→published（直接发布）、return→draft（退回草稿）、reject→archived（归档）。
   归档里再删除 = 物理删除（remove action）。此常量保留兼容旧代码引用。 */
const STATUS_FLOW = ['draft', 'pending', 'published', 'archived']

/* 口令 → 角色 */
function roleOfPassword(pw) {
  if (typeof pw !== 'string' || !pw) return null
  // 必须用 hasOwnProperty 校验：否则 pw = 'constructor' / 'toString' 会命中 Object 原型
  if (!Object.prototype.hasOwnProperty.call(ADMIN_PASSWORDS, pw)) return null
  const r = ADMIN_PASSWORDS[pw]
  return typeof r === 'string' && r ? r : null
}

async function assertAdmin(openid) {
  const res = await db.collection('users').where({ openid }).limit(1).get()
  const user = res.data[0]
  if (!user) return null
  return ['admin', 'super_admin'].indexOf(user.role) > -1 ? user : null
}

async function audit(openid, action, detail) {
  await db.collection('admin_audit_logs').add({
    data: { openid, action, detail: detail || {}, created_at: db.serverDate() },
  })
}

function beijingToday() {
  const now = new Date(Date.now() + 8 * 3600 * 1000)
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return `${now.getUTCFullYear()}-${p(now.getUTCMonth() + 1)}-${p(now.getUTCDate())}`
}

exports.main = async (event) => {
  const evt = event || {}
  const { OPENID } = cloud.getWXContext()

  /* 身份判定：口令优先（口令 → 角色），否则回落到 users.role 通道。
     口令表本身就是凭证，所以口令校验放在 OPENID 判定之前 ——
     即使用户还没在小程序里登录过（无 OPENID），只要口令对也能进后台，
     避免「怎么输都提示口令错误」。 */
  const role = roleOfPassword(evt.password)
  const admin = role ? null : (OPENID ? await assertAdmin(OPENID) : null)
  if (!role && !admin) {
    // 区分「没输对口令」和「没登录且没给口令」，便于定位
    if (!OPENID && !evt.password) {
      return fail(401, '缺少登录态，请先登录小程序或输入教师口令')
    }
    return fail(403, '口令不正确')
  }
  const effectiveRole = role || admin.role
  const actorId = admin ? admin._id : OPENID

  const action = evt.action || 'list'

  /* 按角色限制 action */
  const need = ACTION_CAPS[action]
  if (need && !roleCan(effectiveRole, need)) {
    return fail(403, `当前角色（${effectiveRole}）无权执行该操作`)
  }

  const coll = db.collection('authentic_corpora')
  const grammarColl = db.collection('grammar_points')

  try {
    switch (action) {
      case 'list': {
        const { status, keyword, page = 1, pageSize = 20 } = evt
        let where = {}
        if (status) where.review_status = status
        if (keyword) {
          where = _.and([
            where,
            _.or([
              { original_text: db.RegExp({ regexp: keyword, options: 'i' }) },
              { title: db.RegExp({ regexp: keyword, options: 'i' }) },
            ]),
          ])
        }
        const countRes = await coll.where(where).count()
        const listRes = await coll
          .where(where)
          .orderBy('updated_at', 'desc')
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .get()
        return ok({ list: listRes.data, total: countRes.total, hasMore: page * pageSize < countRes.total, page })
      }

      case 'get': {
        const res = await coll.doc(evt.id).get()
        return ok(res.data)
      }

      case 'save': {
        const payload = { ...evt.payload }
        delete payload._id
        payload.updated_at = db.serverDate()

        if (!payload.original_text || !payload.translation || !payload.source_name) {
          return fail(400, '原文、译文、来源为必填项')
        }

        if (evt.payload && evt.payload._id) {
          const id = evt.payload._id
          await coll.doc(id).update({ data: payload })
          await audit(OPENID, 'corpus.update', { id })
          const res = await coll.doc(id).get()
          return ok(res.data)
        }

        payload.reviewer_id = ''
        payload.review_basis = ''
        payload.created_at = db.serverDate()
        payload.review_status = payload.review_status || 'draft'
        payload.status = 'pending'
        const addRes = await coll.add({ data: payload })
        await audit(OPENID, 'corpus.create', { id: addRes._id })
        return ok({ _id: addRes._id, ...payload })
      }

      case 'remove': {
        await coll.doc(evt.id).remove()
        await audit(OPENID, 'corpus.remove', { id: evt.id })
        return ok(true)
      }

      case 'review': {
        const { id, decision = 'pass', comment = '' } = evt
        const cur = await coll.doc(id).get()
        const item = cur.data
        const from = item.review_status
        let to = from

        /* V1.1.7 单层审核：三档一步到位，不再逐层推进。
           pass 直接发布；return 退回草稿；reject 归档（归档后可物理删除）。 */
        if (decision === 'return') to = 'draft'
        else if (decision === 'reject') to = 'archived'
        else to = 'published'

        /* 内容大清洗统一审核口径：审核通过 = 学员端可见，同步写 status='approved'；
           退回草稿 / 归档则回到 pending，学员端立即不可见。 */
        const patch = {
          review_status: to,
          status: to === 'published' ? 'approved' : 'pending',
          reviewer_id: actorId,
          review_basis: comment || `后台${decision}`,
          updated_at: db.serverDate(),
        }
        if (to === 'published') patch.publish_date = item.publish_date || beijingToday()

        await coll.doc(id).update({ data: patch })
        await db.collection('authentic_corpus_reviews').add({
          data: {
            corpus_id: id,
            from_status: from,
            to_status: to,
            reviewer_id: actorId,
            decision,
            comment,
            created_at: db.serverDate(),
          },
        })
        await audit(OPENID, 'corpus.review', { id, from, to, decision })
        return ok({ _id: id, review_status: to })
      }

      case 'dashboard': {
        const [totalRes, publishedRes, pendingRes, usersRes, recordsRes] = await Promise.all([
          coll.count(),
          coll.where({ review_status: 'published' }).count(),
          coll.where({ review_status: 'pending' }).count(),
          db.collection('users').count(),
          db.collection('learning_records').orderBy('created_at', 'desc').limit(500).get(),
        ])

        const all = await coll.field({ review_status: true, source_type: true }).limit(1000).get()
        const byStatus = {}
        const byType = {}
        all.data.forEach((c) => {
          byStatus[c.review_status] = (byStatus[c.review_status] || 0) + 1
          byType[c.source_type] = (byType[c.source_type] || 0) + 1
        })

        const dateOf = (d) => {
          const dt = new Date(new Date(d).getTime() + 8 * 3600 * 1000)
          const p = (n) => (n < 10 ? '0' + n : '' + n)
          return `${dt.getUTCFullYear()}-${p(dt.getUTCMonth() + 1)}-${p(dt.getUTCDate())}`
        }
        const today = beijingToday()
        const week = []
        for (let i = 6; i >= 0; i--) {
          const d = new Date(Date.now() + 8 * 3600 * 1000 - i * 86400000)
          const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
          week.push({ date: key, count: recordsRes.data.filter((r) => dateOf(r.created_at) === key).length })
        }

        const recentRes = await coll.orderBy('updated_at', 'desc').limit(5).get()
        const activeToday = new Set(recordsRes.data.filter((r) => dateOf(r.created_at) === today).map((r) => r.openid))

        return ok({
          corpusTotal: totalRes.total,
          published: publishedRes.total,
          pendingReview: pendingRes.total,
          learners: usersRes.total,
          activeToday: activeToday.size,
          byStatus,
          byType,
          week,
          recent: recentRes.data,
        })
      }

      case 'users': {
        const res = await db.collection('users').orderBy('last_active_at', 'desc').limit(200).get()
        return ok(res.data)
      }

      /* 当前身份查询：登录时确认口令对应的角色 */
      case 'whoami': {
        return ok({ role: effectiveRole, caps: ROLE_CAPS[effectiveRole] || [] })
      }

      /* ---------- 语法点（教师可编辑，学员端实时读取） ---------- */
      case 'grammarList': {
        const { lv } = evt
        const where = lv ? { lv } : {}
        const res = await grammarColl.where(where).orderBy('order', 'asc').limit(200).get()
        /* 教师端要看全量：status 缺省视为 pending（未审核放行） */
        const list = (res.data || []).map((g) => ({ ...g, status: g.status || 'pending' }))
        return ok(list)
      }

      case 'grammarGet': {
        const res = await grammarColl.doc(evt.id).get()
        return ok(res.data ? { ...res.data, status: res.data.status || 'pending' } : res.data)
      }

      case 'grammarSave': {
        const payload = { ...(evt.payload || {}) }
        delete payload._id
        /* 审核状态只能由 audit/review action 写入，禁止编辑表单绕过 */
        delete payload.status
        delete payload.reviewed_at
        if (!payload.lv || !payload.t) {
          return fail(400, '等级和标题为必填项')
        }
        payload.updated_at = db.serverDate()
        payload.updated_by = effectiveRole

        if (evt.payload && evt.payload._id) {
          const id = evt.payload._id
          /* 编辑已放行内容保持原 status，避免教师改错字后学员端突然消失 */
          await grammarColl.doc(id).update({ data: payload })
          await audit(OPENID, 'grammar.update', { id })
          const res = await grammarColl.doc(id).get()
          return ok(res.data)
        }

        /* 新建语法点默认 pending，须教师审核放行后学员端可见 */
        payload.status = 'pending'
        payload.created_at = db.serverDate()
        payload.order = Number(payload.order) || 99
        const addRes = await grammarColl.add({ data: payload })
        await audit(OPENID, 'grammar.create', { id: addRes._id })
        return ok({ _id: addRes._id, ...payload })
      }

      case 'grammarRemove': {
        await grammarColl.doc(evt.id).remove()
        await audit(OPENID, 'grammar.remove', { id: evt.id })
        return ok(true)
      }

      /* 语法点审核放行（两态）：pass → approved（学员端可见）；其余 → pending（隐藏） */
      case 'grammarReview': {
        const { id, decision = 'pass' } = evt
        if (!id) return fail(400, '缺少 id')
        const cur = await grammarColl.doc(id).get()
        const item = cur.data
        if (!item) return fail(404, '语法点不存在')
        const from = item.status || 'pending'
        const to = decision === 'pass' ? 'approved' : 'pending'
        await grammarColl.doc(id).update({
          data: { status: to, reviewed_at: db.serverDate() },
        })
        await audit(OPENID, 'grammar.review', { id, from, to, decision })
        return ok({ _id: id, status: to, from })
      }

      /* ---------- 闪卡（单词 / 短语，教师轻量管理） ----------
         闪卡不新建集合： flashcards 表用 column 字段区分 'word' / 'phrase'。
         等级不存闪卡上，经 lesson_id → lessons.level 关联。 */
      case 'cardList': {
        const [cardsRes, lessonsRes] = await Promise.all([
          db.collection('flashcards').limit(1000).get(),
          db.collection('lessons').limit(200).get(),
        ])
        const lessonLevel = {}
        const lessonTitle = {}
        ;(lessonsRes.data || []).forEach((l) => {
          lessonLevel[l._id] = l.level || 'A1'
          lessonTitle[l._id] = l.title || l._id
        })

        const list = (cardsRes.data || []).map((c) => ({
          id: c._id,
          lemma: c.lemma || '',
          pos: c.pos || '',
          ipa: c.ipa || '',
          zh: c.zh || '',
          column: c.column === 'phrase' ? 'phrase' : 'word',
          lessonId: c.lesson_id || '',
          lessonTitle: lessonTitle[c.lesson_id] || (c.lesson_id ? c.lesson_id : ''),
          /* level 直接存在闪卡上（V1.1.3）；老数据兜底走 lessons 关联 */
          level: c.level || lessonLevel[c.lesson_id] || 'A1',
          audio: c.audio || '',
          status: c.status || 'pending',
          topic: c.topic || '',
        }))

        const counts = { all: list.length, word: 0, phrase: 0 }
        const statusCounts = { all: list.length, approved: 0, pending: 0 }
        const levelCounts = {}
        list.forEach((c) => {
          counts[c.column] = (counts[c.column] || 0) + 1
          statusCounts[c.status === 'approved' ? 'approved' : 'pending'] += 1
          levelCounts[c.level] = (levelCounts[c.level] || 0) + 1
        })

        return ok({ list, total: list.length, counts, statusCounts, levelCounts })
      }

      case 'cardGet': {
        if (!evt.id) return fail(400, '缺少 id')
        const res = await db.collection('flashcards').doc(evt.id).get()
        const c = res.data
        if (!c) return fail(404, '闪卡不存在')
        return ok({
          id: c._id,
          lemma: c.lemma || '',
          pos: c.pos || '',
          ipa: c.ipa || '',
          zh: c.zh || '',
          column: c.column === 'phrase' ? 'phrase' : 'word',
          lessonId: c.lesson_id || '',
          level: c.level || '',
          audio: c.audio || '',
        })
      }

      case 'cardSave': {
        const { id, lemma, pos, ipa, zh, column, level, lessonId, audio } = evt
        if (!lemma || !String(lemma).trim()) return fail(400, '法语内容不能为空')
        if (!level) return fail(400, '请选择级别')

        const isPhrase = column === 'phrase'
        /* 短语不写词性 —— 避免出现「短语 + n.m.」的脏数据 */
        const payload = {
          lemma: String(lemma).trim(),
          ipa: ipa || '',
          zh: zh || '',
          column: isPhrase ? 'phrase' : 'word',
          /* level 直接存；lesson_id 可选（教师不选课程时置空） */
          level,
        }
        if (lessonId) payload.lesson_id = lessonId
        else payload.lesson_id = ''
        if (isPhrase) {
          payload.pos = 'phrase'
        } else {
          payload.pos = pos || ''
        }
        if (audio !== undefined) payload.audio = audio

        if (id) {
          await db.collection('flashcards').doc(id).update({ data: payload })
          await audit(OPENID, 'card.update', { id })
          return ok({ id })
        }
        /* 新建闪卡默认 pending（待教师审核放行），与内容大清洗统一口径一致 */
        payload.status = 'pending'
        const add = await db.collection('flashcards').add({ data: payload })
        await audit(OPENID, 'card.create', { id: add._id })
        return ok({ id: add._id })
      }

      case 'cardRemove': {
        if (!evt.id) return fail(400, '缺少 id')
        await db.collection('flashcards').doc(evt.id).remove()
        await audit(OPENID, 'card.remove', { id: evt.id })
        return ok(true)
      }

      /* 闪卡审核放行（内容大清洗统一口径）：
         pass → status='approved'（学员端可见）；return / reject → status='pending'（隐藏）。
         与语料 review 共用「审核通过即放行」的语义，但闪卡无 review_status 字段。 */
      case 'cardReview': {
        const { id, decision = 'pass' } = evt
        if (!id) return fail(400, '缺少 id')
        const cur = await db.collection('flashcards').doc(id).get()
        const card = cur.data
        if (!card) return fail(404, '闪卡不存在')
        const from = card.status || 'pending'
        const to = decision === 'pass' ? 'approved' : 'pending'
        await db.collection('flashcards').doc(id).update({
          data: { status: to, reviewed_at: db.serverDate() },
        })
        await audit(OPENID, 'card.review', { id, from, to, decision })
        return ok({ _id: id, status: to })
      }

      /* 一键放行当前全部待审（闪卡 / 语法点）。
         单批上限 500 条，避免云函数超时；384 条闪卡可一次放行。 */
      case 'approveAll': {
        const { kind } = evt
        const target = kind === 'grammar'
          ? { coll: grammarColl, cap: 'grammar.review', label: 'grammar' }
          : kind === 'card'
            ? { coll: db.collection('flashcards'), cap: 'card.review', label: 'card' }
            : null
        if (!target) return fail(400, 'kind 仅支持 card / grammar')
        if (!roleCan(effectiveRole, target.cap)) {
          return fail(403, `当前角色（${effectiveRole}）无权执行该操作`)
        }
        let updated = 0
        for (let page = 0; page < 5; page++) {
          const res = await target.coll.where({ status: 'pending' }).limit(100).get()
          const rows = res.data || []
          if (!rows.length) break
          for (const row of rows) {
            await target.coll.doc(row._id).update({
              data: { status: 'approved', reviewed_at: db.serverDate() },
            })
            updated += 1
          }
          if (rows.length < 100) break
        }
        await audit(OPENID, 'approveAll', { kind: target.label, updated })
        return ok({ kind: target.label, updated })
      }

      /* ---------- 音频（教师逐条录制 / 上传） ---------- */
      /* 列出所有待录音的条目，分三类：
           card  单词/词组  ← flashcards（等级经 lessons 关联得到）
           rule  组合音     ← pronunciation_rules
           corpus 句子     ← authentic_corpora（录音存 media_urls）
         每类都带 level，客户端可按「类别 + 等级」筛选。 */
      case 'audioList': {
        const [cardsRes, rulesRes, corpusRes, lessonsRes, alphaRes] = await Promise.all([
          db.collection('flashcards').limit(1000).get(),
          db.collection('pronunciation_rules').limit(500).get(),
          db.collection('authentic_corpora').limit(500).get(),
          db.collection('lessons').limit(200).get(),
          db.collection('alphabet_letters').limit(100).get(),
        ])

        // lesson_id → level（闪卡本身不带等级字段）
        const lessonLevel = {}
        ;(lessonsRes.data || []).forEach((l) => { lessonLevel[l._id] = l.level || 'A1' })

        const cards = (cardsRes.data || []).map((c) => ({
          kind: 'card',
          cat: c.column === 'phrase' ? 'phrase' : 'word',
          id: c._id,
          text: c.lemma || '',
          ipa: c.ipa || '',
          sub: c.pos || '',                 // 词性/语法标注
          level: lessonLevel[c.lesson_id] || 'A1',
          audio: c.audio || '',
          audioAt: c.audio_at || 0,   // 录音时间戳：用于列表按录制时间倒序
          fileId: c._id,
        }))

        const rules = (rulesRes.data || []).map((r) => ({
          kind: 'rule',
          cat: 'rule',
          id: r.key,
          text: r.say || r.g,
          ipa: r.ipa || '',
          group: r.group || '',
          ex: r.ex || '',                   // 示例词（灰色小字展示）
          g: r.g || '',                     // 组合音写法
          level: 'A1',
          audio: r.audio || '',
          audioAt: r.audio_at || 0,
          fileId: r.key,
        }))

        const corpora = (corpusRes.data || []).map((c) => {
          const media = Array.isArray(c.media_urls) ? c.media_urls : []
          const audio = media.find((u) => /\.(mp3|m4a|wav|aac)$/i.test(u) || /audio/i.test(u)) || ''
          return {
            kind: 'corpus',
            cat: 'sentence',
            id: c._id,
            text: c.original_text || c.title || '',
            ipa: '',
            title: c.title || '',
            level: c.cefr_level || 'A1',
            audio,
            audioAt: c.audio_at || 0,
            fileId: c._id,
          }
        })

        /* 26 个字母（V1.1.3）：TTS 已生成，教师可覆盖成真人音 */
        const letters = (alphaRes.data || [])
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((a) => ({
            kind: 'letter',
            cat: 'letter',
            id: a.letter,
            text: a.letter,
            ipa: a.ipa || '',
            sub: a.text || '',
            level: 'A1',
            audio: a.audio || '',
            audioAt: a.audio_at || 0,
            fileId: a.letter,
          }))

        /* 按录音时间倒序：最近录的排最前，录坏的立刻能找到删掉。
           未录音的 audioAt=0 自然沉到底部。 */
        const all = cards.concat(rules, corpora, letters)
          .sort((a, b) => (b.audioAt || 0) - (a.audioAt || 0))
        return ok({
          list: all,
          total: all.length,
          recorded: all.filter((x) => x.audio).length,
        })
      }

      /* 保存一条音频：只回写 audio 字段，不动内容本身 */
      case 'audioSave': {
        const { kind, id, audio } = evt
        if (!kind || !id || !audio) return fail(400, '缺少 kind / id / audio')

        /* 录音时间戳：每次保存覆盖旧值（用户要求「每来一条新数据就覆盖旧的」）。
           列表据此倒序，录坏的音一保存就排到最前，方便立刻找到删除。 */
        const audioAt = Date.now()

        if (kind === 'card') {
          await db.collection('flashcards').doc(id).update({ data: { audio, audio_at: audioAt } })
        } else if (kind === 'letter') {
          await db.collection('alphabet_letters').doc(id).update({ data: { audio, audio_at: audioAt } })
        } else if (kind === 'rule') {
          const rulesRes = await db.collection('pronunciation_rules').where({ key: id }).limit(1).get()
          const hit = rulesRes.data[0]
          if (!hit) return fail(404, '发音规则不存在')
          await db.collection('pronunciation_rules').doc(hit._id).update({ data: { audio, audio_at: audioAt } })
        } else if (kind === 'corpus') {
          // 语料的录音存在 media_urls 数组里：先摘掉旧的音频项，再把新的塞进去
          const cRes = await db.collection('authentic_corpora').doc(id).get()
          const doc = cRes.data
          if (!doc) return fail(404, '语料不存在')
          const media = (Array.isArray(doc.media_urls) ? doc.media_urls : [])
            .filter((u) => !/\.(mp3|m4a|wav|aac)$/i.test(u) && !/audio/i.test(u))
          media.push(audio)
          await db.collection('authentic_corpora').doc(id).update({ data: { media_urls: media, audio_at: audioAt } })
        } else {
          return fail(400, `未知 kind: ${kind}`)
        }

        await audit(OPENID, 'audio.save', { kind, id })
        return ok({ kind, id, audio, audioAt })
      }

      /* ---------- 仅 super_admin ---------- */
      case 'removeUser': {
        const id = evt.id
        if (!id) return fail(400, '缺少 id')
        await db.collection('users').doc(id).remove()
        await audit(OPENID, 'user.remove', { id })
        return ok(true)
      }

      case 'listAdmins': {
        const res = await db.collection('users').where({ role: _.in(['admin', 'super_admin']) }).limit(100).get()
        return ok(res.data)
      }

      default:
        return fail(400, `未知 action: ${action}`)
    }
  } catch (e) {
    console.error('[admin]', action, e)
    return fail(500, '服务异常，请稍后重试')
  }
}
