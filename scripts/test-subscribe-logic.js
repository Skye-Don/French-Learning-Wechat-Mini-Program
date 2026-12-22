#!/usr/bin/env node
/**
 * 订阅消息逻辑专项测试（V1.1.7）
 * 覆盖：北京时间换算、5 分钟命中窗口（含跨零点）、模板 ID 占位判断。
 */
'use strict'
const path = require('path')
const { beijingParts, inWindow, isConfigured } = require(path.join(
  __dirname, '..', 'cloudfunctions', 'reminder', 'logic'
))

let pass = 0
let fail = 0
function eq(name, got, want) {
  if (got === want) { pass++; console.log('  ✓', name) }
  else { fail++; console.log('  ✗', name, 'got=', got, 'want=', want) }
}

console.log('\n[1] 北京时间换算')
{
  // UTC 12:00 → 北京 20:00
  const r = beijingParts(new Date('2026-12-20T12:00:00Z'))
  eq('UTC12:00→北京20:00', r.hm, '20:00')
  eq('日期不变', r.date, '2026-12-20')
  // UTC 16:30 → 北京 00:30（次日）
  const r2 = beijingParts(new Date('2026-12-20T16:30:00Z'))
  eq('UTC16:30→北京00:30', r2.hm, '00:30')
  eq('跨日 +1', r2.date, '2026-12-21')
}

console.log('\n[2] 5 分钟命中窗口')
{
  eq('恰好命中', inWindow('20:00', '20:00'), true)
  eq('窗口内+4分', inWindow('20:04', '20:00'), true)
  eq('窗口外+5分', inWindow('20:05', '20:00'), false)
  eq('提前1分不命中', inWindow('19:59', '20:00'), false)
  eq('跨零点命中', inWindow('00:02', '00:00'), true)
  eq('跨零点外', inWindow('23:58', '00:00'), false)
  eq('非法时间', inWindow('bad', '20:00'), false)
  eq('多5分钟窗口也命中', inWindow('20:09', '20:05'), true)
}

console.log('\n[3] 模板 ID 占位判断')
{
  eq('占位符=未配置', isConfigured('PLACEHOLDER_REPLACE_WITH_REAL_TEMPLATE_ID'), false)
  eq('空串=未配置', isConfigured(''), false)
  eq('真实ID=已配置', isConfigured('abc-123-def'), true)
}

console.log(`\n结果：${pass} 通过 / ${fail} 失败`)
process.exit(fail ? 1 : 0)
