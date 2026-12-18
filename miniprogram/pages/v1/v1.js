/**
 * V1 多视图页面 —— 用一个 Page 承载等级测试与复习，视图间靠 data.view 切换。
 * 视图：levelSelect / levelIntro / levelQuiz / levelResult /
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
const { levelIcon } = require('../../utils/level-icon')

const LEVELS = ['A1', 'A2', 'B1', 'B2']
const LV_META = {
  A1: { line: 'Bonjour, un café !', desc: '活下来：点单、问路', status: '免测试 · 直接开始' },
  A2: { line: 'On se voit à midi ?', desc: '日常闲聊，约人见面', status: '需通过测试解锁' },
  B1: { line: 'Ça vaut le détour.', desc: '讲清一件事的来龙去脉', status: '需通过测试解锁' },
  B2: { line: "Je n'y avais pas pensé.", desc: '听懂言外之意', status: '需通过测试解锁' },
}
const KEYS = ['A', 'B', 'C', 'D']

Page({
  data: {
    view: 'levelSelect',
    topPad: 80,
    level: 'A1',            // 当前已解锁的最高等级 claimLevel
    targetLevel: 'A2',      // 本次要测的等级

    // 等级选择
    levelCards: [],

    // 答题
    bank: [],               // 当前题库
    qIndex: 0,
    answers: {},            // { idx: optionText } —— 提交前只记录选择，不判分
    picked: '',             // 当前题已选（切回时回填）
    quizDone: false,        // 是否已提交
    result: null,           // { correct, wrong, passed, list:[...] }

    // 字典
    lvTitles: D.LV_TITLES,
    keys: KEYS,

    // 复习
    reviewCards: [],
    revIndex: 0,
    revKnown: 0,
    revAgain: 0,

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
    const view = options.view || 'levelSelect'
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
    if (view === 'levelSelect') this.buildLevelCards()
    else if (view === 'levelIntro') this.setData({ targetLevel: lv || this.data.targetLevel })
    else if (view === 'levelQuiz') this.startQuiz(this.data.targetLevel)
    else if (view === 'review') this.startReview()
    else if (view === 'exercise') this.startExercise()
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
  },

  backToSelect() { this.open('levelSelect') },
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

  /* ---------- 等级选择 ---------- */
  buildLevelCards() {
    const claimIdx = LEVELS.indexOf(this.data.level)
    const cards = LEVELS.map((code) => {
      const idx = LEVELS.indexOf(code)
      const unlocked = idx <= claimIdx
      return {
        code,
        icon: levelIcon(code),          // 等级图标（4 刻度柱），徽章里与字母并排
        ...LV_META[code],
        unlocked,
        statusText: unlocked ? (idx === 0 ? '免测试 · 直接开始' : '已解锁') : '未解锁 · 需测试',
      }
    })
    this.setData({ levelCards: cards })
  },

  pickLevel(e) {
    const code = e.currentTarget.dataset.code
    const idx = LEVELS.indexOf(code)
    const claimIdx = LEVELS.indexOf(this.data.level)
    if (idx <= claimIdx) {
      // 已解锁：回学习页，带上等级
      const g = getApp().globalData
      g.pendingLevel = code
      wx.switchTab({ url: '/pages/study/study' })
      return
    }
    // 未解锁：必须是从当前等级升一级
    if (idx !== claimIdx + 1) {
      this.toast('请先通过前一级的测试')
      return
    }
    this.setData({ targetLevel: code })
    this.open('levelIntro', code)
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

  retryQuiz() { this.startQuiz(this.data.targetLevel) },

  /* ---------- 及时复习 ---------- */
  startReview() {
    // 演示数据：优先「上次答错」，再「昨天学过」。真机版可由 study/summary 扩展
    const cards = [
      { fr: 'je voudrais', zh: '我想要（条件式，比 je veux 委婉）', tag: '昨天学过', weak: false },
      { fr: "s'il vous plaît", zh: '请（对陌生人用 vous 版）', tag: '上次答错 · 优先复习', weak: true },
      { fr: 'bien cuite', zh: '烤透的（法棍口感，阴性与 baguette 一致）', tag: '昨天学过', weak: false },
      { fr: "l'addition", zh: '账单（餐厅结账用）', tag: '3 天前', weak: false },
      { fr: 'au revoir', zh: '再见', tag: '上次答错 · 优先复习', weak: true },
    ]
    this.setData({ reviewCards: cards, revIndex: 0, revKnown: 0, revAgain: 0, revFlipped: false })
  },

  /* 复习翻卡：点卡片或点「还是没印象」都翻到背面看释义 */
  flipReview() {
    this.setData({ revFlipped: !this.data.revFlipped })
  },

  reviewMark(e) {
    const known = e.currentTarget.dataset.known === 'true'
    const i = this.data.revIndex

    // 「还是没印象」：先翻到背面看中文释义，让学习者确认这张卡到底说什么，再计入统计
    if (!known && !this.data.revFlipped) {
      this.setData({ revFlipped: true })
      return
    }

    const knownN = this.data.revKnown + (known ? 1 : 0)
    const againN = this.data.revAgain + (known ? 0 : 1)
    if (i < this.data.reviewCards.length - 1) {
      this.setData({ revIndex: i + 1, revKnown: knownN, revAgain: againN, revFlipped: false })
    } else {
      this.setData({ view: 'reviewSummary', revKnown: knownN, revAgain: againN, revFlipped: false })
    }
  },


  audioStub() { this.toast('音频即将可用 · V1.1') },

  onUnload() {
    audioPlayer.stop()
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
