/**
 * 提醒推送的纯逻辑（不依赖 wx-server-sdk，便于单元测试）
 * 时间口径：北京时间；定时函数每 5 分钟跑一次，命中「设定时刻起 5 分钟窗口」。
 */

/** 把 Date 拆成北京时间的 HH:mm 与 YYYY-MM-DD */
function beijingParts(now) {
  const bj = new Date(now.getTime() + 8 * 60 * 60 * 1000)
  const hh = String(bj.getUTCHours()).padStart(2, '0')
  const mm = String(bj.getUTCMinutes()).padStart(2, '0')
  const date = `${bj.getUTCFullYear()}-${String(bj.getUTCMonth() + 1).padStart(2, '0')}-${String(bj.getUTCDate()).padStart(2, '0')}`
  return { hm: `${hh}:${mm}`, date }
}

/** 当前时间是否落在 targetHm 起 5 分钟窗口内（跨零点正常回绕） */
function inWindow(nowHm, targetHm) {
  const toMin = (s) => {
    const [h, m] = String(s || '').split(':').map(Number)
    if (!isFinite(h) || !isFinite(m)) return -1
    return h * 60 + m
  }
  const cur = toMin(nowHm)
  const tgt = toMin(targetHm)
  if (cur < 0 || tgt < 0) return false
  const diff = (cur - tgt + 24 * 60) % (24 * 60)
  return diff >= 0 && diff < 5
}

/** 模板 ID 是否为占位符（占位状态不推送） */
function isConfigured(templateId) {
  return !!templateId && templateId !== 'PLACEHOLDER_REPLACE_WITH_REAL_TEMPLATE_ID'
}

module.exports = { beijingParts, inWindow, isConfigured }
