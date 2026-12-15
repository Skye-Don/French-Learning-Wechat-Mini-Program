#!/usr/bin/env node
/**
 * 删除所有现有用户及其学习数据 —— 让用户以全新账号进入 V1。
 * 删除后下次微信登录由 auth/ensureUser 自动重建（level=A1）。
 * 复用 sync-cloud.js 的云连接方式（密钥从 cloud-key.js 读取）。
 */
'use strict'
const path = require('path')
const { loadCloudKey } = require('./cloud-key')

const KEY = loadCloudKey()

function loadSDK() {
  const candidates = [
    '@cloudbase/node-sdk',
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'node_modules', '@cloudbase', 'node-sdk'),
  ]
  for (const c of candidates) {
    try { return require(c) } catch (e) { /* next */ }
  }
  throw new Error('找不到 @cloudbase/node-sdk，请在 scripts/ 目录执行 npm install')
}

const tcb = loadSDK()
// node-sdk 不读自定义配置文件，必须显式传密钥值
const app = tcb.init({
  env: KEY.envId,
  secretId: KEY.secretId,
  secretKey: KEY.secretKey,
  region: KEY.region,
})
const db = app.database()

const USER_SCOPED = [
  'user_preferences',
  'flashcard_progress',
  'learning_records',
  'checkins',
  'admin_audit_logs',
]

async function removeAll(collection, where) {
  let removed = 0
  // 分批删，直到删不动（node-sdk where().remove() 单次有上限）
  for (let i = 0; i < 50; i++) {
    const q = where ? db.collection(collection).where(where) : db.collection(collection)
    const hit = await q.limit(100).get()
    if (!hit.data.length) break
    for (const doc of hit.data) {
      await db.collection(collection).doc(doc._id).remove()
      removed++
    }
  }
  return removed
}

async function main() {
  console.log(`环境：${KEY.envId}　地域：${KEY.region}`)

  // 1) 记录所有用户 openid
  const users = await db.collection('users').limit(1000).get()
  console.log(`找到 ${users.data.length} 个用户`)
  const openids = users.data.map((u) => u.openid).filter(Boolean)

  // 2) 逐个清理该用户的学习数据（防止 onboarded / 进度 / 打卡残留）
  for (const openid of openids) {
    for (const name of USER_SCOPED) {
      const n = await removeAll(name, { openid })
      if (n) console.log(`  ${openid.slice(0, 8)}… ${name}: 删除 ${n} 条`)
    }
  }

  // 3) 删除 users 本体
  const nUsers = await removeAll('users', null)
  console.log(`users: 删除 ${nUsers} 条`)

  // 4) 校验
  const left = await db.collection('users').count()
  console.log(`[校验] users 剩余 ${left.total} 条`)
}

main().catch((e) => {
  console.error('[失败]', e && e.message ? e.message : e)
  process.exit(1)
})
