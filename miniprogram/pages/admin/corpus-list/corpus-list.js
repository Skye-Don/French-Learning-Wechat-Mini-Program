const api = require('../../../services/api')
const dict = require('../../../utils/dict')

/* 状态 tab：法语主标。计数单独拉一份全量，不能从当前筛选结果里数 ——
   否则「待审核」在别的 tab 下永远是 0，用户就以为没有待审内容。 */
/* V1.1.7 简化审核：状态收敛到 4 态，tab 与云端 STATUS_FLOW 对齐。
   归档里的条目才能物理删除（见 wxml 的 Supprimer 按钮），故单列 Archivé。 */
const TABS = [
  { code: '', label: 'Tous' },
  { code: 'draft', label: 'Brouillon' },
  { code: 'pending', label: 'En attente' },
  { code: 'published', label: 'Publié' },
  { code: 'archived', label: 'Archivé' },
]

/* 等级筛选：A1-B2 */
const LEVELS = ['A1', 'A2', 'B1', 'B2']

/* 类别筛选：语料来源类型 */
const TYPES = [
  { code: 'real_life', label: 'Vie réelle' },
  { code: 'slang', label: 'Argot' },
  { code: 'news', label: 'Actualités' },
  { code: 'media', label: 'Médias' },
]

Page({
  data: {
    topPad: 80,
    loading: true,
    status: '',
    keyword: '',
    list: [],
    tabs: TABS,
    total: 0,
    level: '',           // CEFR 等级筛选
    type: '',            // 来源类别筛选
    levels: LEVELS,
    types: TYPES,
    levelCount: {},
    typeCount: {},
    baseTotal: 0,
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
  },

  onShow() {
    this.fetch()
  },

  /** 全量拉一次，本地算每个状态的条数，保证 tab 上的数字与实际总数一致 */
  async fetch() {
    const all = await api.adminListCorpora({ status: '', keyword: '', pageSize: 200 })
    if (all.code !== 0) {
      this.setData({ loading: false })
      wx.showToast({ title: all.message || 'Échec du chargement', icon: 'none' })
      return
    }

    const rows = all.data.list || []
    const counts = {}
    rows.forEach((c) => {
      counts[c.review_status] = (counts[c.review_status] || 0) + 1
    })

    const kw = (this.data.keyword || '').trim().toLowerCase()
    const st = this.data.status

    /* 先按状态 + 关键词过滤，作为等级/类别计数的基数 */
    const base = rows.filter((c) => {
      if (st && c.review_status !== st) return false
      if (!kw) return true
      const hay = `${c.original_text || ''} ${c.translation || ''}`.toLowerCase()
      return hay.indexOf(kw) > -1
    })

    /* 等级 / 类别计数 */
    const levelCount = {}
    base.forEach((c) => {
      const lv = c.cefr_level || 'A1'
      levelCount[lv] = (levelCount[lv] || 0) + 1
    })
    const typeCount = {}
    base.forEach((c) => {
      const tp = c.source_type || ''
      if (tp) typeCount[tp] = (typeCount[tp] || 0) + 1
    })

    const lv = this.data.level
    const tp = this.data.type

    const filtered = base.filter((c) => {
      if (lv && (c.cefr_level || 'A1') !== lv) return false
      if (tp && c.source_type !== tp) return false
      return true
    })

    this.setData({
      loading: false,
      list: filtered.map((c) => ({
        ...c,
        typeLabel: dict.SOURCE_TYPES_FR[c.source_type] || dict.labelOf(dict.SOURCE_TYPES, c.source_type),
        statusLabel: dict.REVIEW_STATUS_FR[c.review_status] || dict.labelOf(dict.REVIEW_STATUS, c.review_status),
        variety: dict.metaOf(dict.VARIETIES, c.language_variety),
      })),
      tabs: TABS.map((t) => ({
        ...t,
        count: t.code ? counts[t.code] || 0 : rows.length,
      })),
      total: filtered.length,
      allTotal: rows.length,
      baseTotal: base.length,
      levelCount,
      typeCount,
    })
  },

  onPickLevel(e) {
    this.setData({ level: e.currentTarget.dataset.level || '' })
    this.fetch()
  },

  onPickType(e) {
    this.setData({ type: e.currentTarget.dataset.type || '' })
    this.fetch()
  },

  onPickTab(e) {
    this.setData({ status: e.currentTarget.dataset.code })
    this.fetch()
  },

  onSearch(e) {
    this.setData({ keyword: e.detail.value })
  },

  /** 点确定（或键盘搜索）立刻回显结果，没有结果也给明确的 Aucun résultat */
  onSearchConfirm() {
    this.setData({ loading: true })
    this.fetch()
  },

  clearSearch() {
    this.setData({ keyword: '' })
    this.fetch()
  },

  /* V1.1.4：操作按钮改为常驻底部栏，不再需要点卡片展开，故移除 toggleOps。 */

  goEdit(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/admin/corpus-edit/corpus-edit?id=${id}` })
  },

  goNew() {
    wx.navigateTo({ url: '/pages/admin/corpus-edit/corpus-edit' })
  },

  async onReview(e) {
    const { id, status, title } = e.currentTarget.dataset
    const isPublished = status === 'published'

    /* V1.1.7 单层审核：管理员一人，通过即发布，不再逐层流转。
       已发布 → 撤回为草稿 / 归档；其余（草稿/待审核）→ 通过并发布 / 退回草稿 / 归档。 */
    const actions = isPublished
      ? ['撤回为草稿', '归档']
      : ['审核通过并发布', '退回草稿', '归档']

    wx.vibrateShort && wx.vibrateShort({ type: 'light' })

    wx.showActionSheet({
      itemList: actions,
      success: async (r) => {
        let decision = 'pass'
        if (isPublished) decision = r.tapIndex === 0 ? 'return' : 'reject'
        else decision = ['pass', 'return', 'reject'][r.tapIndex]

        wx.showLoading({ title: 'Traitement…', mask: true })
        const res = await api.adminAdvanceStatus(id, decision, `后台操作：${actions[r.tapIndex]}`)
        wx.hideLoading()

        if (res.code === 0) {
          wx.showToast({
            title: `已更新为「${dict.labelOf(dict.REVIEW_STATUS, res.data.review_status)}」`,
            icon: 'none',
          })
          this.fetch()
        } else {
          wx.showToast({ title: res.message || "Échec de l'opération", icon: 'none' })
        }
      },
      fail: () => { /* 用户取消，不打扰 */ },
    })
  },

  onDelete(e) {
    const { id, title } = e.currentTarget.dataset
    wx.showModal({
      title: 'Suppression définitive',
      content: `Supprimer définitivement « ${title} » ? Cette action est irréversible.`,
      confirmText: '删除',
      confirmColor: '#D8483A',
      success: async (r) => {
        if (!r.confirm) return
        wx.showLoading({ title: 'Suppression…', mask: true })
        const res = await api.adminDeleteCorpus(id)
        wx.hideLoading()
        if (res.code === 0) {
          wx.showToast({ title: 'Supprimé', icon: 'success' })
          this.fetch()
        } else {
          wx.showToast({ title: res.message || 'Échec de la suppression', icon: 'none' })
        }
      },
    })
  },
})
