const api = require('../../services/api')
const dict = require('../../utils/dict')
const { relativeDay } = require('../../utils/date')

Page({
  data: {
    topPad: 80,
    loading: true,
    list: [],
    page: 1,
    hasMore: true,
    loadingMore: false,
    keyword: '',
    sourceType: '',
    level: '',
    types: [{ code: '', label: 'Tous' }].concat(
      dict.SOURCE_TYPES.filter((t) => ['real_life', 'slang', 'news'].indexOf(t.code) > -1).map((t) => ({
        code: t.code,
        label: dict.SOURCE_TYPES_FR[t.code] || t.label,
      }))
    ),
    /* 必须是对象数组。早先用 ['', 'A1', ...] 配 wx:key="*this"，
       首项是空字符串，列表 diff 会失效——点了既不高亮也不刷新列表。 */
    levels: [],
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    this.buildLevelFilter()
  },

  /* 等级筛选栏：V1.1.2.1 起全部四级都可见。
     语料是真实语言样本，A1 学生也该能读 B2 原句 —— 等级控制只作用在学习页的资料。 */
  buildLevelFilter() {
    const ORDER = ['A1', 'A2', 'B1', 'B2']
    const list = [{ code: '', label: 'Tous', icon: true }]
    ORDER.forEach((code) => list.push({ code, label: code }))
    this.setData({ levels: list })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    // 用户资料可能晚于 onLoad 到达，每次显示都重建一次等级筛选
    this.buildLevelFilter()
    if (!this.loadedOnce) {
      this.fetch(true)
      this.loadedOnce = true
    }
  },

  onPullDownRefresh() {
    this.fetch(true).then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore) this.fetch(false)
  },

  async fetch(reset, override) {
    const q = override || {}
    const keyword = typeof q.keyword === 'string' ? q.keyword : this.data.keyword
    const sourceType = typeof q.sourceType === 'string' ? q.sourceType : this.data.sourceType
    const level = typeof q.level === 'string' ? q.level : this.data.level

    if (reset) this.setData({ page: 1, hasMore: true })
    else this.setData({ loadingMore: true })

    const page = reset ? 1 : this.data.page + 1
    const res = await api.getAuthenticCorpora({
      page,
      pageSize: 8,
      keyword,
      sourceType,
      level,
    })

    if (res.code !== 0) {
      this.setData({ loading: false, loadingMore: false })
      return
    }

    const decorated = res.data.list.map((c) => ({
      ...c,
      typeLabel: dict.labelOf(dict.SOURCE_TYPES, c.source_type),
      variety: dict.metaOf(dict.VARIETIES, c.language_variety),
      dateLabel: relativeDay(c.publish_date),
    }))

    /* 级别不够的用户看不到高等级语料：列表本身也按已解锁等级过滤，
       避免绕过筛选栏直接看到 B1/B2 的内容。 */
    const visible = decorated.filter((c) => this.levelUnlocked(c.cefr_level))

    this.setData({
      loading: false,
      loadingMore: false,
      page,
      hasMore: res.data.hasMore,
      list: reset ? visible : this.data.list.concat(visible),
    })
  },

  /* 等级不再设门禁 —— 所有等级都可见 */
  levelUnlocked(lv) {
    return true
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearchConfirm() {
    this.fetch(true)
  },

  clearSearch() {
    this.setData({ keyword: '' })
    this.fetch(true)
  },

  onPickType(e) {
    const sourceType = e.currentTarget.dataset.code || ''
    this.setData({ sourceType })
    this.fetch(true, { sourceType })
  },

  onPickLevel(e) {
    const level = e.currentTarget.dataset.level || ''
    this.setData({ level, list: [], loading: true })
    this.fetch(true, { level })
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/corpus-detail/corpus-detail?id=${e.currentTarget.dataset.id}` })
  },
})
