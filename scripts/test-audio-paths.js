/**
 * utils/audio.js 地址类型判定单元测试
 * 模拟真机各种路径（Android wxfile://、iOS http://tmp/、云存储 cloud://、网络直链），
 * 验证 resolveUrl 的分流是否正确 —— 尤其是本地临时路径绝不能进 getTempFileURL。
 */
'use strict'

const path = require('path')
const assert = require('assert')

// ---- 模拟 wx 环境 ----
let getTempCalls = []
global.wx = {
  cloud: {
    getTempFileURL({ fileList, success, fail }) {
      getTempCalls.push(fileList[0])
      // 真实接口只认 cloud://，其他一律返回 INVALID_PARAM
      if (!/^cloud:\/\//i.test(fileList[0])) {
        success({ fileList: [{ fileID: fileList[0], errMsg: 'INVALID_PARAM' }] })
        return
      }
      success({
        fileList: [{
          fileID: fileList[0],
          tempFileURL: 'https://cdn.example.com/' + fileList[0].split('/').pop(),
          code: 'SUCCESS',
        }],
      })
    },
  },
  createInnerAudioContext() {
    const ctx = {
      _src: '', _h: {},
      set src(v) { this._src = v },
      get src() { return this._src },
      onPlay(f) { this._h.play = f },
      onEnded(f) { this._h.ended = f },
      onError(f) { this._h.error = f },
      play() { this._h.play && this._h.play() },
      pause() {}, stop() {}, destroy() {},
    }
    return ctx
  },
  showToast() {},
}

const audio = require(path.join(__dirname, '..', 'miniprogram', 'utils', 'audio.js'))

async function main() {
  let pass = 0
  let total = 0
  const t = async (name, fn) => {
    total++
    try { await fn(); console.log(`  ✅ ${name}`); pass++ }
    catch (e) { console.log(`  ❌ ${name} → ${e.message}`) }
  }

  console.log('===== 1. 本地临时文件：绝不能进 getTempFileURL =====')
  const locals = [
    'wxfile://tmp_12345678.mp3',
    'http://tmp/abc123.mp3',
    'https://tmp/abc123.mp3',
    'http://tmp/abc123.mp3?token=xyz',
    'file:///var/mobile/tmp/abc.mp3',
  ]
  for (const p of locals) {
    await t(`本地路径原样返回：${p}`, async () => {
      getTempCalls = []
      const r = await audio.resolveUrl(p)
      assert.strictEqual(r, p, '应原样返回')
      assert.strictEqual(getTempCalls.length, 0, '不应调用 getTempFileURL')
    })
  }

  console.log('\n===== 2. 云存储 fileID：必须换取临时链接 =====')
  await t('cloud:// → https 临时链接', async () => {
    getTempCalls = []
    const r = await audio.resolveUrl('cloud://env-abc/audio/cards/card-f01.mp3')
    assert.ok(r.startsWith('https://'), '应返回 https 链接，实际: ' + r)
    assert.strictEqual(getTempCalls.length, 1, '应调用一次 getTempFileURL')
  })

  await t('同一 fileID 二次调用命中缓存（不再请求）', async () => {
    getTempCalls = []
    await audio.resolveUrl('cloud://env-abc/audio/cards/card-f01.mp3')
    assert.strictEqual(getTempCalls.length, 0, '应命中缓存，实际请求 ' + getTempCalls.length + ' 次')
  })

  console.log('\n===== 3. 网络直链：直通 =====')
  await t('https 直链原样返回', async () => {
    getTempCalls = []
    const r = await audio.resolveUrl('https://cdn.example.com/a.mp3')
    assert.strictEqual(r, 'https://cdn.example.com/a.mp3')
    assert.strictEqual(getTempCalls.length, 0)
  })

  console.log('\n===== 4. 非法输入应报错而非崩溃 =====')
  for (const bad of ['', null, undefined, 123, {}, 'not-a-url']) {
    await t(`非法输入应抛错：${JSON.stringify(bad)}`, async () => {
      getTempCalls = []
      let threw = false
      try { await audio.resolveUrl(bad) } catch (e) { threw = true }
      assert.ok(threw, '应抛出异常')
      assert.strictEqual(getTempCalls.length, 0, '不应调用 getTempFileURL')
    })
  }

  console.log('\n===== 5. 播放时错误文案要人话化 =====')
  await t('INVALID_PARAM → 中文提示', async () => {
    let msg = ''
    await audio.play('wxfile://tmp_x.mp3', { onError: (m) => { msg = m } })
    // 本地路径不会触发 resolveUrl 失败，这里验证 cloud 路径的失败文案
    let msg2 = ''
    await audio.play('weird-scheme://x', { onError: (m) => { msg2 = m } })
    assert.ok(msg2 && msg2 !== 'weird-scheme://x', '应给出可读文案，实际: ' + msg2)
    console.log(`     提示文案: "${msg2}"`)
  })

  console.log('\n===== 6. 本地录音能真正播放（src 正确） =====')
  await t('play(本地路径) 后 ctx.src 为原路径', async () => {
    let seen = null
    global.wx.createInnerAudioContext = () => {
      const ctx = {
        _src: '', _h: {},
        set src(v) { this._src = v },
        get src() { return this._src },
        onPlay(f) { this._h.play = f },
        onEnded(f) { this._h.ended = f },
        onError(f) { this._h.error = f },
        play() { seen = this._src; this._h.play && this._h.play() },
        pause() {}, stop() {}, destroy() {},
      }
      return ctx
    }
    const p = 'wxfile://tmp_abc.mp3'
    await audio.play(p)
    assert.strictEqual(seen, p, 'src 应为原始本地路径，实际: ' + seen)
  })

  console.log(`\n通过 ${pass}/${total}`)
  console.log(pass === total ? '✅ 全部通过' : '❌ 有失败项')
  if (pass < total) process.exit(1)
}

main().catch((e) => { console.error(e); process.exit(1) })
