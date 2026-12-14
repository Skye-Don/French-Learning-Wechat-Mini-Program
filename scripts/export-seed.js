/**
 * 从 miniprogram/services/seed.js 导出云数据库可导入的 JSON
 * 用法：node scripts/export-seed.js
 */
const fs = require('fs')
const path = require('path')

const seed = require('../miniprogram/services/seed')

const OUT_DIR = path.join(__dirname, 'seed')
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true })

const levels = [
  { code: 'A1', order: 1, labels: '入门', desc: '打招呼、点单、问路' },
  { code: 'A2', order: 2, labels: '初级', desc: '办事、购物、约时间' },
  { code: 'B1', order: 3, labels: '进阶', desc: '职场、俚语、地区变体' },
  { code: 'B2', order: 4, labels: '高阶', desc: '新闻、论证、书面表达' },
]

function write(name, data) {
  const file = path.join(OUT_DIR, `${name}.json`)
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8')
  console.log(`✓ ${name}.json  ${data.length} 条`)
}

write('levels', levels)
write('lessons', seed.lessons)
write('flashcards', seed.flashcards)
write(
  'authentic_corpora',
  seed.corpora.map((c) => ({
    ...c,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }))
)

console.log('\n导入方式：云开发控制台 → 数据库 → 对应集合 → 导入 → 选择 JSON 文件')
