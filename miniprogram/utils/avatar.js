/**
 * 头像工具 —— 解决微信 chooseAvatar 临时路径失效的问题
 *
 * 背景：
 *   微信「头像昵称填写能力」(open-type="chooseAvatar") 回调给的 avatarUrl
 *   是**本地临时文件路径**（形如 wxfile://tmp_xxx / http://tmp/xxx），
 *   只在当前会话有效，**小程序重启后就失效了**。
 *   如果直接把这个临时路径存进数据库，「我的」页的 <image> 必然加载不出来。
 *
 * 方案：
 *   1. 选完头像立刻 wx.cloud.uploadFile 上传到云存储 → 拿到 fileID（cloud://...），永久有效；
 *   2. 数据库只存 fileID；
 *   3. 渲染时把 fileID 通过 wx.cloud.getTempFileURL() 换成可渲染的临时链接。
 *
 * 同时兼容三种来源，任何一种都能正常显示：
 *   - cloud://...      → 云存储 fileID，走 getTempFileURL 转换
 *   - http(s)://...    → 网络直链，直接用
 *   - wxfile:// / http://tmp/  → 本地临时路径（本次会话内有效），直接用
 */

/** 是否是云存储 fileID */
function isCloudFileId(path) {
  return typeof path === 'string' && /^cloud:\/\//i.test(path)
}

/** 是否是本地临时文件路径（微信临时文件） */
function isLocalTemp(path) {
  return (
    /^wxfile:\/\//i.test(path) ||
    /^file:\/\//i.test(path) ||
    /^https?:\/\/tmp\//i.test(path)
  )
}

/**
 * 把本地临时头像上传到云存储，返回 fileID。
 * 失败时返回空字符串（调用方应保留原值，不要写坏数据）。
 *
 * @param {string} tempPath 本地临时文件路径
 * @returns {Promise<string>} 云存储 fileID，失败返回 ''
 */
async function uploadAvatar(tempPath) {
  if (!tempPath) return ''
  // 已经是云存储 fileID 或网络直链就不用再传
  if (isCloudFileId(tempPath) || /^https?:\/\//i.test(tempPath)) return tempPath

  if (!wx.cloud) return ''
  try {
    const ext = (tempPath.match(/\.([a-zA-Z0-9]+)(?:\?|$)/) || [])[1] || 'png'
    const cloudPath = `avatar/${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`
    const res = await wx.cloud.uploadFile({ cloudPath, filePath: tempPath })
    return res.fileID || ''
  } catch (e) {
    console.error('[avatar] 上传云存储失败', e)
    return ''
  }
}

/**
 * 把数据库里存的头像值转成 <image> 能直接渲染的 URL。
 * 已是 http(s) 或本地临时路径 → 原样返回；云存储 fileID → 换临时链接。
 *
 * @param {string} value 数据库里的 avatarUrl
 * @returns {Promise<string>} 可渲染 URL，无可用头像时返回 ''
 */
async function resolveAvatarUrl(value) {
  if (!value) return ''
  if (isLocalTemp(value)) return value
  if (/^https?:\/\//i.test(value)) return value
  if (!isCloudFileId(value)) return ''

  if (!wx.cloud) return ''
  try {
    const res = await wx.cloud.getTempFileURL({ fileList: [value] })
    const item = (res.fileList || [])[0]
    return (item && item.tempFileURL) || ''
  } catch (e) {
    console.error('[avatar] 获取临时链接失败', e)
    return ''
  }
}

module.exports = {
  isCloudFileId,
  isLocalTemp,
  uploadAvatar,
  resolveAvatarUrl,
}
