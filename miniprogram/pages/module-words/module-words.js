const api = require('../../services/api')

/**
 * 背单词模块
 *
 * V1.1.3：等级已由上游（内容选择页）固定，本页不再有等级筛选器。
 * 结构：课程列表 → 闪卡。
 * 数据来自 study.moduleCards（column = 'word'），按 lesson 分组。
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
    const res = await api.getModuleCards('word', this.data.level)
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
      url: `/pages/flashcard/flashcard?lessonId=${id}&title=${encodeURIComponent(title)}&column=word`,
    })
  },
})
