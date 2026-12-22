/**
 * 认证与用户云函数
 * 对应 PRD 11 章：wxLogin / getUserProfile / updatePreferences / optInSensitive
 * 合并为单函数 + action 分发，降低冷启动，处理器一一对应（见 README 映射表）
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const ok = (data) => ({ code: 0, data })
const fail = (code, message) => ({ code, message })

async function ensureUser(openid) {
  const users = db.collection('users')
  const hit = await users.where({ openid }).limit(1).get()
  if (hit.data.length) {
    await users.doc(hit.data[0]._id).update({ data: { last_active_at: db.serverDate() } })
    return hit.data[0]
  }
  const now = db.serverDate()
  const doc = {
    openid,
    nickName: 'Étudiant',
    avatarUrl: '',
    role: 'learner',
    level: 'A1',
    created_at: now,
    last_active_at: now,
  }
  const res = await users.add({ data: doc })
  await db.collection('user_preferences').add({
    data: {
      user_id: res._id,
      openid,
      sensitive_opt_in: false,
      daily_goal: 10,
      reminder_enabled: false,
      reminder_time: '20:00',
      onboarded: false,
      created_at: now,
    },
  })
  return { _id: res._id, ...doc }
}

async function getPrefs(openid) {
  const hit = await db.collection('user_preferences').where({ openid }).limit(1).get()
  if (hit.data.length) return hit.data[0]
  const res = await db.collection('user_preferences').add({
    data: {
      openid,
      sensitive_opt_in: false,
      daily_goal: 10,
      reminder_enabled: false,
      reminder_time: '20:00',
      onboarded: false,
      created_at: db.serverDate(),
    },
  })
  return { _id: res._id, openid, sensitive_opt_in: false, daily_goal: 10, onboarded: false }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return fail(401, '缺少登录态')
  const action = event.action || 'login'

  try {
    switch (action) {
      case 'login': {
        const user = await ensureUser(OPENID)
        // 登录页填的昵称/头像，登录时一并写入（白名单，不允许改 role）
        const patch = {}
        if (typeof event.nickName === 'string' && event.nickName.trim()) {
          patch.nickName = event.nickName.trim().slice(0, 20)
        }
        if (typeof event.avatarUrl === 'string' && event.avatarUrl) {
          patch.avatarUrl = event.avatarUrl
        }
        let finalUser = user
        if (Object.keys(patch).length) {
          await db.collection('users').doc(user._id).update({ data: { ...patch, updated_at: db.serverDate() } })
          finalUser = { ...user, ...patch }
        }
        const prefs = await getPrefs(OPENID)
        return ok({
          session: { openid: OPENID, role: finalUser.role, nickName: finalUser.nickName },
          user: finalUser,
          prefs,
        })
      }

      case 'updateProfile': {
        const patch = event.patch || {}
        const allow = ['nickName', 'avatarUrl']
        const data = {}
        allow.forEach((k) => {
          if (typeof patch[k] === 'string' && patch[k]) data[k] = k === 'nickName' ? patch[k].slice(0, 20) : patch[k]
        })
        if (!Object.keys(data).length) return fail(400, '没有可更新的字段')
        data.updated_at = db.serverDate()
        const user = await ensureUser(OPENID)
        await db.collection('users').doc(user._id).update({ data })
        return ok({ user: { ...user, ...data } })
      }

      case 'profile': {
        const user = await ensureUser(OPENID)
        const prefs = await getPrefs(OPENID)
        return ok({ user, prefs })
      }

      case 'updatePreferences': {
        const patch = event.patch || {}
        // 白名单，防止越权写入 role 等字段
        const allow = ['sensitive_opt_in', 'daily_goal', 'reminder_enabled', 'reminder_time', 'onboarded']
        const data = {}
        allow.forEach((k) => {
          if (typeof patch[k] !== 'undefined') data[k] = patch[k]
        })
        data.updated_at = db.serverDate()
        const hit = await db.collection('user_preferences').where({ openid: OPENID }).limit(1).get()
        if (hit.data.length) {
          await db.collection('user_preferences').doc(hit.data[0]._id).update({ data })
        } else {
          await db.collection('user_preferences').add({ data: { openid: OPENID, ...data } })
        }
        return ok(await getPrefs(OPENID))
      }

      /* V1.1.7：一次性订阅消息 —— 用户每授权一次记一条下发额度。
         quota 由定时推送函数消费（-1）；total 只增不减，用于统计。
         只接受 delta=1，防止外部伪造大额写入。 */
      case 'recordSubscribe': {
        const delta = Number(event.delta) === 1 ? 1 : 0
        if (!delta) return fail(400, '无效的授权增量')
        const hit = await db.collection('user_preferences').where({ openid: OPENID }).limit(1).get()
        const inc = _.inc(delta)
        if (hit.data.length) {
          await db.collection('user_preferences').doc(hit.data[0]._id).update({
            data: {
              subscribe_quota: inc,
              subscribe_total: inc,
              last_subscribe_at: db.serverDate(),
              updated_at: db.serverDate(),
            },
          })
        } else {
          await db.collection('user_preferences').add({
            data: {
              openid: OPENID,
              sensitive_opt_in: false,
              daily_goal: 10,
              reminder_enabled: false,
              reminder_time: '20:00',
              subscribe_quota: delta,
              subscribe_total: delta,
              last_subscribe_at: db.serverDate(),
              onboarded: false,
              created_at: db.serverDate(),
            },
          })
        }
        return ok(await getPrefs(OPENID))
      }

      case 'optInSensitive': {
        const value = !!event.value
        const hit = await db.collection('user_preferences').where({ openid: OPENID }).limit(1).get()
        if (hit.data.length) {
          await db
            .collection('user_preferences')
            .doc(hit.data[0]._id)
            .update({ data: { sensitive_opt_in: value, onboarded: true, updated_at: db.serverDate() } })
        } else {
          await db
            .collection('user_preferences')
            .add({ data: { openid: OPENID, sensitive_opt_in: value, onboarded: true } })
        }
        return ok(await getPrefs(OPENID))
      }

      /* V1：更新已解锁的最高等级。
         只接受 A1/A2/B1/B2，且只能升不能降（防止越权锁回或跳级）。
         分数本身不落库 —— 用户在端上现场判分，通过后只把「等级」写这里。 */
      case 'claimLevel': {
        const ORDER = { A1: 0, A2: 1, B1: 2, B2: 3 }
        const want = String(event.level || '').toUpperCase()
        if (typeof ORDER[want] === 'undefined') return fail(400, '无效的等级')
        const user = await ensureUser(OPENID)
        const cur = ORDER[String(user.level || 'A1').toUpperCase()]
        // 允许平级重写；不允许降级，也不允许跨级跳（只能升一级）
        if (ORDER[want] > (cur == null ? 0 : cur)) {
          if (ORDER[want] !== cur + 1) return fail(403, '请先通过前一级的测试')
        }
        await db.collection('users').doc(user._id).update({
          data: { level: want, updated_at: db.serverDate() },
        })
        return ok({ level: want })
      }

      default:
        return fail(400, `未知 action: ${action}`)
    }
  } catch (e) {
    console.error('[auth]', action, e)
    return fail(500, '服务异常，请稍后重试')
  }
}
