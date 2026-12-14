const api = require('../../services/api')
const dict = require('../../utils/dict')
const { humanDate } = require('../../utils/date')
const audioPlayer = require('../../utils/audio')

Page({
  data: {
    topPad: 80,
    loading: true,
    corpus: null,
    isHard: false,       // 内容超出当前水平（只提示，不拦截）
    hardLevel: '',
    related: [],
    meta: {},
    showTranslation: true,
    playing: false,
    audioUrl: '',
    hasAudio: false,
    imageUrls: [],
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    this.id = options.id
    this.fetch()
  },

  onUnload() {
    audioPlayer.stop()
  },

  async fetch() {
    const res = await api.getCorpusDetail(this.id)
    if (res.code !== 0) {
      this.setData({ loading: false })
      return
    }
    const { corpus, related } = res.data

    /* 等级门槛已取消（V1.1.2.1）：
       语料是「真实语言样本」，A1 学生也应该能读 B2 原句 —— 只有学习页的资料才按等级控制。
       这里只算一个「偏难」提示，详情照常展示。 */
    const ORDER = ['A1', 'A2', 'B1', 'B2']
    const g = getApp().globalData
    const claim = (g.user && g.user.level) || 'A1'
    const claimIdx = Math.max(0, ORDER.indexOf(claim))
    const lvIdx = ORDER.indexOf(corpus.cefr_level)
    const isHard = lvIdx > claimIdx

    const media = corpus.media_urls || []
    const audioUrl = media.find((u) => /\.(mp3|m4a|wav|aac)$/i.test(u) || u.indexOf('audio') > -1) || ''
    const imageUrls = media.filter((u) => /\.(jpg|jpeg|png|webp)$/i.test(u) || u.indexOf('image') > -1)

    this.setData({
      loading: false,
      corpus,
      related: related.map((r) => ({
        ...r,
        typeLabel: dict.labelOf(dict.SOURCE_TYPES, r.source_type),
      })),
      meta: {
        typeLabel: dict.labelOf(dict.SOURCE_TYPES, corpus.source_type),
        variety: dict.metaOf(dict.VARIETIES, corpus.language_variety),
        copyright: dict.labelOf(dict.COPYRIGHT, corpus.copyright_status),
        publishLabel: humanDate(corpus.publish_date),
      },
      audioUrl,
      hasAudio: !!audioUrl,
      imageUrls,
      isHard,
      hardLevel: corpus.cefr_level || '',
    })

    if (audioUrl) {
      // 云存储 fileID 先换临时链接再播放，否则 InnerAudioContext 会报「音频加载失败」
      audioPlayer.resolveUrl(audioUrl)
        .then((url) => { this._audioUrl = url })
        .catch(() => { this._audioUrl = '' })
    }
  },

  toggleAudio() {
    if (!this.data.audioUrl) {
      wx.showToast({ title: '这条语料还没有录音', icon: 'none' })
      return
    }
    if (this.data.playing) {
      audioPlayer.pause()
      this.setData({ playing: false })
    } else {
      audioPlayer.play(this.data.audioUrl, {
        onStart: () => this.setData({ playing: true }),
        onEnd: () => this.setData({ playing: false }),
        onError: (msg) => {
          this.setData({ playing: false })
          wx.showToast({ title: msg || '音频加载失败', icon: 'none' })
        },
      })
      this.setData({ playing: true })
    }
  },

  toggleTranslation() {
    this.setData({ showTranslation: !this.data.showTranslation })
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url
    wx.previewImage({ current, urls: this.data.imageUrls })
  },

  copyText() {
    wx.setClipboardData({
      data: this.data.corpus.original_text,
      success: () => wx.showToast({ title: '已复制原文', icon: 'none' }),
    })
  },

  goRelated(e) {
    const id = e.currentTarget.dataset.id
    wx.redirectTo({ url: `/pages/corpus-detail/corpus-detail?id=${id}` })
  },

  onShareAppMessage() {
    const c = this.data.corpus
    return {
      title: c ? `${c.original_text} — 每日地道法语` : '每日地道法语',
      path: `/pages/corpus-detail/corpus-detail?id=${this.id}`,
    }
  },
})
