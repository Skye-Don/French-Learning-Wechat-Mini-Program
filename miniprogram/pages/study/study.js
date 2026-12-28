const api = require('../../services/api')
const { levelIcon } = require('../../utils/level-icon')

/**
 * 学习 Tab —— 等级入口页（V1.1.3 重构）
 *
 * 信息架构（两级递进）：
 *   学习 Tab（等级入口）→ 选定等级 → 内容选择页（发音/单词/表达/语法）→ 具体内容
 *
 * 为什么等级在前：
 *   学生的第一决策是「我现在该学哪个难度」，第二决策才是「学哪类内容」。
 *   等级固定之后，内容页就不需要再放等级筛选器了 —— 少一层选择，少一次犹豫。
 *
 * 这张卡同时是「水平进度区」：已通过的等级打勾、当前等级高亮、下一级可发起测试。
 * 等级解锁测试入口就在这里，不再藏在 v1 页深处。
 */

const LEVELS = ['A1', 'A2', 'B1', 'B2']

/* 每个等级的封面句：一句短法语 + 一句中文说清「这个级别能干什么」 */
const LEVEL_META = {
  A1: { line: 'Bonjour, un café !', desc: '活下来：点单、问路、打招呼', tint: '#7C99BE' },
  A2: { line: 'On se voit à midi ?', desc: '日常闲聊，约人见面', tint: '#5C7FA9' },
  B1: { line: 'Ça vaut le détour.', desc: '讲清一件事的来龙去脉', tint: '#3A6294' },
  B2: { line: "Je n'y avais pas pensé.", desc: '听懂言外之意', tint: '#17396B' },
}

Page({
  data: {
    loading: true,
    topPad: 80,
    levels: LEVELS,
    levelCards: [],
    userLevel: 'A1',
    nextLevel: '',
    summary: { streak: 0, totalLearned: 0, learnedToday: 0 },
  },

  onLoad() {
    const g = getApp().globalData
    this.setData({ topPad: g.statusBarHeight + g.navBarHeight })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.fetch()
  },

  async fetch() {
    const [profileRes, summaryRes] = await Promise.all([
      api.getUserProfile(),
      api.getTodaySummary(),
    ])

    const userLevel = (profileRes.code === 0 && profileRes.data.user && profileRes.data.user.level) || 'A1'
    const order = { A1: 0, A2: 1, B1: 2, B2: 3 }
    const curIdx = Math.max(0, order[userLevel] || 0)

    this.setData({
      loading: false,
      userLevel,
      nextLevel: curIdx < LEVELS.length - 1 ? LEVELS[curIdx + 1] : '',
      levelCards: LEVELS.map((code, i) => ({
        code,
        icon: levelIcon(code),          // 等级图标（4 刻度柱），徽章里与字母并排
        ...(LEVEL_META[code] || {}),
        state: i < curIdx ? 'done' : (i === curIdx ? 'current' : 'next'),
        stateText: i < curIdx ? '已通过' : (i === curIdx ? '当前水平' : '未解锁'),
        /* 只有当前水平与已通过的可直接进入；高于当前的一律加锁，需测试解锁 */
        actionable: i <= curIdx,
      })),
      summary: summaryRes.code === 0 ? summaryRes.data : this.data.summary,
    })
  },

  /**
   * 点等级卡：
   *   已通过 / 当前水平 → 进入该等级的内容选择页
   *   下一级（可测试） → 发起解锁测试
   *   更高级别（未解锁）→ 提示先过前一级
   */
  pickLevel(e) {
    const lv = e.currentTarget.dataset.lv
    const card = this.data.levelCards.filter((c) => c.code === lv)[0]
    if (!card) return

    if (card.state === 'next') {
      const order = { A1: 0, A2: 1, B1: 2, B2: 3 }
      const curIdx = Math.max(0, order[this.data.userLevel] || 0)
      const lvIdx = order[lv]
      /* 只有紧邻的下一级能测；跨级先提示 */
      if (lvIdx !== curIdx + 1) {
        wx.showToast({ title: '请先通过前一级的测试', icon: 'none' })
        return
      }
      wx.navigateTo({ url: `/pages/v1/v1?view=levelIntro&lv=${lv}` })
      return
    }

    wx.navigateTo({ url: `/pages/level-content/level-content?lv=${lv}` })
  },

  /* 底部「升级测试」按钮：测下一级 */
  goLevelTest() {
    if (!this.data.nextLevel) {
      wx.showToast({ title: '已经是最高等级了', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/v1/v1?view=levelIntro&lv=${this.data.nextLevel}` })
  },

  /* 复习入口：走 v1 页的复习视图 */
  goReviewAll() {
    wx.navigateTo({ url: '/pages/v1/v1?view=review' })
  },
})
