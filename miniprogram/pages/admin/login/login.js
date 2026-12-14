const api = require('../../../services/api')

Page({
  data: {
    topPad: 80,
    password: '',
    loading: false,
    isMock: true,
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight, isMock: api.__isMock })
  },

  onInput(e) {
    this.setData({ password: e.detail.value })
  },

  async onLogin() {
    if (!this.data.password.trim()) {
      wx.showToast({ title: 'Saisissez le mot de passe', icon: 'none' })
      return
    }
    if (this.data.loading) return
    this.setData({ loading: true })

    const res = await api.adminLogin(this.data.password.trim())
    this.setData({ loading: false })

    if (res.code === 0) {
      wx.redirectTo({ url: '/pages/admin/dashboard/dashboard' })
    } else {
      wx.showToast({ title: res.message || 'Mot de passe incorrect', icon: 'none' })
    }
  },

  goBack() {
    wx.navigateBack()
  },
})
