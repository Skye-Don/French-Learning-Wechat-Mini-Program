Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '首页', sub: 'Accueil' },
      { pagePath: '/pages/study/study', text: '学习', sub: 'Étude' },
      { pagePath: '/pages/corpus/corpus', text: '语料', sub: 'Corpus' },
      { pagePath: '/pages/profile/profile', text: '我的', sub: 'Moi' },
    ],
  },
  methods: {
    onSwitch(e) {
      const { index, path } = e.currentTarget.dataset
      if (index === this.data.selected) return
      wx.switchTab({ url: path })
    },
  },
})
