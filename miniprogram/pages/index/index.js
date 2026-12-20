const api = require('../../services/api')
const { beijingDate } = require('../../utils/date')
const dict = require('../../utils/dict')

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

Page({
  data: {
    loading: true,
    topPad: 80,
    greeting: 'Bonjour',
    nickName: 'Étudiant',
    dateLabel: '',
    summary: { streak: 0, learnedToday: 0, goal: 10, checkedIn: false, totalLearned: 0 },
    progressPct: 0,
    daily: null,
    dailyMeta: {},
    reviewCount: 0,
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    this.applyDate()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    /* 未登录先过登录页。用 globalData 判定，避免每次 onShow 都读一次本地存储。
       先随便看看（跳过登录）进来的用户不拦，只是写操作会提示登录。
       关键：等 checkSession 完成（sessionReady）再判，避免已登录用户被异步竞态误跳登录页。 */
    const app = getApp()
    const decide = () => {
      if (!app.globalData.loggedIn && !app.globalData.skippedLogin) {
        wx.redirectTo({ url: '/pages/login/login' })
        return
      }
      this.fetchAll()
    }
    if (!app.globalData.sessionReady) {
      // 会话校验还在飞：轮询等待（最多 ~2s），就绪后再判定，避免误跳
      let waited = 0
      const timer = setInterval(() => {
        waited += 50
        if (app.globalData.sessionReady || waited >= 2000) {
          clearInterval(timer)
          decide()
        }
      }, 50)
      return
    }
    decide()
  },

  applyDate() {
    const d = new Date()
    const h = d.getHours()
    const today = beijingDate()
    const [, m, day] = today.split('-')
    this.setData({
      greeting: h < 18 ? 'Bonjour' : 'Bonsoir',
      dateLabel: `${JOURS[d.getDay()]} ${Number(day)} ${MOIS[Number(m) - 1]}`,
    })
  },

  async fetchAll() {
    const [profileRes, summaryRes, dailyRes, dueRes] = await Promise.all([
      api.getUserProfile(),
      api.getTodaySummary(),
      api.dailyCorpus(),
      api.getDueCards(),
    ])

    if (profileRes.code === 0) {
      const { user, prefs } = profileRes.data
      this.setData({ nickName: user.nickName || 'Étudiant' })
      // 首次进入引导（PRD 9.2 敏感词 opt-in）
      if (!prefs.onboarded) {
        wx.navigateTo({ url: '/pages/onboarding/onboarding' })
      }
    }

    const summary = summaryRes.code === 0 ? summaryRes.data : this.data.summary
    const pct = summary.goal ? Math.min(100, Math.round((summary.learnedToday / summary.goal) * 100)) : 0

    const daily = dailyRes.code === 0 ? dailyRes.data : null

    /* 待复习数与复习页共用 getDueCards，两处数字必然一致 */
    const reviewCount = dueRes && dueRes.code === 0 ? (dueRes.data.total || 0) : 0

    this.setData({
      loading: false,
      summary,
      progressPct: pct,
      reviewCount,
      daily,
      dailyMeta: daily
        ? {
            typeLabel: dict.labelOf(dict.SOURCE_TYPES, daily.source_type),
            variety: dict.metaOf(dict.VARIETIES, daily.language_variety),
          }
        : {},
    })
  },

  goCorpusDetail(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/corpus-detail/corpus-detail?id=${id}` })
  },

  goCorpusList() {
    wx.switchTab({ url: '/pages/corpus/corpus' })
  },

  /** 状态卡 → 完整日历 */
  goCalendar() {
    wx.navigateTo({ url: '/pages/calendar/calendar' })
  },

  /** 开始学习 → 学习 tab 的等级入口 */
  goStudy() {
    wx.switchTab({ url: '/pages/study/study' })
  },

  /** V1 及时复习 */
  goReview() {
    wx.navigateTo({ url: '/pages/v1/v1?view=review' })
  },

  onPullDownRefresh() {
    this.fetchAll().then(() => wx.stopPullDownRefresh())
  },
})
