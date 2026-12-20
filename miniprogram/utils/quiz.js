/**
 * 四选一选项生成（百词斩模式）
 *
 * 规则：
 *  - 题干 = 法语词/表达（lemma），四个选项 = 中文释义，有且仅有一个正确。
 *  - 正确项优先用卡片自带的 distractors（预生成的语义相近干扰项）。
 *  - distractors 缺失/不足时，从同课其它卡片的中文释义里补齐。
 *  - 选项文案统一截断到「——」「—」「。」之前，避免长讲解泄露答案。
 *  - 四个选项顺序每次随机打乱。
 */

const KEYS = ['A', 'B', 'C', 'D']

/** 把带讲解的长释义压成短选项文案 */
function shortZh(zh) {
  let s = String(zh == null ? '' : zh)
  const cuts = ['——', '—', '。']
  for (let i = 0; i < cuts.length; i++) {
    const at = s.indexOf(cuts[i])
    if (at > -1) s = s.slice(0, at)
  }
  return s.trim()
}

/** Fisher–Yates 洗牌 */
function shuffle(list) {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}

/**
 * 为一张卡生成四个选项
 * @param {Object} card   当前卡片（需含 zh，可含 distractors）
 * @param {Array}  pool   备选池（同课卡片），用于 distractors 不足时补齐
 * @returns {Array} [{ key:'A', text:'…', correct:false }, …]
 */
function buildOptions(card, pool) {
  const answer = shortZh(card && card.zh)
  const picked = []
  const seen = {}
  if (answer) {
    seen[answer] = true
  }

  /* 1) 优先用预生成干扰项（语义相近，最容易混淆） */
  const preset = (card && card.distractors) || []
  for (let i = 0; i < preset.length && picked.length < 3; i++) {
    const t = shortZh(preset[i])
    if (t && !seen[t]) {
      seen[t] = true
      picked.push(t)
    }
  }

  /* 2) 不足则从同课其它卡的释义里随机补齐 */
  if (picked.length < 3 && Array.isArray(pool)) {
    const rest = shuffle(pool)
    for (let i = 0; i < rest.length && picked.length < 3; i++) {
      if (!rest[i] || rest[i]._id === (card && card._id)) continue
      const t = shortZh(rest[i].zh)
      if (t && !seen[t]) {
        seen[t] = true
        picked.push(t)
      }
    }
  }

  /* 3) 仍不足（极小课）用兜底文案补齐，保证永远是四个选项 */
  const FALLBACK = ['（暂无释义）', '（见卡片背面）', '（见例句）']
  for (let i = 0; picked.length < 3; i++) {
    const t = FALLBACK[i % FALLBACK.length]
    if (!seen[t]) {
      seen[t] = true
      picked.push(t)
    } else {
      picked.push(t + ' ' + (i + 1))
    }
  }

  /* 4) 拼正确答案后洗牌 */
  const all = shuffle(
    picked.map((text) => ({ text, correct: false })).concat([{ text: answer, correct: true }])
  )

  return all.map((o, i) => ({
    key: KEYS[i],
    text: o.text,
    correct: o.correct,
  }))
}

module.exports = { buildOptions, shortZh, shuffle, KEYS }
