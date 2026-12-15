Page({
  data: {
    topPad: 80,
  },
  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
  },
})
