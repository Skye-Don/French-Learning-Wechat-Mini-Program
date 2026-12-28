const api = require('../../../services/api')

/* 等级筛选：语法点按 CEFR 分级，和学员端等级色阶一致 */
const LEVELS = ['A1', 'A2', 'B1', 'B2']

Page({
  data: {
    topPad: 80,
    loading: true,
    saving: false,
    lv: '',
    list: [],
    levels: LEVELS,
    total: 0,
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
    const rows = (res.data || []).map((g, i) => ({
      ...g,
      order: g.order == null ? i + 1 : g.order,
      exCount: (g.ex || []).length,
      pCount: (g.p || []).length,
    }))
    this.setData({ loading: false, list: rows, total: rows.length })
  },

  onPickLv(e) {
    this.setData({ lv: e.currentTarget.dataset.lv || '' })
    this.fetch()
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
