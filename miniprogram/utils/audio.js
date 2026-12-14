/**
 * 音频播放工具
 *
 * 三类音频地址必须分开处理（这是本文件最关键的地方）：
 *
 *  1. 云存储 fileID：cloud://xxx
 *     InnerAudioContext.src 不支持该协议，必须先调 wx.cloud.getTempFileURL()
 *     换成 https 临时链接，否则报「音频加载失败」。
 *     临时链接有有效期（默认 2 小时），所以每次播放前取一次并缓存一段时间。
 *
 *  2. 网络直链：http(s)://...
 *     直接用。
 *
 *  3. 本地临时文件（录音刚录完的草稿）：
 *     Android 为 wxfile://tmp_xxx.mp3，iOS 为 http://tmp/xxx.mp3
 *     必须原样交给 InnerAudioContext，绝不能送进 getTempFileURL ——
 *     该接口只认 cloud://，传本地路径会直接返回 INVALID_PARAM。
 *
 * 用法：
 *   const player = require('../../utils/audio')
 *   player.play(cloudFileId, {
 *     onError: (msg) => {},
 *     onEnd: () => {},
 *   })
 */

const CACHE = {}          // fileID → { url, at }
const TTL = 90 * 60 * 1000  // 临时链接缓存 90 分钟（云端默认 2 小时有效）

let current = null        // 当前正在播放的 audio context
let playing = false       // 当前是否处于「播放中」状态

/* ---------- 地址类型判定 ---------- */

/** 本地临时文件（录音草稿）：wxfile://tmp_x.mp3 或 http://tmp/x.mp3 */
function isLocalTemp(path) {
  if (typeof path !== 'string') return false
  return (
    /^wxfile:\/\//i.test(path) ||
    /^file:\/\//i.test(path) ||
    /^https?:\/\/tmp\//i.test(path) ||
    // iOS 可能是 http://tmp/xxx.mp3?xxx 形式
    /^https?:\/\/tmp\/[^?]*\?/i.test(path)
  )
}

/** 云存储 fileID */
function isCloudFileId(path) {
  return typeof path === 'string' && /^cloud:\/\//i.test(path)
}

/* ---------- 错误文案映射 ----------
   直接把 err.errMsg 透给用户毫无意义（"INVALID_PARAM" 用户看不懂），
   这里按关键字翻译成人话。 */
function friendlyError(msg) {
  const m = String(msg || '')
  if (/INVALID_PARAM/i.test(m)) return '音频地址无效，请重新录制'
  if (/expire/i.test(m)) return '音频已过期，请重新加载'
  if (/not\s*found|404/i.test(m)) return '音频文件不存在，请重新上传'
  if (/network|timeout|fail\s*network/i.test(m)) return '网络异常，请检查网络'
  if (/denied|auth/i.test(m)) return '无权限访问该音频'
  return m || '音频加载失败'
}

/** 取可播放地址（带缓存） */
function resolveUrl(fileId) {
  return new Promise((resolve, reject) => {
    if (!fileId || typeof fileId !== 'string') {
      reject(new Error('缺少音频地址'))
      return
    }

    // 本地临时文件：原样返回，不进云端转换
    if (isLocalTemp(fileId)) {
      resolve(fileId)
      return
    }

    // 已经是 http(s) 直链，直接用
    if (/^https?:\/\//i.test(fileId)) {
      resolve(fileId)
      return
    }

    // 云存储 fileID：换临时链接
    if (!isCloudFileId(fileId)) {
      reject(new Error('无法识别的音频地址'))
      return
    }

    const hit = CACHE[fileId]
    if (hit && Date.now() - hit.at < TTL) {
      resolve(hit.url)
      return
    }

    if (!wx.cloud || !wx.cloud.getTempFileURL) {
      reject(new Error('当前环境不支持云存储临时链接'))
      return
    }

    wx.cloud.getTempFileURL({
      fileList: [fileId],
      success: (res) => {
        const item = (res.fileList && res.fileList[0]) || {}
        if (!item.tempFileURL) {
          reject(new Error(item.errMsg || '取临时链接失败'))
          return
        }
        CACHE[fileId] = { url: item.tempFileURL, at: Date.now() }
        resolve(item.tempFileURL)
      },
      fail: (err) => reject(new Error((err && err.errMsg) || '取临时链接失败')),
    })
  })
}


/**
 * 播放一段音频
 * @param {string} fileId 云存储 fileID / https 链接 / 本地临时文件路径
 * @param {object} opts { onError, onEnd, onStart }
 */
function play(fileId, opts = {}) {
  const { onError, onEnd, onStart } = opts

  return resolveUrl(fileId)
    .then((url) => {
      stop()
      const ctx = wx.createInnerAudioContext()
      current = ctx
      // 遵守静音键：教师端录音时手机常在静音，试听要有声
      try { ctx.obeyMuteSwitch = false } catch (e) { /* ignore */ }
      ctx.src = url
      ctx.onPlay(() => { playing = true; if (onStart) onStart() })
      ctx.onEnded(() => {
        playing = false
        if (onEnd) onEnd()
        stop()
      })
      ctx.onError((err) => {
        playing = false
        const raw = (err && err.errMsg) || ''
        // 临时链接过期是常见情况，清缓存后提示重试
        if (/fail|invalid|expire/i.test(raw)) {
          Object.keys(CACHE).forEach((k) => { delete CACHE[k] })
        }
        if (onError) onError(friendlyError(raw))
        stop()
      })
      ctx.play()
      return ctx
    })
    .catch((err) => {
      playing = false
      if (onError) onError(friendlyError(err.message))
      return null
    })
}


/** 暂停当前播放 */
function pause() {
  if (current && playing) {
    try { current.pause() } catch (e) { /* ignore */ }
    playing = false
  }
}

/** 继续播放 */
function resume() {
  if (current && !playing) {
    try { current.play() } catch (e) { /* ignore */ }
    playing = true
  }
}

/** 当前是否在播放 */
function isPlaying() {
  return playing
}

/** 停止当前播放 */
function stop() {
  playing = false
  if (current) {
    try { current.stop() } catch (e) { /* ignore */ }
    try { current.destroy() } catch (e) { /* ignore */ }
    current = null
  }
}

module.exports = { play, stop, pause, resume, isPlaying, resolveUrl }
