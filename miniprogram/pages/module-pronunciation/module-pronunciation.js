const api = require('../../services/api')
const audioPlayer = require('../../utils/audio')
const D = require('../../services/v1-data')
const P = require('../../services/pronunciation-data')

/**
 * 发音模块（A1 特殊）
 *
 * V1.1.3 变化：
 *   ① 字母不再做「已学会」标记 —— 点了就发音，标记没有意义。
 *   ② 字母音频来自云端 alphabet_letters 集合（TTS 生成，教师可覆盖）。
 *   ③ 组合音条目去掉「已录」角标 —— 学生端不暴露教师端的工作状态。
 */

Page({
  data: {
    topPad: 80,
    alpha: [],
    pronGroups: [],
    playingLetter: '',
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    this.loadAlpha()
    this.loadPronGroups()
  },

  onUnload() {
    audioPlayer.stop()
  },

  /* ---------- 字母：点一下就发音 ---------- */
  async loadAlpha() {
    const local = (D.ALPHA_DEMO || []).map(([a, ipa]) => ({ letter: a, ipa, audio: '' }))
    this.setData({ alpha: local })

    try {
      const res = await api.getAlphaLetters()
      if (res.code === 0 && Array.isArray(res.data) && res.data.length) {
        const cloud = {}
        res.data.forEach((r) => { cloud[r.letter] = r })
        this.setData({
          alpha: local.map((x) => ({
            ...x,
            audio: (cloud[x.letter] && cloud[x.letter].audio) || '',
          })),
        })
      }
    } catch (e) {
      /* 离线：字母仍可点，只是没有声音 */
    }
  },

  playLetter(e) {
    const letter = e.currentTarget.dataset.letter
    if (!letter) return
    const item = (this.data.alpha || []).filter((x) => x.letter === letter)[0]
    if (!item) return

    if (!item.audio) {
      wx.showToast({ title: '这个字母还没有录音', icon: 'none' })
      return
    }

    /* 高亮当前正在发音的字母 */
    this.setData({ playingLetter: letter })
    audioPlayer.play(item.audio, {
      onEnd: () => this.setData({ playingLetter: '' }),
      onError: (msg) => {
        this.setData({ playingLetter: '' })
        wx.showToast({ title: msg || '播放失败', icon: 'none' })
      },
    })
  },

  /* ---------- 组合音规则 ---------- */
  async loadPronGroups() {
    const local = (P.PRON_GROUPS || []).map((g) => ({
      ...g,
      items: g.items.map((it) => ({ ...it, audio: '' })),
    }))
    this.setData({ pronGroups: local })

    try {
      const res = await api.getPronRules()
      if (res.code === 0 && Array.isArray(res.data) && res.data.length) {
        /* 按 key 合并：云端有音频的覆盖本地，没有音频的保留本地条目 */
        const cloud = {}
        res.data.forEach((r) => { cloud[r.key] = r })
        const merged = local.map((g) => ({
          ...g,
          items: g.items.map((it) => {
            const c = cloud[it.key]
            return c && c.audio ? { ...it, audio: c.audio } : it
          }),
        }))
        this.setData({ pronGroups: merged })
      }
    } catch (e) {
      /* 离线：显示无音频状态 */
    }
  },

  playPron(e) {
    const key = e.currentTarget.dataset.key
    const group = e.currentTarget.dataset.group
    let item = null
    ;(this.data.pronGroups || []).forEach((g) => {
      if (g.key !== group) return
      g.items.forEach((it) => { if (it.key === key) item = it })
    })
    if (!item) return

    if (!item.audio) {
      wx.showToast({ title: '这条规则还没录音', icon: 'none' })
      return
    }

    audioPlayer.play(item.audio, {
      onError: (msg) => wx.showToast({ title: msg || '音频加载失败', icon: 'none' }),
    })
  },
})
