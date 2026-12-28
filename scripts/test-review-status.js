#!/usr/bin/env node
/**
 * V1.1.7 单层审核状态机单测
 *
 * 覆盖：
 *   1. 4 态定义（draft / pending / published / archived）在云端、mock、字典三处一致
 *   2. 审核三档决策：pass→published / return→draft / reject→archived
 *   3. 已发布语料的撤回(return)与归档(reject)
 *   4. 迁移映射：所有旧中间态 → pending，draft/published/archived 保持
 *   5. 无逐层推进：pass 一步到 published，不再经过中间态
 *
 * 不依赖 wx-server-sdk / 云环境，纯逻辑断言。
 */
'use strict'

const assert = require('assert')
const fs = require('fs')
const path = require('path')

let pass = 0
let fail = 0
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name) }
  catch (e) { fail++; console.log('  ✗ ' + name + '  → ' + e.message) }
}

const ROOT = path.join(__dirname, '..')

/* 审核决策：与 admin/index.js、mock.js 的 review 逻辑保持同一套规则 */
function decide(from, decision) {
  if (decision === 'return') return 'draft'
  if (decision === 'reject') return 'archived'
  return 'published'
}

/* 迁移映射：与 migrate-review-status.js 一致 */
const TO_PENDING = ['collected', 'authenticity_check', 'expert_review', 'culture_review', 'copyright_check']
const KEEP = ['draft', 'pending', 'published', 'archived']
function migrate(status) {
  if (TO_PENDING.indexOf(status) > -1) return 'pending'
  if (KEEP.indexOf(status) > -1) return status
  return 'pending' // 未知状态兜底
}

console.log('\n=== 1. 状态定义一致性 ===')
const adminSrc = fs.readFileSync(path.join(ROOT, 'cloudfunctions/admin/index.js'), 'utf8')
const mockSrc = fs.readFileSync(path.join(ROOT, 'miniprogram/services/mock.js'), 'utf8')
const dictSrc = fs.readFileSync(path.join(ROOT, 'miniprogram/utils/dict.js'), 'utf8')

t('云端 STATUS_FLOW 为 4 态', () => {
  assert(/const STATUS_FLOW = \['draft', 'pending', 'published', 'archived'\]/.test(adminSrc))
})
t('mock STATUS_FLOW 为 4 态', () => {
  assert(/const STATUS_FLOW = \['draft', 'pending', 'published', 'archived'\]/.test(mockSrc))
})
t('dict REVIEW_STATUS 只含 4 态（无旧码）', () => {
  const block = dictSrc.match(/const REVIEW_STATUS = \[([\s\S]*?)\]/)[1]
  const codes = [...block.matchAll(/code: '([^']+)'/g)].map((m) => m[1])
  assert.deepStrictEqual(codes, ['draft', 'pending', 'published', 'archived'])
})
t('dict REVIEW_STATUS_FR 同步 4 态', () => {
  const block = dictSrc.match(/const REVIEW_STATUS_FR = \{([\s\S]*?)\}/)[1]
  const codes = [...block.matchAll(/(\w+):/g)].map((m) => m[1])
  assert.deepStrictEqual(codes, ['draft', 'pending', 'published', 'archived'])
})

console.log('\n=== 2. 审核三档决策 ===')
t('pass：draft → published（一步，不逐层）', () => assert.strictEqual(decide('draft', 'pass'), 'published'))
t('pass：pending → published', () => assert.strictEqual(decide('pending', 'pass'), 'published'))
t('pass：任意态 → published（无中间态）', () => assert.strictEqual(decide('collected', 'pass'), 'published'))
t('return：pending → draft', () => assert.strictEqual(decide('pending', 'return'), 'draft'))
t('return：published → draft（撤回）', () => assert.strictEqual(decide('published', 'return'), 'draft'))
t('reject：pending → archived', () => assert.strictEqual(decide('pending', 'reject'), 'archived'))
t('reject：published → archived', () => assert.strictEqual(decide('published', 'reject'), 'archived'))
t('pass 不会落到 archived', () => assert.notStrictEqual(decide('draft', 'pass'), 'archived'))
t('return 不会落到 published', () => assert.notStrictEqual(decide('pending', 'return'), 'published'))

console.log('\n=== 3. 迁移映射 ===')
TO_PENDING.forEach((s) => {
  t(`${s} → pending`, () => assert.strictEqual(migrate(s), 'pending'))
})
t('draft 保持 draft', () => assert.strictEqual(migrate('draft'), 'draft'))
t('pending 保持 pending', () => assert.strictEqual(migrate('pending'), 'pending'))
t('published 保持 published', () => assert.strictEqual(migrate('published'), 'published'))
t('archived 保持 archived', () => assert.strictEqual(migrate('archived'), 'archived'))
t('未知状态兜底 pending', () => assert.strictEqual(migrate('weird_status'), 'pending'))

console.log('\n=== 4. 前端适配一致性 ===')
const listSrc = fs.readFileSync(path.join(ROOT, 'miniprogram/pages/admin/corpus-list/corpus-list.js'), 'utf8')
const editSrc = fs.readFileSync(path.join(ROOT, 'miniprogram/pages/admin/corpus-edit/corpus-edit.js'), 'utf8')
const wxmlSrc = fs.readFileSync(path.join(ROOT, 'miniprogram/pages/admin/corpus-list/corpus-list.wxml'), 'utf8')
t('列表 tab 含 pending / En attente', () => assert(/code: 'pending', label: 'En attente'/.test(listSrc)))
t('列表 tab 不含旧码 collected/expert_review', () => {
  assert(!/code: 'collected'/.test(listSrc) && !/code: 'expert_review'/.test(listSrc))
})
t('审核操作文案为「审核通过并发布」', () => assert(/审核通过并发布/.test(listSrc)))
t('编辑页提交审核写 pending', () => assert(/submit\('pending'/.test(editSrc)))
t('物理删除按钮仅 archived 可见', () => {
  assert(/wx:if="\{\{item.review_status === 'archived'\}\}"[\s\S]{0,400}Supprimer définitivement/.test(wxmlSrc))
})
t('Réviser 按钮非 archived 可见', () => {
  assert(/wx:if="\{\{item.review_status !== 'archived'\}\}"[\s\S]{0,400}Réviser/.test(wxmlSrc))
})

console.log(`\n结果：${pass} 通过 / ${fail} 失败\n`)
process.exit(fail ? 1 : 0)
