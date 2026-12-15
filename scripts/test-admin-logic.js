/**
 * 验证 admin 云函数的口令判定逻辑（本地单元级，模拟不同 OPENID 场景）。
 * 直接 require 线上部署的同一份 index.js 源码，注入假的 wx-server-sdk。
 * 口令从环境变量读取，测试用占位值，仓库里不含真实口令。
 */
'use strict'

// 测试专用占位口令 —— 必须在 require 云函数之前注入环境变量
process.env.FR_ADMIN_SUPER_PW = 'TEST_SUPER_PW'
process.env.FR_ADMIN_PW = 'TEST_ADMIN_PW'
const T_SUPER = process.env.FR_ADMIN_SUPER_PW
const T_ADMIN = process.env.FR_ADMIN_PW

const path = require('path')
const Module = require('module')
const assert = require('assert')

const ADMIN_DIR = path.join(__dirname, '..', 'cloudfunctions', 'admin')

// ---- 注入假的 wx-server-sdk ----
const fakeCloud = {
  DYNAMIC_CURRENT_ENV: 'test',
  init() {},
  getWXContext() { return global.__TEST_OPENID__ ? { OPENID: global.__TEST_OPENID__ } : { OPENID: '' } },
  database() {
    return {
      command: {},
      collection() {
        return {
          where() { return this },
          limit() { return this },
          doc() { return this },
          orderBy() { return this },
          skip() { return this },
          async get() { return { data: [] } },
          async count() { return { total: 0 } },
          async remove() { return { deleted: 0 } },
          async update() { return { updated: 0 } },
          async add() { return { id: 'x' } },
        }
      },
    }
  },
}

const origResolve = Module._resolveFilename
Module._resolveFilename = function (request, ...rest) {
  if (request === 'wx-server-sdk') return 'wx-server-sdk'
  return origResolve.call(this, request, ...rest)
}
const origLoad = Module._load
Module._load = function (request, ...rest) {
  if (request === 'wx-server-sdk') return fakeCloud
  return origLoad.call(this, request, ...rest)
}

const admin = require(path.join(ADMIN_DIR, 'index.js'))

async function run() {
  const cases = [
    { name: '有 OPENID + 正确口令 super', openid: 'ou_test', pw: T_SUPER, expectCode: 0, expectRole: 'super_admin' },
    { name: '有 OPENID + 正确口令 admin', openid: 'ou_test', pw: T_ADMIN, expectCode: 0, expectRole: 'admin' },
    { name: '有 OPENID + 错误口令', openid: 'ou_test', pw: 'nope', expectCode: 403, expectRole: null },
    { name: '有 OPENID + 空口令（users 表无此角色）', openid: 'ou_test', pw: '', expectCode: 403, expectRole: null },
    { name: '无 OPENID + 正确口令 super（关键场景）', openid: '', pw: T_SUPER, expectCode: 0, expectRole: 'super_admin' },
    { name: '无 OPENID + 正确口令 admin（关键场景）', openid: '', pw: T_ADMIN, expectCode: 0, expectRole: 'admin' },
    { name: '无 OPENID + 错误口令', openid: '', pw: 'bad', expectCode: 403, expectRole: null },
    { name: '无 OPENID + 空口令', openid: '', pw: '', expectCode: 401, expectRole: null },
    { name: '原型污染尝试 constructor', openid: '', pw: 'constructor', expectCode: 403, expectRole: null },
    { name: '原型污染尝试 toString', openid: '', pw: 'toString', expectCode: 403, expectRole: null },
    { name: '原型污染尝试 __proto__', openid: '', pw: '__proto__', expectCode: 403, expectRole: null },
    { name: '口令带前后空格（应失败，不做 trim）', openid: '', pw: ' ' + T_SUPER + ' ', expectCode: 403, expectRole: null },
    { name: '口令类型为数字（非字符串，应被拒）', openid: '', pw: 123456, expectCode: 403, expectRole: null },
  ]

  let pass = 0
  for (const c of cases) {
    global.__TEST_OPENID__ = c.openid
    let r
    try {
      r = await admin.main({ action: 'whoami', password: c.pw })
    } catch (e) {
      console.log(`  ❌ ${c.name} → 抛异常: ${e.message}`)
      continue
    }
    const role = r && r.data && r.data.role
    const okCode = r && r.code === c.expectCode
    const okRole = c.expectRole ? role === c.expectRole : !role
    const ok = okCode && okRole
    if (ok) pass++
    console.log(`  ${ok ? '✅' : '❌'} ${c.name}`)
    console.log(`       → code=${r && r.code} role=${role || '-'} msg=${(r && r.message) || '-'}`)
  }

  console.log(`\n通过 ${pass}/${cases.length}`)
  if (pass !== cases.length) process.exit(1)
  console.log('✅ 口令判定逻辑全部符合预期')
}

run().catch((e) => { console.error(e); process.exit(1) })
