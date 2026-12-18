const api = require('../../services/api')

/**
 * 内容选择页 —— 选定等级后进入（V1.1.3）
 *
 * 这是两级结构的第二层：等级已固定，这里只回答「学哪类内容」。
 * 四个模块：发音（A1 专属）/ 背单词 / 学表达 / 学语法。
 * 语法所有等级都有；发音只在 A1 出现（其它等级是可复习的基础，不重复占位）。
 */

const LEVEL_META = {
  A1: { line: 'Bonjour, un café !', desc: '活下来：点单、问路、打招呼', tint: '#7C99BE' },
  A2: { line: 'On se voit à midi ?', desc: '日常闲聊，约人见面', tint: '#5C7FA9' },
  B1: { line: 'Ça vaut le détour.', desc: '讲清一件事的来龙去脉', tint: '#3A6294' },
  B2: { line: "Je n'y avais pas pensé.", desc: '听懂言外之意', tint: '#17396B' },
}

Page({
  data: {
    topPad: 80,
    level: 'A1',
    meta: LEVEL_META.A1,
    modules: [],
    counts: { word: 0, phrase: 0 },
    grammarCount: 0,
    loading: true,
  },

  onLoad(options) {
    const g = getApp().globalData
    const lv = options.lv || 'A1'
    this.setData({
      topPad: g.statusBarHeight + g.navBarHeight,
      level: lv,
      meta: LEVEL_META[lv] || LEVEL_META.A1,
    })
    this.fetch()
  },

  async fetch() {
    const lv = this.data.level
    const [cardsRes, grammarRes] = await Promise.all([
      api.getModuleCards('', lv),
      api.getGrammarPoints(lv),
    ])

    const list = cardsRes.code === 0 ? (cardsRes.data.list || []) : []
    const counts = { word: 0, phrase: 0 }
    list.forEach((c) => { counts[c.column] = (counts[c.column] || 0) + 1 })
    const grammarCount = grammarRes.code === 0 && Array.isArray(grammarRes.data) ? grammarRes.data.length : 0

    /* 发音只在 A1 出现 */
    const modules = [
      {
        key: 'pronunciation',
        icon: '/assets/icons/module/icon-module-pronunciation-on@3x.png',
        title: '发音',
        zh: 'Prononciation',
        desc: '26 个字母 + 33 条组合音规则',
        count: '点一下就发音',
        tint: '#17396B',
        a1Only: true,
      },
      {
        key: 'words',
        icon: '/assets/icons/module/icon-module-words-on@3x.png',
        title: '背单词',
        zh: 'Mots',
        desc: '闪卡 · 翻转记忆',
        count: `${counts.word || 0} 张`,
        tint: '#2A5AA0',
      },
      {
        key: 'phrases',
        icon: '/assets/icons/module/icon-module-phrases-on@3x.png',
        title: '学表达',
        zh: 'Expressions',
        desc: '地道表达 · 整句记忆',
        count: `${counts.phrase || 0} 条`,
        tint: '#4A7BB7',
      },
      {
        key: 'grammar',
        icon: '/assets/icons/module/icon-module-grammar-on@3x.png',
        title: '学语法',
        zh: 'Grammaire',
        desc: '讲解 + 例句 + 练习',
        count: `${grammarCount} 个语法点`,
        tint: '#55708F',
      },
    ].filter((m) => !(m.a1Only && lv !== 'A1'))

    this.setData({ loading: false, modules, counts, grammarCount })
  },

  goModule(e) {
    const key = e.currentTarget.dataset.key
    const lv = this.data.level
    const map = {
      pronunciation: '/pages/module-pronunciation/module-pronunciation',
      words: '/pages/module-words/module-words',
      phrases: '/pages/module-phrases/module-phrases',
      grammar: '/pages/module-grammar/module-grammar',
    }
    const url = map[key]
    if (!url) return
    /* 等级作为参数传下去 —— 模块页内部不再有等级筛选 */
    wx.navigateTo({ url: `${url}?lv=${lv}` })
  },

  goBack() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/study/study' })
    }
  },
})
