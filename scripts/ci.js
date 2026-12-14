#!/usr/bin/env node
/**
 * ci.js —— 用微信官方 miniprogram-ci 在命令行「预览 / 上传」小程序
 *
 * 完全不需要打开微信开发者工具。
 *
 * 前置条件（三件事，都只需在微信公众平台操作一次）：
 *   1. 登录 mp.weixin.qq.com → 开发管理 → 开发设置 → 小程序代码上传
 *      → 生成并下载「代码上传密钥」(一个 .key / .pem 文件)
 *   2. 同一页配置「IP 白名单」；本地开发 IP 会变，可先临时关闭白名单
 *   3. 密钥是最高敏感凭证，遗失必须重置 —— 请放在项目目录【外面】
 *
 * 用法：
 *   CI_KEY_PATH=/path/to/private.key node scripts/ci.js preview   # 生成预览二维码
 *   CI_KEY_PATH=/path/to/private.key node scripts/ci.js upload    # 上传为开发版
 *
 * 可选环境变量：
 *   CI_VERSION   版本号，默认 1.0.0
 *   CI_DESC      备注，默认 FrancEtude V0 - CI
 *   CI_ROBOT     CI 机器人编号 1~30，默认 1
 *   CI_QRCODE    二维码输出路径，默认项目上级目录/francetude-preview.jpg
 */
'use strict'

const path = require('path')
const fs = require('fs')
const ci = require('miniprogram-ci')

const ROOT = path.resolve(__dirname, '..') // project.config.json 所在目录
const APPID = 'wx290524b33830af1f'
const KEY_PATH = process.env.CI_KEY_PATH
const VERSION = process.env.CI_VERSION || '1.0.0'
const DESC = process.env.CI_DESC || 'FrancEtude V0 - CI'
const ROBOT = Number(process.env.CI_ROBOT || 1)

if (!KEY_PATH) {
  console.error('\n[x] 缺少代码上传密钥路径。')
  console.error('    先设置环境变量 CI_KEY_PATH 指向你的 .key 文件，例如：')
  console.error('      CI_KEY_PATH=/path/to/private.key node scripts/ci.js preview\n')
  process.exit(1)
}
if (!fs.existsSync(KEY_PATH)) {
  console.error(`\n[x] 密钥文件不存在：${KEY_PATH}\n`)
  process.exit(1)
}

const project = new ci.Project({
  appid: APPID,
  type: 'miniProgram',
  projectPath: ROOT,
  privateKeyPath: path.resolve(KEY_PATH),
  // 关键：把脚本、原型、密钥等一律排除，绝不打进小程序代码包
  ignores: [
    'node_modules/**/*',
    'scripts/**/*',
    'prototype/**/*',
    '**/*.key',
    '**/*.pem',
    '.env',
    '.env.*',
  ],
})

const SETTING = {
  es6: true,
  enhance: true,
  postcss: true,
  minify: true,
  minifyJS: true,
  minifyWXML: true,
  minifyWXSS: true,
  urlCheck: false,
}

async function main() {
  const cmd = (process.argv[2] || 'preview').toLowerCase()
  console.log(`\n-> 项目：${ROOT}`)
  console.log(`-> AppID：${APPID}`)
  console.log(`-> 版本：${VERSION}   机器人：${ROBOT}`)

  if (cmd === 'preview') {
    const dest = process.env.CI_QRCODE || path.join(ROOT, '..', 'francetude-preview.jpg')
    const res = await ci.preview({
      project,
      version: VERSION,
      desc: DESC,
      robot: ROBOT,
      setting: SETTING,
      qrcodeFormat: 'image',
      qrcodeOutputDest: dest,
      onProgressUpdate: (m) => console.log('   ·', typeof m === 'string' ? m : (m && m.message) || m),
    })
    console.log(`\n[OK] 预览二维码已生成：${dest}`)
    console.log('     用手机微信扫码即可真机运行（开发版）。\n')
    return res
  }

  if (cmd === 'upload') {
    const res = await ci.upload({
      project,
      version: VERSION,
      desc: DESC,
      robot: ROBOT,
      setting: SETTING,
      onProgressUpdate: (m) => console.log('   ·', typeof m === 'string' ? m : (m && m.message) || m),
    })
    console.log('\n[OK] 已上传为「开发版」，到 mp.weixin.qq.com → 版本管理 可见。\n')
    return res
  }

  console.error(`\n[x] 未知命令：${cmd}（仅支持 preview / upload）\n`)
  process.exit(1)
}

main().catch((e) => {
  console.error('\n[x] 失败：', e && e.message ? e.message : e)
  process.exit(1)
})
