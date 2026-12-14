#!/usr/bin/env node
/**
 * check-wxml.js —— WXML 标签配对检查（栈式解析）
 *
 * 用法：node scripts/check-wxml.js [目录]
 * 默认检查 miniprogram/ 下所有 .wxml
 */
'use strict'

const fs = require('fs')
const path = require('path')

/* 微信原生里按自闭合处理的标签 */
const SELF_CLOSING = new Set([
  'image', 'input', 'icon', 'progress', 'slider', 'switch', 'camera',
  'live-player', 'live-pusher', 'map', 'web-view', 'ad', 'official-account',
  'open-data', 'functional-page-navigator', 'audio', 'br', 'import', 'include',
])

function checkFile(file) {
  const src = fs.readFileSync(file, 'utf8')
  const errs = []
  const stack = []
  const re = /<\/?([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g
  let m
  let line = 1
  let last = 0

  const lineOf = (idx) => src.slice(0, idx).split('\n').length

  while ((m = re.exec(src)) !== null) {
    const [full, tag, attrs, slash] = m
    line = lineOf(m.index)
    const closing = full.startsWith('</')

    if (closing) {
      const top = stack.pop()
      if (!top) {
        errs.push(`第 ${line} 行：</${tag}> 没有对应的开标签`)
      } else if (top.tag !== tag) {
        errs.push(`第 ${line} 行：</${tag}> 与第 ${top.line} 行的 <${top.tag}> 不匹配`)
        stack.push(top) // 放回去，继续报更多错
      }
      continue
    }

    /* 自闭合 <tag /> */
    if (slash === '/') continue

    /* WXS 模块里的 < 会被当标签，需跳过脚本块 */
    if (tag === 'wxs') {
      /* <wxs module="x"> ... </wxs> 内容原样跳到 </wxs> */
      const end = src.indexOf('</wxs>', m.index)
      if (end === -1) {
        errs.push(`第 ${line} 行：<wxs> 缺少 </wxs>`)
        break
      }
      re.lastIndex = end + 6
      continue
    }

    if (SELF_CLOSING.has(tag)) continue

    stack.push({ tag, line })
  }

  stack.forEach((s) => errs.push(`第 ${s.line} 行：<${s.tag}> 未闭合`))
  return errs
}

function walk(dir, out = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (e.name === 'node_modules') return
      walk(p, out)
    } else if (e.name.endsWith('.wxml')) {
      out.push(p)
    }
  })
  return out
}

const ROOT = path.resolve(__dirname, '..')
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'miniprogram')
const files = walk(target)

let bad = 0
files.forEach((f) => {
  const errs = checkFile(f)
  if (errs.length) {
    bad++
    console.log(`\n❌ ${path.relative(ROOT, f)}`)
    errs.forEach((e) => console.log('   ' + e))
  }
})

if (bad === 0) {
  console.log(`✅ 全部 WXML 标签配对正确（共 ${files.length} 个文件）`)
} else {
  console.log(`\n共 ${bad} 个文件存在问题（共检查 ${files.length} 个）`)
  process.exit(1)
}
