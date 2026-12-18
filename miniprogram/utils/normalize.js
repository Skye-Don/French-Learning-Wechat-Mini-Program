/**
 * 法语答案归一化 —— 用于填空题判分与结果展示
 *
 * 背景：法语存在省音（élision），`je` + `ai` → `j'ai`、`de` + `eau` → `d'eau`。
 * 题干里已把省音写进题干（`Quand j'étais petit, j'___ souvent au parc.`），
 * 学生填的却往往是不带撇号的词干（`allais`）。若做严格字符串比较，
 * 学生填 `allais` 会被判错——但这在法语里完全正确。
 *
 * 归一化口径（完全归一化，可在下方常量处单点调整）：
 *   步骤 1 · 剥离开头的省音前缀簇（j' d' l' n' c' m' t' s' qu'）
 *   步骤 2 · 剥离开头的完整主语/介词 + 空格（je / de / le / la / ne / que / ce / me / te / se / j）
 *   步骤 3 · 剥离所有撇号变体（' ’ ´ `）
 *   步骤 4 · 去掉所有空白字符
 *   步骤 5 · 统一小写
 *   步骤 6 · 去掉首尾标点（. , ! ? ; : 及全角变体）
 *
 * 等价示例：
 *   `j'allais` ≡ `allais` ≡ `J'ALLAIS` ≡ `j allais` ≡ `je allais`
 *   `suis allé` ≡ `je suis allé` ≡ `Suis Allé !`
 * 判定错误的示例（不会误判为对）：
 *   `allais` ≠ `vais`；`allais` ≠ `irai`；空作答 ≠ 任何非空答案
 *
 * 注意：归一化只影响「是否相等」的判定，不影响展示给学生和题库的原文。
 */

/* 步骤 1：省音前缀簇（后接撇号）。j/d/l/n/c/m/t/s + qu */
const LEAD_ELISION = /^(?:qu|j|d|l|n|c|m|t|s)['’´`]\s*/i
/* 步骤 2：完整主语/介词 + 空格（含不带撇号的 j） */
const LEAD_FULL = /^(?:je|de|le|la|ne|que|ce|me|te|se|j)\s+/i
/* 步骤 3：所有撇号变体 */
const APOSTROPHE = /['’´`]/g
/* 步骤 4：空白字符（含全角空格） */
const WS = /\s+/g
/* 步骤 6：首尾标点 */
const EDGE_PUNCT = /^[.,!?;:…。！？；：]+|[.,!?;:…。！？；：]+$/g

/**
 * 归一化一个字符串，用于答案比较
 * @param {*} input 任意值（null / undefined 安全）
 * @returns {string} 归一化后的比较用字符串
 */
function normalize(input) {
  if (input === null || input === undefined) return ''
  let s = String(input).trim()
  if (!s) return ''
  s = s.replace(LEAD_ELISION, '')  // 省音前缀簇
  s = s.replace(LEAD_FULL, '')     // 完整主语 / 介词
  s = s.replace(APOSTROPHE, '')    // 撇号
  s = s.replace(WS, '')            // 空白
  s = s.toLowerCase()              // 大小写
  s = s.replace(EDGE_PUNCT, '')    // 首尾标点
  return s.trim()
}

/**
 * 判断两个答案是否等价（归一化后比较）
 * @param {*} a 学生作答
 * @param {*} b 标准答案
 * @returns {boolean}
 */
function same(a, b) {
  const na = normalize(a)
  const nb = normalize(b)
  // 两侧都为空时不算对（空答案不能蒙对）
  if (!na || !nb) return false
  return na === nb
}

module.exports = { normalize, same }
