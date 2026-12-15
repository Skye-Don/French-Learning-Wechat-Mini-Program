const api = require('../../../services/api')

/**
 * 教师端 · 闪卡编辑（轻量版，V1.1.2.1 新增）
 *
 * 关键控件：column 分段选择器（Mot 单词 / Phrase 短语）。
 * 选 Phrase 时：
 *   1. 词性字段自动隐藏（云端也会强制写 pos='phrase'，避免脏数据）
 *   2. 默认课程切到该等级的短语课程
 */

const LEVELS = ['A1', 'A2', 'B1', 'B2']

/* 常用词性：点选即可，不用手打 */
const POS_OPTIONS = [
  'n.m.', 'n.f.', 'v.f.', 'v.i.', 'adj.', 'adv.', 'loc.', 'interj.', 'pron.', 'num.',
]

Page({
  data: {
    topPad: 80,
    isEdit: false,
    id: '',
    saving: false,
    levels: LEVELS,
    posOptions: POS_OPTIONS,
    levelIdx: 0,
    levelOpen: false,
    lessonOpen: false,
    form: {
      lemma: '',
      pos: '',
      ipa: '',
      zh: '',
      column: 'word',
      level: 'A1',
      lessonId: '',
      audio: '',
    },
    lessons: [],
    lessonPickerIdx: -1,
    recording: false,
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    this.loadLessons()
    if (options.id) {
      this.setData({ isEdit: true, id: options.id })
      this.load(options.id)
    }
  },

  /* 课程列表：来自 lessons 云端（admin.listCorpora 之外的独立接口，用 study.lessons） */
  async loadLessons() {
    const res = await api.getLessons()
    const list = res.code === 0 ? (res.data || []) : []
    const lessons = list.map((l) => ({
      id: l._id,
      title: l.title || l._id,
      level: l.level || 'A1',
      subtitle: l.subtitle || '',
    })).sort((a, b) => {
      const o = { A1: 0, A2: 1, B1: 2, B2: 3 }
      if (o[a.level] !== o[b.level]) return o[a.level] - o[b.level]
      return a.title.localeCompare(b.title)
    })
    this.setData({ lessons })
  },

  async load(id) {
    const res = await api.adminGetCard(id)
    if (res.code !== 0) {
      wx.showToast({ title: res.message || 'Échec du chargement', icon: 'none' })
      return
    }
    const d = res.data || {}
    this.setData({
      form: {
        lemma: d.lemma || '',
        pos: d.pos || '',
        ipa: d.ipa || '',
        zh: d.zh || '',
        column: d.column === 'phrase' ? 'phrase' : 'word',
        level: d.level || 'A1',
        lessonId: d.lessonId || '',
        audio: d.audio || '',
      },
      levelIdx: Math.max(0, LEVELS.indexOf(d.level || 'A1')),
    })
  },

  /* ---------- 字段输入 ---------- */
  onField(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [`form.${key}`]: e.detail.value })
  },

  /* ---------- column 分段选择 ---------- */
  onPickColumn(e) {
    const col = e.currentTarget.dataset.col
    if (col === this.data.form.column) return
    const patch = { 'form.column': col }

    /* 切成短语：清掉词性（避免「短语 + n.m.」脏数据） */
    if (col === 'phrase') patch['form.pos'] = ''

    /* 切成单词：给个默认词性，省得教师面对空字段发呆 */
    if (col === 'word' && !this.data.form.pos) patch['form.pos'] = 'n.m.'

    this.setData(patch)
  },

  /* ---------- 级别选择（必填） ---------- */
  toggleLevelPanel() {
    this.setData({ levelOpen: !this.data.levelOpen, lessonOpen: false })
  },

  onPickLevel(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    const code = LEVELS[idx]
    if (!code) return
    this.setData({ 'form.level': code, levelIdx: idx, levelOpen: false })
  },

  toggleLessonPanel() {
    this.setData({ lessonOpen: !this.data.lessonOpen, levelOpen: false })
  },

  clearLesson() {
    this.setData({ 'form.lessonId': '', lessonOpen: false, lessonPickerIdx: -1 })
  },

  /* ---------- 词性快选 ---------- */
  onPickPos(e) {
    this.setData({ 'form.pos': e.currentTarget.dataset.pos })
  },

  /* ---------- 所属课程 ---------- */
  onPickLesson(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    const l = this.data.lessons[idx]
    if (!l) return
    this.setData({ 'form.lessonId': l.id, lessonPickerIdx: idx, lessonOpen: false })
  },

  /* ---------- 录音：录 → 上传云存储 → 试听 ----------
     必须上传：本地临时文件路径（wxfile://tmp_xxx.mp3）在小程序重启后就失效，
     存进数据库等于存了个死链。所以录完立刻 wx.cloud.uploadFile 换成 fileID。 */
  onRecord() {
    if (this.data.recording) {
      wx.getRecorderManager().stop()
      return
    }
    const rec = wx.getRecorderManager()
    const self = this

    rec.onStart(() => {
      self.setData({ recording: true })
      wx.showToast({ title: 'Enregistrement… Appuyez à nouveau pour arrêter', icon: 'none' })
    })

    rec.onStop(async (res) => {
      self.setData({ recording: false })
      wx.showLoading({ title: 'Envoi…', mask: true })
      try {
        const cloudPath = `audio/teacher/card-${self.data.id || 'new'}-${Date.now()}.mp3`
        const up = await wx.cloud.uploadFile({ cloudPath, filePath: res.tempFilePath })
        self.setData({ 'form.audio': up.fileID })
        wx.hideLoading()
        wx.showToast({ title: 'Enregistré — écoutez ci-dessus', icon: 'none' })
      } catch (e) {
        wx.hideLoading()
        wx.showToast({ title: "Échec de l'envoi, réessayez", icon: 'none' })
      }
    })

    rec.onError(() => {
      self.setData({ recording: false })
      wx.showToast({ title: "Échec de l'enregistrement, réessayez", icon: 'none' })
    })

    rec.start({ duration: 60000, format: 'mp3' })
  },

  onPreview() {
    const audio = this.data.form.audio
    if (!audio) {
      wx.showToast({ title: 'Aucun enregistrement', icon: 'none' })
      return
    }
    const audioPlayer = require('../../../utils/audio')
    audioPlayer.play(audio, {
      onError: (msg) => wx.showToast({ title: msg || 'Échec de la lecture', icon: 'none' }),
    })
  },

  /* ---------- 保存 ---------- */
  async save() {
    if (this.data.saving) return
    const f = this.data.form
    if (!f.lemma || !f.lemma.trim()) {
      wx.showToast({ title: 'Le contenu français ne peut pas être vide', icon: 'none' })
      return
    }
    if (!f.level) {
      wx.showToast({ title: 'Sélectionnez un niveau', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    const res = await api.adminSaveCard({
      id: this.data.id,
      lemma: f.lemma.trim(),
      pos: f.pos,
      ipa: f.ipa,
      zh: f.zh,
      column: f.column,
      level: f.level,
      lessonId: f.lessonId,
      audio: f.audio || '',
    })
    this.setData({ saving: false })

    if (res.code !== 0) {
      wx.showToast({ title: res.message || "Échec de l'enregistrement", icon: 'none' })
      return
    }
    wx.showToast({ title: 'Enregistré', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 600)
  },

  async onDelete() {
    if (!this.data.id) return
    wx.showModal({
      title: 'Supprimer',
      content: 'Supprimer cette carte ? Cette action est irréversible.',
      confirmText: '删除',
      confirmColor: '#D8483A',
      success: async (r) => {
        if (!r.confirm) return
        wx.showLoading({ title: 'Suppression…', mask: true })
        const res = await api.adminDeleteCard(this.data.id)
        wx.hideLoading()
        if (res.code === 0) {
          wx.showToast({ title: 'Supprimé', icon: 'success' })
          setTimeout(() => wx.navigateBack({ delta: 2 }), 600)
        } else {
          wx.showToast({ title: res.message || 'Échec de la suppression', icon: 'none' })
        }
      },
    })
  },

  goBack() {
    wx.navigateBack({ delta: 1 })
  },
})
