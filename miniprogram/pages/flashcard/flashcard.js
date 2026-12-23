const api = require('../../services/api')
const audioPlayer = require('../../utils/audio')
const { buildOptions } = require('../../utils/quiz')

Page({
  data: {
    topPad: 80,
    title: '闪卡',
    loading: true,
    cards: [],
    index: 0,
    card: null,
    isPhrase: false,

    /* 四选一 */
    options: [],          // [{ key, text, correct }]
    picked: -1,           // 选中的下标，-1 = 未选
    answered: false,      // 是否已作答
    isRight: false,       // 本题是否答对
    flipped: false,       // 答完后可翻面看详解
    scored: false,        // 本题是否已计入统计

    knownCount: 0,
    unknownCount: 0,
    finished: false,
    checkedIn: false,
    streak: 0,
    unknownIds: [],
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
      finished: cards.length === 0,
      index: 0,
      knownCount: 0,
      unknownCount: 0,
      unknownIds: [],
    })
    this.loadCard(0)
  },

  /** 载入第 i 张卡并生成四选一 */
  loadCard(i) {
    const card = this.data.cards[i]
    if (!card) return
    this.setData({
      index: i,
      card,
      options: buildOptions(card, this.data.cards),
      picked: -1,
      answered: false,
      isRight: false,
      flipped: false,
      scored: false,
    })
  },

  /** 选一个选项：答对标绿；答错选中项标红 + 正确项标绿 */
  pick(e) {
    if (this.data.answered) return
    const idx = Number(e.currentTarget.dataset.idx)
    const opt = this.data.options[idx]
    if (!opt) return
    this.setData({
      picked: idx,
      answered: true,
      isRight: opt.correct,
    })
  },

  /** 轻触卡片翻面看详解（作答后才允许） */
  flip() {
    if (!this.data.answered) return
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

  /** Prochain · 下一条 */
  async next() {
    if (!this.data.answered) {
      wx.showToast({ title: 'Choisissez une réponse · 请先作答', icon: 'none' })
      return
    }
    await this.submit(this.data.isRight)
    const nxt = this.data.index + 1
    if (nxt >= this.data.cards.length) {
      this.setData({ finished: true })
      return
    }
    this.loadCard(nxt)
  },

  /** Dernier · 上一条（只回看，不重复计分） */
  prev() {
    if (this.data.index <= 0) return
    this.loadCard(this.data.index - 1)
  },

  /** 记录本题结果（同一张卡只计一次） */
  async submit(known) {
    const { card, scored } = this.data
    if (!card || scored) return
    this.setData({ scored: true })

    api.submitReview(card._id, known)

    // PRD 9.6：首次学习自动打卡（服务端时间为准，Mock 用北京时间）
    if (!this.data.checkedIn) {
      const ck = await api.checkin()
      if (ck.code === 0) {
        this.setData({ checkedIn: true, streak: ck.data.streak })
      }
    }

    this.setData({
      knownCount: this.data.knownCount + (known ? 1 : 0),
      unknownCount: this.data.unknownCount + (known ? 0 : 1),
      unknownIds: known ? this.data.unknownIds : this.data.unknownIds.concat(card._id),
    })
  },

  /* 学完 → 配套练习（5 题） */
  goExercise() {
    wx.navigateTo({ url: '/pages/v1/v1?view=exercise' })
  },

  restart() {
    /* 「再过一遍不熟的」：只重刷本轮答错的卡；全对就整课重来。 */
    const only = this.data.unknownIds && this.data.unknownIds.length
      ? this.data.cards.filter((c) => this.data.unknownIds.indexOf(c._id) > -1)
      : this.data.cards
    this.setData({
      cards: only,
      unknownIds: [],
      knownCount: 0,
      unknownCount: 0,
      finished: false,
    })
    this.loadCard(0)
  },

  /* 中途退出：有进度时二次确认，避免误触丢掉本轮 */
  confirmQuit() {
    const done = this.data.knownCount + this.data.unknownCount
    if (done === 0) {
      this.goBack()
      return
    }
    wx.showModal({
      title: '要退出本课吗？',
      content: `已经过了 ${done} / ${this.data.cards.length} 张，本轮的记录会保留。`,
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
