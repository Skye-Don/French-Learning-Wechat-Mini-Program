/**
 * 订阅消息授权封装（一次性订阅）
 *
 * 设计要点：
 * - 模板 ID 未配置（占位符）时：不调用 wx.requestSubscribeMessage，
 *   直接返回 configured:false，让页面只保存设置、不打扰用户 —— 测试期可用。
 * - 真机且已配置：调用 wx.requestSubscribeMessage，用户点「允许」才计一次额度。
 * - 一次性订阅每授权一次 = 一条额度，服务端在 user_preferences 里累加
 *   subscribe_quota；云函数每推送一条扣 1。
 * - 全程不抛异常，任何失败都返回结构化结果，页面按 code 给用户提示。
 */
const { TEMPLATE_ID, isConfigured } = require('../config/subscribe')

/** 请求一次订阅授权。
 *  @returns {Promise<{ok:boolean, configured:boolean, accepted:boolean, reason?:string}>}
 */
function requestSubscribe() {
  return new Promise((resolve) => {
    if (!isConfigured()) {
      resolve({ ok: true, configured: false, accepted: false, reason: 'template_not_configured' })
      return
    }
    if (!wx.requestSubscribeMessage) {
      resolve({ ok: false, configured: true, accepted: false, reason: 'unsupported_lib' })
      return
    }
    wx.requestSubscribeMessage({
      tmplIds: [TEMPLATE_ID],
      success(res) {
        // res[TEMPLATE_ID] === 'accept' 表示用户同意
        const accepted = res && res[TEMPLATE_ID] === 'accept'
        resolve({ ok: true, configured: true, accepted, reason: accepted ? '' : 'user_declined' })
      },
      fail(err) {
        resolve({
          ok: false,
          configured: true,
          accepted: false,
          reason: 'api_fail',
          message: (err && err.errMsg) || '',
        })
      },
    })
  })
}

module.exports = { requestSubscribe, isConfigured }
