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
        // 新用户完成偏好设置后直达等级选择页（A1 可进，其余测试解锁）
        wx.switchTab({ url: '/pages/study/study' })
      }, 500)
    } else {
      this.setData({ submitting: false })
    }
  },
})
