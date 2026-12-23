/**
 * 数据访问统一出口
 *
 * 页面只 require 这个文件，永远不直接 require mock / cloud。
 * 切换数据源 = 改 config/env.js 里的 cloudEnvId，页面代码零改动。
 */

const { useMock } = require('../config/env')

const impl = useMock ? require('./mock') : require('./cloud')

/* 静默调用白名单：这些是「探测性」读取，失败属于可预期的正常情况，
   不该弹全局 toast 打扰用户。调用方自己按 code 处理（空态/回落）。
   - getDueCards：用户还没学过、或云函数未部署时返回空列表即可，
     「今天没有要复习的卡片」是正常状态，不是错误。 */
const SILENT = { getDueCards: true }

/** 带全局错误提示的调用包装，页面里用 api.xxx() 即可 */
function wrap(name, fn) {
  return async function (...args) {
    try {
      const res = await fn.apply(impl, args)
      if (res && res.code && res.code !== 0) {
        if (res.code !== 401 && !SILENT[name]) {
          wx.showToast({ title: res.message || '操作失败', icon: 'none' })
        }
      }
      return res
    } catch (e) {
      console.error('[api] 未捕获异常', e)
      if (!SILENT[name]) {
        wx.showToast({ title: '出错了，请重试', icon: 'none' })
      }
      return { code: 500, message: String(e) }
    }
  }
}

const api = {}
Object.keys(impl).forEach((key) => {
  api[key] = typeof impl[key] === 'function' ? wrap(key, impl[key]) : impl[key]
})

api.__isMock = useMock

module.exports = api
