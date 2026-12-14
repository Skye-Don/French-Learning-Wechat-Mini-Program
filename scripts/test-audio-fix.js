/**
 * utils/audio.js 逻辑验证：模拟小程序 wx.cloud 环境，
 * 验证 cloud:// fileID 能正确换成临时链接并播放，http 直链能直通。
 */
'use strict'

const path = require('path')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()
function loadSDK() {
  for (const c of [
    '@cloudbase/node-sdk',
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'node_modules', '@cloudbase', 'node-sdk'),
  ]) { try { return require(c) } catch (e) { /* next */ } }
  throw new Error('找不到 @cloudbase/node-sdk')
}
const tcb = loadSDK()
const app = tcb.init({
  env: KEY.envId, secretId: KEY.secretId, secretKey: KEY.secretKey, region: KEY.region,
})
const db = app.database()

// ---- 模拟小程序全局 wx ----
let played = []
let stopped = 0
global.wx = {
  cloud: {
    getTempFileURL({ fileList, success, fail }) {
      app.getTempFileURL({ fileList })
        .then((res) => success(res))
        .catch((e) => fail({ errMsg: e.message }))
    },
  },
  createInnerAudioContext() {
    const ctx = {
      _src: '', _handlers: {},
      set src(v) { this._src = v },
      get src() { return this._src },
      onPlay(f) { this._handlers.play = f },
      onEnded(f) { this._handlers.ended = f },
      onError(f) { this._handlers.error = f },
      play() {
        played.push(this._src)
        // 真实校验：真的去请求一下
        fetch(this._src).then((r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status)
          return r.arrayBuffer()
        }).then((buf) => {
          console.log(`   ▶ 播放成功 HTTP 200 · ${buf.byteLength} 字节 · src=${this._src.slice(0, 78)}…`)
        }).catch((e) => {
          console.log(`   ✗ 播放失败 ${e.message}`)
          if (this._handlers.error) this._handlers.error({ errMsg: e.message })
        })
      },
      pause() {}, stop() { stopped++ }, destroy() {},
    }
    return ctx
  },
  showToast() {},
}

const audio = require(path.join(__dirname, '..', 'miniprogram', 'utils', 'audio.js'))

async function main() {
  console.log('===== 1. 闪卡：cloud:// fileID → 临时链接 → 播放 =====')
  const cards = await db.collection('flashcards').limit(3).get()
  for (const c of cards.data || []) {
    console.log(`  卡片 ${c._id} (${c.front || c.word || ''})`)
    audio.play(c.audio, { onError: (m) => console.log('   ✗ onError:', m) })
    await new Promise((r) => setTimeout(r, 2500))
  }

  console.log('\n===== 2. 发音规则：cloud:// fileID → 临时链接 → 播放 =====')
  const rules = await db.collection('pronunciation_rules').limit(2).get()
  for (const r of rules.data || []) {
    console.log(`  规则 ${r.key} (${r.g})`)
    audio.play(r.audio, { onError: (m) => console.log('   ✗ onError:', m) })
    await new Promise((r2) => setTimeout(r2, 2500))
  }

  console.log('\n===== 3. 缓存命中（同一 fileID 再播一次，应直接用缓存） =====')
  const c0 = cards.data[0]
  const t0 = Date.now()
  const url = await audio.resolveUrl(c0.audio)
  console.log(`  resolveUrl 耗时 ${Date.now() - t0}ms（缓存命中应 <5ms）`)
  console.log(`  拿到: ${url.slice(0, 78)}…`)

  console.log('\n===== 4. http 直链应直通 =====')
  const direct = await audio.resolveUrl('https://example.com/a.mp3')
  console.log(`  直链返回: ${direct}`)

  console.log('\n===== 5. 空值应报错 =====')
  try {
    await audio.resolveUrl('')
    console.log('  ✗ 应该抛错但没有')
  } catch (e) {
    console.log(`  ✅ 正确抛错: ${e.message}`)
  }

  console.log('\n===== 统计 =====')
  console.log(`  播放次数: ${played.length}  停止次数: ${stopped}`)
  console.log(`  所有 src 都是 https: ${played.every((s) => s.startsWith('https://'))}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
