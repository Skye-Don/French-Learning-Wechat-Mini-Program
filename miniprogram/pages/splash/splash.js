/**
 * 启动页（冷启动第一站 + 路由守门人）
 *
 * 职责：
 *  1. 全屏播放用户自制的 login-loading 动画（约 2.5s）—— 用户第一眼就看到；
 *  2. 并行等待 App.checkSession() 完成，判断本地是否已有会话；
 *  3. 「动画播完」且「会话校验完成」后跳走：老用户进首页，新用户去登录页；
 *  4. 会话校验最多等 2.5s，超时也放行（宁可进首页让首页兜底，也不卡住用户）。
 *
 * 关键：动画 finish 由组件在进度满 + 淡出后触发；会话校验通常远快于 2.5s，
 *     所以实际节奏就是动画的 2.5s，符合用户"2-3 秒"的要求。
 * 注意：splash 不是 tabBar 页面，跳首页必须用 wx.switchTab。
 */

const ANIM_FALLBACK_MS = 3200   // 动画兜底：组件 finish 万一没触发，到点强制跳

Page({
  data: {
    showLoader: true,
  },

  onLoad() {
    this.t0 = Date.now()
    this.animDone = false
    this.sessionDone = false
    this.jumped = false

    this.checkSession()
    // 组件 finish 是正常出口；这里兜底防止组件异常卡死
    this._fallback = setTimeout(() => this.onLoaderFinish(), ANIM_FALLBACK_MS)
  },

  onUnload() {
    if (this._sessionTimer) clearTimeout(this._sessionTimer)
    if (this._fallback) clearTimeout(this._fallback)
  },

  /** 并行等会话校验，最多 2.5s */
  checkSession() {
    const g = getApp().globalData
    const deadline = Date.now() + 2500
    const tick = () => {
      if (this.jumped) return
      if (g.sessionReady || Date.now() > deadline) {
        this.sessionDone = true
        this.tryJump()
        return
      }
      this._sessionTimer = setTimeout(tick, 60)
    }
    tick()
  },

  /** 组件动画走完并淡出 */
  onLoaderFinish() {
    if (this._fallback) { clearTimeout(this._fallback); this._fallback = null }
    this.animDone = true
    this.tryJump()
  },

  /** 动画 + 会话双就绪才跳，避免「动画没播完就跳」或「会话没好就误判登录」 */
  tryJump() {
    if (this.jumped) return
    if (!this.animDone || !this.sessionDone) return

    this.jumped = true
    this.setData({ showLoader: false })
    const g = getApp().globalData
    if (g.loggedIn) {
      wx.switchTab({ url: '/pages/index/index' })
    } else {
      wx.redirectTo({ url: '/pages/login/login' })
    }
  },
})
