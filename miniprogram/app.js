const { cloudEnvId, useMock } = require('./config/env')

App({
  globalData: {
    session: null, // { openid, role, nickName }
    user: null,
    loggedIn: false,
    sessionReady: false, // checkSession 是否已完成，避免首页 onShow 抢跑误跳登录页
    statusBarHeight: 20,
    navBarHeight: 44,
    useMock,
    pendingLevel: '', // 首页 → 学习 tab 传参用（tab 页不能带 query）
  },

  onLaunch() {
    this.initSystemMetrics()
    this.loadFonts()

    if (cloudEnvId) {
      if (!wx.cloud) {
        console.error('[FrancEtude] 当前基础库不支持云开发，请升级到 2.2.3 以上')
      } else {
        wx.cloud.init({ env: cloudEnvId, traceUser: true })
        console.info(`[FrancEtude] 云环境已连接：${cloudEnvId}`)
      }
    } else {
      console.warn('[FrancEtude] 未配置 cloudEnvId，以本地 Mock 模式运行')
    }

    this.checkSession()
  },

  /** 启动时判断是否已登录。
   *  策略：只要本地有会话记录，就视为已登录、直接进首页，不再每次进软件都强制走登录页。
   *  云端资料只做「静默补全」：成功就刷新昵称/等级，失败也不清会话、不踢回登录页
   *  （断网 / 云函数冷启动 / 偶发超时都不该让用户重新登录）。 */
  async checkSession() {
    const api = require('./services/api')
    if (!api.hasSession()) {
      this.globalData.loggedIn = false
      this.globalData.sessionReady = true
      return
    }

    // 先按本地缓存放行，避免网络慢时卡在登录页
    this.globalData.loggedIn = true
    try {
      const cached = wx.getStorageSync('fm_user_cache_v1')
      if (cached && cached.user) this.globalData.user = cached.user
    } catch (e) { /* ignore */ }

    const res = await api.getUserProfile()
    if (res.code === 0) {
      this.globalData.user = res.data.user
      this.globalData.session = {
        openid: res.data.user && res.data.user.openid,
        role: res.data.user && res.data.user.role,
        nickName: res.data.user && res.data.user.nickName,
      }
      try {
        wx.setStorageSync('fm_user_cache_v1', { user: res.data.user, at: Date.now() })
      } catch (e) { /* ignore */ }
    } else if (res.code === 401) {
      // 只有云端明确判定「身份失效」才清会话；网络异常/未知错误一律保留
      api.clearSession()
      this.globalData.loggedIn = false
    }
    this.globalData.sessionReady = true
  },

  initSystemMetrics() {
    try {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const statusBarHeight = info.statusBarHeight || 20
      this.globalData.statusBarHeight = statusBarHeight
      // 胶囊按钮位置 → 导航栏高度对齐微信原生
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null
      if (menu && menu.top) {
        this.globalData.navBarHeight = (menu.top - statusBarHeight) * 2 + menu.height
      }
    } catch (e) {
      console.error('获取系统信息失败', e)
    }
  },

  /** 加载标题专用字体。
   *  Playfair Display（Didot 的开源替代，SIL OFL 1.1）—— 法语杂志封面的高对比衬线体。
   *  走 base64 Data URL 内嵌：wx.loadFontFace 的 source 不支持包内路径，
   *  而网络字体又需要配 downloadFile 合法域名。内嵌最稳（无外部依赖、真机一致），
   *  代价是主包 +0.3MB（当前主包约 0.5MB，限 4MB）。
   *  加载失败会静默回退系统衬线，不影响可用性。 */
  loadFonts() {
    if (!wx.loadFontFace) return
    try {
      const regular = require('./assets/fonts/playfair-regular.js')
      wx.loadFontFace({
        global: true,
        family: 'PlayfairDisplay',
        source: regular,
        desc: { weight: 'normal', style: 'normal' },
        scopes: ['webview', 'native'],
        success: () => {},
        fail: (e) => console.warn('[FrancEtude] 字体加载失败，回退系统衬线', e),
      })
    } catch (e) {
      console.warn('[FrancEtude] 字体模块加载异常', e)
    }
  },
})
