/**
 * 数据访问统一出口
 *
 * 页面只 require 这个文件，永远不直接 require mock / cloud。
 * 切换数据源 = 改 config/env.js 里的 cloudEnvId，页面代码零改动。
 */

const { useMock } = require('../config/env')

const impl = useMock ? require('./mock') : require('./cloud')

/** 带全局错误提示的调用包装，页面里用 api.xxx() 即可 */
function wrap(fn) {
  return async function (...args) {
    try {
      const res = await fn.apply(impl, args)
      if (res && res.code && res.code !== 0) {
        if (res.code !== 401) {
          wx.showToast({ title: res.message || '操作失败', icon: 'none' })
        }
      }
      return res
    } catch (e) {
      console.error('[api] 未捕获异常', e)
      wx.showToast({ title: '出错了，请重试', icon: 'none' })
      return { code: 500, message: String(e) }
    }
  }
}

const api = {}
Object.keys(impl).forEach((key) => {
  api[key] = typeof impl[key] === 'function' ? wrap(impl[key]) : impl[key]
})

api.__isMock = useMock

module.exports = api
