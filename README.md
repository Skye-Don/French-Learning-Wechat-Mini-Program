# FrancEtude 法语小站 · 微信小程序 V0

面向零基础/初级学习者的法语学习小程序，核心差异化是**真实语料**：内容来自真实生活场景，逐条标注来源、语境、语域、文化注解与真实性评分，而不是教科书人造例句。

本仓库对应 **PRD v0.2** 的 V0 框架版实现。

---

## 一、当前状态

| 项 | 状态 |
|---|---|
| 原生小程序工程（13 个页面，含登录页与打卡日历二级页） | ✅ 已完成 |
| 内容管理后台（4 个页面） | ✅ 已完成 |
| 云函数（4 个物理函数，覆盖 PRD 11 章全部接口） | ✅ 已完成 |
| 种子语料 | ✅ 38 条（要求 ≥30），覆盖 FR/QC/BE/CH + A1–B2 |
| 闪卡 | ✅ 136 张，15 课，4 个 CEFR 等级（每级 28–36 张） |
| 云环境 | ✅ 已接入真实云 `skyeapp-d4g7ivrabe7822734`（15 集合 / 105 条种子 / 10 索引 / 4 云函数全部部署） |
| HTML 可视化原型 | ✅ `prototype/index.html` |
| 不装开发者工具的命令行方案 | ✅ `scripts/ci.js`（`miniprogram-ci` 预览/上传） |

**当前是真云模式**：`config/env.js` 的 `cloudEnvId` 已填真实 ID，页面代码零改动即走 CloudBase。
需要临时回退 Mock（本机 `wx.setStorageSync`，仅单设备有效）时，把该值改回 `''` 即可。

---

## 二、目录结构

```
french-miniprogram/
├── project.config.json          # 微信开发者工具项目配置（AppID 已填）
├── database.rules.json          # 云数据库安全规则
├── miniprogram/
│   ├── app.js / app.json / app.wxss
│   ├── config/env.js            # ★ 唯一开关：cloudEnvId
│   ├── services/
│   │   ├── api.js               # 数据统一出口（页面只认它）
│   │   ├── cloud.js             # CloudBase 实现
│   │   ├── mock.js              # 本地实现（开发替身）
│   │   └── seed.js              # 38 条语料 / 56 张卡
│   ├── utils/date.js | dict.js
│   ├── components/nav-bar | empty-state | flag-dot
│   ├── custom-tab-bar/
│   └── pages/
│       ├── login          登录（微信头像昵称 + 一键登录 + 先逛逛）
│       ├── index          首页（今日进度 + 每日地道法语 + 等级入口）
│       ├── study          学习（等级筛选 + 课程列表）
│       ├── flashcard      闪卡（3D 翻面 + 认识/不认识 + 自动打卡）
│       ├── corpus         语料库（搜索 + 类型/等级筛选 + 分页）
│       ├── corpus-detail  语料详情（原文/译文/注解/出处/相关）
│       ├── profile        个人中心（统计 + 本周打卡 + 折线图 + 设置 + 教师入口）
│       ├── calendar       打卡日历二级页（整月，可翻月）
│       ├── onboarding     首次进入敏感词 opt-in
│       └── admin/         login | dashboard | corpus-list | corpus-edit
├── cloudfunctions/
│   ├── auth/ study/ corpus/ admin/
└── scripts/
    ├── export-seed.js           # 从 seed.js 导出可导入 JSON
    ├── init-db.js               # 建集合 + 导种子 + 输出索引清单
    └── seed/*.json              # 已导出，可直接在控制台导入
```

---

## 三、怎么跑起来

### 方式 A：微信开发者工具（看真机效果，推荐）

1. 打开微信开发者工具 → 导入项目 → 选择 `french-miniprogram/` 目录
2. AppID 已填好（`wx290524b33830af1f`），点确定
3. 直接编译即可看到首页 —— **不需要云环境**，默认走 Mock

Mock 模式下：
- 后台入口口令：演示占位值（真实口令不入库，见 `.env.example`）
- 「我的 → 重置演示数据」可恢复初始状态
- 媒体上传只记录文件名，不真上传

### 方式 B：HTML 原型（不装工具也能看）

```bash
cd french-miniprogram/prototype && python3 -m http.server 8080
```

打开 `http://localhost:8080`，左侧手机壳里是全套界面，右侧可点页面切换。

### 方式 C：不装微信开发者工具（命令行预览/上传，推荐）

公司电脑装不了开发者工具时，用微信官方 `miniprogram-ci` 走命令行：
生成预览二维码 → 手机微信扫码真机运行 → 真机登录产生 openid → 设管理员。
数据库/云函数本就不依赖开发者工具，早已在真云上运行。

```bash
cd scripts && npm install miniprogram-ci --save
CI_KEY_PATH=/path/to/private.key node scripts/ci.js preview   # 预览二维码
CI_KEY_PATH=/path/to/private.key node scripts/ci.js upload    # 上传开发版
```

密钥需在 微信公众平台 → 开发管理 → 开发设置 → 小程序代码上传 生成，并配置 IP 白名单。
完整步骤、三条路线对比与安全提醒见 **`scripts/CI-不装开发者工具方案.md`**。

---

## 四、接 CloudBase 真云（已配置到 skyeapp-d4g7ivrabe7822734）

当前 `config/env.js` 的 `cloudEnvId` 已填为 `skyeapp-d4g7ivrabe7822734`，
所以**只要云函数部署完、数据导进去，打开小程序就是真云模式**；在那之前页面会因为云函数不存在而报错，
需要临时回退 Mock 时把该值改回 `''` 即可。

### 1. 环境 ID

已填好：`skyeapp-d4g7ivrabe7822734`

### 2. 建库导数据

> ✅ **已完成（2026-11-24）**：15 个集合已建、105 条种子数据已导入、10 个索引已创建。
> 环境 `skyeapp-d4g7ivrabe7822734`（地域 `ap-shanghai`），全部校验通过。

如需在新环境重跑：

```bash
cd scripts
npm install                          # 只需一次
export TCB_SECRET_ID=你的SecretId
export TCB_SECRET_KEY=你的SecretKey
export TCB_REGION=ap-shanghai        # 必须与环境地域一致
node init-db.js                      # 建 15 集合 + 导 105 条数据（按 _id 幂等）
node create-indexes.js               # 建 10 个索引（走 HTTP API，node-sdk 不支持建索引）
```

**两个踩过的坑，记下来避免重复：**

1. **密钥账号必须是小程序绑定的那个腾讯云账号。** 在微信开发者工具里开通云开发时，系统会自动创建一个腾讯云账号并绑定小程序；若你另外用普通微信扫码登录腾讯云官网，进的是**另一个账号**（Uin 不同），拿它的密钥会报 `ResourceNotFound: user not exist` 或 `Env Not Exists`。正确做法：登录腾讯云时选「**微信公众平台**」方式扫码。
2. **必须指定 `region`。** 本项目环境在 `ap-shanghai`，不传 region 时 node-sdk 可能按默认地域找，报 `Env Not Exists`。

**方式 B：控制台手工导入**

云开发控制台 → 数据库 → 新建集合（15 个，名称见 `scripts/init-db.js` 的 `COLLECTIONS`）
→ 逐个导入 `scripts/seed/*.json`（4 个文件）。索引按脚本输出清单建。

### 3. 部署云函数并设管理员

> ✅ **已完成部署（2026-11-24）**：4 个云函数状态 `Active`，CodeSize 约 8.88MB，实测调用返回预期鉴权结果。只剩「设自己为管理员」需在小程程序里登录后操作。

**方式 A：命令行部署（无需微信开发者工具，推荐）**

```bash
npm install -g @cloudbase/cli
tcb login --apiKeyId <SecretId> --apiKey <SecretKey>
tcb env use skyeapp-d4g7ivrabe7822734
bash scripts/deploy-functions.sh        # 一条命令部署 4 个函数
tcb fn list                             # 确认全部 Active
```

⚠️ **一个坑，务必注意**：必须用 `--install-dependency true`（脚本里已写死）。
Nodejs22 不支持云端装依赖，但如果传 `false`，CLI 不会把 `node_modules` 打进上传包，
函数启动时 `require('wx-server-sdk')` 失败，报 `0 code exit unexpected` / `statusCode 443`。
用 `true` 让云端装依赖后，CodeSize 从 17KB 变成约 8.88MB，函数即恢复正常。

**方式 B：微信开发者工具**

`cloudfunctions/` 下每个目录右键 → 「上传并部署：云端安装依赖」。
本地 Node 22 环境下此方式可能失败，失败时改用方式 A。

**设管理员**（两种部署方式都要做）：

- 打开小程序，进「我的 → 教师入口」，此时会提示无权限
- 到云开发控制台 → `users` 集合，找到自己那条记录，把 `role` 从 `learner` 改成 `admin`
- 再进后台即可正常使用

---

## 五、登录设计

启动顺序：`app.js` 先 `checkSession()` → 首页 `onShow` 判断 `globalData.loggedIn`
→ 未登录则 `redirectTo` 登录页。

| 环节 | 实现 |
|---|---|
| 拿到 openid | 云函数 `auth` 里 `cloud.getWXContext().OPENID`，前端不用处理 code 换 session |
| 昵称头像 | 用**头像昵称填写能力**（`open-type="chooseAvatar"` + `input type="nickname"`），不用已回收的 `getUserProfile` |
| 登录后流向 | 没做过敏感词引导 → 引导页；否则回首页或原目标页 |
| 免登录浏览 | 登录页底部「先随便看看语料库」→ `globalData.skippedLogin = true`，可浏览但不写数据 |
| 退出 | 「我的 → 已登录 → 退出登录」，清本地会话并 `reLaunch` 回登录页 |
| 会话记忆 | 云模式存 `fm_session_v1`（PRD 7.1 允许的登录态例外），启动时再向云端取一次 profile 校验 |

## 六、云函数与 PRD 11 章的映射

PRD 列了 16 个云函数，实现时合并为 **4 个物理函数 + action 分发**（降低冷启动与部署成本），逻辑一一对应：

| PRD 函数 | 实际调用 | 位置 |
|---|---|---|
| `wxLogin` | `auth` → `login` | cloudfunctions/auth |
| `getUserProfile` | `auth` → `profile` | 同上 |
| `updatePreferences` | `auth` → `updatePreferences` | 同上 |
| `optInSensitive` | `auth` → `optInSensitive` | 同上 |
| `getLevels` | `study` → `levels` | cloudfunctions/study |
| `getLessons` | `study` → `lessons` | 同上 |
| `getFlashcards` | `study` → `flashcards` | 同上 |
| `submitReview` | `study` → `review` | 同上 |
| `checkin` | `study` → `checkin` | 同上 |
| `getTodaySummary` | `study` → `summary` | 同上 |
| `getCheckins` | `study` → `summary` | 同上 |
| `getAuthenticCorpora` | `corpus` → `list` | cloudfunctions/corpus |
| `getCorpusDetail` | `corpus` → `detail` | 同上 |
| `dailyCorpus` | `corpus` → `daily` | 同上 |
| `corpusCRUD` | `admin` → `list/get/save/remove` | cloudfunctions/admin |
| `mediaUpload` | 小程序端 `wx.cloud.uploadFile` 直传 | 见 corpus-edit.js |
| `submitForReview` | `admin` → `review` | cloudfunctions/admin |
| `reviewCorpus` | `admin` → `review` | 同上 |
| `dashboard` | `admin` → `dashboard` | 同上 |

> 如需严格按 PRD 拆成 16 个独立函数，把每个 `case` 抽成单独目录即可，业务代码无需改动。

---

## 七、数据模型

严格按 PRD 10.2 建立 `authentic_corpora`，`authentic_corpus_reviews` 记录审核流转。

对 PRD 的两处**补充字段**（学习者端必需，PRD 未列）：

| 字段 | 原因 |
|---|---|
| `title` | 列表页需要一个中文短标题，PRD 只有 `original_text` |
| `translation` | 学习者端的「显示译文」开关需要中文译文，PRD 的 `annotation` 只覆盖词汇/语法/文化 |

如不认可这两个字段，可在 `seed.js` 与 `admin` 云函数中移除，页面会退化为只显示原文。

审核状态机严格遵循 PRD 8.3 的 8 态：
`draft → collected → authenticity_check → expert_review → culture_review → copyright_check → published → archived`，后台「审核」按钮每次推进一格，`return` 回 draft、`reject` 进 archived，每步写入 `authentic_corpus_reviews` 留痕。

---

## 八、上线前检查（对应 PRD 17 验收标准）

- [ ] `config/env.js` 的 `cloudEnvId` 已填，`useMock` 为 false
- [ ] 全局搜索确认 `setStorageSync` 只剩：`fm_admin_token`（登录态例外，PRD 7.1 允许）与 `mock.js` 内的开发替身
- [ ] `mock.js` 可整体删除（确认无页面引用后）
- [ ] 38 条种子语料逐条走完审核流，或按需改为 `draft` 后重新发布
- [ ] `users` 集合中管理员 `role` 已设为 `admin`
- [ ] 云函数全部部署成功，冷启动 < 2s
- [ ] 后台口令在真云模式下已由 `role` 校验替代，不再依赖 `adminEntryPassword`
- [ ] AppSecret 已重置（此前在对话中暴露过），改用「代码上传密钥」上传

---

## 九、已知限制（有意为之）

| 限制 | 说明 |
|---|---|
| 无音频 | 种子语料 `media_urls` 为空，详情页播放按钮显示「暂无录音」。录音需教师采编时上传，V1 才有 TTS |
| 无 AI 对话 / 听力精听 / 发音评分 | PRD 划归 V1/V2，V0 不做 |
| 闪卡不排期 | PRD 9.5 明确 V0 不做间隔重复，只记录 `ease/interval/reps` 供 V1 使用 |
| 提醒不推送 | PRD 9.10，V0 只存设置，V1 接订阅消息 |
| 后台口令 | Mock 模式用演示占位口令，真云模式用云函数环境变量口令表（见 `.env.example`） |
| 折线图为直线段 | 7 个点用 CSS 线段合成，不做贝塞尔平滑；点数增多时建议换 canvas |
| 无多班级 | 单租户，PRD 1.4 明确不需要多租户 |

---

## 十、V0 细节迭代记录（2025-11）

| 项 | 处理方式 |
|---|---|
| 国旗 emoji 显示成「FR」 | Windows 版微信开发者工具与部分安卓机不提供国旗 emoji 字形，`🇫🇷` 会退回成字母。改为 `components/flag-dot` 纯 CSS 绘制（法国/魁北克/比利时/瑞士），不依赖字体，任何环境一致 |
| 闪卡无法中途退出 | 进度条行左侧加圆形 `×`、右侧加「退出」文字按钮，两处都可点；有进度时弹二次确认，已过掉的记录保留 |
| 闪卡按钮配色 | 「还不认识」= 浅红描边 `#FBF0EE / #A9625A`，「认识」= 柔和绿实底 `#6E9E86`。低饱和 ins 风，不用大红大绿 |
| 课程结束页的分数 | 去掉百分比圆环，换成浅绿对勾徽章。只留「认识 / 还不熟 / 连续天数」三个事实数字，避免学生为刷分反复点「认识」 |
| 打卡日历占屏太大 | 「我的」只显示本周（L M M J V S D），打了卡标蓝，点「查看完整日历」进 `pages/calendar` 看整月并可翻月 |
| 近 7 天柱图 | 改为折线图，每个数据点带圆点与数值。小程序无 SVG，用绝对定位 + rotate 画线段 |
| 「浏览全部真实语料」入口 | 已删除（语料库在 tabBar 已有一级入口，重复） |

> 折线图在原生端用纯 CSS 合成线段，是权衡后的做法：为一张小图引入 canvas 会增加渲染层级和适配成本，而 7 个点的折线用 CSS 足够稳。如果需要平滑曲线或更高精度，V1 可换 `canvas type="2d"`。

### 第二轮（首页清爽化 / 学习页分层 / 更名）

| 项 | 处理方式 |
|---|---|
| 首页状态卡不能点 | 整块绑定 `bindtap="goCalendar"`，加 `hover-class` 缩放反馈；标题行右侧加「日历 ›」微标提示可点 |
| 首页等级列表太重 | 整段删除。改为一个 ins 风「开始学习」按钮：白底细描边 + serif 斜体 `Commencer` + 空心圆箭头 + 左下三色小点（bleu-blanc-rouge）。点击进学习 tab |
| 学习页顶部 chips | 删除。改为先看 2×2 四宫格（A1/A2/B1/B2），每格配一句该级别的短句、一句中文注解、进度条与「几课」。点进去才出现课程列表，左上角「‹ 全部等级」返回 |
| 「按等级推进，每课 8 张卡」 | 删除，改为「Étude · 选一个级别，从今天开始」 |
| 语料页等级筛选无效 | **根因**：`levels: ['', 'A1', ...]` 首项为空字符串，配 `wx:key="*this"` 使列表 diff 失效，`setData` 后既不更新选中态也不刷新列表。改为对象数组 `[{code,label}]` + `wx:key="code"`。学习页原本同样的写法，随 chips 一并移除 |
| 等级 chip 选中态太淡 | `chip--ghostOn` 由浅蓝底改为深蓝实底白字 |
| 更名 | 「法语小站」→「FrancEtude 法语小站」。改 `app.json` 标题、登录页品牌、引导页、个人中心、分享文案、`project.config.json`、README。**小程序后台的正式名称需在微信公众平台自行修改** |

> 关于空字符串 key：`wx:key="*this"` 要求每项本身唯一，空字符串会让 diff 找不到锚点，整组节点退化为不更新。这类问题在开发者工具里看不出报错，只在真机点击时表现为「点了没反应」，容易误判成样式或接口问题。


### 第三轮（教师端修复 / 双语标题）

| 项 | 处理方式 |
|---|---|
| 审核页「共 8 条」与看板「38」对不上 | 云端 `authentic_corpora` 实为 38 条且全部 `published`（已用 node-sdk 直查确认）。原型里后台列表错误地复用了 `CORPORA`（详情页用的 8 条样例），现已改为按 38 条生成，看板与列表数字一致 |
| 看板「审核中 1」，点进去没有 | 同为假数据。真实数据 `expert_review` 为 0 条，看板已改为 0，不再凭空显示待审 |
| 审核/编辑/删除点了没反应 | 原型三个 `<div class="op">` 没有绑定事件。已补 `data-arev`/`data-aedit`/`data-adel` 与按压态，操作后弹 toast 并把状态标签即时刷新 |
| `J'ai la flemme` 上方有个奇怪按钮 | 是 `.fab`（`position:absolute; right:22px; bottom:22px`）悬浮加号，正好压在最后一条的三个操作按钮上。已移除，改成列表末尾一个虚线「＋ Nouveau corpus」按钮，进正常流 |
| 搜索确认后无反馈 | 回车后：命中显示「« 关键词 » N résultats」摘要；未命中显示 `Aucun résultat` + 清空入口。小程序端保留 `wx:key="code"` 的对象数组写法，避免再次踩空字符串 key 的坑 |
| 采编表单预填了内容 | 原型原来写死了法棍那条（`value="Une baguette..."`）。改为全部 `placeholder`，输入框为空；小程序端 `onLoad` 无 id 时强制重置为 `EMPTY` |
| tab 计数不随筛选 | 小程序端 `fetch` 改为拉全量后在本地按 status 分组计数，tab 上的数字恒等于实际条数 |
| 教师端文案 | 标题/按钮用法语，下面一行灰色小字中文（`Voir` / 查看）。toast、校验报错、确认弹窗保留中文，避免误操作 |
| 学生端标题 | `Le mot du jour` / `Bientôt` / `Choisis ton niveau` / `Étude` / `Corpus`，均带中文小字副标 |
| 首页顺序 | 「开始学习」下沉到每日地道法语之后 —— 先给今天的内容，再给行动入口 |

> **管理员设置**：`users` 集合当前 0 条记录，说明还没有一次成功的真机登录。需先在小程序里登录一次产生 openid，再执行：
> ```js
> db.collection('users').where({ openid: '你的openid' }).update({ data: { role: 'admin' } })
> ```

### 第四轮（编辑回填 / 视觉统一 / 闪卡扩容）

| 项 | 处理方式 |
|---|---|
| 点 Modifier 进去是空白新建表单 | 原型 `adminEdit()` 完全忽略 `state.editId`，永远渲染空白页。现改为按 `REVIEWS[*].sourceId` 找回完整语料并回填原文/译文/标题/场景/来源/词汇/语法/文化/等级；`REVIEWS` 新增 `sourceId` 字段。小程序端 `loadDetail` 失败时改为弹窗说明（403 无权限 / 404 已删除 / 网络异常），不再静默停在空表单 |
| 新建入口误带上一条数据 | `data-go="adminEdit"` 点击时清空 `state.editId`，新建恒为空白 |
| 每行旁的「法国」 | 教师端列表移除 `flag-dot` 与地区文字，只留类型 + 等级 |
| A1–B2 徽标配色 | 新增四级色阶变量 `--lv-a1..b2`（同一支低饱和蓝灰，A1 最浅 → B2 最深）。学习页等级入口改为方形浅底徽标，语料页筛选 chip 与条目等级标签同步上色 |
| 审核页中文在上 | 看板「Flux de révision」小卡改为法语主标（Publié / Brouillon…）+ 中文副标 |
| 学生端语料标注来源与日期 | 移除列表项底部 `item__foot`（含「教师采编」与日期），只留原文与译文 |
| 首页按钮下标语 | 删除 `le français vrai, tous les jours` 一行 |
| 闪卡扩容 | 每个级别新增 2 课（词汇 10 + 句式 10），共 **+80 张**，总闪卡 56 → **136**，课程 7 → **15**。数据在 `services/seed-extended.js`，已由 `export-seed.js` 导出到 `scripts/seed/`。新卡为独立学习单元（`corpus_id` 留空），原型按课名 `cardsOfLesson()` 取卡 |

**导入新增闪卡到云端**：

```bash
cd scripts
export TCB_SECRET_ID=你的SecretId TCB_SECRET_KEY=你的SecretKey TCB_REGION=ap-shanghai
node init-db.js        # 按 _id 幂等，只补新增的 8 课与 80 张卡
```

### 第五轮（登录页 / 协议 / 登录态 / 暖棕色阶 / 折线图）

| 项 | 处理方式 |
|---|---|
| 登录头像椭圆、信息板块窄 | `.prof` 内边距加大（增宽），头像 96→112rpx 且严格 `border-radius:50%` 正圆 |
| 登录页图标是 "FR" | 品牌 mark 换成用户 Logo（竖长圆角块，`miniprogram/assets/logo-mark.png`，C 方案），原型用 base64 内联保证双击即看 |
| 删 `le français vrai` / 「街头的、菜单上的…」 | 登录页 `brand__sub`、`slogan__d` 均删除 |
| 用户协议 / 隐私政策 | 新建 `pages/agreement`、`pages/privacy` 两个中文标准手册页（运营主体/邮箱/电话/备案号用【】占位，顶部标注"发布前请替换"），登录页协议文字内嵌可点击链接跳转 |
| 跳过登录文案与位置 | 改为「先不登录学习一下（学习记录无法保存）」，字体放大，移到协议勾选行正下方；`skip()` 改跳学习页 study |
| 已登录重进仍跳登录页 | `app.js` 加 `sessionReady` 标志，`checkSession()` 结束才置 true；首页 `onShow` 等会话校验完成再判定，消除异步竞态误跳 |
| 首页副标题 / 即将上线 | 删 `hero__sub`；「AI 对话练习」改为「实时练习 / 学完就练，永远不忘」 |
| 学习页底部小字 | 删 `lvseg` / `lvsegh` 两行 |
| 语料页筛选器 | 「Tous」改成 `◉` 图标胶囊（选中深蓝实底）；A1–B2 色阶由蓝灰换成**奶油→焦糖暖棕**（由浅到深，ins 风），全局 `--lv-a1..b2` + 条目标签同步 |
| 每日目标 | 标签后留 30rpx（≈15px）间距；`stepper__val` 改成可手动输入的 `input`（type=number，5–50 校验）；失焦/回车自动保存并弹「已保存 ✓」轻提示；`+/-` 以输入框当前值为基准 |
| 我的页折线图飞线 bug | 旧算法用 `dy*0.55` 猜宽高比、top 取两点中点致线段飞出卡片。重写 `buildSegments()` 为像素几何版：测量 `.chart` 真实宽高，圆点与线段端点共用同一组 (x,y) 像素坐标，锚点严格落在容器内。已用 Node 模拟验证所有线段端点在容器内 |
| 协议页合规 | 正式上线前需在微信公众平台配置《小程序用户隐私保护指引》，并替换所有【】占位信息 |

## 十一、种子语料说明

38 条，按 PRD 8.2 的来源策略：

| 来源类型 | 条数 | 说明 |
|---|---|---|
| `real_life` 真实生活 | 26 | 咖啡馆、面包店、地铁、火车站、药房、职场邮件等 |
| `slang` 俚语表达 | 9 | verlan（ouf/relou/taf）、口语缩略、短信缩写 |
| `news` 时事新闻 | 2 | 合规引用，标注出处 |
| 地区变体 | 4 条 | QC 2 条、BE 2 条、CH 1 条（含在 real_life/slang 内） |

每条都带：原文、译文、使用场景、来源、CEFR、语言变体、词汇注解、语法点、文化语境、真实性评分、版权状态。

> 这些语料是我按 PRD 字段生成的**待审核样本**，语言学上力求准确，但正式上线前建议你和母语者过一遍，特别是文化注解部分 —— 那是产品最值钱的地方，也最容易被挑错。

## 十二、方言卡清理 + 云库同步（版本 0.9.2）

| 项 | 处理方式 |
|---|---|
| 删除其他地区方言闪卡 | 只删 6 张魁北克/比利时/瑞士明确地区词：`f51 un dépanneur`、`f52 une blonde`、`f53 magasiner`、`f56 huitante`、`f57 une drache`、`f58 un char` |
| 保留 `septante` / `nonante` | 这两个比/瑞数字法国人也能懂，保留；课程 `l-b1-2` 改为《数字的另一套说法》副标「septante / nonante —— 比利时与瑞士」，`card_count: 2` |
| 每级 +20 标准法语卡 | 上一轮已本地生成并写入 `seed.js`（每级 10 词 + 10 句，共 80 张），本轮不重复新增，只需同步上云 |
| 云库同步 | 新增 `scripts/sync-cloud.js`：删除 6 张方言卡 + 覆盖更新 `l-b1-2` + 幂等导入全部种子。解决 `init-db.js`「只增不删」的局限 |
| 密钥固化 | 腾讯云凭证存到项目外 `/root/.francetude-cloudbase.json`（权限 600，不进代码包/不进 git）；新增 `scripts/cloud-key.js` 统一读取，`init-db.js` / `create-indexes.js` / `sync-cloud.js` 都改用它，后续不再重复询问密钥 |
| 同步结果 | 删除方言卡 6 张、补导入 80 张闪卡 + 8 门课程；云端校验 **130 张闪卡 / 15 门课，残留方言卡 0 张** |
| 上传代码 | `miniprogram-ci` 上传开发版 **0.9.2**（未装微信开发者工具）；生成真机预览二维码 `brand/preview-qrcode-v3.jpg` |
| 折线图 | 用户反馈「看错了，忽略」，本轮不改 |

## 十三、V1.0 原型迭代（按评审意见）

| 区域 | 改动 |
|---|---|
| 首页 | Commencer / Réviser 改左右并排各约 40%，左右留白与上方 hero 对齐；Bientôt 换成三个核心功能（Audio 音频播放 V1.1 / Dialogue IA AI 对话 V2 / Prononciation 发音评分 V2） |
| 打卡日历 | 修复蓝点压住日期数字（数字加 `z-index` 层）；「今天」红点从底部 4px 小点改为顶部 7px 圆点并加白描边 |
| 全局文案 | 页面所有 V0 标识改为 V1.0 |
| 学习页 | 删掉 32/12/1 统计卡；`Choisis ton niveau` → `Choisissez votre niveau`（全文改 vouvoiement）；锁定等级由右上角小锁改为**整卡半透明遮罩**（`inset:0` + `overflow:hidden`，只盖本卡不溢出），遮罩内居中像素锁 + 「未解锁该等级」 |
| 等级测试 | 题库补足每级 10 题（A2/B1/B2 共 30 题，含中文解析）；说明页改法语为主；删除「先选一个答案」假按钮与「答错不扣分」提示，**必须作答**；选择即判定（只高亮对错，不当场展开解析） |
| 测试结果 | 标题/说明改标准法语；新增 10 题对错清单（绿 ✓ / 红 ✕），**点击任意一题展开该题解析**（含你的答案 / 正确答案 / 讲解）；正确率按实际题数计算 |
| 语法 | 从某等级点进去**只显示该等级**语法点，不再混合展示 |
| 语料页 | 等级色阶统一为暖色系由浅到深；Tous 改中性描边款，选中用暖墨实底（不再用品牌蓝，消除割裂） |
| 我的页 | 头像改为头像图片位（真机取微信头像）；等级称呼按 A1 Débutant / A2 Junior / B1 Intermédiaire / B2 Intermédiaire avancé，颜色同等级标签；等级行右侧改「解锁新等级」，删除多余说明行 |
| 等级选择 | 精简卡片文案，只留等级徽章 + 法语短句 + 状态；删除底部提示行 |
| 闪卡 | 正面右上角新增 ins 风音频图标（`data-v1="audioStub"`，点击提示「音频即将可用 · V1.1」） |
| 配套练习 | 闪卡学完新增「学完了？做一组练习吧」提示 + 练习页（选择题 / 填空题 / 翻译题三种题型）+ 练习小结 |

### 13.1 第二轮评审修改（11-28）

| 区域 | 改动 |
|---|---|
| 闪卡音频 | 点喇叭不再触发翻面（翻面判定排除 `.face__audio` 子树）；图标从右上角移到**音标正下方居中**（34px 圆，ins 风），点击缩放按压态 |
| 学习结算 | 测试白框撑满内容宽度（`width:100%` + 内边距 20/18），标题改 `Un test pour voir si vous comprenez ?`（serif 14px），副标改 `5 questions, obtenir 100% !`；配套练习补到 **5 题**（新增 2 题） |
| 语料详情 | 复制按钮此前无绑定 = bug，已接 `data-v1="copyText"`：优先 `navigator.clipboard`，`file://` 下降级 `execCommand`，成功 toast「已复制原文 ✓」 |
| 我的页 | 头部改竖向居中（头像 72px 正圆 + 昵称 + 等级）；统计卡加法语主标 + 灰色中文副标；各设置行改 serif 大字标题（Mon niveau / Objectif du jour / Expressions sensibles / Rappel quotidien）；修头像被压成方形的 `border-radius` 继承问题 |
| 教师端 | 删除「Flux de révision」四张数字卡（与 tab 计数重复）；「Mises à jour」列表保留（= 最近更新，点进编辑） |
| 采编表单 | ① Type de source / Niveau CECR 芯片可点选（原来写死不可选 = bug），选完实时显示「当前已选 B1」；② 新增 Score d'authenticité 数字输入框，> 5 报错「最多 5 分，请重新填写」并红框，空值也拦；③ Expression sensible 开关可切；④ Scène 举例补成「时间 + 地点 + 谁对谁说」并给第二个样例 |
| 提交审核 | 原来两个按钮只做路由跳转、无写入 = bug。现在点 Soumettre 会真的往 `REVIEWS` 里插一条（状态 Relecture）并跳回列表、自动切到「À réviser」、toast 说明；存草稿同理（状态 Brouillon）；KPI 与 tab 计数随之更新 |
| 返回逻辑 | 采编页左上返回改 → `adminDash`（原来回列表）；语料列表页补右上「Côté élève」兜底；全局返回热区从 12px 文字扩到 40×36 可点区 |

### 13.3 V1 原型上真机（0.9.5）

| 项 | 做法 |
|---|---|
| 目的 | 让你在手机上直接点开看到 V1 界面，不走「把原型翻译成小程序代码」那条路 |
| 做法 | 新增 `pages/proto/proto`（`<web-view src="/assets/proto/index.html">`），把原型 HTML 打包进 `miniprogram/assets/proto/`；原型加 `?app=1` 手机模式（隐藏桌面舞台与手机外框，`#rootView` 全屏渲染 + 固定 tabbar + 安全区适配） |
| 顺带修 | ① 原型首次渲染早于 `mountV1()` 导致 V1 页面不显示 → 移到挂载后 `render()`；② 列表页搜索改**实时过滤**（原来只在回车才触发，看起来像没反应）；③ 切 tab 不重绘搜索框，输入与焦点保留；④ 评分 0 分拦截 |
| 上传 | 开发版 **0.9.5**，二维码 `brand/preview-qrcode-v6.jpg` |
| 限制 | web-view 是内嵌网页，不是原生页面：无法调起微信登录/头像、无分包、体验上略有延迟。正式 V1 仍需原生实现 |

## 十四、V1.0 原生版（1.0.0）

> 上一轮 13.3 用 web-view 内嵌原型的方案在真机上不可用（微信规定 web-view 的 src 必须是 https + 业务域名，不支持包内本地 HTML）。本轮改为**真正的原生小程序页面**。

### 14.1 新增页面与入口
| 页面 | 文件 | 说明 |
|---|---|---|
| V1 多视图页 | `pages/v1/v1.*` | 一个 Page 承载 11 个视图：`levelSelect / levelIntro / levelQuiz / levelResult / review / reviewSummary / pronunciation / grammar / grammarDetail / exercise / exerciseSummary`，靠 `data.view` 切换 |
| 静态数据 | `services/v1-data.js` | 题库 30 题（A2/B1/B2 各 10）、字母 26、组合音 9、语法 6、练习 5 题，随包分发不落库 |
| 入口接入 | 首页 | Commencer / Réviser 并排；Réviser → review；Bientôt 换成 Audio V1.1 / Dialogue IA V2 / Prononciation V2 |
| 入口接入 | 学习页 | `Choisissez votre niveau`；未解锁等级加像素锁遮罩，点击进 levelIntro；新增发音/语法/等级测试三个入口 |
| 入口接入 | 闪卡 | 音标下方加 ins 风音频按钮（`catchtap` 不触发翻面）；结算页加 `Un test pour voir si vous comprenez ?` → exercise |
| 入口接入 | 我的页 | 头像取微信登录头像、居中放大；等级称呼 Débutant/Junior/Intermédiaire/Intermédiaire avancé；新增「Mon niveau → 解锁新等级」入口；设置项改法语主标+中文小字 |

### 14.2 关键纪律落地
- **等级测试现场判分、分数不落库**：`v1.js submitQuiz()` 只在内存里算正确率；通过后仅调 `api.claimLevel()` 把「等级」写云端，不写任何分数。
- **提交后统一判分**（PRD 4.1）：答题时只记录选择，不显示对错；最后一题点提交才判分。达 8/10 解锁。
- **等级只能逐级升**：云函数 `claimLevel` 校验只能升一级、不能降级；跨级点击提示先过前一级。
- **像素风**：仅用于锁图标与三处徽章（RÉUSSI/RATÉ/复习数），8bit 硬描边 + 硬投影 + 方角。

### 14.3 云端变更
- 删除全部现有用户及关联数据（users 剩余 0），下次微信登录由 `auth/ensureUser` 重建为 A1 全新用户。脚本 `scripts/delete-users.js`。
- `cloudfunctions/auth` 新增 `action:'claimLevel'`（白名单校验，只写等级），已部署。
- `services/cloud.js` / `mock.js` 新增 `claimLevel()`。

### 14.4 上传
- 开发版 **1.0.0**，二维码 `brand/preview-qrcode-v1.0.jpg`。
- 打包排除未用的 `assets/proto`（包体 213KB）。

## 十五、V1.0.4（1.0.4）

### 15.1 修复的逻辑 Bug
| 问题 | 根因 | 修法 |
|---|---|---|
| 从 A1 点语法讲解却显示 A2 内容 | `study.js goGrammar()` 取 `globalData.user.level`（已解锁最高等级），不是**从哪个等级点进去**的 | 改取 `this.data.currentLevel` |
| 语料库可看到未解锁等级的语料 | 列表没做等级过滤，且详情页可直接输 ID 进入 | 语料列表 + 详情页双端按 `levelUnlocked()` 拦截，详情页显示「这条语料是 X 级别」锁定页 |
| 日历「回到本月」点了没反应 | 按钮本身可用，真正原因是 `getCheckins` 调的 `summary` 返回对象 `{checkinDates:[...]}`，日历却当数组用 → 整月无点位 | 改为 `action:'checkins'` 并兼容两种结构；本轮按需求直接**删除**该按钮 |
| 等级色只有语料页好看 | 全局 `--lv-*` 变量还是暖棕，语料页却硬编码了蓝灰 | 全局变量改蓝灰为**唯一定义源**，删除语料页硬编码，全站等级 icon 统一 |

### 15.2 语法内容体系（20 个语法点）
- 数据源 `services/grammar-data.js`：A1 / A2 / B1 / B2 **各 5 个，共 20 个**，字段 `lv / t / zh / f(结构公式) / p(讲解段落) / ex(例句×≥2) / audio(录音占位)`。
- 结构公式形式：`futur proche = Ob. + aller (conjugué) + v.inf. 6+ complé`、`passé composé = avoir/être (conjugué) + participe passé`。
- **云端实时编辑**：新建集合 `grammar_points`（已写入 20 条）；`corpus` 云函数加 `grammarList`（学员端只读），`admin` 云函数加 `grammarList/Get/Save/Remove`。
- 学员端 `loadGrammar()` 优先读云端，失败/为空时降级到本地 `GRAMMAR_DEMO`，断网也有内容。
- 学员端语法详情新增**结构公式块** + **录音位**（未录制时显示灰按钮 + 「教师录制后上线」）。

### 15.3 教师端：语法点管理页
- 新增 `pages/admin/grammar-list`（列表 + 等级筛选 + 删除）与 `pages/admin/grammar-edit`（等级 / 中法标题 / 结构公式 / 讲解段落增删 / 例句成对增删 / 录音上传）。
- 教师端看板快捷入口加「§ Grammaire」。
- 录音用 `wx.chooseMedia` 选文件 → `wx.cloud.uploadFile` 拿 fileID 写 `audio` 字段。

### 15.4 权限体系：口令 → 角色 → 权限
- 云函数 `admin` 改为口令表 `ADMIN_PASSWORDS`，口令从环境变量读取：`FR_ADMIN_SUPER_PW → super_admin`（全部权限 + 删用户 + 管口令）、`FR_ADMIN_PW → admin`（管语料/语法/审核，不能删用户、不能改口令）。真实口令不写进代码/仓库，未配置时口令表为空（fail-closed）。
- `ROLE_CAPS` + `ACTION_CAPS` 按 action 逐项校验，越权返回 403「当前角色（X）无权执行该操作」。
- 新增 `whoami` action：登录时取回角色，前端存本地并在看板显示角色徽标。
- 修掉 `review` 分支里 `admin._id` 的空引用（口令登录时 admin 为 null 会崩）。
- 登录页改为展示两个演示账号；mock 模式同步为同一张口令表。

### 15.5 其他
- 学习页标题重设计为 **Paris 手绘风**：法国国旗三色细条 + 超大衬线主标「Bonjour Paris !」+ 手绘风铁塔素材 `assets/eiffel.png`（SVG→PNG，180×282）。
- 锁卡文案「未解锁该等级」→「**à débloquer**」。
- 我的页：删除「本周打卡 / Cette semaine」整块；今日打卡 `— / ✓` → `NON / OUI`。
- 返回按钮整体放大：nav-bar 箭头 18→24rpx、点击区 56→72rpx；学习页 `‹` 34→44rpx；教师端 `‹ Retour` 26→34rpx；日历月份箭头 56→72rpx。
- 云函数 `admin` / `corpus` 已部署；`grammar_points` 集合已建并写入 20 条。
- 开发版 **1.0.4**，包体 1.1MB（限 4MB）。

## 十六、V1.1（1.1.0）

### 16.1 学习页标题重设计
- 「Bonjour Paris !」→ **Étude**（删除铁塔与中文副标）。
- 标题用 **Playfair Display**（Didot 的开源替代，SIL OFL 1.1）：高对比衬线，法式杂志封面感。
- 字体走 **base64 Data URL 内嵌**（`wx.loadFontFace` 的 `source` 不支持包内路径，网络字体又要配 downloadFile 合法域名；内嵌最稳）。正体+斜体共 548KB，主包 1.04MB（限 4MB）。加载失败静默回退系统衬线。
- 装饰：法国国旗三色细条 + 右侧红色装饰字母 É。

### 16.2 发音规则扩充（33 条 · 四组卡片）
| 组 | 内容 | 条数 |
|---|---|---|
| Voyelles（元音组合） | a où à / un um / ou oû / é -er / eu œu / on om / th / qu / tion / gn / oi | 11 |
| Lettres（字母组合） | ô au eau / i ï y / u ù / è é ei / an am en / in ain / gu / ph / sh sch ch / con+ill / tr | 11 |
| Lettres C et G | c+[aou]→[k] / c+[eiy]→[s] / ç→[s] / g+[aou]→[g] / g+[eiy]→[ʒ] / gu+e,i→[g] / ge+[aou]→[ʒ] | 7 |
| Lettre E | 单音节→[ə] / 多音节重读→[ə] / e+双辅音→[ɛ] / e+单辅音→[ɛ] | 4 |

- 数据源 `services/pronunciation-data.js`，每条含 `g / ipa / ex / say / desc`，key 格式 `组别_序号`（如 `VOWEL_01`）用于云端按稳定标识回写音频。
- 客户端优先读云端 `pronunciation_rules` 集合的 audio 字段；无音频时喇叭置灰，点一下提示「这条规则还没录音」。
- 移除底部「音频即将可用 · V1.1」按钮，改为标题处灰色小字提示。

### 16.3 音频资源管线（AI 音色 + 真人词库）
- **批量生成**：`scripts/gen-audio.py`（Edge TTS，无需 API Key）。法语 5 个神经音色，按等级分配（A1 Denise / A2 Rémy / B1 Henri / B2 Vivienne），避免整库单调。已生成 **163 条**（33 规则 + 130 闪卡），共 1.9MB。
- **上传**：`scripts/upload-audio.js`。**踩坑记录**：node-sdk 的 `uploadFile` 在 Node 18+ 下因 `form-data` 版本不兼容而崩溃（`_getContentDisposition` 读 `path.basename` 时 path 为 undefined）。改用 `getUploadMetadata` 拿签名 + 原生 fetch 直传 COS，表单字段必须为 `Signature / x-cos-security-token / x-cos-meta-fileid / key / file`（放 header 会 403）。
- **回写数据库**：注意这个 SDK 的 `update()` 参数是**直接传字段**（不包 `data`），包一层会多出 `data` 子文档导致云函数读不到；`add()` 才是包 `data` 的写法。
- 云端现状：`pronunciation_rules` 33 条全部有音频，`flashcards` 130 条全部有 `audio` 字段，抽查下载均正常。
- **真人词库**（可选增强）：Shtooka 项目 `fra-balm-voc` 有 14605 条 CC-BY 真人发音、`fra-balm-conjug` 1371 条动词变位，格式 FLAC，可批量下载后与 AI 音色混合。

### 16.4 教师端录音入口
- 新增 `pages/admin/audio/audio`：列出所有待录音条目（闪卡 + 发音规则），显示 `已录 / 待录` 状态与总数进度条。
- 流程：点「Enregistrer」→ 申请麦克风权限 → 录音（原生 RecorderManager，mp3/16kHz）→ 浮层试听 → 满意则上传云存储并回写 `audio` 字段 → 学员端立即生效。
- 支持「À enregistrer 待录 / Enregistré 已录 / Tous 全部」筛选；已录条目可试听。
- 云函数 `admin` 新增 `audioList` / `audioSave` action，权限 `audio.read` / `audio.write`（admin 与 super_admin 均有）。
- 教师端看板快捷入口扩到 4 个（两行排布）：Nouveau corpus / Corpus / Grammaire / Audio。

### 16.5 我的页今日打卡重设计
- 不用勾叉形式：改为**胶囊状态标签** —— 已打卡为深色胶囊 + 绿色圆点 + 「OUI」；未打卡为描边空心 + 灰点 + 「NON」。

### 16.6 其他
- 闪卡页音频按钮接上真实播放：读 `card.audio` 云存储 fileID，无音频提示「这条还没有录音」。
- 开发版 **1.1.0**，主包 1.04MB。

## 十七、V1.1.1 清理与体积优化

### 17.1 删除的老版本文件（392 → 150 个文件）
| 删除项 | 数量 | 原因 |
|---|---|---|
| `miniprogram/pages/proto/` | 4 | web-view 原型页，`app.json` 早已移除注册（V1.0 改原生版后废弃） |
| `miniprogram/assets/proto/` | 1 | HTML 原型包，`ci.js` 的 ignores 已排除，不进代码包 |
| `miniprogram/assets/eiffel.png` | 1 | 标题从「Bonjour Paris」改成「Étude」后不再引用 |
| `prototype/` | 2 | HTML 原型（`index.html` + `v1-patch.js`），已被原生页完全取代 |
| `brand/v1/` | 55 | 评审过程截图留档，非运行时资源 |
| `brand/` 旧二维码 + logo 中间版本 | 9 | 只保留最终版 `logo-C-1024.png`、`logo-C-144.png` 与一张 v1.0 二维码 |
| `scripts/seed-console/` | 4 | 早期 56 卡种子数据，已被 `scripts/seed/`（136 卡）取代 |
| `cloudfunctions/*/node_modules/` | 17232 | **4 份完全相同的 wx-server-sdk 依赖**（164MB）。云函数部署时由云端安装依赖，本地这份纯属冗余；`package.json` + `package-lock.json` 保留，云端自动装 |
| `scripts/node_modules/@swc/core-linux-x64-musl` | 1 | `@swc/core` 的 musl 平台变体（60MB），本机是 glibc 用不到 |
| `assets/audio-temp/*.mp3` | 163 | 已全部上传云存储并回写数据库，本地只留 `manifest.json` 供重生成参考 |
| `3a68b741792eb4d52f8ef56adaca2e3c/` | — | 空目录 |

**保留**：`scripts/node_modules`（`miniprogram-ci` + `@cloudbase/node-sdk` 是上传与运维必需，300MB）、`services/seed-extended.js`（真实数据源）、`scripts/seed/`（最新种子数据）。

### 17.2 依赖可随时重建
新增 `scripts/restore-deps.sh`：
```bash
bash scripts/restore-deps.sh          # 恢复 scripts 依赖（上传/运维用）
bash scripts/restore-deps.sh --full   # 连 4 个云函数的本地依赖一起恢复（一般不需要）
```
脚本会自动移除 musl 平台变体（省 60MB）。

### 17.3 清理后验证
- 49 个 JS 文件语法检查全通过；25 个 JSON 解析 0 错误；23 个 WXML 标签闭合 0 不匹配。
- `app.json` 注册 19 个页面 ↔ 磁盘文件一一对应，无缺失、无未注册孤儿。
- 全站组件引用（`usingComponents`）无缺失。
- 云函数 `admin` / `corpus` 已重新部署。

### 17.4 上传
- 开发版 **1.1.1**，主包约 0.5MB（不含 scripts / node_modules）。
- 二维码：`francetude-v1.1.1-qrcode.jpg`（机器人 1）、`francetude-v1.1.1-qrcode-r2.jpg`（机器人 2，用于排除账号缓存干扰）。

---

## 十八、V1.1.2 标题重设计 · 锁卡半透明 · 音频修复 · 教师端口令修复

### 18.1 学习页标题重设计（`pages/study/`）
按参考图重做 Étude 标题区：

| 改动 | 前 | 后 |
|---|---|---|
| 标题右侧装饰 | 红色装饰字母「É」 | **删除** |
| 标题主标 | `Étude` 全蓝 | `Ét` + **红色斜体 u** + `de`（唯一暖色重音） |
| 标题下方 | 无 | **深蓝短横线**（110rpx，左对齐，约标题宽 1/3） |
| 右侧版面符号 | 无 | **浅灰「§」**（`rgba(23,57,107,.18)`，88rpx） |
| 等级区右侧 | 「Niveau」胶囊徽章 | **删除** |
| 参考图下方灰字 | — | 按要求**不加** |

对应类名：`.head__u` / `.head__sect` / `.head__rule`；已删除废弃的 `.head__mark` / `.lvnote`。

### 18.2 锁卡半透明（`study.wxss` / `study.wxml`）
- 删除 `.lv__lockbox` 白色底盒与描边，锁与文字直接浮在卡片上。
- 锁图标 `opacity: .32 → .46`，形状可辨但不压字。
- 「à débloquer」文字 `color: #24466F → rgba(36,70,111,.62)`。
- 蒙版 `rgba(246,243,236,.62) → .50`。
- **效果**：卡片内的法语例句与中文说明能隐约透出（见 `.tmp/preview-study-header.png`）。

### 18.3 音频「加载失败」根因与修复 ⭐
**根因**：`InnerAudioContext.src` **不支持云存储 fileID**（`cloud://...`）。
微信小程序必须先把 fileID 换成 https 临时链接才能播放。
实测 130 条闪卡 + 33 条发音规则的 `audio` 字段**全部是 `cloud://` fileID**，因此一点就报「音频加载失败」。

**修复**：新增 `miniprogram/utils/audio.js` 统一入口。
- `resolveUrl(fileId)`：`cloud://` → `wx.cloud.getTempFileURL()` → https 临时链接，**缓存 90 分钟**（云端有效期 2 小时）。
- `play(fileId, opts)` / `stop()` / `pause()` / `resume()` / `isPlaying()`。
- 播放失败若命中 `fail|invalid|expire` → 自动清空缓存，便于链接过期后重试。

**接入 5 处**（原先全部是裸 `createInnerAudioContext` + `src = cloud://`）：

| 文件 | 场景 |
|---|---|
| `pages/flashcard/flashcard.js` | 闪卡读音 |
| `pages/v1/v1.js` `playPron` | 组合音规则读音 |
| `pages/v1/v1.js` `playGrammarAudio` | 语法讲解录音 |
| `pages/corpus-detail/corpus-detail.js` | 语料详情（支持暂停/续播） |
| `pages/admin/audio/audio.js` | 教师端试听（本地草稿 + 云端已有） |

**云端音频现状**（`scripts/diag-audio.js` 实测）：

| 集合 | 音频字段 | 状态 |
|---|---|---|
| `flashcards` | 130 条全 `cloud://` fileID | ✅ 有音频，已修好 |
| `pronunciation_rules` | 33 条全 `cloud://` fileID | ✅ 有音频，已修好 |
| `grammar_points` | 20 条全空 | ⬜ 待录制（提示「这条语法还没有录音」）|
| `authentic_corpora` | `media_urls` 全空数组 | ⬜ 待录制（提示「这条语料还没有录音」）|

> 也就是说：**闪卡和发音规则现在能出声了**；语法和语料确实还没录，提示是准确的。

### 18.4 教师端口令「怎么输都错」根因与修复 ⭐
**根因（两层）**：
1. **部署命令漏了 `--dir`**：`tcb fn deploy admin` 未指定目录时，CLI 从**项目根目录**打包（8.8MB），上传的是错的包 —— 线上跑的一直是最早版本的 `admin`，里面**根本没有 `ADMIN_PASSWORDS` 表**，所以任何口令都返回「口令不正确」。
   修复：`tcb fn deploy admin -e <env> --dir cloudfunctions/admin --force`，四个函数（admin / corpus / study / auth）全部重部署。
2. **口令校验排在「缺少登录态」之后**：原逻辑先查 `OPENID`，没登录就直接 `fail(401)`，口令压根没机会校验。已调整为**口令优先**——口令表本身就是凭证，正确口令不再依赖登录态。

**顺带加固**：
- `roleOfPassword` 改用 `Object.prototype.hasOwnProperty.call()`，防原型污染（`constructor` / `toString` / `__proto__` 原本会命中 `Object` 原型）。
- `event` 统一归一为 `evt = event || {}`，避免参数缺失时抛异常。
- 错误提示分级：无登录态且无口令 → 401「缺少登录态，请先登录小程序或输入教师口令」；有口令但不对 → 403「口令不正确」。

**验证**（`scripts/test-admin-logic.js`，13/13 通过）：覆盖有/无 OPENID × 正确/错误/空口令 × 原型污染尝试。

> ⚠️ **部署纪律**：`tcb fn deploy` 必须带 `--dir <函数目录>`；部署后必须用 `tcb fn detail <name>` 确认线上代码含新逻辑字符串，不能只看「部署成功」。

### 18.5 新增运维脚本
| 脚本 | 用途 |
|---|---|
| `scripts/diag-audio.js` | 诊断云端各集合音频字段的真实格式（空 / cloud:// / http）|
| `scripts/verify-audio-url.js` | 验证 fileID → 临时链接 → 真实 HTTP 下载 |
| `scripts/test-audio-fix.js` | 模拟小程序环境跑通 `utils/audio.js` 全链路 |
| `scripts/test-admin-logic.js` | 教师端口令判定逻辑单元测试（13 场景）|

### 18.6 上传
- 开发版 **1.1.2**，主包 1.4MB（远低于 4MB 限制），55 个 JS 文件语法检查全通过。
- 二维码：`francetude-v1.1.2-qrcode.jpg`（机器人 1）。

---

## 十九、V1.1.2 修订（排版 + 录音试听修复 + 分类筛选 + 启动页）

### 19.1 教师端录音试听报 `INVALID_PARAM` ⭐
**根因**：`utils/audio.js` 的 `resolveUrl()` 只识别 `http://` 与 `cloud://` 两类地址，把**真机录音的本地临时文件**（Android `wxfile://tmp_xxx.mp3` / iOS `http://tmp/xxx.mp3`）误判成云存储 fileID，送进了 `wx.cloud.getTempFileURL()` —— 该接口只接受 `cloud://`，传本地路径直接返回 `INVALID_PARAM`。

**修复**（`miniprogram/utils/audio.js` 重写）：
- 新增 `isLocalTemp()` 判定本地临时路径 → **原样交给播放器**，绝不进云端转换；
- `resolveUrl()` 顺序改为：本地临时 → http 直链 → cloud fileID（带缓存） → 其它一律 reject；
- 新增 `friendlyError()`，把 `INVALID_PARAM` / `expire` / `404` / `network` 等原始报错翻译成中文提示（如「音频地址无效，请重新录制」）；
- `play()` 增加 `ctx.obeyMuteSwitch = false` —— 教师端录音时手机常处于静音状态，否则听不到声音。

**验证**：`scripts/test-audio-paths.js` 16/16 通过，覆盖本地临时路径 / cloud fileID / http 直链 / 非法输入 / 错误文案 / 播放后 `ctx.src` 正确性。

### 19.2 组合音全部改为人工录音
- 云存储删除 **33 个 `rule-*.mp3`**（`pronunciation_rules` 表 33 条**全部**是组合音规则：VOWEL 11 / LETTER 11 / CG 7 / E 4；LETTER 组是「ô, au, eau」这类元音字母组合，不是单字母）；
- 数据库 `pronunciation_rules.audio` 字段全部置空，复核「剩余带音频的组合音 = 0」；
- **字母表不受影响**：26 个字母在学生端 `v1.wxml` 的 `alpha` 区块，本来就没有音频（点一下标记已学会）；
- 教师端录音页用**小字灰色**（20rpx / `var(--c-ink-3)`）展示组合音的示例单词。

### 19.3 语法部分彻底去掉录音
| 位置 | 改动 |
|---|---|
| 教师端 `grammar-edit` | 删除「6 · Audio」整块录音区（`audiorec` / `pickAudio` / `clearAudio`）、`form.audio` 字段、save payload |
| 教师端 `grammar-list` | 删除「已录音 / 待录音」标签 |
| 学生端 `v1` 语法页 | 删除听录音 icon（`.gaudio`）与 `playGrammarAudio()` 方法 |
| 样式 | 三处死样式（`.audiorec` / `.gaudio`）一并清除 |

数据库 `grammar_points` 20 条语法点本来就无音频数据，无需清理。

### 19.4 全站分类筛选
按需求「所有页面请分类单词 / 组合音 / 句子（以及级别）可供筛选」，采用**每个列表各自一套筛选**：

| 列表 | 类别维度 | 等级维度 |
|---|---|---|
| 教师端录音页 | **四宫格**：Mots 单词 / Combinaisons 组合音 / Phrases 句子 | A1–B2 chips |
| 教师端语料库 | Vie réelle / Argot / Actualités / Médias | A1–B2 chips |
| 闪卡 | 不分类（用户明确要求） | — |

- 云函数 `admin.audioList` 扩展为三类（`card` / `rule` / `corpus`），新增 `cat` 字段；闪卡等级经 `lessons.lesson_id → level` 关联（130 张全覆盖）；
- 云函数 `admin.audioSave` 新增 `corpus` 分支 —— 语料录音写入 `media_urls` 数组（先过滤旧音频项再 push）；
- 全局 chips 样式提取到 `app.wxss`（`.chips` / `.chip` / `.chip--on` / `.chip__n` / `.lvchip--A1~B2`），录音页与语料页共用；新增 `.chips--flush` 供 `.px` 容器内使用，避免二次缩进。

### 19.5 排版修复
| 问题 | 根因 | 修复 |
|---|---|---|
| 语法页顶部中法混排挤在一行 | `.tip` 样式只定义在 `corpus-edit.wxss`，`grammar-list` 没 import 到 | `.tip` 全局化到 `app.wxss`，`.tip__zh` 强制 `display:block` 独立成行 |
| 语法公式行长文本溢出压住删除按钮 | `.row__f` 用了 `white-space:nowrap` + ellipsis | 改为 `white-space:pre-wrap` + `word-break:break-word`，允许换行 |
| 🗑 删除按钮是大粉色方块 | 直接用了 emoji + `.op--danger` 撑满整行 | 改为「Supprimer / 删除」双语文案 + 右对齐小尺寸按钮 |
| 教师端首页 `côté élève` 位置 | `.navAction` 无胶囊样式 | 改为胶囊（23rpx / 圆角 999rpx / `white-space:nowrap`），靠右显示 |
| 语料库卡片按钮溢出 | `.op` 的 `min-width:132rpx` 三个按钮撑破卡片 | 改为 `flex:1 1 0; min-width:0`；卡片改为可展开菜单（点卡片展开操作，再点收起）|
| 导航栏标题与右侧插槽重叠 | `.nav__right` 缺 `margin-left:auto`，flex 里紧跟 `.nav__left` 跑到中间偏左 | `.nav__right` 加 `margin-left:auto`；标题改用 **flex 三段布局**（left / mid / right），彻底避开绝对定位居中被压住的问题 |

### 19.6 老学生不再弹登录页
新增 **`pages/splash/splash`** 作为小程序入口页（`app.json` 首位）：

1. 等待 `App.checkSession()` 完成（最长等 2.5s，超时也放行）；
2. 有会话（老学生）→ `wx.switchTab` 直接进首页；
3. 无会话（新用户）→ `redirectTo` 登录页。

> 后续要加「小程序加载动画页面」，只需改 `splash.wxml` / `splash.wxss`（当前已带 logo + 进度条动效骨架），路由逻辑不用动。

### 19.7 权限模型说明（super admin vs admin）
| 能力 | admin | super_admin |
|---|---|---|
| 语料 / 语法 / 音频 增删改审 | ✅ | ✅ |
| 仪表盘 / 学员列表 / 审计日志 | ✅ | ✅ |
| 删除用户 `removeUser` | ❌ | ✅ |
| 修改口令 `setPassword` | ❌ | ✅ |
| 查看教师列表 `listAdmins` | ❌ | ✅ |

实现：`ROLE_CAPS.super_admin = ['*']`（通配），`admin` 为显式白名单。

### 19.8 新增运维脚本
| 脚本 | 用途 |
|---|---|
| `scripts/del-rule-audio.js` | 删除组合音 TTS 音频（云存储 + 数据库字段），支持 `--dry` |
| `scripts/del-grammar-audio.js` | 清理 `grammar_points.audio` 字段，支持 `--dry` |
| `scripts/test-audio-paths.js` | 音频地址分流单元测试（16 场景）|
| `scripts/check-wxml.js` | WXML 标签配对栈式检查（全量 24 个文件）|

### 19.9 本轮回归结果
- JS 语法检查：88 个文件全通过（`node --check`）
- JSON 解析：全部通过；`app.json` 20 个页面文件齐全，tabBar 页面均已注册
- WXML 标签配对：✅ 全部正确（24 个文件）
- 音频地址分流单测：16/16 通过
- 教师端口令逻辑单测：13/13 通过
- 云函数 `admin` 已重新部署（`--dir cloudfunctions/admin`）
- 开发版 **1.1.2** 已重新上传（版本号不变，沿用旧二维码 `francetude-v1.1.2-qrcode.jpg`）

---

## 二十、V1.1.3 学习模块重构（等级入口在前）

### 20.1 信息架构调整：等级入口在前，模块在后
上一版（1.1.2.1）做的是「四模块 Hub 在首屏，等级当筛选器」，本版按反馈改为**两级递进**：

```
学习 Tab（等级入口）→ 点等级 → 内容选择页 → 具体内容
```

| 页面 | 职责 |
|---|---|
| `pages/study` | **等级入口**：A1–B2 四张卡（兼水平进度区，已过打勾 / 当前高亮 / 下一级可测），底部「升级测试」按钮 |
| `pages/level-content`（新增） | 选定等级后的内容选择：发音 / 背单词 / 学表达 / 学语法 |
| `pages/module-*`（新增 4 个） | 各模块内容，**内部不再有任何等级筛选器**（等级已由上游固定，通过 `?lv=` 传入） |

理由：学生的第一决策是「我现在该学哪个难度」，第二决策才是「学哪类内容」。等级固定后内容页就不需要再放等级筛选器 —— 少一层选择，少一次犹豫。

### 20.2 数据层：flashcards 加 `level` 字段
教师新增闪卡时不再强制选「所属课程」，只选「级别」。但等级原本靠 `lesson_id → lessons.level` 关联，不选课程就拿不到等级。

**方案**：给 `flashcards` 加一列 `level` 直接存级别，`lesson_id` 变可选。

| 项 | 值 |
|---|---|
| 回填规则 | `level = lessons[lesson_id].level` |
| 回填结果 | A1:36 / A2:36 / B1:30 / B2:28（130 条全量）|
| 无课程卡片 | 学生端归入「自主添加」组（云函数 `moduleCards` 的 `__custom__` 分组）|

新增脚本：`scripts/backfill-level.js`（支持 `--dry`）

### 20.3 `column` 字段：单词 / 表达分类
闪卡表加一列 `column` 区分单词与短语，不新建集合。

| column | 数量 | 判定规则 |
|---|---|---|
| `word` | 90 | `pos !== 'phrase'` |
| `phrase` | 40 | `pos === 'phrase'`（每级 10 条，来自 `l-*-p` 课程）|

新增脚本：`scripts/backfill-column.js`

### 20.4 字母点击即发音
字母表原本**没有任何音频**（只有字母 + 音标）。本版：

- 用 Edge TTS（`fr-FR-RemyMultilingualNeural`，与组合音同音色）生成 26 个字母音频；
- 读取文本设计为「字母名 + 例词」（如 `A, comme dans « amiral »`），比孤立读字母更能建立音形联结；
- 上传云存储 `audio/alpha/`，写入新集合 `alphabet_letters`（letter / ipa / text / audio / order）；
- **取消「已学会」标记** —— 点了就发音，标记没有意义；
- 教师可在录音页「Lettres 字母」分类重新录制覆盖 TTS 版本。

新增脚本：`scripts/gen-alpha-audio.py`、`scripts/upload-alpha-audio.js`、`scripts/create-collection.js`

### 20.5 文案与图标
- `Les phrases` → **`Les expressions`**，「背短语」→「**学表达**」，`column: 'phrase'` 的界面徽标改为 `Expression`；
- 学生端组合音条目**去掉「已录」角标** —— 不向学生暴露教师端的工作状态；
- 语法入口放开到所有等级（`grammar_points` 本来就是 A1/A2/B1/B2 各 5 个共 20 个，是旧 study 页把入口写死成 `A1 || A2` 才挡住的）。

### 20.6 教师端闪卡管理
| 页面 | 说明 |
|---|---|
| `admin/flashcard-list`（新增） | 列表 + 新增/编辑。**筛选器从两条横贯全屏的 tabs 改为两个下拉弹层**（Type / Niveau），各自可多选 |
| `admin/flashcard-edit`（新增） | 编辑页。`column` 用分段选择器（Mot 单词 / Expression 表达），选 Expression 自动隐藏词性字段；**级别改为必填下拉**，课程改为可选下拉（不选则归入「自主添加」）|
| `admin/dashboard` | 新增「Cartes 闪卡与表达」入口 |

云函数新增 `cardList` / `cardGet` / `cardSave` / `cardRemove`（权限 `card.read` / `card.write` / `card.remove`）。

### 20.7 其它保留项（1.1.2.1 已做，本版延续）
- 首页「一天一句」与语料库**全面解除等级门禁** —— A1 学生可读 B2 原句，详情页只给一句「这句偏难」的提示；
- 语法部分**全链路无录音**；
- 33 条组合音音频**已全部删除**，改为教师人工录制。

### 20.8 回归与发布
- JS 语法 / JSON 解析 / WXML 配对（31 个文件）全通过；app.json 27 个页面文件齐全；
- `scripts/test-module-logic.js` **39/39 通过**（新增 level 字段、多选筛选、模块可见性、语法全覆盖、字母音频等 10 组用例）；
- 音频地址分流 16/16、教师端口令 13/13；
- 主包 1.5MB（限 4MB）；
- 四个云函数已重新部署并验证线上含新逻辑；
- 开发版 **1.1.3** 已上传，二维码 `francetude-v1.1.3-qrcode.jpg`（机器人 1）。

---

## 二十一、V1.1.3 修订（上传服务异常 / 筛选下拉 / 布局 / 教师端全法语）

### 21.1 「服务异常」根因与修复 ⭐
**根因**：上一轮新增的 `audioSave` / `cardSave` 写库时漏了 `data:` 包裹。
`wx-server-sdk` 的 `doc().update()` 必须传 `{ data: {...} }`，写成 `update({ audio })` 会抛
`CloudSDKError: parameter.data should be object instead of undefined` → 被 catch 成 500「服务异常，请稍后重试」。

**修复**：一次修掉 6 处 —— `audioSave` 的 card / letter / rule / corpus 四个分支，以及 `cardSave` 的 update 与 add。
已部署并用真实 fileID 验证 `update({ data: { audio } })` 结构可用。

> ⚠️ **工程纪律**：云函数里**所有** `db.collection().doc().update()` 和 `.add()` 都必须包一层 `data:`。
> 老代码（corpus / grammar 分支）一直是对的，只有新增的 audio/card 分支写漏了。

### 21.2 录音页筛选器改三个下拉多选
原先「类别四宫格 + 等级 chips + 状态 tabs」平铺占满首屏。改为 **Type / Niveau / Statut 三个下拉弹层**，各自可多选，复用闪卡列表页的多选交互。计数基于全量，不随筛选变化。

### 21.3 Côté élève 位置
原先放在导航栏右侧插槽，被微信胶囊按钮（`...` `◎`）遮挡点不到。改到**内容区顶部**，`Aujourd'hui` 标题行右侧，角色徽章上方，做成「Voir côté élève →」按钮。理由：完全避开胶囊、全称不被压缩、语义上属于视图切换。

### 21.4 教师端 UI 全法语
教师端 9 个页面的**可见 UI 文案**（按钮、提示、placeholder、toast、空状态）全部改为标准法语；**教学数据里的中文保留**（语料译文、闪卡中文释义、语法中文讲解 —— 那是教师要编辑的内容，不是界面标识）。

⚠️ 踩坑记录：法语撇号（`l'`、`d'`）会截断 JS 单引号字符串和 WXML `{{}}` 里的单引号字符串。
处理方式：JS 改用双引号包裹；WXML 用 `&#39;` 实体。

### 21.5 回归与发布
- JS 语法 / JSON / WXML 配对（31 文件）全通过；事件绑定全部有实现；主包 1.5MB
- 模块逻辑 39/39、音频地址 16/16、口令 13/13
- 覆盖上传开发版 **1.1.3**（版本号不变），二维码已重新生成

---

## 二十二、V1.1.3 再修订（筛选涂黑 / 卡片重排 / 录音时间戳 / 顶部留白）

### 22.1 筛选器选中态不显示 ⭐
**根因**：WXML 里写了 `{{catSel.indexOf(item.code) > -1 ? ... : ''}}`，但 WXML `{{}}` **表达式不支持调用 JS 方法**（`indexOf` 恒为无效），所以筛选生效了、选项却永远不涂黑，用户看不出选了哪条。

**修复**：在 JS 里预算布尔 map（`catSelMap` / `levelSelMap` / `statutSelMap`），WXML 改成查表 `{{catSelMap[item.code] ? ... : ''}}`。涉及录音页与闪卡列表页两组筛选器。

> ⚠️ **工程纪律**：WXML `{{}}` 里只能做纯表达式（取值、比较、三元、逻辑），**不能调方法**。需要 `includes/indexOf` 的判定，一律在 JS 里预算成 map 再传给视图。

### 22.2 闪卡管理页每条排版重排
旧版把「主词 + 类型 tag + 等级 tag」塞进 `row__top` 一行（flex space-between），主词一长就被挤成省略号、tag 变形。改为六层纵向结构：
`徽章行（等级/类型/录音状态）→ 法语主词（36rpx 视觉主角）→ 音标+词性（小字灰）→ 中文释义 → 所属课程 → 展开操作`，
每层各占其位互不挤压，录音状态靠右对齐、最近录制带相对时间。

### 22.3 顶部空白过大（全站验证）
**根因**：`nav-bar` 组件末尾自带占位块 `height = statusBarHeight + navBarHeight`，页面根节点又写了 `padding-top:{{topPad}}px`（topPad 是同一个值），**双重占位 = 两倍导航栏高度空白**。

**修复**：脚本验证全站后，对**18 个「有 nav-bar 又写 padding-top」的页面**统一去掉根节点 padding-top，保留组件自带占位。
`tabBar` 页与登录页（无 nav-bar）的 padding-top **必须保留**（那是给状态栏留位），未动。

### 22.4 音频时间戳 + 按录音时间倒序
- 用户要求「每条数据表加一列录音时间戳，新数据覆盖旧的」。
- `audioSave` 四分支（card / letter / rule / corpus）写库时统一加 `audio_at: Date.now()`；
- `audioList` 每条返回 `audioAt`，并**按 audioAt 倒序**——最近录的排最前，录坏的音一保存就冲到顶，方便立刻找到删除；未录音的沉底；
- 列表每行显示相对时间（à l'instant / il y a X min…）；
- mock 模式同步该行为。

### 22.5 回归与发布
- WXML 配对 31 文件全通过；模块逻辑 39/39、音频地址 16/16、口令 13/13；
- 本轮针对性测试 28/28（选中态 map / 时间戳倒序 / 双重占位清除 / 卡片六层结构）；
- `admin` 云函数已单独部署并云端调用验证（401 鉴权正常，函数无运行时错误）；
- 覆盖上传开发版 **1.1.3**（版本号不变），二维码重新生成 `francetude-v1.1.3-qrcode.jpg`（470×470，可解析）。

---

## 二十三、V1.1.4（头像加载 / 学习页白屏 / 教师端列表重排 / 启动加载页）

### 23.1 「我的」页头像加载失败 ⭐
**根因**：微信「头像昵称填写能力」（`open-type="chooseAvatar"`）回调给的 `avatarUrl` 是
**本地临时文件路径**（`wxfile://tmp_xxx` / `http://tmp/xxx`），**小程序重启即失效**。
登录时直接把这个临时路径写进 `users` 表，「我的」页 `<image>` 必然加载不出来。

**修复**（新增 `miniprogram/utils/avatar.js`）：
1. 选完头像立刻 `wx.cloud.uploadFile` 上传到云存储 → 拿到永久 `fileID`；
2. 数据库只存 `fileID`；
3. 渲染时 `resolveAvatarUrl()` 把 `fileID` 经 `wx.cloud.getTempFileURL()` 换成可渲染链接；
4. 兼容三种来源：`cloud://` 走转换、`http(s)://` 直用、本地临时路径原样用。

**附带增强**：「我的」页头像可点击更换（`wx.chooseMedia` 选图 → 上传 → `updateProfile` 回写），
右下角挂相机角标提示可点。存量失效头像自动退回字母头像，不再显示破图。

### 23.2 学习模块 5 页持续白屏 ⭐
**根因（两个叠加，与网络无关）**：
- 这 5 页（`level-content`、`module-words/phrases/grammar/pronunciation`）的 JSON
  **没有注册 `nav-bar` 组件** —— wxml 里的 `<nav-bar>` 被微信当未知元素忽略，导航栏不渲染；
- 这 5 页**完全没有 `.wxss` 文件**，而它们依赖的 `.mhead` / `.section` / `.hubintro` /
  `.mod__right` / `.mod__n` / `.empty__hint` 在 `app.wxss` 里也**没定义**，标题区与模块卡全部塌陷。

**排查过程**：先用诊断云函数实读云端数据（15 门课 / 130 张卡 / A1+word 25 条 / 语法 20 条 `lv` 字段正确），
**确认后端与 API 层完全正常**，问题纯在前端渲染。

**修复**：5 页 JSON 补 `usingComponents` 注册 nav-bar；`app.wxss` 补齐 11 个缺失全局类；
顺手清掉 `module-words` 里孤立的 `class="l"`。

### 23.3 教师端 Corpus / Grammaire 两页重排
**旧版问题**（见截图）：操作按钮藏在「Actions」折叠区要点两次；展开后三个按钮横排撑破卡片，
语法页的 `Supprimer` 直接浮在公式行上方。

**新排版**（参照录音页 `arow` 观感，两页共用 `listrow.wxss`）：
```
标题（一眼看清是哪一条）
标签行（类型 / 等级 / 敏感 / 状态）
──────────────
[ Réviser ] [ Modifier ] [ Supprimer ]   ← 常驻底部栏，横向平分，绝不溢出
```
语料页去掉法语原文长文本，语法页去掉公式块与中文讲解 —— 预览只需知道是哪一条内容。
`corpus-list.js` 移除已失效的 `openId` / `toggleOps`。

### 23.4 启动加载页（接入用户自制组件）
把 `franceetude-login-handoff.zip` 里的 `login-loading` 组件接入首页，**覆盖式**（无页面跳转闪烁）：
- 组件整目录拷入 `miniprogram/components/login-loading/`（含 126KB 内联 TTF 字体 + logo）；
- 首页以 `wx:if="{{showLoader}}"` 全屏覆盖，`bind:finish` 后移除即露出首页；
- **2.5 秒**为节奏基准（用户要求 2-3s），并做**真实进度接管**：3 个首页请求各推进 33%，
  弱网下 2.5s 兜底强制走满，不卡住用户；
- 进程存活期内只播一次（`app.globalData.loaderShown`），冷启动才重播；
- 未登录要跳登录页时，先收起加载页，避免对着动画空等。

> ⚠️ 遵守交接包的 4 条硬约束：`.ll__fill` 不加 `transition`、动效元素默认可见、
> 柔光用 `radial-gradient` 不用 `filter: blur`、字体用 TTF 不用 woff2。

### 23.5 回归与发布
- WXML 配对 32 文件全通过；34 个 JSON 全部合法；所有 `usingComponents` 路径有效；
- 模块逻辑 39/39、音频地址 16/16、口令 13/13；
- 本轮针对性测试 **63/63**（白屏修复 / 头像链路 / 教师端重排 / 加载页接入）；
- 主包 1.7MB（限 4MB），加载页组件 172KB；
- 临时诊断函数 `diagcheck` 已删除，云端仅保留 4 个业务函数；
- 开发版 **1.1.4** 已上传，二维码 `francetude-v1.1.4-qrcode.jpg`（470×470，可解析）。

---

## 二十四、V1.1.4 返工（白屏真凶 / 启动动画归位 / 头像引导）

### 24.1 学习页持续白屏 —— 上一轮误判，本轮根治 ⭐
上一轮判断为「缺 wxss / 组件未注册」，补完仍白屏。本轮用**模拟小程序运行时逐个 require 页面 JS**，
定位真凶：`module-words/phrases/grammar/pronunciation` 四个页面首行
`require('../../../services/api')` 比正确路径**多一级 `..`**，指向不存在的目录 →
`Cannot find module` → 整个页面 JS 崩溃、`Page()` 从未注册 → 纯白屏、点击无反应。

**修复**：8 处 `../../../` 统一改为 `../../`（services/api、grammar-data、v1-data、
pronunciation-data、utils/audio）。复验：模拟加载 18 个页面全部成功、0 崩溃。

> ⚠️ **工程纪律**：`pages/xxx/xxx.js` 位于 `miniprogram/pages/` 下（两级），
> 引用 `miniprogram/services/*` 或 `miniprogram/utils/*` 一律用 `../../`，不是 `../../../`。
> 白屏排查第一步应先用模拟加载验证 JS 能否 require 成功，再谈样式。

### 24.2 启动动画归位到 splash ⭐
上一轮把用户自制的 `login-loading` 动画挂在 `index` 首页做覆盖层，但小程序冷启动第一站是
`app.json` 的 `pages[0]` = `pages/splash/splash`（旧的最简闪屏）——所以必然「先看到首页，
动画才在背景淡入」，且组件 2.9s 眨眼时序与首页 2500/2900ms 计时打架。

**修复**：
- 动画组件移到 `splash`：全屏播放，进度由组件按 `duration=2500` 自行推进，走完淡出触发 `finish`；
- splash.js 改为「动画播完 + 会话校验完成」双就绪才跳，会话校验最多等 2.5s、动画 3.2s 兜底，绝不卡死；
- index 首页彻底移除加载层组件、注册、计时逻辑；app.js 移除 `loaderShown` 标记。

### 24.3 头像：进「我的」页弹一次引导授权
微信自 2021 年起禁止静默获取头像（`getUserInfo/getUserProfile` 头像字段已回收），
老用户又走 `checkSession` 直接进首页、不经过登录页，所以上一轮写在登录页的上传逻辑对老用户无效。

**修复**：进「我的」页若检测到无有效头像、且本机从未引导过，弹一次授权引导——
用微信官方 `open-type="chooseAvatar"` 拿头像 → 上传云存储 fileID → `updateProfile` 回写 → 刷新显示；
弹过即写本地标记 `fm_avatar_guide_done`，不再打扰。默认先显示品牌字母头像兜底，随时可点头像更换。

### 24.4 产物清理
按用户勾选删除：旧版二维码（1.1.2/1.1.3）与预览图、`.tmp` 历史设计稿；
保留最新 1.1.4 二维码、动画解压包（`.tmp/lh`、`.tmp/login-handoff`）、login-loading 组件。

### 24.5 回归与发布
- 模拟加载 18 页 0 崩溃；WXML 配对 32 文件、JSON 34 个全合法；
- 模块逻辑 39/39、音频 16/16、口令 13/13；本轮针对性测试 **43/43**；
- 主包 1.7MB（限 4MB）；本轮无云函数改动，无需部署；
- 覆盖上传开发版 **1.1.4**，二维码重新生成（17:10，可解析）。

---

## 二十五、V1.1.4 内容大扩充：A1/A2 语法按 CECR 补满 + 例句/词卡全配音（2026-12-07）

用户诉求：往 A1/A2 多输入内容——按 CECR 把每个等级语法知识补满；所有语法例句加播放键、先用 TTS 填充后期可重录；A1/A2 各加 50 单词 + 音频、20 表达 + 音频。覆盖 1.1.4，出新二维码。

### 25.1 权威依据说明
CECR（CEFR）官方只定义「能做什么」的能力描述，**不发布法语语法点清单**。A1/A2 的具体语法范围取自基于 CECR 的法语教学大纲：Alliance Française A1/A2 课程大纲、DELF A1/A2 官方 checklist（France Éducation international / 法国教育部）。据此整理出清单，而非自行编造。

### 25.2 语法补满
- `miniprogram/services/grammar-data.js`：A1 由 5 → **20 条**，A2 由 5 → **20 条**，B1/B2 各 5 条不变，共 50 条。
- A1 新增：主语人称代词、否定、疑问句、主有/指示形容词、重音代词、地点/时间介词、数量表达、形容词配合、名词复数、近过去时、命令式、代词式动词、常用不规则动词等。
- A2 新增：imparfait、imparfait vs passé composé、宾语/关系代词、比较级最高级、条件式、si 条件句、主有/指示代词、泛指词、副词、疑问词、因果连接、代词式动词复合过去时、使役 faire、过去分词配合等 15 条。
- 每条新增 `exAudio` 数组字段，与 `ex` 例句一一对应（`exAudio[idx]` 对应 `ex[idx][0]` 法语例句）。导出前统一补空占位，前端做兼容。

### 25.3 例句播放交互
- `module-grammar.wxml`：每条例句右侧加独立喇叭按钮，按 `exAudio[exIdx]` 判空置灰。
- `module-grammar.js`：引入 `utils/audio.js`，新增 `playExample`（点同一句可停止）、`normalize`（兼容云端老数据缺 exAudio）、`onUnload` 停止播放。
- `app.wxss`：`.gex` 改 flex 布局，新增 `.gex__main/.gex__spk` 系列样式，喇叭造型复用发音模块的 `prule__spkico`。
- 音频地址分流沿用 `utils/audio.js`：`cloud://` 走 `getTempFileURL`，本地临时路径原样播放。

### 25.4 词卡扩充
- `scripts/expand-content-a1a2.js`（幂等）：A1/A2 各 +50 单词、+20 表达，按 CECR 话题均匀分布（问候/身份、家庭、数字时间、饮食、购物、交通、居家、健康、学校工作等），避开 seed 已有词条。
- 结果：seed 270 条（A1/A2 单词各 76、表达各 30；B1/B2 不变）。`--dry` 预演 + 幂等复跑验证通过。

### 25.5 TTS 与上传（全链路脚本化）
- `scripts/sync-content-a1a2.js`：本地语法点/词卡同步到云端（按 `lv|t` / `_id` 匹配，幂等，不覆盖教师录入的 audio）。
- `scripts/gen-audio.py`：新增 `--only grammar`（每条例句一个 mp3）、`--only newcards`（仅 140 张新词卡，不重生成旧的 130 张）。音色沿用等级分配（A1=Denise、A2=Remy、B1=Henri、B2=Vivienne）。产出 102 条例句音频 + 140 张词卡音频。
- `scripts/upload-audio.js`：新增 grammar 段上传 + 按 `(lv,t)` 聚合回写 `grammar_points.exAudio[idx]`；词卡音频回写 `flashcards.audio`。

### 25.6 回归与发布
- 本轮针对性测试 `scripts/test-content-expansion.js` **32/32**；WXML 32 文件配对正确；JS 语法检查通过。
- 云端终验：A1/A2 语法点 41/41 有例句音频、新增词卡 140/140 有音频（fileID 正确）；flashcards 270 条全部有音频。
- 覆盖上传开发版 **1.1.4**（版本号不变），重新生成二维码。
