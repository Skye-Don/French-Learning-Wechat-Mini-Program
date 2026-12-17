Component({
  data: {
    selected: 0,
    /* 每个 tab 两枚图标：icon（灰，未选中）/ iconOn（深蓝，选中）。
       微信小程序 <image> 不做 @2x/@3x 自动解析，统一引用 @3x 物理文件，
       显示尺寸由 custom-tab-bar/index.wxss 的 .tab__ico 控制。 */
    list: [
      { pagePath: '/pages/index/index', text: '首页', sub: 'Accueil', icon: '/assets/icons/tab/icon-tab-home@3x.png', iconOn: '/assets/icons/tab/icon-tab-home-on@3x.png' },
      { pagePath: '/pages/study/study', text: '学习', sub: 'Étude', icon: '/assets/icons/tab/icon-tab-study@3x.png', iconOn: '/assets/icons/tab/icon-tab-study-on@3x.png' },
      { pagePath: '/pages/corpus/corpus', text: '语料', sub: 'Corpus', icon: '/assets/icons/tab/icon-tab-corpus@3x.png', iconOn: '/assets/icons/tab/icon-tab-corpus-on@3x.png' },
      { pagePath: '/pages/profile/profile', text: '我的', sub: 'Moi', icon: '/assets/icons/tab/icon-tab-profile@3x.png', iconOn: '/assets/icons/tab/icon-tab-profile-on@3x.png' },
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
