const { monthGrid, beijingDate } = require('../../utils/date')

Page({
  data: {
    topPad: 80,
    year: 0,
    month: 0,
    calendarTitle: '',
    cells: [],
    weekLabels: ['一', '二', '三', '四', '五', '六', '日'],
    monthCount: 0,
    totalCount: 0,
  },

  onLoad(options) {
    const g = getApp().globalData
    const now = new Date()
    this.allDates = []
    /* 支持从首页带 ?y=&m= 进来；参数缺失或非法时一律回到本月，
       避免出现「月份是 undefined 只有一行格子」的情况。 */
    let year = now.getFullYear()
    let month = now.getMonth() + 1
    const y = parseInt(options && options.y, 10)
    const m = parseInt(options && options.m, 10)
    if (y >= 2000 && y <= 2100) year = y
    if (m >= 1 && m <= 12) month = m
    this.setData({
      topPad: g.statusBarHeight + g.navBarHeight,
      year,
      month,
    })
  },

  onShow() {
    this.fetch()
  },

  async fetch() {
    const api = require('../../services/api')
    const res = await api.getCheckins()
    /* 后端 study 云函数的 summary / checkins 返回的是对象 { checkinDates: [...] }，
       早期这里直接把它当数组用，导致日历永远拿不到打卡日期（整月空白）。
       这里同时兼容「数组」和「对象带 checkinDates」两种结构。 */
    let dates = []
    if (res.code === 0 && res.data) {
      if (Array.isArray(res.data)) {
        dates = res.data
      } else if (Array.isArray(res.data.checkinDates)) {
        dates = res.data.checkinDates
      }
    }
    this.allDates = dates
    this.render()
  },

  render() {
    const { year, month } = this.data
    const cells = monthGrid(year, month, this.allDates)
    const monthCount = cells.filter((c) => c.marked).length
    this.setData({
      cells,
      monthCount,
      totalCount: this.allDates.length,
      calendarTitle: `${year} 年 ${month} 月`,
    })
  },

  prevMonth() {
    let { year, month } = this.data
    month -= 1
    if (month < 1) { month = 12; year -= 1 }
    this.setData({ year, month }, () => this.render())
  },

  nextMonth() {
    let { year, month } = this.data
    month += 1
    if (month > 12) { month = 1; year += 1 }
    this.setData({ year, month }, () => this.render())
  },

  backThisMonth() {
    const now = new Date()
    this.setData({ year: now.getFullYear(), month: now.getMonth() + 1 }, () => this.render())
  },

  goBack() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/profile/profile' })
    }
  },
})
