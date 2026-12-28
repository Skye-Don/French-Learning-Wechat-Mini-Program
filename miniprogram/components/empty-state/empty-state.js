Component({
  options: { addGlobalClass: true },
  properties: {
    icon: { type: String, value: '✦' },
    /* 图标图片路径（优先于 icon 文字）。
       传了 iconSrc 就渲染 <image>，没传才回落到 icon 文字，
       这样老调用方不用改，新页面可以直接用线性描边 PNG 图标。 */
    iconSrc: { type: String, value: '' },
    text: { type: String, value: '这里还什么都没有' },
    hint: { type: String, value: '' },
    actionText: { type: String, value: '' },
    /* large：复习空态等需要更醒目的场景，整体放大一档 */
    large: { type: Boolean, value: false },
  },
  methods: {
    onAction() {
      this.triggerEvent('action')
    },
  },
})
