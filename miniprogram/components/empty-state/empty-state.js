Component({
  options: { addGlobalClass: true },
  properties: {
    icon: { type: String, value: '✦' },
    text: { type: String, value: '这里还什么都没有' },
    hint: { type: String, value: '' },
    actionText: { type: String, value: '' },
  },
  methods: {
    onAction() {
      this.triggerEvent('action')
    },
  },
})
