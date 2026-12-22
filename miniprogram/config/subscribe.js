/**
 * 一次性订阅消息配置
 *
 * 微信订阅消息「一次性订阅」机制：用户每授权一次，小程序获得一条下发额度；
 * 用掉后需再次授权。因此这里只放模板 ID，额度与授权状态由云端记录。
 *
 * 【上线必做】
 *   1. mp.weixin.qq.com → 功能 → 订阅消息 → 公共模板库，选一个提醒类模板
 *      （或自建模板），拿到模板 ID（形如 xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx）。
 *   2. 把下面的 PLACEHOLDER 替换成真实模板 ID。
 *   3. 模板里的关键词字段名（如 thing1 / time2）要和服务端 remind 云函数
 *      下发时的 data 键一致，否则真机推送会报「模板参数不匹配」。
 *
 * 占位符状态（TEMPLATE_ID 仍是 PLACEHOLDER）下：前端授权流程会正常走通，
 * 但不会真正请求微信授权（避免真机报 template id 非法），仅本地保存设置，
 * 方便在无模板 ID 的测试阶段验收 UI 与开关流程。
 */
const TEMPLATE_ID = 'PLACEHOLDER_REPLACE_WITH_REAL_TEMPLATE_ID'

const isConfigured = () =>
  !!TEMPLATE_ID && TEMPLATE_ID !== 'PLACEHOLDER_REPLACE_WITH_REAL_TEMPLATE_ID'

module.exports = { TEMPLATE_ID, isConfigured }
