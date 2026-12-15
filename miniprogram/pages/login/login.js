const api = require('../../services/api')
const { uploadAvatar } = require('../../utils/avatar')

const TAB_PAGES = ['/pages/index/index', '/pages/study/study', '/pages/corpus/corpus', '/pages/profile/profile']

Page({
  data: {
    topPad: 80,
    loading: false,
    nickName: '',
    avatarUrl: '',
    avatarFileId: '',
    uploadingAvatar: false,
    hasProfile: false,
    mock: true,
    agree: true,
    errMsg: '',
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({
      topPad: g.statusBarHeight + g.navBarHeight,
      mock: api.__isMock,
    })
    // 如果是从其他页跳回来（需要登录才能进），登录后原路返回
    this.redirect = options.redirect ? decodeURIComponent(options.redirect) : ''
  },

  /* 微信头像昵称填写能力（基础库 2.21.2+，替代已回收的 getUserProfile）
     回调给的是本地临时路径，重启即失效 —— 立刻上传到云存储换成永久 fileID。 */
  async onChooseAvatar(e) {
    const tempPath = e.detail.avatarUrl
    if (!tempPath) return
    this.setData({ avatarUrl: tempPath, hasProfile: true, uploadingAvatar: true })
    try {
      const fileId = await uploadAvatar(tempPath)
      this.setData({
        avatarFileId: fileId,
        uploadingAvatar: false,
      })
    } catch (e) {
      this.setData({ uploadingAvatar: false })
    }
  },

  onNickInput(e) {
    this.setData({ nickName: e.detail.value, hasProfile: true })
  },

  toggleAgree() {
    this.setData({ agree: !this.data.agree })
  },

  /* 跳转到用户协议 / 隐私政策手册页 */
  goDoc(e) {
    const doc = e.currentTarget.dataset.doc
    if (doc === 'agreement') {
      wx.navigateTo({ url: '/pages/agreement/agreement' })
    } else if (doc === 'privacy') {
      wx.navigateTo({ url: '/pages/privacy/privacy' })
    }
  },

  async onLogin() {
    if (this.data.loading) return
    if (!this.data.agree) {
      this.setData({ errMsg: '需要同意用户协议与隐私政策才能登录' })
      return
    }
    this.setData({ loading: true, errMsg: '' })

    const payload = {}
    if (this.data.nickName) payload.nickName = this.data.nickName.trim()
    /* 存云存储 fileID（永久有效），不存微信临时路径（重启即失效） */
    if (this.data.avatarFileId) payload.avatarUrl = this.data.avatarFileId
    else if (this.data.avatarUrl) payload.avatarUrl = this.data.avatarUrl

    const res = await api.login(payload)
    if (res.code !== 0) {
      this.setData({ loading: false, errMsg: res.message || '登录失败，请重试' })
      return
    }

    const app = getApp()
    const { user, prefs } = res.data
    app.globalData.loggedIn = true
    app.globalData.user = user

    wx.showToast({ title: '登录成功', icon: 'success', duration: 900 })

    setTimeout(() => {
      /* 跳转优先级：
         1. 有指定回跳页 → 回原页（非 tab）
         2. 没做过敏感词引导 → 引导页
         3. 否则进首页（tab 页必须用 switchTab） */
      if (this.redirect && !TAB_PAGES.includes(this.redirect)) {
        wx.redirectTo({ url: this.redirect })
        return
      }
      if (!prefs || !prefs.onboarded) {
        wx.redirectTo({ url: '/pages/onboarding/onboarding' })
        return
      }
      wx.switchTab({ url: '/pages/index/index' })
    }, 500)
  },

  /* 先不登录学习一下：不登录也能学，学习记录本机暂存、不跨设备同步 */
  skip() {
    getApp().globalData.skippedLogin = true
    wx.switchTab({ url: '/pages/study/study' })
  },
})
