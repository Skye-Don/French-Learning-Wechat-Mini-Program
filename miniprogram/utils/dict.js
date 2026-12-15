/** 业务枚举与展示映射（前后端共用同一套 code） */

const SOURCE_TYPES = [
  { code: 'real_life', label: '真实生活', color: 'blue' },
  { code: 'slang', label: '俚语表达', color: 'red' },
  { code: 'news', label: '时事新闻', color: 'line' },
  { code: 'media', label: '影视社媒', color: 'line' },
  { code: 'ai_assisted', label: 'AI 辅助', color: 'line' },
]

/**
 * 地区变体。
 * flag 字段已不再使用 emoji（Windows 版开发者工具不渲染国旗，会退成 "FR" 字母），
 * 改用 components/flag-dot 纯 CSS 绘制，按 code 取旗。
 * 保留 flag 字段仅为兼容旧数据/导出脚本。
 */
const VARIETIES = [
  { code: 'FR', label: '法国', flag: 'FR' },
  { code: 'QC', label: '魁北克', flag: 'QC' },
  { code: 'BE', label: '比利时', flag: 'BE' },
  { code: 'CH', label: '瑞士', flag: 'CH' },
]

const CEFR = ['A1', 'A2', 'B1', 'B2']

const REVIEW_STATUS = [
  { code: 'draft', label: '草稿' },
  { code: 'collected', label: '已采集' },
  { code: 'authenticity_check', label: '真实性校验' },
  { code: 'expert_review', label: '语言审核' },
  { code: 'culture_review', label: '文化审核' },
  { code: 'copyright_check', label: '版权校验' },
  { code: 'published', label: '已发布' },
  { code: 'archived', label: '已归档' },
]

const COPYRIGHT = [
  { code: 'original', label: '原创' },
  { code: 'authorized', label: '已授权' },
  { code: 'quoted', label: '合规引用' },
  { code: 'pending', label: '待确认' },
]

const COPYRIGHT_FR = ['Original', 'Autorisé', 'Citation', 'À confirmer']

/**
 * 教师端专用的法语显示名。学习端仍用中文 label，
 * 所以另开一份 fr 字段而不是覆盖 label —— 两端的读者不一样。
 */
const REVIEW_STATUS_FR = {
  draft: 'Brouillon',
  collected: 'Collecté',
  authenticity_check: 'Authenticité',
  expert_review: 'Relecture linguistique',
  culture_review: 'Relecture culturelle',
  copyright_check: 'Droits',
  published: 'Publié',
  archived: 'Archivé',
}

const SOURCE_TYPES_FR = {
  real_life: 'Vie réelle',
  slang: 'Argot',
  news: 'Actualité',
  media: 'Médias',
  ai_assisted: 'Assisté IA',
}

const labelOf = (list, code) => {
  const hit = list.find((i) => i.code === code)
  return hit ? hit.label : code
}

const metaOf = (list, code) => list.find((i) => i.code === code) || {}

module.exports = {
  SOURCE_TYPES, VARIETIES, CEFR, REVIEW_STATUS, COPYRIGHT,
  REVIEW_STATUS_FR, SOURCE_TYPES_FR, COPYRIGHT_FR,
  labelOf, metaOf,
}
