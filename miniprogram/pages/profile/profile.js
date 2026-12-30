const api = require('../../services/api')
const { weekGrid, weekRangeText } = require('../../utils/date')
const { resolveAvatarUrl, uploadAvatar } = require('../../utils/avatar')
const { levelIcon } = require('../../utils/level-icon')
const { requestSubscribe, isConfigured: subscribeConfigured } = require('../../utils/subscribe')
const LV_TITLES = { A1: 'Débutant', A2: 'Junior', B1: 'Intermédiaire', B2: 'Intermédiaire avancé' }

Page({
  data: {
    topPad: 80,
    loading: true,
    user: { nickName: 'Étudiant', level: 'A1', levelIcon: levelIcon('A1') },
    levelTitle: 'Débutant',
    prefs: { sensitive_opt_in: false, daily_goal: 10, reminder_enabled: false, reminder_time: '20:00', subscribe_quota: 0 },
    subscribeReady: subscribeConfigured(),
    summary: { streak: 0, totalLearned: 0, learnedToday: 0, goal: 10, week: [] },
    week: [],
    weekRange: '',
    weekCount: 0,
    weekSegments: [],
    geoPoints: [],
    chartWidth: 0,
    isMock: true,
    showAbout: false,
    loggedIn: false,
    goalInput: 10,
    goalSaved: false,
    chartSize: null,
    showAvatarGuide: false,
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight, isMock: api.__isMock })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
    this.setData({ loggedIn: !!getApp().globalData.loggedIn })
    this.fetch()
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  /* 等级入口：学习主页顶部已有完整等级卡片，直接回学习页 */
  goLevelSelect() {
    wx.switchTab({ url: '/pages/study/study' })
  },

  async onLogout() {
    const confirm = await new Promise((resolve) => {
      wx.showModal({
        title: '退出登录',
        content: '退出后本机的学习记录仍在，重新登录可继续同步。',
        confirmText: '退出',
        success: (r) => resolve(r.confirm),
      })
    })
    if (!confirm) return
    api.clearSession()
    const app = getApp()
    app.globalData.loggedIn = false
    app.globalData.user = null
    app.globalData.skippedLogin = false
    this.setData({ loggedIn: false })
    wx.reLaunch({ url: '/pages/login/login' })
  },

  async fetch() {
    const [profileRes, summaryRes] = await Promise.all([api.getUserProfile(), api.getTodaySummary()])
    if (profileRes.code !== 0 || summaryRes.code !== 0) {
      this.setData({ loading: false })
      return
    }
    const { user, prefs } = profileRes.data
    const summary = summaryRes.data

    /* 头像：数据库里存的是云存储 fileID，要换成 <image> 能渲染的临时链接。
       解析失败就退回字母头像（user.avatarUrl 为空 → wxml 走 else 分支）。 */
    let avatarUrl = ''
    try {
      avatarUrl = await resolveAvatarUrl(user.avatarUrl)
    } catch (e) {
      avatarUrl = ''
    }

    /* 本周打卡：与「近 7 天学习」共用同一组日期，两处口径一致 */
    const week = weekGrid(summary.checkinDates || [])
    const learnedMap = {}
    ;(summary.week || []).forEach((w) => { learnedMap[w.date] = w.count })
    const maxCount = Math.max(1, ...week.map((w) => learnedMap[w.date] || 0))
    const weekData = week.map((w) => ({
      ...w,
      count: learnedMap[w.date] || 0,
      pct: Math.round((learnedMap[w.date] || 0) / maxCount * 88) + 6, // 6%~94%，留出上下留白
    }))

    // 同步全局等级（测试解锁后 onShow 会重新 fetch）
    if (getApp().globalData.user) getApp().globalData.user.level = user.level
    this.setData({
      loading: false,
      user: { ...user, avatarUrl, levelIcon: levelIcon(user.level) },
      levelTitle: LV_TITLES[user.level] || 'Débutant',
      prefs,
      summary,
      week: weekData,
      weekRange: weekRangeText(week),
      weekCount: week.filter((w) => w.marked).length,
      goalInput: prefs.daily_goal || 10,
    }, () => {
      // 容器渲染后测量真实宽度，再按像素几何算折线，避免飞线
      this.rebuildChart(weekData)
      // 无有效头像且从未引导过 → 弹一次授权引导（只弹一次，之后写本地标记）
      this.maybePromptAvatar(!avatarUrl)
    })
  },

  /* 头像引导：仅当无有效头像、且本机从未引导过时弹；弹过即写标记，不再打扰 */
  maybePromptAvatar(noAvatar) {
    if (!noAvatar) return
    let done = false
    try { done = !!wx.getStorageSync('fm_avatar_guide_done') } catch (e) { /* ignore */ }
    if (done) return
    this.setData({ showAvatarGuide: true })
  },

  /* 用户跳过：写标记，本次会话不再弹 */
  onSkipAvatarGuide() {
    try { wx.setStorageSync('fm_avatar_guide_done', true) } catch (e) { /* ignore */ }
    this.setData({ showAvatarGuide: false })
  },

  noop() {},

  /* 微信官方头像授权回调（open-type="chooseAvatar"）：
     拿到临时路径 → 上传云存储 fileID → 回写数据库 → 刷新显示 → 写标记关闭引导 */
  async onChooseAvatar(e) {
    const tempPath = e && e.detail && e.detail.avatarUrl
    if (!tempPath) return
    wx.showLoading({ title: 'Envoi…', mask: true })
    try {
      const fileId = await uploadAvatar(tempPath)
      if (!fileId) throw new Error('upload failed')
      const res = await api.updateProfile({ avatarUrl: fileId })
      if (res.code !== 0) throw new Error('save failed')
      const url = await resolveAvatarUrl(fileId)
      const app = getApp()
      if (app.globalData.user) app.globalData.user.avatarUrl = fileId
      try { wx.setStorageSync('fm_avatar_guide_done', true) } catch (err) { /* ignore */ }
      this.setData({ 'user.avatarUrl': url, showAvatarGuide: false })
      wx.hideLoading()
      wx.showToast({ title: 'Avatar mis à jour', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      // 授权失败也写标记，避免下次进来反复弹
      try { wx.setStorageSync('fm_avatar_guide_done', true) } catch (e2) { /* ignore */ }
      this.setData({ showAvatarGuide: false })
      wx.showToast({ title: 'Échec, réessayez depuis l\'avatar', icon: 'none' })
    }
  },

  /* 测量图表容器宽度后重建折线几何 */
  rebuildChart(weekData) {
    wx.createSelectorQuery().in(this).select('.chart').boundingClientRect((rect) => {
      const width = (rect && rect.width) || this.data.chartWidth || 650
      const height = (rect && rect.height) || 180
      const { geoPoints, segments } = buildSegments(weekData, width, height)
      this.setData({ chartWidth: width, geoPoints, weekSegments: segments })
    }).exec()
  },

  goCalendar() {
    wx.navigateTo({ url: '/pages/calendar/calendar' })
  },

  onToggleSensitive(e) {
    const value = e.detail.value
    api.optInSensitive(value).then(() => {
      this.setData({ 'prefs.sensitive_opt_in': value })
      wx.showToast({ title: value ? '已开启，将展示含俚语/敏感表达的语料' : '已关闭', icon: 'none' })
    })
  },

  async onToggleReminder(e) {
    const value = e.detail.value

    // 关闭：随时可关，直接保存即可（合规：用户可随时撤回订阅）
    if (!value) {
      const res = await api.updatePreferences({ reminder_enabled: false })
      if (res && res.code === 0) this.setData({ 'prefs.reminder_enabled': false })
      return
    }

    // 开启：先请求微信一次性订阅授权，用户同意才记一条下发额度
    wx.showLoading({ title: '正在请求授权…', mask: true })
    const auth = await requestSubscribe()
    wx.hideLoading()

    if (!auth.configured) {
      // 模板 ID 未配置（测试期）：只保存开关，不打扰用户、不弹授权框
      const res = await api.updatePreferences({ reminder_enabled: true })
      if (res && res.code === 0) {
        this.setData({ 'prefs.reminder_enabled': true })
        wx.showToast({ title: '已开启（模板未配置，暂不推送）', icon: 'none' })
      }
      return
    }
    if (!auth.ok || !auth.accepted) {
      // 用户拒绝 / 基础库不支持 / 授权失败：开关回滚
      this.setData({ 'prefs.reminder_enabled': false })
      const msg = auth.reason === 'user_declined' ? '未授权，无法推送提醒' : '授权失败，请稍后重试'
      wx.showToast({ title: msg, icon: 'none' })
      return
    }

    // 授权成功：云端累计额度 + 打开开关
    await api.recordSubscribe(1)
    const res = await api.updatePreferences({ reminder_enabled: true })
    if (res && res.code === 0) {
      this.setData({
        'prefs.reminder_enabled': true,
        'prefs.subscribe_quota': (this.data.prefs.subscribe_quota || 0) + 1,
      })
      wx.showToast({ title: '已开启，将按设定时间提醒', icon: 'none' })
    }
  },

  onChangeReminderTime(e) {
    const value = e.detail.value
    api.updatePreferences({ reminder_time: value }).then(() => {
      this.setData({ 'prefs.reminder_time': value })
    })
  },

  /* 续订：额度用完后重新请求一次授权，额度 +1（一次性订阅特性） */
  async onRenewSubscribe() {
    wx.showLoading({ title: '正在续订…', mask: true })
    const auth = await requestSubscribe()
    wx.hideLoading()
    if (!auth.ok || !auth.accepted) {
      wx.showToast({
        title: auth.reason === 'user_declined' ? '未授权，无法续订' : '续订失败，请稍后重试',
        icon: 'none',
      })
      return
    }
    const res = await api.recordSubscribe(1)
    if (res && res.code === 0) {
      this.setData({ 'prefs.subscribe_quota': (this.data.prefs.subscribe_quota || 0) + 1 })
      wx.showToast({ title: '续订成功，可再收一条提醒', icon: 'none' })
    }
  },

  /* +/- 按钮：以当前输入框值为基准增减 */
  onChangeGoal(e) {
    const delta = Number(e.currentTarget.dataset.delta)
    const base = Number(this.data.goalInput) || 10
    const next = Math.min(50, Math.max(5, base + delta))
    this.setData({ goalInput: next })
    this.saveGoal(next)
  },

  onGoalInput(e) {
    this.setData({ goalInput: e.detail.value })
  },

  /* 失焦 / 回车：校验范围后自动保存，并给出轻提示 */
  onGoalBlur() {
    const raw = Number(this.data.goalInput)
    const next = Math.min(50, Math.max(5, isNaN(raw) ? 10 : raw))
    this.setData({ goalInput: next })
    if (next === this.data.prefs.daily_goal) return
    this.saveGoal(next)
  },

  saveGoal(next) {
    api.updatePreferences({ daily_goal: next }).then(() => {
      this.setData({ 'prefs.daily_goal': next, goalSaved: true })
      clearTimeout(this._goalTimer)
      this._goalTimer = setTimeout(() => this.setData({ goalSaved: false }), 1600)
    })
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/login/login' })
  },

  /* ---------------- 头像更换 ---------------- */
  /* 点自己的头像 → 从相册选一张 → 上传云存储 → 回写数据库 → 立刻刷新显示 */
  async onTapAvatar() {
    if (this._changingAvatar) return
    this._changingAvatar = true
    wx.showLoading({ title: 'Chargement…', mask: true })
    try {
      const picked = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['compressed'],
      })
      const tempPath = picked && picked.tempFiles && picked.tempFiles[0] && picked.tempFiles[0].tempFilePath
      wx.hideLoading()
      if (!tempPath) { this._changingAvatar = false; return }

      wx.showLoading({ title: 'Envoi…', mask: true })
      const fileId = await uploadAvatar(tempPath)
      wx.hideLoading()
      if (!fileId) {
        this._changingAvatar = false
        wx.showToast({ title: "Échec de l'envoi", icon: 'none' })
        return
      }

      const res = await api.updateProfile({ avatarUrl: fileId })
      if (res.code === 0) {
        const url = await resolveAvatarUrl(fileId)
        this.setData({ 'user.avatarUrl': url })
        const app = getApp()
        if (app.globalData.user) app.globalData.user.avatarUrl = fileId
        wx.showToast({ title: 'Avatar mis à jour', icon: 'success' })
      } else {
        wx.showToast({ title: res.message || 'Échec', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      // 用户取消选择会抛错，不打扰
      if (e && /cancel/i.test(e.errMsg || '')) { this._changingAvatar = false; return }
      wx.showToast({ title: 'Échec', icon: 'none' })
    }
    this._changingAvatar = false
  },

  toggleAbout() {
    this.setData({ showAbout: !this.data.showAbout })
  },

  async onResetMock() {
    const confirm = await new Promise((resolve) => {
      wx.showModal({
        title: '重置演示数据',
        content: '会清空本机所有学习记录、打卡与后台改动，恢复到初始 38 条语料。仅 Mock 模式可用。',
        confirmText: '重置',
        confirmColor: '#D8483A',
        success: (r) => resolve(r.confirm),
      })
    })
    if (!confirm) return
    await api.resetMockData()
    wx.showToast({ title: '已重置', icon: 'success' })
    this.fetch()
  },

  goCorpus() {
    wx.switchTab({ url: '/pages/corpus/corpus' })
  },

  onShareAppMessage() {
    return {
      title: 'FrancEtude 法语小站 — 每天一句真实法语',
      path: '/pages/index/index',
    }
  },
})

/**
 * 把 7 个点串成折线段（像素几何版）。
 * 圆点与线段共用同一组像素坐标 (x, y)，锚点严格落在图表容器内，杜绝飞线。
 * 小程序无 SVG：每个点用绝对定位圆点，相邻两点间用「细长矩形 + rotate」连线。
 *
 * @param points  [{pct, count, ...}]  pct 为该点距底部的百分比（6~94）
 * @param chartW  图表容器真实宽度（px）
 * @param chartH  图表容器真实高度（px）
 */
function buildSegments(points, chartW, chartH) {
  const n = points.length
  if (!n || !chartW || !chartH) return { geoPoints: [], segments: [] }

  // 点中心：x 均分列心；y 由 pct 换算成距顶像素，并留出上下 padding
  const padTop = 16   // 顶部给数值标签留白（px）
  const padBottom = 4 // 底部贴轴留白（px）
  const usableH = chartH - padTop - padBottom
  const colW = chartW / n
  const geoPoints = points.map((p, i) => ({
    key: 'p' + i,
    x: colW * (i + 0.5),
    y: padTop + (1 - p.pct / 100) * usableH,
    count: p.count,
    isToday: !!points[i].isToday,
  }))

  // 线段：由相邻两点真实像素坐标求长度与旋转角
  const segments = []
  for (let i = 0; i < n - 1; i++) {
    const a = geoPoints[i]
    const b = geoPoints[i + 1]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.sqrt(dx * dx + dy * dy)
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI
    segments.push({
      key: 's' + i,
      left: a.x,      // 线段左端 x
      top: a.y - 1.5, // 线段中心对齐起点 y（线宽 3rpx≈1.5px）
      w: len,
      a: angle,
    })
  }
  return { geoPoints, segments }
}
