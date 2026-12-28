const api = require('../../../services/api')

/**
 * 教师端 · 闪卡列表（轻量版，V1.1.2.1 新增 / V1.1.3 改筛选）
 *
 * V1.1.3 变化：筛选器从「两条横贯全屏的 tabs」改成「两个下拉弹层」，
 * 每个都能多选 —— 教师要同时看「单词 + 表达」或「A1 + A2」时，
 * 横条方案要点好几次，下拉多选一次勾完。
 *
 * 闪卡与单词、短语共用同一张表（flashcards），靠 column 字段区分。
 * 级别存在 level 字段（V1.1.3），课程变成可选。
 */

const LEVELS = ['A1', 'A2', 'B1', 'B2']

const CATS = [
  { code: 'word', label: 'Mots', zh: '单词' },
  { code: 'phrase', label: 'Expressions', zh: '表达' },
]

Page({
  data: {
    topPad: 80,
    loading: true,
    cats: CATS,
    levels: LEVELS,
    /* 多选状态：空数组 = 不限 */
    catSel: [],
    levelSel: [],
    /* 审核状态筛选：'' 全部 / 'pending' 待审 / 'approved' 已放行 */
    statusSel: '',
    /* 选中态布尔 map：WXML 不支持 indexOf()，用 map 才能涂黑 */
    catSelMap: {},
    levelSelMap: {},
    list: [],
    counts: { all: 0, word: 0, phrase: 0 },
    statusCounts: { all: 0, approved: 0, pending: 0 },
    levelCounts: {},
    openId: '',
    /* 下拉弹层 */
    openPanel: '',          // 'cat' | 'level' | ''
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
  },

  onShow() {
    this.fetch()
  },

  async fetch() {
    const res = await api.adminListCards()
    if (res.code !== 0) {
      this.setData({ loading: false })
      return
    }
    const all = res.data.list || []
    const statusCounts = res.data.statusCounts || {
      all: all.length,
      approved: all.filter((c) => c.status === 'approved').length,
      pending: all.filter((c) => c.status !== 'approved').length,
    }
    this.setData({
      loading: false,
      counts: res.data.counts || { all: all.length, word: 0, phrase: 0 },
      statusCounts,
      levelCounts: res.data.levelCounts || {},
      all,
    })
    this.applyFilter()
  },

  /* 本地筛选（多选） */
  applyFilter() {
    const all = this.data.all || []
    const catSel = this.data.catSel || []
    const levelSel = this.data.levelSel || []
    const statusSel = this.data.statusSel || ''
    const list = all.filter((c) => {
      if (catSel.length && catSel.indexOf(c.column) === -1) return false
      if (levelSel.length && levelSel.indexOf(c.level) === -1) return false
      if (statusSel && (c.status || 'pending') !== statusSel) return false
      return true
    })

    /* 生成选中态 map 供 WXML 涂黑 */
    const catSelMap = {}
    const levelSelMap = {}
    catSel.forEach((x) => { catSelMap[x] = true })
    levelSel.forEach((x) => { levelSelMap[x] = true })

    this.setData({ list, openId: '', catSelMap, levelSelMap })
  },

  /* ---------- 下拉弹层开关 ---------- */
  togglePanel(e) {
    const p = e.currentTarget.dataset.panel
    this.setData({ openPanel: this.data.openPanel === p ? '' : p })
  },

  closePanel() {
    if (this.data.openPanel) this.setData({ openPanel: '' })
  },

  /* ---------- 多选切换 ---------- */
  toggleCat(e) {
    const code = e.currentTarget.dataset.code
    const sel = (this.data.catSel || []).slice()
    const i = sel.indexOf(code)
    if (i > -1) sel.splice(i, 1)
    else sel.push(code)
    this.setData({ catSel: sel })
    this.applyFilter()
  },

  toggleLevel(e) {
    const code = e.currentTarget.dataset.code
    const sel = (this.data.levelSel || []).slice()
    const i = sel.indexOf(code)
    if (i > -1) sel.splice(i, 1)
    else sel.push(code)
    this.setData({ levelSel: sel })
    this.applyFilter()
  },

  /* ---------- 清空 / 全选 ---------- */
  clearCat() {
    this.setData({ catSel: [] })
    this.applyFilter()
  },

  clearLevel() {
    this.setData({ levelSel: [] })
    this.applyFilter()
  },

  selectAllLevels() {
    this.setData({ levelSel: LEVELS.slice() })
    this.applyFilter()
  },

  onPickStatus(e) {
    this.setData({ statusSel: e.currentTarget.dataset.status || '' })
    this.applyFilter()
  },

  /* 一键放行全部待审闪卡（与语料、语法点审核口径一致） */
  onApproveAll() {
    const n = (this.data.statusCounts && this.data.statusCounts.pending) || 0
    if (!n) return
    wx.showModal({
      title: 'Approuver tout',
      content: `将放行全部 ${n} 条待审闪卡，学员端立即可见。确认继续？`,
      confirmText: '全部放行',
      confirmColor: '#17396B',
      success: async (r) => {
        if (!r.confirm) return
        wx.showLoading({ title: 'Traitement…', mask: true })
        const res = await api.adminApproveAll('card')
        wx.hideLoading()
        if (res.code === 0) {
          wx.showToast({ title: `已放行 ${res.data.updated} 条`, icon: 'none' })
          this.fetch()
        } else {
          wx.showToast({ title: res.message || '操作失败', icon: 'none' })
        }
      },
    })
  },

  /* ---------- 列表操作 ---------- */
  toggleOps(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    this.setData({ openId: this.data.openId === id ? '' : id })
  },

  goEdit(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({ url: `/pages/admin/flashcard-edit/flashcard-edit?id=${id}` })
  },

  goNew() {
    wx.navigateTo({ url: '/pages/admin/flashcard-edit/flashcard-edit' })
  },

  /* 闪卡审核放行：approved ⇄ pending，学员端只显示 approved */
  onReview(e) {
    const { id, lemma, status } = e.currentTarget.dataset
    const approved = status === 'approved'
    wx.showActionSheet({
      itemList: approved ? ['撤回为待审核'] : ['审核通过并放行学员端'],
      success: async (r) => {
        const decision = approved ? 'return' : 'pass'
        wx.showLoading({ title: 'Traitement…', mask: true })
        const res = await api.adminReviewCard(id, decision)
        wx.hideLoading()
        if (res.code === 0) {
          wx.showToast({
            title: decision === 'pass' ? '已放行' : '已撤回待审',
            icon: 'none',
          })
          this.fetch()
        } else {
          wx.showToast({ title: res.message || '操作失败', icon: 'none' })
        }
      },
      fail: () => { /* 取消 */ },
    })
  },

  onDelete(e) {
    const { id, lemma } = e.currentTarget.dataset
    wx.showModal({
      title: 'Supprimer',
      content: `确认删除「${lemma}」？此操作不可撤销。`,
      confirmText: '删除',
      confirmColor: '#D8483A',
      success: async (r) => {
        if (!r.confirm) return
        wx.showLoading({ title: 'Suppression…', mask: true })
        const res = await api.adminDeleteCard(id)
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
