const api = require('../../../services/api')

const LEVELS = ['A1', 'A2', 'B1', 'B2']

Page({
  data: {
    topPad: 80,
    isEdit: false,
    id: '',
    saving: false,
    levels: LEVELS,
    form: {
      lv: 'A1',
      t: '',
      zh: '',
      f: '',
      p: [],          // 讲解段落（数组，每行一段）
      ex: [],         // 例句 [[fr, zh], ...]
      order: 99,
    },
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
    if (options.id) {
      this.setData({ isEdit: true, id: options.id })
      this.load(options.id)
    }
  },

  async load(id) {
    const res = await api.adminGetGrammar(id)
    if (res.code !== 0) {
      wx.showToast({ title: res.message || 'Échec du chargement', icon: 'none' })
      return
    }
    const d = res.data || {}
    this.setData({
      form: {
        lv: d.lv || 'A1',
        t: d.t || '',
        zh: d.zh || '',
        f: d.f || '',
        p: Array.isArray(d.p) ? d.p : (d.p ? [d.p] : []),
        ex: Array.isArray(d.ex) ? d.ex : [],
        order: d.order == null ? 99 : d.order,
      },
    })
  },

  /* ---------- 单字段输入 ---------- */
  onField(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [`form.${key}`]: e.detail.value })
  },

  onPickLv(e) {
    this.setData({ 'form.lv': e.currentTarget.dataset.lv })
  },

  /* ---------- 讲解段落：新增 / 修改 / 删除 ---------- */
  addPara() {
    this.setData({ 'form.p': [...this.data.form.p, ''] })
  },
  onPara(e) {
    const i = e.currentTarget.dataset.i
    const p = this.data.form.p.slice()
    p[i] = e.detail.value
    this.setData({ 'form.p': p })
  },
  delPara(e) {
    const i = e.currentTarget.dataset.i
    const p = this.data.form.p.slice()
    p.splice(i, 1)
    this.setData({ 'form.p': p })
  },

  /* ---------- 例句：成对增删 ---------- */
  addEx() {
    this.setData({ 'form.ex': [...this.data.form.ex, ['', '']] })
  },
  onExFr(e) {
    const i = e.currentTarget.dataset.i
    const ex = this.data.form.ex.map((x) => x.slice())
    ex[i][0] = e.detail.value
    this.setData({ 'form.ex': ex })
  },
  onExZh(e) {
    const i = e.currentTarget.dataset.i
    const ex = this.data.form.ex.map((x) => x.slice())
    ex[i][1] = e.detail.value
    this.setData({ 'form.ex': ex })
  },
  delEx(e) {
    const i = e.currentTarget.dataset.i
    const ex = this.data.form.ex.slice()
    ex.splice(i, 1)
    this.setData({ 'form.ex': ex })
  },

  /* ---------- 保存 ---------- */
  async save() {
    const f = this.data.form
    if (!f.t.trim()) {
      wx.showToast({ title: 'Saisissez le titre chinois', icon: 'none' })
      return
    }
    if (!f.zh.trim()) {
      wx.showToast({ title: 'Saisissez le titre français', icon: 'none' })
      return
    }
    const ex = f.ex.filter((x) => x && x[0] && x[0].trim())
    const p = f.p.filter((x) => x && x.trim())

    this.setData({ saving: true })
    const payload = {
      _id: this.data.isEdit ? this.data.id : undefined,
      lv: f.lv,
      t: f.t.trim(),
      zh: f.zh.trim(),
      f: f.f.trim(),
      p,
      ex,
      order: f.order,
    }
    const res = await api.adminSaveGrammar(payload)
    this.setData({ saving: false })

    if (res.code === 0) {
      wx.showToast({ title: 'Enregistré', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 600)
    } else {
      wx.showToast({ title: res.message || "Échec de l'enregistrement", icon: 'none' })
    }
  },

  goBack() {
    wx.navigateBack()
  },
})
