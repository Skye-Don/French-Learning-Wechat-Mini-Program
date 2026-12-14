const api = require('../../services/api')

Page({
  data: {
    choice: null,
    submitting: false,
  },

  onPick(e) {
    this.setData({ choice: e.currentTarget.dataset.value === 'yes' })
  },

  async confirm() {
    if (this.data.choice === null) {
      wx.showToast({ title: '先选一个吧', icon: 'none' })
      return
    }
    if (this.data.submitting) return
    this.setData({ submitting: true })

    const res = await api.optInSensitive(this.data.choice)
    if (res.code === 0) {
      wx.showToast({ title: '设置好了', icon: 'success' })
      setTimeout(() => {
        const pages = getCurrentPages()
        if (pages.length > 1) wx.navigateBack()
        else wx.switchTab({ url: '/pages/index/index' })
      }, 500)
    } else {
      this.setData({ submitting: false })
    }
  },
})
