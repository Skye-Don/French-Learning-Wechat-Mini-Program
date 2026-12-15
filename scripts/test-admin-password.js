/**
 * 教师端口令端到端验证：直接调用线上 admin 云函数的 whoami，
 * 确认 super 口令 → super_admin、admin 口令 → admin、错误口令 → 403。
 * 真实口令不在仓库里，由环境变量 FR_ADMIN_SUPER_PW / FR_ADMIN_PW 提供。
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

async function callAdmin(password) {
  const res = await app.callFunction({
    name: 'admin',
    data: { action: 'whoami', password },
  })
  return res.result
}

async function main() {
  console.log('环境:', KEY.envId)
  const superPw = process.env.FR_ADMIN_SUPER_PW || ''
  const adminPw = process.env.FR_ADMIN_PW || ''
  if (!superPw || !adminPw) {
    console.log('⚠️ 未设置 FR_ADMIN_SUPER_PW / FR_ADMIN_PW 环境变量，跳过真实口令 E2E。')
    console.log('   用法：FR_ADMIN_SUPER_PW=xxx FR_ADMIN_PW=yyy node scripts/test-admin-password.js')
    return
  }
  const cases = [
    [superPw, 'super_admin'],
    [adminPw, 'admin'],
    ['wrongpw', null],
    ['', null],
  ]
  let pass = 0
  for (const [pw, expectRole] of cases) {
    let r
    try {
      r = await callAdmin(pw)
    } catch (e) {
      console.log(`  口令 "${pw}" → 调用异常: ${String(e.message || e).slice(0, 100)}`)
      continue
    }
    const role = r && r.data && r.data.role
    const ok = expectRole ? role === expectRole : (r && r.code !== 0)
    if (ok) pass++
    console.log(`  口令 "${pw || '(空)'}" → code=${r && r.code} role=${role || '-'} msg=${(r && r.message) || '-'}  ${ok ? '✅' : '❌ 期望 role=' + expectRole}`)
    if (ok && role) {
      const caps = (r.data.caps || []).length
      console.log(`      权限项 ${caps} 条：${(r.data.caps || []).slice(0, 6).join(', ')}${caps > 6 ? ' …' : ''}`)
    }
  }
  console.log(`\n通过 ${pass}/${cases.length}`)
  if (pass < cases.length) {
    console.log('❌ 线上口令校验未完全通过 —— 需要重新部署 admin 云函数')
    process.exit(1)
  }
  console.log('✅ 线上口令校验全部通过')
}

main().catch((e) => { console.error(e); process.exit(1) })
