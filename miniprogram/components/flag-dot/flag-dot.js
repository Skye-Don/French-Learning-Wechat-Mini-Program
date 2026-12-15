/**
 * 地区旗帜（纯 CSS 绘制）
 *
 * 为什么不用 emoji：Windows 版微信开发者工具与部分安卓机不提供国旗 emoji 字形，
 * 🇫🇷 会退回成「FR」两个字母。用纯 view + 渐变绘制，任何环境表现一致。
 *
 * 支持：FR 法国 / QC 魁北克 / BE 比利时 / CH 瑞士
 */
Component({
  options: { addGlobalClass: true },
  properties: {
    code: { type: String, value: 'FR' },
    label: { type: String, value: '' },
    size: { type: String, value: 'md' }, // sm | md
  },
  data: { valid: true },
  observers: {
    code(v) {
      this.setData({ valid: ['FR', 'QC', 'BE', 'CH'].indexOf(v) > -1 })
    },
  },
})
