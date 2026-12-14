const api = require('../../services/api')

/**
 * 学表达模块（Les expressions）
 *
 * V1.1.3：等级已固定，本页无等级筛选器。
 * 数据来自 study.moduleCards（column = 'phrase'），
 * 短语与单词共用 flashcards 表，靠 column 字段区分。
 */

Page({
  data: {
    topPad: 80,
    loading: true,
    level: 'A1',
    groups: [],
    total: 0,
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({
      topPad: g.statusBarHeight + g.navBarHeight,
      level: options.lv || 'A1',
    })
  },

  onShow() {
    this.fetch()
  },

  async fetch() {
    const res = await api.getModuleCards('phrase', this.data.level)
    if (res.code !== 0) {
      this.setData({ loading: false })
      return
    }
    this.setData({
      loading: false,
      groups: res.data.groups || [],
      total: res.data.total || 0,
    })
  },

  goGroup(e) {
    const { id, title } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/flashcard/flashcard?lessonId=${id}&title=${encodeURIComponent(title)}&column=phrase`,
    })
  },
})
