const api = require('../../../services/api')
const audioPlayer = require('../../../utils/audio')

/**
 * 教师端录音页。
 *
 * 流程：列出所有待录音条目 → 点「录制」开始录 → 再点「停止」结束
 *      → 试听确认 → 「保存」上传云存储并回写数据库。
 *
 * 分类筛选（三类 × 等级）：
 *   word     单词/词组  ← flashcards
 *   rule     组合音     ← pronunciation_rules（示例词用小字灰色展示）
 *   sentence 句子       ← authentic_corpora
 *
 * 录音用小程序原生 RecorderManager（wx.getRecorderManager），
 * 录制的是 mp3（默认 aac 采样率 16000）。上传用 wx.cloud.uploadFile。
 */

/* 类别定义：法语 */
const CATS = [
  { code: 'word', label: 'Mots' },
  { code: 'letter', label: 'Lettres' },
  { code: 'rule', label: 'Combinaisons' },
  { code: 'sentence', label: 'Phrases' },
]

/* 录制状态 */
const STATUTS = [
  { code: 'pending', label: 'À enregistrer' },
  { code: 'done', label: 'Enregistré' },
]

const LEVELS = ['A1', 'A2', 'B1', 'B2']

/** 录音时间人话化：用于列表显示「刚录 / 5 分钟前 / 昨天 …」 */
function fmtRecordTime(ts) {
  if (!ts) return ''
  const diff = Date.now() - ts
  if (diff < 60 * 1000) return "à l'instant"
  if (diff < 60 * 60 * 1000) return 'il y a ' + Math.floor(diff / 60000) + ' min'
  if (diff < 24 * 60 * 60 * 1000) return 'il y a ' + Math.floor(diff / 3600000) + ' h'
  const d = new Date(ts)
  const p = (n) => (n < 10 ? '0' + n : '' + n)
  if (diff < 7 * 24 * 60 * 60 * 1000) return 'il y a ' + Math.floor(diff / 86400000) + ' j'
  return p(d.getDate()) + '/' + p(d.getMonth() + 1)
}

Page({
  data: {
    topPad: 80,
    loading: true,
    uploading: false,
    cats: CATS,
    levels: LEVELS,
    statuts: STATUTS,
    /* 三组多选筛选：空数组 = 不限（V1.1.3 从平铺 chips 改为下拉多选） */
    catSel: [],
    levelSel: [],
    statutSel: [],
    openPanel: '',    // 'cat' | 'level' | 'statut' | ''
    list: [],
    shown: [],        // 按筛选过滤后的列表
    total: 0,
    recorded: 0,
    catCount: {},     // 各类别条数
    levelCount: {},   // 各等级条数
    /* 选中态布尔 map：WXML 不支持 indexOf() 方法调用，必须用 map 才能涂黑 */
    catSelMap: {},
    levelSelMap: {},
    statutSelMap: {},
    // 录音状态
    recording: false,
    recordId: '',
    recordKind: '',
    recordText: '',
    // 临时音频路径（录完等试听）
    draft: '',
    draftKind: '',
    draftId: '',
    draftText: '',
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    this.initRecorder()
  },

  onShow() {
    this.fetch()
  },

  onUnload() {
    if (this._recorder) {
      try { this._recorder.stop() } catch (e) { /* ignore */ }
      this._recorder = null
    }
    audioPlayer.stop()
  },

  async fetch() {
    const res = await api.adminAudioList()
    if (res.code !== 0) {
      this.setData({ loading: false })
      wx.showToast({ title: res.message || 'Échec du chargement', icon: 'none' })
      return
    }
    const all = res.data.list || []
    this.setData({
      loading: false,
      list: all,
      total: res.data.total,
      recorded: res.data.recorded,
    })
    this.applyFilter()
  },

  /* 三重筛选（多选）：类别 × 等级 × 录制状态 */
  applyFilter() {
    const { catSel, levelSel, statutSel, list } = this.data

    /* 计数基于全量，不随筛选变化 */
    const catCount = {}
    const levelCount = {}
    const statutCount = { pending: 0, done: 0 }
    list.forEach((x) => {
      const c = x.cat || 'word'
      catCount[c] = (catCount[c] || 0) + 1
      const lv = x.level || 'A1'
      levelCount[lv] = (levelCount[lv] || 0) + 1
      statutCount[x.audio ? 'done' : 'pending']++
    })

    let shown = list
    if (catSel.length) shown = shown.filter((x) => catSel.indexOf(x.cat || 'word') > -1)
    if (levelSel.length) shown = shown.filter((x) => levelSel.indexOf(x.level || 'A1') > -1)
    if (statutSel.length) {
      shown = shown.filter((x) => {
        const s = x.audio ? 'done' : 'pending'
        return statutSel.indexOf(s) > -1
      })
    }

    /* 按录音时间戳倒序：最近录制的排在最前，录坏的能立刻找到删除。
       没录过的（audioAt=0）沉底，同一档内按类别原顺序稳定排列。 */
    shown = shown.slice().sort((a, b) => (b.audioAt || 0) - (a.audioAt || 0))
      .map((x) => ({ ...x, audioAtText: fmtRecordTime(x.audioAt) }))

    /* 生成选中态 map，供 WXML 直接查表涂黑 */
    const catSelMap = {}
    const levelSelMap = {}
    const statutSelMap = {}
    catSel.forEach((x) => { catSelMap[x] = true })
    levelSel.forEach((x) => { levelSelMap[x] = true })
    statutSel.forEach((x) => { statutSelMap[x] = true })

    this.setData({ shown, catCount, levelCount, statutCount, catSelMap, levelSelMap, statutSelMap })
  },

  /* ---------- 下拉弹层开关 ---------- */
  togglePanel(e) {
    const p = e.currentTarget.dataset.panel
    this.setData({ openPanel: this.data.openPanel === p ? '' : p })
  },

  closePanel() {
    if (this.data.openPanel) this.setData({ openPanel: '' })
  },

  /* ---------- 多选切换 ---------- */
  toggleCat(e) {
    const code = e.currentTarget.dataset.code
    const sel = (this.data.catSel || []).slice()
    const i = sel.indexOf(code)
    if (i > -1) sel.splice(i, 1)
    else sel.push(code)
    this.setData({ catSel: sel })
    this.applyFilter()
  },

  toggleLevel(e) {
    const code = e.currentTarget.dataset.code
    const sel = (this.data.levelSel || []).slice()
    const i = sel.indexOf(code)
    if (i > -1) sel.splice(i, 1)
    else sel.push(code)
    this.setData({ levelSel: sel })
    this.applyFilter()
  },

  toggleStatut(e) {
    const code = e.currentTarget.dataset.code
    const sel = (this.data.statutSel || []).slice()
    const i = sel.indexOf(code)
    if (i > -1) sel.splice(i, 1)
    else sel.push(code)
    this.setData({ statutSel: sel })
    this.applyFilter()
  },

  clearCat() { this.setData({ catSel: [] }); this.applyFilter() },
  clearLevel() { this.setData({ levelSel: [] }); this.applyFilter() },
  clearStatut() { this.setData({ statutSel: [] }); this.applyFilter() },
  selectAllLevels() { this.setData({ levelSel: LEVELS.slice() }); this.applyFilter() },

  /* ---------------- 录音 ---------------- */
  initRecorder() {
    if (this._recorder) return
    const recorder = wx.getRecorderManager()
    this._recorder = recorder

    recorder.onStart(() => {
      this.setData({ recording: true })
    })

    recorder.onStop((res) => {
      this.setData({
        recording: false,
        draft: res.tempFilePath,
        draftKind: this.data.recordKind,
        draftId: this.data.recordId,
        draftText: this.data.recordText,
      })
      wx.showToast({ title: 'Enregistré — écoutez', icon: 'none' })
    })

    recorder.onError((err) => {
      this.setData({ recording: false })
      wx.showToast({ title: "Échec de l'enregistrement, vérifiez le micro", icon: 'none' })
      console.error('[audio] 录音错误', err)
    })
  },

  /** 点「录制」：如果正在录就停，否则开始录 */
  toggleRecord(e) {
    const kind = e.currentTarget.dataset.kind
    const id = e.currentTarget.dataset.id
    const text = e.currentTarget.dataset.text || ''

    if (this.data.recording) {
      this._recorder.stop()
      return
    }

    // 先记住要录哪一条
    this.setData({ recordKind: kind, recordId: id, recordText: text })

    // 需要麦克风权限
    wx.authorize({
      scope: 'scope.record',
      success: () => {
        this._recorder.start({
          duration: 10000,
          sampleRate: 16000,
          numberOfChannels: 1,
          encodeBitRate: 48000,
          format: 'mp3',
        })
      },
      fail: () => {
        wx.showModal({
          title: 'Autorisation micro requise',
          content: "L'enregistrement nécessite le micro. Activez-le dans les réglages.",
          confirmText: '去设置',
          success: (r) => {
            if (r.confirm) wx.openSetting()
          },
        })
      },
    })
  },

  /** 试听刚录的 */
  playDraft() {
    if (!this.data.draft) return
    audioPlayer.play(this.data.draft, {
      onError: (msg) => wx.showToast({ title: msg || 'Échec de la lecture', icon: 'none' }),
    })
  },

  /** 试听已有的（云端）音频 */
  playRemote(e) {
    const url = e.currentTarget.dataset.url
    if (!url) return
    audioPlayer.play(url, {
      onError: (msg) => wx.showToast({ title: msg || 'Échec du chargement audio', icon: 'none' }),
    })
  },

  /** 上传并保存 */
  async saveDraft() {
    const { draft, draftKind, draftId } = this.data
    if (!draft) {
      wx.showToast({ title: 'Aucun enregistrement', icon: 'none' })
      return
    }
    this.setData({ uploading: true })
    wx.showLoading({ title: 'Envoi…', mask: true })

    try {
      const cloudPath = `audio/teacher/${draftKind}-${draftId}-${Date.now()}.mp3`
      const up = await wx.cloud.uploadFile({ cloudPath, filePath: draft })
      const res = await api.adminSaveAudio(draftKind, draftId, up.fileID)
      wx.hideLoading()
      this.setData({ uploading: false })

      if (res.code === 0) {
        wx.showToast({ title: 'Enregistré', icon: 'success' })
        this.setData({ draft: '' })
        this.fetch()
      } else {
        wx.showToast({ title: res.message || "Échec de l'enregistrement", icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      this.setData({ uploading: false })
      wx.showToast({ title: "Échec de l'envoi, réessayez", icon: 'none' })
      console.error('[audio] 上传失败', e)
    }
  },

  discardDraft() {
    this.setData({ draft: '', draftKind: '', draftId: '', draftText: '' })
  },

  goBack() {
    wx.navigateBack()
  },
})
