/**
 * V1 多视图页面 —— 用一个 Page 承载等级测试与复习，视图间靠 data.view 切换。
 * 视图：levelIntro / levelQuiz / levelResult /
 *       review / reviewSummary / exercise / exerciseSummary
 *
 * V1.1.2.1：发音与语法已拆成独立页（module-pronunciation / module-grammar），
 * 本页只保留「等级测试 + 复习 + 配套练习」。
 *
 * 关键纪律（PRD）：
 *  1. 等级测试「提交后统一判分」，分数只存在本页 data，不落库；通过后只把等级写云端。
 *  2. 法语主标 + 灰色中文小字；vouvoiement。
 *  3. 等级色阶用 app.wxss 的 --lv-* token。
 */
const api = require('../../services/api')
const D = require('../../services/v1-data')
const audioPlayer = require('../../utils/audio')
const { normalize, same } = require('../../utils/normalize')
const { buildOptions } = require('../../utils/quiz')

const LEVELS = ['A1', 'A2', 'B1', 'B2']
const KEYS = ['A', 'B', 'C', 'D']

Page({
  data: {
    view: 'levelIntro',
    topPad: 80,
    level: 'A1',            // 当前已解锁的最高等级 claimLevel
    targetLevel: 'A2',      // 本次要测的等级

    // 答题
    bank: [],               // 当前题库
    qIndex: 0,
    answers: {},            // { idx: optionText } —— 提交前只记录选择，不判分
    picked: '',             // 当前题已选（切回时回填）
    quizDone: false,        // 是否已提交
    result: null,           // { correct, wrong, passed, list:[...] }

    keys: KEYS,

    // 复习（四选一 + 答错翻转放大 + Prochain 3 秒锁定）
    reviewCards: [],
    revIndex: 0,
    revKnown: 0,
    revAgain: 0,
    revLoading: false,
    revOptions: [],        // [{ key, text, correct }]
    revPicked: -1,
    revAnswered: false,
    revRight: false,
    revZoom: false,        // 答错后卡片放大居中 + 灰黑遮罩
    revFlipped: false,     // 放大后翻到背面
    revLock: 0,            // Prochain 剩余锁定秒数（0 = 已解锁）
    revScored: false,

    // 语法练习（配套练习仍在本页）
    // 练习
    exercises: D.LESSON_EXERCISES,
    exIndex: 0,
    exAnswers: {},          // { idx: value }
    exChecked: false,
    exOk: false,            // 当前题判定结果（归一化比较后），供 WXML 使用
    exDraft: '',
    exResult: null,

    // 通用
    toastText: '',
  },

  onLoad(options) {
    const g = getApp().globalData
    this.setData({ topPad: (g.statusBarHeight || 20) + (g.navBarHeight || 44) })
    const level = (g.user && g.user.level) || 'A1'
    // 允许外部指定起始视图：?view=levelIntro&lv=A2 / ?view=review
    const view = options.view || 'levelIntro'
    const lv = options.lv || level
    this.setData({ level, targetLevel: this.defaultTarget(level) })
    this.open(view, lv)
  },

  defaultTarget(level) {
    const i = LEVELS.indexOf(level)
    return i >= 0 && i < LEVELS.length - 1 ? LEVELS[i + 1] : 'B2'
  },

  /* ---------- 视图切换 ---------- */
  open(view, lv) {
    this.setData({ view })
    if (view === 'levelIntro') this.setData({ targetLevel: lv || this.data.targetLevel })
    else if (view === 'levelQuiz') this.startQuiz(this.data.targetLevel)
    else if (view === 'review') this.startReview()
    else if (view === 'exercise') this.startExercise()
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },

  goView(e) {
    const v = e.currentTarget.dataset.view
    const lv = e.currentTarget.dataset.lv
    this.open(v, lv)
  },

  toast(msg) {
    this.setData({ toastText: msg })
    clearTimeout(this._tt)
    this._tt = setTimeout(() => this.setData({ toastText: '' }), 1600)
  },

  startQuizTarget() { this.open('levelQuiz', this.data.targetLevel) },
  skipToA1() {
    const g = getApp().globalData
    g.pendingLevel = 'A1'
    wx.switchTab({ url: '/pages/study/study' })
  },

  /* ---------- 等级测试（提交后统一判分，分数不落库） ---------- */
  startQuiz(level) {
    const bank = D.LEVEL_TEST_BANK[level] || D.LEVEL_TEST_BANK.A2
    this.setData({ targetLevel: level, bank, qIndex: 0, answers: {}, picked: '', quizDone: false, result: null })
  },

  chooseOption(e) {
    if (this.data.quizDone) return
    const opt = e.currentTarget.dataset.opt
    const answers = { ...this.data.answers, [this.data.qIndex]: opt }
    this.setData({ answers, picked: opt })
  },

  nextQuestion() {
    const idx = this.data.qIndex
    // PRD 4.1：必须作答才能继续
    if (typeof this.data.answers[idx] === 'undefined') {
      this.toast('Veuillez choisir une réponse · 请先作答')
      return
    }
    if (idx < this.data.bank.length - 1) {
      this.setData({ qIndex: idx + 1, picked: this.data.answers[idx + 1] || '' })
    } else {
      this.submitQuiz()
    }
  },

  prevQuestion() {
    if (this.data.qIndex > 0) {
      const i = this.data.qIndex - 1
      this.setData({ qIndex: i, picked: this.data.answers[i] || '' })
    }
  },

  async submitQuiz() {
    const { bank, answers, targetLevel } = this.data
    // 统一判分：只在本页内存里算，绝不写库
    let correct = 0
    const list = bank.map((q, i) => {
      const ok = same(answers[i], q.answer)
      if (ok) correct++
      return { q: q.q, zh: q.zh, options: q.options, answer: q.answer, mine: answers[i] || '', ok, ex: q.ex, idx: i }
    })
    const passed = correct >= Math.ceil(bank.length * 0.8)
    const result = {
      correct,
      wrong: bank.length - correct,
      total: bank.length,
      pct: Math.round(correct / bank.length * 100),
      passed,
      level: targetLevel,
      list,
    }
    this.setData({ quizDone: true, result, view: 'levelResult' })

    if (passed) {
      // 通过才持久化等级；分数不落库
      const g = getApp().globalData
      if (g.user && g.user.level === targetLevel) {
        // 已是该等级，无需再写
      } else {
        const res = await api.claimLevel(targetLevel)
        if (res.code === 0) {
          this.setData({ level: targetLevel })
          if (g.user) g.user.level = targetLevel
        }
      }
    }
  },

  toggleExplain(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    const list = this.data.result.list.map((x) => ({ ...x, open: x.idx === idx ? !x.open : x.open }))
    this.setData({ result: { ...this.data.result, list } })
  },

  startLearning() {
    const g = getApp().globalData
    g.pendingLevel = this.data.level
    wx.switchTab({ url: '/pages/study/study' })
  },
  goStudy() { this.startLearning() },

  retryQuiz() { this.startQuiz(this.data.targetLevel) },

  /* ---------- 及时复习（真实数据 + 四选一） ---------- */
  async startReview() {
    this.setData({ revLoading: true, revIndex: 0, revKnown: 0, revAgain: 0 })
    const res = await api.getDueCards()
    const list = res && res.code === 0 ? (res.data.list || []) : []
    this.setData({ reviewCards: list, revLoading: false })
    if (list.length) this.loadReview(0)
  },

  /** 载入第 i 张复习卡并生成四选一 */
  loadReview(i) {
    const card = this.data.reviewCards[i]
    if (!card) return
    this.clearLock()
    this.setData({
      revIndex: i,
      revOptions: buildOptions(card, this.data.reviewCards),
      revPicked: -1,
      revAnswered: false,
      revRight: false,
      revZoom: false,
      revFlipped: false,
      revLock: 0,
      revScored: false,
    })
  },

  /** 选一个选项：答对标绿；答错选中标红 + 正确标绿 + 卡片放大翻面 + Prochain 锁 3 秒 */
  pickReview(e) {
    if (this.data.revAnswered) return
    const idx = Number(e.currentTarget.dataset.idx)
    const opt = this.data.revOptions[idx]
    if (!opt) return
    const right = opt.correct
    this.setData({
      revPicked: idx,
      revAnswered: true,
      revRight: right,
      /* 答错：卡片放大居中 + 灰黑遮罩 + 翻到背面看释义 */
      revZoom: !right,
      revFlipped: !right,
    })
    if (!right) this.startLock(3)
  },

  /** Prochain 锁定倒计时：促使学生至少看 3 秒记住这个词 */
  startLock(sec) {
    this.clearLock()
    this.setData({ revLock: sec })
    this._lockTimer = setInterval(() => {
      const left = this.data.revLock - 1
      if (left <= 0) {
        this.clearLock()
        this.setData({ revLock: 0 })
      } else {
        this.setData({ revLock: left })
      }
    }, 1000)
  },

  clearLock() {
    if (this._lockTimer) {
      clearInterval(this._lockTimer)
      this._lockTimer = null
    }
  },

  /** 放大态下轻触卡片可翻回正面 / 再翻到背面 */
  flipReview() {
    if (!this.data.revAnswered) return
    this.setData({ revFlipped: !this.data.revFlipped })
  },

  /** Prochain · 下一条（答错时需等 3 秒解锁） */
  nextReview() {
    if (!this.data.revAnswered) {
      this.toast('Veuillez choisir une réponse · 请先作答')
      return
    }
    if (this.data.revLock > 0) return
    this.scoreReview()
    const i = this.data.revIndex
    if (i < this.data.reviewCards.length - 1) {
      this.loadReview(i + 1)
    } else {
      this.clearLock()
      this.setData({ view: 'reviewSummary' })
    }
  },

  /** Dernier · 上一条（只回看，不重复计分） */
  prevReview() {
    if (this.data.revIndex <= 0) return
    this.loadReview(this.data.revIndex - 1)
  },

  /** 记录本题结果（同一张卡只计一次） */
  scoreReview() {
    const { reviewCards, revIndex, revRight, revScored } = this.data
    const card = reviewCards[revIndex]
    if (!card || revScored) return
    this.setData({ revScored: true })
    api.submitReview(card._id, revRight)
    this.setData({
      revKnown: this.data.revKnown + (revRight ? 1 : 0),
      revAgain: this.data.revAgain + (revRight ? 0 : 1),
    })
  },


  audioStub() { this.toast('音频即将可用 · V1.1') },

  onUnload() {
    audioPlayer.stop()
    this.clearLock()
  },

  /* ---------- 配套练习（5 题） ---------- */
  startExercise() {
    this.setData({ exIndex: 0, exAnswers: {}, exDraft: '', exChecked: false, exOk: false, exResult: null })
  },
  chooseEx(e) {
    if (this.data.exChecked) return
    const opt = e.currentTarget.dataset.opt
    this.setData({ exAnswers: { ...this.data.exAnswers, [this.data.exIndex]: opt } })
  },
  onExDraft(e) { this.setData({ exDraft: e.detail.value }) },
  checkEx() {
    const q = this.data.exercises[this.data.exIndex]
    const val = q.type === 'Fill' ? this.data.exDraft.trim() : (this.data.exAnswers[this.data.exIndex] || '')
    if (!val) { this.toast('Veuillez répondre · 请先作答'); return }
    // 归一化比较：省音场景下 j'allais ≡ allais，学生填词干也算对
    const ok = same(val, q.answer)
    this.setData({
      exAnswers: { ...this.data.exAnswers, [this.data.exIndex]: val },
      exChecked: true,
      exOk: ok,
    })
  },
  nextEx() {
    const i = this.data.exIndex
    if (i < this.data.exercises.length - 1) {
      this.setData({ exIndex: i + 1, exDraft: '', exChecked: false, exOk: false })
    } else {
      this.finishExercise()
    }
  },
  finishExercise() {
    const { exercises, exAnswers } = this.data
    let correct = 0
    exercises.forEach((q, i) => { if (same(exAnswers[i], q.answer)) correct++ })
    this.setData({ exResult: { correct, total: exercises.length }, view: 'exerciseSummary' })
  },
  backToDone() {
    // 练习结束返回闪卡结算页
    wx.navigateBack({ delta: 1 })
  },
})
