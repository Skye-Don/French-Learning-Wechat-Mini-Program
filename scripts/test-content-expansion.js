#!/usr/bin/env node
/**
 * V1.1.4 内容扩充回归测试
 * 覆盖：语法数据、词卡 seed、TTS manifest、前端播放交互、上传脚本字段
 */
'use strict'
const fs = require('fs')
const path = require('path')
const ROOT = path.join(__dirname, '..')

let pass = 0, fail = 0
function ok(name, cond, detail) {
  if (cond) { pass++; console.log(`  ✓ ${name}`) }
  else { fail++; console.log(`  ✗ ${name}${detail ? ' — ' + detail : ''}`) }
}

console.log('\n=== V1.1.4 内容扩充回归测试 ===\n')

/* ---------- 1. 语法数据 ---------- */
console.log('[1] 语法数据')
const { GRAMMAR_DEMO } = require(path.join(ROOT, 'miniprogram/services/grammar-data.js'))
const byLv = {}
GRAMMAR_DEMO.forEach((g) => { byLv[g.lv] = (byLv[g.lv] || 0) + 1 })
ok('语法点总数 50', GRAMMAR_DEMO.length === 50, `实际 ${GRAMMAR_DEMO.length}`)
ok('A1 20 条', byLv.A1 === 20, `实际 ${byLv.A1}`)
ok('A2 20 条', byLv.A2 === 20, `实际 ${byLv.A2}`)
ok('B1/B2 各 5 条', byLv.B1 === 5 && byLv.B2 === 5)
ok('每条都有 exAudio 且与 ex 等长', GRAMMAR_DEMO.every((g) =>
  Array.isArray(g.exAudio) && g.exAudio.length === (g.ex || []).length))
ok('每条至少 2 个例句', GRAMMAR_DEMO.every((g) => (g.ex || []).length >= 2))
// CECR 关键语法点覆盖
const titles = GRAMMAR_DEMO.map((g) => g.t)
ok('A1 含否定句/疑问句/主有形容词', ['否定句', '疑问句', '主有形容词'].every((t) => titles.includes(t)))
ok('A2 含 imparfait/条件式/关系代词', ['未完成过去时', '条件式现在时', '关系代词'].every((t) => titles.includes(t)))

/* ---------- 2. 词卡 seed ---------- */
console.log('\n[2] 词卡 seed')
const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/seed/flashcards.json'), 'utf8'))
const cBy = {}
cards.forEach((c) => { const k = `${c.level}/${c.column}`; cBy[k] = (cBy[k] || 0) + 1 })
ok('词卡总数 530', cards.length === 530, `实际 ${cards.length}`)
ok('A1 word 196（原 76 + V1.1.5 补 120）', cBy['A1/word'] === 196, `实际 ${cBy['A1/word']}`)
ok('A2 word 76（原 76）', cBy['A2/word'] === 76, `实际 ${cBy['A2/word']}`)
ok('A1 phrase 130（原 30 + 上轮场景 60 + 本轮场景 40）', cBy['A1/phrase'] === 130, `实际 ${cBy['A1/phrase']}`)
ok('A2 phrase 70（原 30 + 本轮场景 40）', cBy['A2/phrase'] === 70, `实际 ${cBy['A2/phrase']}`)
// 新增卡字段完整（原有 seed 存在跨等级合理重复，如 un billet 在 A1/A2 释义不同，故只校验新增卡内唯一）
const fresh = cards.filter((c) => /^fa[12]-[wps](-|\d)/.test(c._id))
const freshLemmas = fresh.map((c) => c.lemma.trim().toLowerCase())
ok('新增卡 lemma 无重复', new Set(freshLemmas).size === freshLemmas.length,
  `重复 ${freshLemmas.length - new Set(freshLemmas).size} 条`)
ok('扩充卡 340 条（旧 140 + V1.1.5 新增 200）', fresh.length === 340, `实际 ${fresh.length}`)
ok('新增卡字段完整', fresh.every((c) => c._id && c.lemma && c.ipa && c.zh && c.level && c.column))

/* ---------- 3. TTS manifest ---------- */
console.log('\n[3] TTS manifest')
const mpath = path.join(ROOT, 'assets/audio-temp/manifest.json')
if (fs.existsSync(mpath)) {
  const m = JSON.parse(fs.readFileSync(mpath, 'utf8'))
  const grammar = m.grammar || []
  const newcards = (m.cards || []).filter((c) => /^fa[12]-[wp]\d/.test(c._id))  // 仅统计已有 TTS 音频的旧批
  ok('语法例句音频 ≥ 100 条', grammar.length >= 100, `实际 ${grammar.length}`)
  ok('语法例句记录字段完整', grammar.every((g) => g.lv && g.t && typeof g.idx === 'number' && g.ex && g.file))
  ok('已有 TTS 音频的扩充卡 140 条', newcards.length === 140, `实际 ${newcards.length}`)
  // 音频文件真实存在
  const audioDir = path.join(ROOT, 'assets/audio-temp')
  const gExist = grammar.filter((g) => fs.existsSync(path.join(audioDir, g.file))).length
  const cExist = newcards.filter((c) => fs.existsSync(path.join(audioDir, c.file))).length
  ok('语法例句音频文件都存在', gExist === grammar.length, `${gExist}/${grammar.length}`)
  ok('词卡音频文件都存在', cExist === newcards.length, `${cExist}/${newcards.length}`)
} else {
  ok('manifest 存在', false, '未找到')
}

/* ---------- 4. 前端播放交互 ---------- */
console.log('\n[4] 前端播放交互')
const gwxml = fs.readFileSync(path.join(ROOT, 'miniprogram/pages/module-grammar/module-grammar.wxml'), 'utf8')
const gjs = fs.readFileSync(path.join(ROOT, 'miniprogram/pages/module-grammar/module-grammar.js'), 'utf8')
const gwxss = fs.readFileSync(path.join(ROOT, 'miniprogram/app.wxss'), 'utf8')
ok('例句区有喇叭按钮', /catchtap="playExample"/.test(gwxml))
ok('喇叭用 exAudio[exIdx] 判空', /exAudio\[exIdx\]/.test(gwxml))
ok('JS 引入 audio 工具', /require\('\.\.\/\.\.\/utils\/audio'\)/.test(gjs))
ok('JS 有 playExample 方法', /playExample\(e\)/.test(gjs))
ok('JS 有 normalize 兼容老数据', /normalize\(g\)/.test(gjs))
ok('离开页面停止播放', /onUnload\(\)/.test(gjs) && /audioPlayer\.stop\(\)/.test(gjs))
ok('WXSS 有例句喇叭样式', /\.gex__spk/.test(gwxss))

/* ---------- 5. 上传脚本字段 ---------- */
console.log('\n[5] 上传/同步脚本')
const up = fs.readFileSync(path.join(ROOT, 'scripts/upload-audio.js'), 'utf8')
const sync = fs.readFileSync(path.join(ROOT, 'scripts/sync-content-a1a2.js'), 'utf8')
ok('上传脚本处理 grammar 段', /manifest\.grammar/.test(up))
ok('上传脚本回写 exAudio', /exAudio: filled/.test(up))
ok('同步脚本处理语法点', /grammar_points/.test(sync))
ok('同步脚本处理词卡', /flashcards/.test(sync))

console.log(`\n=== 结果：${pass} 通过 / ${fail} 失败 ===\n`)
process.exit(fail ? 1 : 0)
