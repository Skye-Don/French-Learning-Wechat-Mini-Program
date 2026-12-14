const api = require('../../../services/api')
const dict = require('../../../utils/dict')

Page({
  data: {
    topPad: 80,
    loading: true,
    kpi: { corpusTotal: 0, published: 0, pendingReview: 0, learners: 0, activeToday: 0 },
    week: [],
    weekMax: 1,
    types: [],
    recent: [],
    role: 'admin',
    roleLabel: 'Enseignant',
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
  },

  onShow() {
    const role = api.adminRole ? api.adminRole() : 'admin'
    this.setData({
      role,
      roleLabel: role === 'super_admin' ? 'Super admin' : 'Enseignant',
    })
    this.fetch()
  },

  async fetch() {
    const res = await api.adminDashboard()
    if (res.code !== 0) {
      if (res.code === 401) wx.redirectTo({ url: '/pages/admin/login/login' })
      this.setData({ loading: false })
      return
    }
    const d = res.data
    const weekMax = Math.max(1, ...d.week.map((w) => w.count))

    const typeTotal = Object.values(d.byType).reduce((a, b) => a + b, 0) || 1
    const types = dict.SOURCE_TYPES.filter((t) => d.byType[t.code]).map((t) => ({
      code: t.code,
      label: t.label,
      fr: dict.SOURCE_TYPES_FR[t.code] || t.label,
      count: d.byType[t.code],
      pct: Math.round((d.byType[t.code] / typeTotal) * 100),
    }))

    this.setData({
      loading: false,
      kpi: d,
      week: d.week,
      weekMax,
      types,
      recent: d.recent.map((c) => ({
        _id: c._id,
        title: c.title,
        text: c.original_text,
        status: dict.labelOf(dict.REVIEW_STATUS, c.review_status),
        level: c.cefr_level,
      })),
    })
  },

  goList() {
    wx.navigateTo({ url: '/pages/admin/corpus-list/corpus-list' })
  },

  goGrammar() {
    wx.navigateTo({ url: '/pages/admin/grammar-list/grammar-list' })
  },

  goAudio() {
    wx.navigateTo({ url: '/pages/admin/audio/audio' })
  },

  /* 闪卡管理（V1.1.2.1 新增） */
  goCards() {
    wx.navigateTo({ url: '/pages/admin/flashcard-list/flashcard-list' })
  },

  goNew() {
    wx.navigateTo({ url: '/pages/admin/corpus-edit/corpus-edit' })
  },

  goEdit(e) {
    wx.navigateTo({ url: `/pages/admin/corpus-edit/corpus-edit?id=${e.currentTarget.dataset.id}` })
  },

  goStudent() {
    wx.switchTab({ url: '/pages/index/index' })
  },
})
