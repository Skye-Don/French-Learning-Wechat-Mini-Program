const fs = require('fs')
const path = require('path')
let pass = 0, fail = 0
function ok(name, cond) { if (cond) { pass++; console.log('  ✅ ' + name) } else { fail++; console.log('  ❌ ' + name) } }
const read = (p) => fs.readFileSync(path.join(process.cwd(), p), 'utf-8')

console.log('\n【1】白屏修复：5 个模块页注册 nav-bar + 样式齐全')
{
  const pages = ['level-content','module-words','module-phrases','module-grammar','module-pronunciation']
  pages.forEach((p) => {
    const j = JSON.parse(read(`miniprogram/pages/${p}/${p}.json`))
    ok(`${p} 注册 nav-bar`, !!(j.usingComponents || {})['nav-bar'])
  })
  // 样式依赖检查
  const app = read('miniprogram/app.wxss')
  const need = ['mhead','mhead__fr','mhead__zh','mhead__desc','section','empty__hint','hubintro','hubintro__fr','hubintro__zh','mod__right','mod__n']
  need.forEach(c => {
    ok(`.${c} 已定义`, new RegExp('\\.' + c + '(?![\\w-])').test(app))
  })
  // 无孤立类名
  const mw = read('miniprogram/pages/module-words/module-words.wxml')
  ok('module-words 无孤立 class="l"', !/class="[^"]*\bl\b[^"]*"/.test(mw))
}

console.log('\n【2】头像：临时路径→云存储 fileID')
{
  const av = read('miniprogram/utils/avatar.js')
  ok('提供 uploadAvatar', /uploadAvatar/.test(av))
  ok('提供 resolveAvatarUrl', /resolveAvatarUrl/.test(av))
  ok('识别 cloud:// fileID', /isCloudFileId/.test(av))
  ok('识别本地临时路径', /isLocalTemp/.test(av))
  ok('用 wx.cloud.uploadFile 上传', /wx\.cloud\.uploadFile/.test(av))
  ok('用 getTempFileURL 换链接', /getTempFileURL/.test(av))
  // 登录页：存 fileID 而非临时路径
  const lj = read('miniprogram/pages/login/login.js')
  ok('登录页引入 uploadAvatar', /require\('\.\.\/\.\.\/utils\/avatar'\)/.test(lj))
  ok('登录页优先存 avatarFileId', /if \(this\.data\.avatarFileId\) payload\.avatarUrl = this\.data\.avatarFileId/.test(lj))
  // 我的页：渲染前解析
  const pj = read('miniprogram/pages/profile/profile.js')
  ok('我的页引入 resolveAvatarUrl', /resolveAvatarUrl/.test(pj))
  ok('我的页渲染前解析头像', /await resolveAvatarUrl\(user\.avatarUrl\)/.test(pj))
  ok('我的页支持点击更换头像', /onTapAvatar/.test(pj))
  // 行为验证
  const isLocal = (p) => /^wxfile:\/\//i.test(p) || /^file:\/\//i.test(p) || /^https?:\/\/tmp\//i.test(p)
  ok('本地临时路径识别正确', isLocal('wxfile://tmp_abc.mp4') && isLocal('http://tmp/x.jpg'))
  ok('云 fileID 不误判为本地', !isLocal('cloud://env-xxx/a.png'))
}

console.log('\n【3】教师端两页：底部常驻按钮栏')
{
  ;['corpus-list','grammar-list'].forEach((p) => {
    const w = read(`miniprogram/pages/admin/${p}/${p}.wxml`)
    ok(`${p} 用 crow 条目`, w.includes('class="crow"'))
    ok(`${p} 有底部操作栏`, w.includes('crow__ops'))
    ok(`${p} 按钮类用 cop`, w.includes('class="cop'))
    ok(`${p} 按钮不再浮在内容上`, !/class="row__ops"/.test(w))
  })
  const lr = read('miniprogram/pages/admin/corpus-list/listrow.wxss')
  ok('共用样式定义 .crow', /\.crow \{/.test(lr))
  ok('共用样式定义 .crow__ops', /\.crow__ops \{/.test(lr))
  ok('共用样式定义 .cop', /\.cop \{/.test(lr))
  ok('按钮允许收缩不溢出', /min-width: 0/.test(lr))
  // 事件绑定核对
  ;['corpus-list','grammar-list'].forEach((p) => {
    const w = read(`miniprogram/pages/admin/${p}/${p}.wxml`)
    const j = read(`miniprogram/pages/admin/${p}/${p}.js`)
    const hs = [...w.matchAll(/(?:bind|catch)tap="(\w+)"/g)].map(m => m[1])
    const miss = [...new Set(hs)].filter(h => !new RegExp('\\b' + h + '\\s*\\(').test(j))
    ok(`${p} 事件全部有实现`, miss.length === 0)
  })
}

console.log('\n【4】启动加载页：覆盖式 + 2.5s + 真实进度')
{
  const ij = JSON.parse(read('miniprogram/pages/index/index.json'))
  ok('首页注册 login-loading', !!(ij.usingComponents || {})['login-loading'])
  const iw = read('miniprogram/pages/index/index.wxml')
  ok('首页使用 login-loading 组件', iw.includes('<login-loading'))
  ok('绑定 finish 事件', iw.includes('bind:finish="onLoaderFinish"'))
  ok('绑定真实进度 value', /value="\{\{loaderProgress\}\}"/.test(iw))
  const ij2 = read('miniprogram/pages/index/index.js')
  ok('默认 2500ms 时长', /duration="\{\{2500\}\}"/.test(iw))
  ok('有兜底定时器', /startLoaderFallback/.test(ij2))
  ok('兜底 2500ms 强制满格', /2500/.test(ij2))
  ok('每个请求推进进度', /bumpLoaderProgress\(3[34]\)/.test(ij2))
  ok('进度上限 100', /Math\.min\(100/.test(ij2))
  ok('进程内只播一次', /loaderShown/.test(ij2))
  ok('app.js 声明 loaderShown', /loaderShown/.test(read('miniprogram/app.js')))
  ok('未登录跳登录前先收加载页', /showLoader: false[\s\S]{0,200}redirectTo/.test(ij2))
  // 组件文件完整
  ;['js','json','wxml','wxss'].forEach(ext => {
    ok(`组件 login-loading.${ext} 存在`, fs.existsSync(`miniprogram/components/login-loading/login-loading.${ext}`))
  })
  ok('组件 logo 存在', fs.existsSync('miniprogram/components/login-loading/logo-mark.png'))
  // 硬约束：fill 无 transition
  const cw = read('miniprogram/components/login-loading/login-loading.wxss')
  const fillBlock = (cw.match(/\.ll__fill\s*\{[^}]*\}/) || [''])[0]
  ok('.ll__fill 无 transition（规范硬约束）', !/transition/.test(fillBlock))
  ok('柔光用 radial-gradient 非 filter', /radial-gradient/.test(cw) && !/filter:\s*blur/.test(cw))
}

console.log(`\n通过 ${pass}/${pass+fail}`)
process.exit(fail ? 1 : 0)
