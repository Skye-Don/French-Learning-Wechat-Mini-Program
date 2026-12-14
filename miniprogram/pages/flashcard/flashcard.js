const api = require('../../services/api')
const audioPlayer = require('../../utils/audio')

Page({
  data: {
    topPad: 80,
    title: '闪卡',
    loading: true,
    cards: [],
    index: 0,
    flipped: false,
    card: null,
    knownCount: 0,
    unknownCount: 0,
    finished: false,
    checkedIn: false,
    streak: 0,
    unknownIds: [],
    isPhrase: false,
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({
      topPad: g.statusBarHeight + g.navBarHeight,
      title: options.title ? decodeURIComponent(options.title) : '闪卡',
      /* 单词 / 短语：短语卡的正面不显示词性，改显示「Phrase」徽标 */
      isPhrase: options.column === 'phrase',
    })
    this.lessonId = options.lessonId
    this.fetch()
  },

  async fetch() {
    if (!this.lessonId) {
      this.setData({ loading: false })
      return
    }
    const res = await api.getFlashcards(this.lessonId)
    const cards = (res.code === 0 ? res.data : []).map((c) => ({
      ...c,
      column: c.column || (c.pos === 'phrase' ? 'phrase' : 'word'),
    }))
    this.setData({
      loading: false,
      cards,
      card: cards[0] || null,
      finished: cards.length === 0,
      index: 0,
      knownCount: 0,
      unknownCount: 0,
      unknownIds: [],
    })
  },

  flip() {
    this.setData({ flipped: !this.data.flipped })
  },

  /* 音频按钮（catchtap 阻止冒泡，不会触发上面的 flip）
     播放该卡片的法语读音；音频云存储 fileID 由后台生成或教师录制。 */
  audioStub() {
    const card = this.data.card
    if (!card || !card.audio) {
      wx.showToast({ title: '这条还没有录音', icon: 'none' })
      return
    }
    audioPlayer.play(card.audio, {
      onError: (msg) => wx.showToast({ title: msg || '音频加载失败', icon: 'none' }),
    })
  },

  onUnload() {
    audioPlayer.stop()
  },

  /* 学完 → 配套练习（5 题） */
  goExercise() {
    wx.navigateTo({ url: '/pages/v1/v1?view=exercise' })
  },

  async mark(e) {
    const known = e.currentTarget.dataset.known === true || e.currentTarget.dataset.known === 'true'
    const { card } = this.data
    if (!card) return

    api.submitReview(card._id, known)

    // PRD 9.6：首次学习自动打卡（服务端时间为准，Mock 用北京时间）
    if (!this.data.checkedIn) {
      const ck = await api.checkin()
      if (ck.code === 0) {
        this.setData({ checkedIn: true, streak: ck.data.streak })
      }
    }

    const next = this.data.index + 1
    if (next >= this.data.cards.length) {
      this.setData({
        finished: true,
        knownCount: this.data.knownCount + (known ? 1 : 0),
        unknownCount: this.data.unknownCount + (known ? 0 : 1),
        unknownIds: known ? this.data.unknownIds : this.data.unknownIds.concat(card._id),
      })
      return
    }
    const unknownIds = known
      ? this.data.unknownIds
      : this.data.unknownIds.concat(card._id)
    this.setData({
      index: next,
      card: this.data.cards[next],
      flipped: false,
      knownCount: this.data.knownCount + (known ? 1 : 0),
      unknownCount: this.data.unknownCount + (known ? 0 : 1),
      unknownIds,
    })
  },

  restart() {
    /* 「再过一遍不熟的」：先取出本轮标为不认识的卡，只重刷这些。
       如果本轮全认识，就整课重来。 */
    const only = this.data.unknownIds && this.data.unknownIds.length
      ? this.data.cards.filter((c) => this.data.unknownIds.indexOf(c._id) > -1)
      : this.data.cards
    this.setData({
      cards: only,
      unknownIds: [],
      index: 0,
      card: only[0] || null,
      flipped: false,
      knownCount: 0,
      unknownCount: 0,
      finished: false,
    })
  },

  /* 中途退出：有进度时二次确认，避免误触丢掉本轮 */
  confirmQuit() {
    if (this.data.index === 0 && this.data.knownCount === 0 && this.data.unknownCount === 0) {
      this.goBack()
      return
    }
    wx.showModal({
      title: '要退出本课吗？',
      content: `已经过了 ${this.data.index} / ${this.data.cards.length} 张，本轮的记录会保留。`,
      confirmText: '退出',
      cancelText: '继续学',
      confirmColor: '#A9625A',
      success: (res) => {
        if (res.confirm) this.goBack()
      },
    })
  },

  goBack() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/study/study' })
    }
  },

  goCorpus() {
    wx.switchTab({ url: '/pages/corpus/corpus' })
  },
})
