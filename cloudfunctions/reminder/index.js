/**
 * 每日学习提醒 · 定时推送云函数（V1.1.7）
 *
 * 触发方式：定时触发器（见 config.json，每 5 分钟跑一次）。
 * 机制：微信「一次性订阅」—— 用户在端上每授权一次，本地 user_preferences
 *      的 subscribe_quota 记一次额度；本函数每下发一条扣 1。额度为 0 不推送。
 *
 * 关键约束：
 *   1. 模板 ID 与 data 字段名必须在 mp 后台申请后填到下面 CONFIG，
 *      否则本函数直接跳过（占位符状态不调用微信接口，避免报错）。
 *   2. 按用户自设的 reminder_time（北京时间）命中 5 分钟窗口才推送；
 *      用 last_reminder_date 做当日去重，避免 5 分钟窗口内重复下发。
 *   3. 用户关闭开关（reminder_enabled=false）即不再推送 —— 合规可随时撤回。
 *   4. 微信侧额度耗尽时 send 会返回 43101，本函数捕获并把本地 quota 归零，
 *      提示用户重新授权（端上再次开启即可续订）。
 */
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

const { beijingParts, inWindow, isConfigured: idConfigured } = require('./logic')

/* ===== 上线前必填：与端上 config/subscribe.js 的模板 ID 保持一致 ===== */
const CONFIG = {
  templateId: 'PLACEHOLDER_REPLACE_WITH_REAL_TEMPLATE_ID',
  page: 'pages/index/index',
  miniprogramState: 'developer', // developer | trial | formal
  lang: 'zh_CN',
  // 模板关键词字段名按你申请的模板调整（下面是一套常见三字段模板）
  dataKeys: { thing1: 'thing1', time2: 'time2', thing3: 'thing3' },
}
const isConfigured = () => idConfigured(CONFIG.templateId)

function buildData(date) {
  const kv = CONFIG.dataKeys
  return {
    [kv.thing1]: { value: 'FrancEtude 法语学习提醒' },
    [kv.time2]: { value: date + ' 20:00' },
    [kv.thing3]: { value: '今天的卡片还没学，快来打卡吧' },
  }
}

exports.main = async () => {
  if (!isConfigured()) {
    console.info('[reminder] 模板 ID 未配置，跳过推送')
    return { code: 0, skipped: 'template_not_configured', sent: 0 }
  }

  const now = new Date()
  const { hm, date } = beijingParts(now)

  // 只取「开启提醒 + 还有额度」的用户；当日已推过的在循环里跳过
  const res = await db
    .collection('user_preferences')
    .where({
      reminder_enabled: true,
      subscribe_quota: _.gt(0),
    })
    .limit(1000)
    .get()

  let sent = 0
  let skipped = 0
  let failed = 0

  for (const pref of res.data) {
    try {
      if (!inWindow(hm, pref.reminder_time)) continue
      if (pref.last_reminder_date === date) { skipped++; continue }

      const payload = {
        touser: pref.openid,
        templateId: CONFIG.templateId,
        page: CONFIG.page,
        miniprogramState: CONFIG.miniprogramState,
        lang: CONFIG.lang,
        data: buildData(date),
      }

      try {
        await cloud.openapi.subscribeMessage.send(payload)
        await db.collection('user_preferences').doc(pref._id).update({
          data: {
            subscribe_quota: _.inc(-1),
            last_reminder_date: date,
            last_reminder_at: db.serverDate(),
            updated_at: db.serverDate(),
          },
        })
        sent++
      } catch (sendErr) {
        const errCode = sendErr && sendErr.errCode
        // 43101：用户未订阅/额度耗尽 —— 本地额度归零，等用户重新授权续订
        if (errCode === 43101) {
          await db.collection('user_preferences').doc(pref._id).update({
            data: { subscribe_quota: 0, updated_at: db.serverDate() },
          })
        }
        failed++
        console.warn('[reminder] send 失败', pref.openid, errCode, sendErr && sendErr.errMsg)
      }
    } catch (e) {
      failed++
      console.error('[reminder] 处理用户异常', pref && pref.openid, e)
    }
  }

  console.info(`[reminder] ${date} ${hm} 推送完成：sent=${sent} skipped=${skipped} failed=${failed}`)
  return { code: 0, date, hm, sent, skipped, failed }
}
