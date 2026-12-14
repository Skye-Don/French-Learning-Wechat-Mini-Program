/**
 * 环境配置 —— 全工程唯一的开关文件
 *
 * cloudEnvId: 云开发环境 ID。
 *   - 留空 ''  → 走本地 Mock，界面与交互完整可用，数据存在本机（仅调试期）
 *   - 填入真实 ID → 自动切到 CloudBase 云函数 + 云数据库，代码零改动
 *
 * useMock 与 cloudEnvId 联动，不需要手动改。
 */
const cloudEnvId = 'skyeapp-d4g7ivrabe7822734'

module.exports = {
  cloudEnvId,
  useMock: !cloudEnvId,
  appName: 'FrancEtude 法语小站',
  // 后台入口口令（仅 Mock 演示模式的前端门禁，非真实口令）。
  // 真云模式下口令与角色的映射在云函数环境变量里（FR_ADMIN_SUPER_PW / FR_ADMIN_PW），
  // 前端不硬编码真实口令，这里只放演示占位值。
  adminEntryPassword: 'DEMO_BONJOUR',
}
