const api = require('../../../services/api')

/* 等级筛选：语法点按 CEFR 分级，和学员端等级色阶一致 */
const LEVELS = ['A1', 'A2', 'B1', 'B2']

Page({
  data: {
    topPad: 80,
    loading: true,
    saving: false,
    lv: '',
    /* 审核状态筛选：'' 全部 / 'pending' 待审 / 'approved' 已放行 */
    statusSel: '',
    list: [],
    levels: LEVELS,
    total: 0,
    statusCounts: { all: 0, approved: 0, pending: 0 },
    role: 'admin',
    canEdit: true,
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
  },

  onShow() {
    this.fetch()
  },

  async fetch() {
    const res = await api.adminListGrammar(this.data.lv)
    if (res.code !== 0) {
      this.setData({ loading: false })
      wx.showToast({ title: res.message || 'Échec du chargement', icon: 'none' })
      return
    }
    const all = res.data || []
    const statusCounts = {
      all: all.length,
      approved: all.filter((g) => (g.status || 'pending') === 'approved').length,
      pending: all.filter((g) => (g.status || 'pending') !== 'approved').length,
    }
    const statusSel = this.data.statusSel || ''
    const rows = all
      .filter((g) => !statusSel || (g.status || 'pending') === statusSel)
      .map((g, i) => ({
        ...g,
        order: g.order == null ? i + 1 : g.order,
        exCount: (g.ex || []).length,
        pCount: (g.p || []).length,
        status: g.status || 'pending',
        statusLabel: (g.status || 'pending') === 'approved' ? '✓ Publié' : '◌ En attente',
      }))
    this.setData({ loading: false, list: rows, total: rows.length, statusCounts })
  },

  onPickLv(e) {
    this.setData({ lv: e.currentTarget.dataset.lv || '' })
    this.fetch()
  },

  onPickStatus(e) {
    this.setData({ statusSel: e.currentTarget.dataset.status || '' })
    this.fetch()
  },

  /* 语法点审核放行：approved ⇄ pending，学员端只读 approved */
  onReview(e) {
    const { id, t, status } = e.currentTarget.dataset
    const approved = status === 'approved'
    wx.showActionSheet({
      itemList: approved ? ['撤回为待审核'] : ['审核通过并放行学员端'],
      success: async (r) => {
        const decision = approved ? 'return' : 'pass'
        wx.showLoading({ title: 'Traitement…', mask: true })
        const res = await api.adminReviewGrammar(id, decision)
        wx.hideLoading()
        if (res.code === 0) {
          wx.showToast({ title: decision === 'pass' ? '已放行' : '已撤回待审', icon: 'none' })
          this.fetch()
        } else {
          wx.showToast({ title: res.message || '操作失败', icon: 'none' })
        }
      },
      fail: () => { /* 取消 */ },
    })
  },

  /* 一键放行全部待审语法点 */
  onApproveAll() {
    const n = (this.data.statusCounts && this.data.statusCounts.pending) || 0
    if (!n) return
    wx.showModal({
      title: 'Approuver tout',
      content: `将放行全部 ${n} 条待审语法点，学员端立即可见。确认继续？`,
      confirmText: '全部放行',
      confirmColor: '#17396B',
      success: async (r) => {
        if (!r.confirm) return
        wx.showLoading({ title: 'Traitement…', mask: true })
        const res = await api.adminApproveAll('grammar')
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

  goEdit(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/admin/grammar-edit/grammar-edit${id ? `?id=${id}` : ''}` })
  },

  goNew() {
    wx.navigateTo({ url: '/pages/admin/grammar-edit/grammar-edit' })
  },

  onDelete(e) {
    const { id, t } = e.currentTarget.dataset
    wx.showModal({
      title: 'Supprimer',
      content: `Supprimer le point de grammaire « ${t} » ? Il disparaîtra immédiatement pour les élèves.`,
      confirmText: '删除',
      confirmColor: '#D8483A',
      success: async (r) => {
        if (!r.confirm) return
        wx.showLoading({ title: 'Suppression…', mask: true })
        const res = await api.adminDeleteGrammar(id)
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

  goBack() {
    wx.navigateBack()
  },
})
