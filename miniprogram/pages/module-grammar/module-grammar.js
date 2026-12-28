const api = require('../../services/api')
const audioPlayer = require('../../utils/audio')

/**
 * 学语法模块
 *
 * V1.1.3：等级已由上游（内容选择页）固定，本页无等级筛选器 ——
 * 语法每个等级都有 5 个语法点（A1/A2/B1/B2 共 20 个）。
 * 结构：语法点列表 → 语法点详情（讲解 + 公式 + 例句）→ 配套练习。
 *
 * 语法不设录音（V1.1.2 起已全链路移除）。
 */

Page({
  data: {
    topPad: 80,
    loading: true,
    level: 'A1',
    grammarList: [],
    grammarItem: null,     // 非空 = 详情态
    fromCloud: false,
    playingEx: -1,         // V1.1.4 当前播放的例句序号
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({
      topPad: g.statusBarHeight + g.navBarHeight,
      level: options.lv || 'A1',
    })
  },

  onShow() {
    if (!this.data.grammarItem) this.loadGrammar()
  },

  async loadGrammar() {
    this.setData({ loading: true })
    try {
      const res = await api.getGrammarPoints(this.data.level)
      /* 云端调用成功即信任云端结果：返回空数组代表「没有已审核放行的语法点」，
         此时绝不能回落本地全量语法点，否则教师端撤回/待审审核会失效。 */
      if (res.code === 0 && Array.isArray(res.data)) {
        const list = res.data.map((g, i) => ({ ...this.normalize(g), i }))
        this.setData({ grammarList: list, fromCloud: true, loading: false })
        return
      }
      throw new Error(res.message || '云端语法点读取失败')
    } catch (e) {
      /* 仅网络异常 / 云函数不可用时使用本地兜底，保证弱网下页面可用 */
      const local = this.grammarOf(this.data.level)
      this.setData({ grammarList: local, fromCloud: false, loading: false })
    }
  },

  /* 归一化：确保每条语法点的 exAudio 与 ex 等长（云端老数据可能没有该字段） */
  normalize(g) {
    const ex = Array.isArray(g.ex) ? g.ex : []
    const exAudio = Array.isArray(g.exAudio) ? g.exAudio.slice() : []
    while (exAudio.length < ex.length) exAudio.push('')
    return { ...g, ex, exAudio }
  },

  /* 本地兜底：从 grammar-data 里按等级筛语法点 */
  grammarOf(lv) {
    const D = require('../../services/grammar-data')
    const all = D.GRAMMAR_DEMO || []
    const list = lv ? all.filter((g) => g.lv === lv) : all
    return list.map((g, i) => ({ ...this.normalize(g), i }))
  },

  openGrammar(e) {
    const i = Number(e.currentTarget.dataset.i)
    const raw = this.data.grammarList[i]
    this.setData({ grammarItem: raw ? this.normalize(raw) : null, playingEx: -1 })
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },

  backToList() {
    audioPlayer.stop()
    this.setData({ grammarItem: null, playingEx: -1 })
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },

  /* V1.1.4：点击例句喇叭播放对应音频（TTS 填充，教师可逐句重录覆盖） */
  playExample(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    const item = this.data.grammarItem
    if (!item) return
    const src = (item.exAudio || [])[idx]
    if (!src) {
      wx.showToast({ title: '这一句还没有录音', icon: 'none' })
      return
    }
    // 再次点同一句则停止
    if (this.data.playingEx === idx) {
      audioPlayer.stop()
      this.setData({ playingEx: -1 })
      return
    }
    this.setData({ playingEx: idx })
    audioPlayer.play(src, {
      onError: (msg) => {
        this.setData({ playingEx: -1 })
        wx.showToast({ title: msg || '音频加载失败', icon: 'none' })
      },
      onEnd: () => this.setData({ playingEx: -1 }),
    })
  },

  onUnload() {
    audioPlayer.stop()
  },

  /* 导航栏返回：详情态先退回列表，列表态才真正离页 */
  onNavBack() {
    if (this.data.grammarItem) {
      this.backToList()
      return
    }
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/study/study' })
    }
  },

  /* 配套练习仍走 v1 页的练习视图（复用现成的出题逻辑） */
  goExercise() {
    wx.navigateTo({ url: '/pages/v1/v1?view=exercise' })
  },
})
