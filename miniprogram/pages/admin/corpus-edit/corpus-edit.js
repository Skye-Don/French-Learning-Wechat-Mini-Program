const api = require('../../../services/api')
const dict = require('../../../utils/dict')

/* 新建时空表单：一处都不预填。
   早先这里塞了 level=A1、variety=FR、score=4.5、copyright=original 这些"看起来像已填好"的值，
   老师会误以为系统已经替他选完，直接点提交就漏了溯源信息。 */
const EMPTY = {
  title: '',
  original_text: '',
  translation: '',
  context_scene: '',
  source_name: '',
  source_type: 'real_life',
  cefr_level: 'A1',
  language_variety: 'FR',
  topic_input: '',
  vocab_input: '',
  grammar: '',
  culture: '',
  copyright_status: 'original',
  is_sensitive: false,
  authenticity_score: 4.5,
  media_urls: [],
  review_status: 'draft',
}

Page({
  data: {
    topPad: 80,
    isEdit: false,
    saving: false,
    form: { ...EMPTY },
    types: dict.SOURCE_TYPES.map((t) => ({ ...t, fr: dict.SOURCE_TYPES_FR[t.code] || t.label })),
    levels: dict.CEFR,
    varieties: dict.VARIETIES,
    copyrights: dict.COPYRIGHT,
    copyrightsFr: dict.COPYRIGHT_FR,
    copyrightIndex: 0,
    mediaUrls: [],
    isMock: true,
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight, isMock: api.__isMock })
    if (options.id) {
      this.id = options.id
      this.setData({ isEdit: true })
      this.loadDetail(options.id)
    } else {
      // 新建：确保完全空白（含枚举默认值也不显示成"已选好"的错觉由 placeholder 承担）
      this.setData({ form: { ...EMPTY }, mediaUrls: [], copyrightIndex: 0 })
    }
  },

  async loadDetail(id) {
    wx.showLoading({ title: 'Chargement…', mask: true })
    const res = await api.adminGetCorpus(id)
    wx.hideLoading()

    if (res.code !== 0 || !res.data) {
      // 明确区分：无权限 / 数据不存在 / 网络异常，都提示清楚，不要静默停在空表单
      const msg = res.code === 403
        ? '无管理权限，请先设置为管理员'
        : (res.code === 404 ? "Ce corpus n'existe plus" : (res.message || 'Échec du chargement'))
      wx.showModal({
        title: 'Échec du chargement',
        content: msg,
        showCancel: false,
        success: () => wx.navigateBack(),
      })
      return
    }

    const c = res.data
    const vocabInput = (c.annotation && c.annotation.vocab ? c.annotation.vocab : [])
      .map((v) => `${v.w} | ${v.t}`)
      .join('\n')

    this.setData({
      isEdit: true,
      form: {
        _id: c._id,
        title: c.title || '',
        original_text: c.original_text || '',
        translation: c.translation || '',
        context_scene: c.context_scene || '',
        source_name: c.source_name || '',
        source_type: c.source_type || 'real_life',
        cefr_level: c.cefr_level || 'A1',
        language_variety: c.language_variety || 'FR',
        topic_input: (c.topic_tags || []).join('、'),
        vocab_input: vocabInput,
        grammar: (c.annotation && c.annotation.grammar) || '',
        culture: (c.annotation && c.annotation.culture) || '',
        copyright_status: c.copyright_status || 'original',
        is_sensitive: !!c.is_sensitive,
        authenticity_score: c.authenticity_score || 4.5,
        media_urls: c.media_urls || [],
        review_status: c.review_status || 'draft',
        publish_date: c.publish_date || '',
        collected_at: c.collected_at || '',
      },
      mediaUrls: c.media_urls || [],
      copyrightIndex: Math.max(0, dict.COPYRIGHT.findIndex((x) => x.code === c.copyright_status)),
    })
  },

  onField(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [`form.${key}`]: e.detail.value })
  },

  onPickType(e) {
    this.setData({ 'form.source_type': e.currentTarget.dataset.code })
  },

  onPickLevel(e) {
    this.setData({ 'form.cefr_level': e.currentTarget.dataset.code })
  },

  onPickVariety(e) {
    this.setData({ 'form.language_variety': e.currentTarget.dataset.code })
  },

  onPickCopyright(e) {
    const idx = Number(e.detail.value)
    this.setData({
      copyrightIndex: idx,
      'form.copyright_status': dict.COPYRIGHT[idx].code,
    })
  },

  onSensitive(e) {
    this.setData({ 'form.is_sensitive': e.detail.value })
  },

  onScore(e) {
    this.setData({ 'form.authenticity_score': e.detail.value })
  },

  chooseMedia() {
    wx.chooseMedia({
      count: 3,
      mediaType: ['image', 'video'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const files = res.tempFiles || []
        if (api.__isMock) {
          const names = files.map((f) => {
            const seg = (f.tempFilePath || '').split('/')
            return `[demo] ${seg[seg.length - 1] || 'media'}`
          })
          this.setData({
            mediaUrls: this.data.mediaUrls.concat(names),
            'form.media_urls': this.data.mediaUrls.concat(names),
          })
          wx.showToast({ title: 'Mode démo : nom de fichier enregistré uniquement', icon: 'none' })
          return
        }
        wx.showLoading({ title: 'Envoi…' })
        try {
          const urls = []
          for (const f of files) {
            const ext = (f.tempFilePath || '').split('.').pop()
            const cloudPath = `corpora/media/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`
            const up = await wx.cloud.uploadFile({ cloudPath, filePath: f.tempFilePath })
            urls.push(up.fileID)
          }
          const next = this.data.mediaUrls.concat(urls)
          this.setData({ mediaUrls: next, 'form.media_urls': next })
          wx.hideLoading()
          wx.showToast({ title: 'Envoyé', icon: 'success' })
        } catch (e) {
          wx.hideLoading()
          wx.showToast({ title: "Échec de l'envoi", icon: 'none' })
        }
      },
    })
  },

  removeMedia(e) {
    const idx = Number(e.currentTarget.dataset.index)
    const next = this.data.mediaUrls.filter((_, i) => i !== idx)
    this.setData({ mediaUrls: next, 'form.media_urls': next })
  },

  buildPayload(status) {
    const f = this.data.form
    const vocab = (f.vocab_input || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|')
        return { w: (parts[0] || '').trim(), t: (parts[1] || '').trim() }
      })
      .filter((v) => v.w)

    const tags = (f.topic_input || '')
      .split(/[、,，\s]+/)
      .map((t) => t.trim())
      .filter(Boolean)

    return {
      _id: f._id,
      title: f.title.trim(),
      original_text: f.original_text.trim(),
      translation: f.translation.trim(),
      context_scene: f.context_scene.trim(),
      source_name: f.source_name.trim(),
      source_type: f.source_type,
      cefr_level: f.cefr_level,
      language_variety: f.language_variety,
      topic_tags: tags,
      media_urls: this.data.mediaUrls,
      authenticity_score: Number(f.authenticity_score),
      copyright_status: f.copyright_status,
      is_sensitive: !!f.is_sensitive,
      annotation: {
        vocab,
        grammar: f.grammar.trim(),
        culture: f.culture.trim(),
      },
      review_status: status,
      publish_date: status === 'published' ? this.today() : f.publish_date || this.today(),
      collected_at: f.collected_at || this.today(),
    }
  },

  today() {
    const d = new Date()
    const p = (n) => (n < 10 ? '0' + n : '' + n)
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  },

  validate() {
    const f = this.data.form
    if (!f.original_text.trim()) {
      wx.showToast({ title: 'Saisissez le texte français', icon: 'none' })
      return false
    }
    if (!f.translation.trim()) {
      wx.showToast({ title: 'Saisissez la traduction chinoise', icon: 'none' })
      return false
    }
    if (!f.source_name.trim()) {
      wx.showToast({ title: 'Saisissez la source : un corpus authentique doit être traçable', icon: 'none' })
      return false
    }
    return true
  },

  async saveDraft() {
    await this.submit('draft', '已保存草稿')
  },

  async submitReview() {
    await this.submit('collected', '已提交审核')
  },

  async submit(status, toast) {
    if (!this.validate()) return
    if (this.data.saving) return
    this.setData({ saving: true })

    const payload = this.buildPayload(status)
    if (!payload.title) {
      payload.title = payload.original_text.slice(0, 18) || 'Corpus sans titre'
    }

    const res = await api.adminSaveCorpus(payload)
    this.setData({ saving: false })

    if (res.code === 0) {
      wx.showToast({ title: toast, icon: 'success' })
      setTimeout(() => this.goBack(), 600)
    }
  },

  goBack() {
    // 采编页返回一律回教师端首页（不回语料列表）
    const pages = getCurrentPages()
    const dash = pages.find((p) => p.route === 'pages/admin/dashboard/dashboard')
    if (dash) {
      wx.navigateBack({ delta: pages.length - 1 - pages.indexOf(dash) })
    } else {
      wx.redirectTo({ url: '/pages/admin/dashboard/dashboard' })
    }
  },
})
