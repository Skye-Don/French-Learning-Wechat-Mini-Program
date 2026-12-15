Component({
  options: { multipleSlots: true, addGlobalClass: true },
  properties: {
    title: { type: String, value: '' },
    back: { type: Boolean, value: false },
    customBack: { type: Boolean, value: false },
    transparent: { type: Boolean, value: false },
    light: { type: Boolean, value: false },
  },
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
  },
  lifetimes: {
    attached() {
      const app = getApp()
      this.setData({
        statusBarHeight: app.globalData.statusBarHeight,
        navBarHeight: app.globalData.navBarHeight,
      })
    },
  },
  methods: {
    onBack() {
      // customBack=true 时不自动返回，交给页面 bind:back 自定义（如采编页回教师端首页）
      if (this.properties.customBack) {
        this.triggerEvent('back')
        return
      }
      const pages = getCurrentPages()
      if (pages.length > 1) {
        wx.navigateBack()
      } else {
        wx.switchTab({ url: '/pages/index/index' })
      }
    },
  },
})
