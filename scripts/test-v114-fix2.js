const fs = require('fs'), path = require('path')
let pass = 0, fail = 0
const ok = (n, c) => { if (c) { pass++; console.log('  ✅ ' + n) } else { fail++; console.log('  ❌ ' + n) } }
const read = (p) => fs.readFileSync(path.join(process.cwd(), p), 'utf-8')

console.log('\n【1】白屏修复：4 个 module 页 require 路径正确')
{
  const pages = ['module-words','module-phrases','module-grammar','module-pronunciation']
  pages.forEach((p) => {
    const j = read(`miniprogram/pages/${p}/${p}.js`)
    ok(`${p} 无三级 ../`, !/\.\.\/\.\.\/\.\.\//.test(j))
    ok(`${p} 用两级 ../../services 或 ../../utils`, /\.\.\/\.\.\/(services|utils)/.test(j))
  })
  // 目标文件确实存在
  ok('services/api.js 存在', fs.existsSync('miniprogram/services/api.js'))
  ok('services/grammar-data.js 存在', fs.existsSync('miniprogram/services/grammar-data.js'))
  ok('services/v1-data.js 存在', fs.existsSync('miniprogram/services/v1-data.js'))
  ok('services/pronunciation-data.js 存在', fs.existsSync('miniprogram/services/pronunciation-data.js'))
  ok('utils/audio.js 存在', fs.existsSync('miniprogram/utils/audio.js'))
}

console.log('\n【2】加载页：动画在启动页 splash，首页覆盖已清除')
{
  const sj = JSON.parse(read('miniprogram/pages/splash/splash.json'))
  ok('splash 注册 login-loading', !!(sj.usingComponents||{})['login-loading'])
  const sw = read('miniprogram/pages/splash/splash.wxml')
  ok('splash 使用 login-loading 组件', /<login-loading/.test(sw))
  ok('splash 绑定 finish', /bind:finish="onLoaderFinish"/.test(sw))
  ok('splash duration=2500', /duration="\{\{2500\}\}"/.test(sw))
  const ss = read('miniprogram/pages/splash/splash.js')
  ok('splash 双就绪才跳 (animDone+sessionDone)', /animDone/.test(ss) && /sessionDone/.test(ss) && /tryJump/.test(ss))
  ok('splash 动画兜底', /ANIM_FALLBACK_MS/.test(ss))
  ok('splash 老用户 switchTab 首页', /switchTab/.test(ss))
  ok('splash 新用户 redirectTo 登录', /redirectTo/.test(ss))
  // 首页彻底清除
  const iw = read('miniprogram/pages/index/index.wxml')
  const ij = JSON.parse(read('miniprogram/pages/index/index.json'))
  const is = read('miniprogram/pages/index/index.js')
  ok('index.wxml 无 login-loading', !/login-loading/.test(iw))
  ok('index.json 未注册 login-loading', !((ij.usingComponents||{})['login-loading']))
  ok('index.js 无 loader 残留', !/showLoader|loaderProgress|bumpLoaderProgress|onLoaderFinish/.test(is))
  ok('app.js 无 loaderShown', !/loaderShown/.test(read('miniprogram/app.js')))
  // 组件只被 splash 引用
  const refs = require('child_process').execSync("grep -rl 'login-loading' miniprogram/pages/ miniprogram/app.json || true", {encoding:'utf-8'}).trim().split('\n').filter(Boolean)
  ok('login-loading 仅 splash 引用（含组件自身）', refs.every(f => f.includes('splash')))
}

console.log('\n【3】头像：我的页弹一次引导授权')
{
  const pw = read('miniprogram/pages/profile/profile.wxml')
  ok('引导弹层存在', pw.includes('ag-mask'))
  ok('用微信 chooseAvatar 能力', /open-type="chooseAvatar"/.test(pw))
  ok('绑定 onChooseAvatar', /bindchooseavatar="onChooseAvatar"/.test(pw))
  ok('有跳过按钮', /onSkipAvatarGuide/.test(pw))
  const pj = read('miniprogram/pages/profile/profile.js')
  ok('有 maybePromptAvatar 判断', /maybePromptAvatar/.test(pj))
  ok('无头像才弹 (!avatarUrl)', /maybePromptAvatar\(!avatarUrl\)/.test(pj))
  ok('本地标记 fm_avatar_guide_done', /fm_avatar_guide_done/.test(pj))
  ok('授权后上传云存储', /uploadAvatar\(tempPath\)/.test(pj))
  ok('授权后回写 updateProfile', /updateProfile\(\{ avatarUrl: fileId \}\)/.test(pj))
  ok('默认字母头像兜底仍在', /avatar__letter/.test(read('miniprogram/pages/profile/profile.wxml')))
}

console.log('\n【4】产物清理')
{
  ok('1.1.4 二维码保留', fs.existsSync('/workspace/francetude-v1.1.4-qrcode.jpg'))
  ok('1.1.2 二维码已删', !fs.existsSync('/workspace/francetude-v1.1.2-qrcode.jpg'))
  ok('1.1.3 二维码已删', !fs.existsSync('/workspace/francetude-v1.1.3-qrcode.jpg'))
  ok('旧预览图已删', !fs.existsSync('/workspace/francetude-v1.1.2-preview.png'))
  ok('动画解压包 lh/ 保留', fs.existsSync('/workspace/.tmp/lh'))
  ok('动画解压包 login-handoff/ 保留', fs.existsSync('/workspace/.tmp/login-handoff'))
  ok('login-loading 组件在项目中', fs.existsSync('miniprogram/components/login-loading/login-loading.js'))
}

console.log(`\n通过 ${pass}/${pass+fail}`)
process.exit(fail ? 1 : 0)
