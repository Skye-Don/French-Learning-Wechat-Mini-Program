/**
 * 等级图标映射（A1 / A2 / B1 / B2）
 *
 * 资源：miniprogram/assets/icons/level/icon-level-<code>@3x.png
 * 语义：4 根递进刻度柱，实心柱数 = 等级序号
 *       （A1 一根 / A2 两根 / B1 三根 / B2 四根），每级配专属描边色，
 *       与 app.wxss 里 --lv-a1-fg … --lv-b2-fg 的色阶一致。
 *
 * 注意两点：
 * 1) 微信小程序 <image> 不会像 iOS/Android 那样自动解析 @2x/@3x，
 *    所以这里统一引用 @3x 物理文件，实际显示尺寸完全由 WXSS 控制。
 * 2) 图标是「进度语义」，字母是「等级语义」，两者都要保留：
 *    只放图标用户认不出是哪个等级，只放字母又回到了纯文字。
 */

/** 等级 → 图标路径 */
const LEVEL_ICON = {
  A1: '/assets/icons/level/icon-level-a1@3x.png',
  A2: '/assets/icons/level/icon-level-a2@3x.png',
  B1: '/assets/icons/level/icon-level-b1@3x.png',
  B2: '/assets/icons/level/icon-level-b2@3x.png',
}

/**
 * 取等级图标路径
 * @param {string} code 等级代码（A1/A2/B1/B2）
 * @returns {string} 图标路径；未知等级回落到 A1，避免渲染空图
 */
function levelIcon(code) {
  return LEVEL_ICON[code] || LEVEL_ICON.A1
}

module.exports = { LEVEL_ICON, levelIcon }
