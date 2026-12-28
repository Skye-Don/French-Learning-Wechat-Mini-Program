/**
 * 真实语料云函数（学习者端只读）
 * 对应 PRD 11 章：getAuthenticCorpora / getCorpusDetail / dailyCorpus
 *
 * 权限：学习者只能读到 status = approved 的语料（内容大清洗后统一审核口径）
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const ok = (data) => ({ code: 0, data })
const fail = (code, message) => ({ code, message })

function beijingToday() {
  const now = new Date(Date.now() + 8 * 3600 * 1000)
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  return `${now.getUTCFullYear()}-${p(now.getUTCMonth() + 1)}-${p(now.getUTCDate())}`
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return fail(401, '缺少登录态')
  const action = event.action || 'list'

  try {
    // 学习者侧敏感内容开关
    const prefsRes = await db.collection('user_preferences').where({ openid: OPENID }).limit(1).get()
    const optIn = !!(prefsRes.data[0] && prefsRes.data[0].sensitive_opt_in)

    switch (action) {
      case 'list': {
        const { sourceType, level, variety, keyword, page = 1, pageSize = 10 } = event
        let where = { status: 'approved' }
        if (!optIn) where.is_sensitive = _.neq(true)
        if (sourceType) where.source_type = sourceType
        if (level) where.cefr_level = level
        if (variety) where.language_variety = variety
        if (keyword) {
          where = _.and([
            where,
            _.or([
              { original_text: db.RegExp({ regexp: keyword, options: 'i' }) },
              { translation: db.RegExp({ regexp: keyword, options: 'i' }) },
              { title: db.RegExp({ regexp: keyword, options: 'i' }) },
            ]),
          ])
        }

        const coll = db.collection('authentic_corpora')
        const countRes = await coll.where(where).count()
        const listRes = await coll
          .where(where)
          .orderBy('publish_date', 'desc')
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .get()

        return ok({
          list: listRes.data,
          total: countRes.total,
          hasMore: page * pageSize < countRes.total,
          page,
        })
      }

      case 'detail': {
        const { id } = event
        if (!id) return fail(400, '缺少 id')
        const res = await db.collection('authentic_corpora').doc(id).get()
        const item = res.data
        if (!item || item.status !== 'approved') {
          return fail(404, '语料不存在或未发布')
        }
        if (item.is_sensitive && !optIn) {
          return fail(403, '该语料含敏感表达，请在设置中开启后查看')
        }
        const relatedRes = await db
          .collection('authentic_corpora')
          .where({
            status: 'approved',
            source_type: item.source_type,
            _id: _.neq(id),
          })
          .limit(3)
          .get()
        return ok({ corpus: item, related: relatedRes.data })
      }

      case 'daily': {
        // 每日推荐：以当天日期为种子，保证同一天所有人看到同一条
        const today = beijingToday()
        const seed = Number(today.replace(/-/g, ''))
        const coll = db.collection('authentic_corpora')
        let where = { status: 'approved' }
        if (!optIn) where.is_sensitive = _.neq(true)
        const countRes = await coll.where(where).count()
        if (!countRes.total) return ok(null)
        const idx = seed % countRes.total
        const res = await coll.where(where).skip(idx).limit(1).get()
        return ok(res.data[0] || null)
      }

      /* 语法点：学习者端只读，且只读 status='approved'（与语料、闪卡审核口径一致）。
         教师在后台新增/撤回的语法点会立即在学员端隐藏。 */
      case 'grammarList': {
        const { lv } = event
        const where = lv ? { lv, status: 'approved' } : { status: 'approved' }
        const res = await db
          .collection('grammar_points')
          .where(where)
          .orderBy('order', 'asc')
          .limit(200)
          .get()
        return ok(res.data)
      }

      /* 发音规则音频：学习者端只读。返回 key → audio 的映射。 */
      case 'pronRules': {
        const res = await db.collection('pronunciation_rules').limit(200).get()
        return ok(res.data)
      }

      /* 26 个字母的发音（V1.1.3）。
         教师录的音覆盖 TTS 版本 —— 集合里存的是当前生效的 audio。 */
      case 'alphaLetters': {
        const res = await db.collection('alphabet_letters').limit(100).get()
        const list = (res.data || []).sort((a, b) => (a.order || 0) - (b.order || 0))
        return ok(list)
      }

      default:
        return fail(400, `未知 action: ${action}`)
    }
  } catch (e) {
    console.error('[corpus]', action, e)
    return fail(500, '服务异常，请稍后重试')
  }
}
