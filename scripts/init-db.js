/**
 * 云开发环境初始化脚本（CloudBase / 腾讯云 TCB）
 *
 * 用法一（推荐，不用装依赖）：
 *   export TCB_ENV_ID=skyeapp-d4g7ivrabe7822734
 *   export TCB_SECRET_ID=你的SecretId
 *   export TCB_SECRET_KEY=你的SecretKey
 *   node scripts/init-db.js
 *
 * 用法二（在 scripts 目录内）：
 *   cd scripts && npm install && npm run init
 *
 * 作用：
 *   1) 创建 PRD 10.1 列出的 15 个集合（已存在则跳过）
 *   2) 导入种子数据（levels 4 / lessons 7 / flashcards 56 / authentic_corpora 38）
 *   3) 校验导入结果，并打印需在控制台手工创建的索引清单
 *
 * 幂等：重复执行不会重复插入（按 _id 判重）。
 */

const path = require('path')
const fs = require('fs')
const { loadCloudKey } = require('./cloud-key')

const CLOUD_KEY = loadCloudKey()
const ENV_ID = CLOUD_KEY.envId
const SECRET_ID = CLOUD_KEY.secretId
const SECRET_KEY = CLOUD_KEY.secretKey

if (!SECRET_ID || !SECRET_KEY) {
  console.error(`
缺少密钥。请先在腾讯云控制台获取 API 密钥，或配置固化文件：
  ~/.francetude-cloudbase.json
然后运行：node scripts/init-db.js
`)
  process.exit(1)
}
console.log(`[密钥来源] ${CLOUD_KEY.source}`)

// 依次尝试从 scripts/ 与本目录解析依赖，避免必须先 cd
function loadSDK() {
  const candidates = [
    '@cloudbase/node-sdk',
    path.join(__dirname, 'node_modules', '@cloudbase', 'node-sdk'),
    path.join(__dirname, '..', 'scripts', 'node_modules', '@cloudbase', 'node-sdk'),
  ]
  for (const c of candidates) {
    try {
      return require(c)
    } catch (e) { /* try next */ }
  }
  return null
}

const tcb = loadSDK()
if (!tcb) {
  console.error(`
缺少依赖 @cloudbase/node-sdk。二选一：

  A) 在任意目录执行一次：
     npm i -g @cloudbase/node-sdk    # 然后 NODE_PATH 指向全局，或
     cd scripts && npm install       # 推荐

  B) 直接用云开发控制台手工导入 scripts/seed/*.json（4 个文件），
     再按本脚本输出的索引清单建索引。
`)
  process.exit(1)
}

// region 必须与环境所在地域一致（本项目环境在 ap-shanghai），否则会报 Env Not Exists
const REGION = CLOUD_KEY.region
const app = tcb.init({ env: ENV_ID, secretId: SECRET_ID, secretKey: SECRET_KEY, region: REGION })
const db = app.database()

const COLLECTIONS = [
  'levels',
  'lessons',
  'flashcards',
  'users',
  'user_preferences',
  'user_settings',
  'checkins',
  'flashcard_progress',
  'learning_records',
  'admin_accounts',
  'admin_audit_logs',
  'system_settings',
  'content_items',
  'authentic_corpora',
  'authentic_corpus_reviews',
]

const SEED_FILES = [
  { name: 'levels', title: 'CEFR 等级' },
  { name: 'lessons', title: '课程' },
  { name: 'flashcards', title: '闪卡' },
  { name: 'authentic_corpora', title: '真实语料' },
]

const INDEXES = [
  { collection: 'authentic_corpora', field: 'review_status', note: '列表按状态筛选' },
  { collection: 'authentic_corpora', field: 'source_type', note: '类型筛选' },
  { collection: 'authentic_corpora', field: 'cefr_level', note: '等级筛选' },
  { collection: 'authentic_corpora', field: 'topic_tags', note: '数组字段，多值索引' },
  { collection: 'checkins', field: 'openid + date', note: '建议设为唯一索引' },
  { collection: 'flashcard_progress', field: 'openid + card_id', note: '建议设为唯一索引' },
  { collection: 'learning_records', field: 'openid + created_at', note: '按时间倒序取记录' },
  { collection: 'flashcards', field: 'lesson_id', note: '按课取卡' },
  { collection: 'lessons', field: 'level + order', note: '按等级取课并排序' },
]

const resolveSeed = (name) => {
  const paths = [
    path.join(__dirname, 'seed', `${name}.json`),
    path.join(__dirname, '..', 'scripts', 'seed', `${name}.json`),
  ]
  return paths.find((p) => fs.existsSync(p)) || null
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name)
    console.log(`  + 已创建 ${name}`)
  } catch (e) {
    const msg = String((e && (e.message || e.code)) || '')
    const code = String(e.code || '')
    // 只有「集合已存在」才算成功。注意不能用 /exist/i 匹配整条消息，
    // 因为环境不存在的报错 "Env Not Exists" 里同样含 Exist，会被误判成已存在。
    if (code === 'DATABASE_COLLECTION_EXIST' || /collection.*already|already.*collection/i.test(msg)) {
      console.log(`  · 已存在 ${name}`)
    } else if (/INVALID_ENV|Env Not Exists/i.test(msg) || code === 'INVALID_ENV') {
      console.log(`  ✗ 环境无效，建集合失败：${name}`)
      throw new Error(`环境 ${ENV_ID} 不存在或不属于当前密钥账号，请检查环境 ID 与密钥是否同一账号`)
    } else {
      console.log(`  ! 创建失败 ${name}：${msg}`)
    }
  }
}

async function importSeed({ name, title }) {
  const file = resolveSeed(name)
  if (!file) {
    console.log(`  ! 跳过 ${name}：找不到种子文件`)
    return { name, inserted: 0, skipped: 0 }
  }
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'))
  const coll = db.collection(name)

  // 用 _id 判重，保证脚本可重复执行
  const existing = new Set()
  const PAGE = 100
  for (let skip = 0; ; skip += PAGE) {
    const res = await coll.field({ _id: true }).skip(skip).limit(PAGE).get()
    if (!res.data.length) break
    res.data.forEach((d) => existing.add(d._id))
    if (res.data.length < PAGE) break
  }

  const todo = rows.filter((r) => !existing.has(r._id))
  if (!todo.length) {
    console.log(`  · ${title}（${name}）已有 ${rows.length} 条，无需导入`)
    return { name, inserted: 0, skipped: rows.length }
  }

  const BATCH = 20
  let inserted = 0
  for (let i = 0; i < todo.length; i += BATCH) {
    const chunk = todo.slice(i, i + BATCH)
    await Promise.all(chunk.map((doc) => coll.add(doc).catch((e) => {
      console.log(`\n  ! ${name} 单条写入失败 ${doc._id}：${String(e.message || e)}`)
    })))
    inserted += chunk.length
    process.stdout.write(`  · ${title} ${Math.min(i + BATCH, todo.length)}/${todo.length}\r`)
  }
  console.log(`  + ${title}（${name}）导入 ${inserted} 条`)
  return { name, inserted, skipped: rows.length - todo.length }
}

async function verify() {
  console.log('\n[3/4] 写入结果校验')
  for (const { name, title } of SEED_FILES) {
    try {
      const res = await db.collection(name).count()
      console.log(`  · ${title}（${name}）：${res.total} 条`)
    } catch (e) {
      console.log(`  ! ${name} 统计失败：${String(e.message || e)}`)
    }
  }
}

async function main() {
  console.log(`\n========================================`)
  console.log(` FrancEtude 法语小站 · 云环境初始化`)
  console.log(` 环境 ID：${ENV_ID}`)
  console.log(`========================================\n`)

  console.log('[1/4] 创建集合（15 个）')
  for (const c of COLLECTIONS) await ensureCollection(c)

  console.log('\n[2/4] 导入种子数据')
  const summary = []
  for (const s of SEED_FILES) summary.push(await importSeed(s))

  await verify()

  console.log('\n[4/4] 需在控制台手工创建的索引')
  console.log('  路径：云开发控制台 → 数据库 → 选集合 → 索引管理 → 新建索引')
  INDEXES.forEach((i) => console.log(`  - ${i.collection}.${i.field}　（${i.note}）`))

  const total = summary.reduce((a, b) => a + b.inserted, 0)
  console.log(`\n完成，本次新增 ${total} 条。下一步：`)
  console.log('  1) 微信开发者工具里右键 cloudfunctions/{auth,study,corpus,admin} → 上传并部署（云端安装依赖）')
  console.log('  2) 打开小程序 → 微信登录 → 云开发控制台 → users 集合把自己那条的 role 改成 admin')
  console.log('  3) 重新进入「我的 → 教师入口」即可使用后台\n')
}

main().catch((e) => {
  console.error('\n初始化失败：', e)
  process.exit(1)
})
