/* 法语发音规则全集 —— 四组卡片
 *
 * 分组：
 *   VOWEL   ① 元音组合（Combinaison de phonème(s)）
 *   LETTER  ② 字母组合（Combinaison de lettre(s)）
 *   CG      ③ C 与 G 的发音规则
 *   E       ④ E 的发音规则
 *
 * 字段：
 *   g     组合音写法（法语）
 *   ipa   国际音标
 *   ex    例词（逗号分隔）
 *   say   朗读用的文本（组合音本身，录音时读这个）
 *   desc  中文说明（E 组和 C/G 组需要，其余留空）
 *
 * 音频字段 audio：录好的 mp3 云存储 fileID。留空 = 未录制。
 * 客户端用 audioUrl 播放；audioUrl 为空时按钮显示为待录状态。
 */
const PRON_GROUPS = [
  {
    key: 'VOWEL',
    fr: 'Voyelles',
    zh: '元音组合',
    desc: '两个或多个字母合在一起发出一个音，是法语「看到就会读」的关键。',
    items: [
      { g: 'a, où, à', ipa: '[a]', ex: 'là, mal, salle', say: 'a' },
      { g: 'un, um', ipa: '[œ̃]', ex: 'un, lundi, chacun, parfum', say: 'un' },
      { g: 'ou, oû, aou, aoù', ipa: '[u]', ex: 'où, nous, jour, coût, fou, août', say: 'ou' },
      { g: 'é, -er, -ez, -es', ipa: '[e]', ex: 'été, léger, tenez, des', say: 'é' },
      { g: 'eu, œu', ipa: '[œ]', ex: 'jeudi, deux, nœud, yeux, les œufs', say: 'eu' },
      { g: 'on, om', ipa: '[ɔ̃]', ex: 'non, bond, ton, nom', say: 'on' },
      { g: 'th', ipa: '[t]', ex: 'théâtre, thé, thèse', say: 'th' },
      { g: 'qu, c ou q en fin de mot', ipa: '[k]', ex: 'quai, queue, coq, sac', say: 'qu' },
      { g: 'tion, s/z/ion, ss/s/ion', ipa: '[sj] [zj] [s]', ex: 'attention, tension', say: 'tion' },
      { g: 'gn', ipa: '[ɲ]', ex: 'campagne, ligne, champagne', say: 'gn' },
      { g: 'oi, oi, oy, oë', ipa: '[wa]', ex: 'point, moins', say: 'oi' },
    ],
  },
  {
    key: 'LETTER',
    fr: 'Lettres',
    zh: '字母组合',
    desc: '几个特定字母组合有固定读音，记住就能直接拼出来。',
    items: [
      { g: 'ô, au, eau', ipa: '[o]', ex: 'auto, bateau, hôtel, chaud', say: 'eau' },
      { g: 'i, ï, i, y', ipa: '[i]', ex: 'lit, fille, midi', say: 'i' },
      { g: 'u, ù', ipa: '[y]', ex: 'tu, salut, usine, sûr', say: 'u' },
      { g: 'è, é, ei, aï, -et', ipa: '[ɛ]', ex: 'lait, même, Seine, elle, objet', say: 'è' },
      { g: 'an, am, en, em', ipa: '[ɑ̃]', ex: 'ancien, entrer, ensemble, membre', say: 'an' },
      { g: 'in, im, ain, aim, yn, ym, ein', ipa: '[ɛ̃]', ex: 'timbre, main, faim, plein', say: 'in' },
      { g: 'gu devant -e, -o, -i', ipa: '[g]', ex: 'guerre, guide', say: 'gu' },
      { g: 'ph', ipa: '[f]', ex: 'photo, physique', say: 'ph' },
      { g: 'sh, sch, ch', ipa: '[ʃ]', ex: 'schéma, schedule', say: 'ch' },
      { g: 'con + ill (+ vroy)', ipa: '[ɲj]', ex: 'gentil, gentille, famille, fille', say: 'conill' },
      { g: 'tr', ipa: '[tʁ]', ex: 'très, trop', say: 'tr' },
    ],
  },
  {
    key: 'CG',
    fr: 'Lettres C et G',
    zh: 'C 与 G 的规则',
    desc: 'C 和 G 遇到不同的字母会变音，这是法语最容易读错的地方。',
    items: [
      { g: 'c + a, o, u ou une consonne', ipa: '[k]', ex: 'café, code, cube', say: 'ka', desc: 'C 后接 a / o / u 或辅音，读 [k]' },
      { g: 'c + e, i, y', ipa: '[s]', ex: 'ce, cinéma, cycle', say: 'ce', desc: 'C 后接 e / i / y，读 [s]' },
      { g: 'ç + a, o, u', ipa: '[s]', ex: 'français, garçon, façon', say: 'ça', desc: 'ç 永远是 [s]' },
      { g: 'g + a, o, u ou une consonne', ipa: '[g]', ex: 'gare, gomme, guitare', say: 'ga', desc: 'G 后接 a / o / u 或辅音，读 [g]' },
      { g: 'g + e, i, y', ipa: '[ʒ]', ex: 'genre, girafe, gymnase', say: 'ge', desc: 'G 后接 e / i / y，读 [ʒ]' },
      { g: 'gu + e, i', ipa: '[g]', ex: 'guerre, guide', say: 'gu', desc: 'gu 遇到 e / i 就还原成 [g]' },
      { g: 'ge + a, o, u', ipa: '[ʒ]', ex: 'mangeons, rougeâtre', say: 'ge', desc: 'ge 遇到 a / o / u 读 [ʒ]' },
    ],
  },
  {
    key: 'E',
    fr: 'Lettre E',
    zh: 'E 的规则',
    desc: 'E 是法语最常见的字母，读法取决于它在词里的位置和后面的字母。',
    items: [
      { g: '单音节词', ipa: '[ə]', ex: 'le, de, je, me, te, se, ce, que, ne', say: 'le', desc: '重音在最后，读轻声 [ə]' },
      { g: '多音节词的重读音节', ipa: '[ə]', ex: 'petit, demain, revenir, samedi, appeler', say: 'petit', desc: '倒数第二个音节重读，也读 [ə]' },
      { g: 'e 后跟两个辅音', ipa: '[ɛ]', ex: 'belle, terre, guerre', say: 'belle', desc: '后面是双辅音时，读 [ɛ]' },
      { g: 'e 后跟单个发声的辅音', ipa: '[ɛ]', ex: 'mer, sel, mercredi', say: 'mer', desc: '后面是单辅音时，读 [ɛ]' },
    ],
  },
]

/* 给每条规则生成唯一 key（云端按 key 匹配音频）。
   key = 组别 + 序号，如 VOWEL_01，便于云端按稳定标识回写 audio。 */
PRON_GROUPS.forEach((g) => {
  g.items.forEach((it, i) => {
    it.key = `${g.key}_${String(i + 1).padStart(2, '0')}`
    it.group = g.key
  })
})

/* 展平成一维列表，便于统一生成音频与做云端管理 */
const PRON_RULES = PRON_GROUPS.reduce((acc, g) => {
  g.items.forEach((it) => acc.push({ ...it, group: g.key, groupFr: g.fr, groupZh: g.zh }))
  return acc
}, [])

module.exports = { PRON_GROUPS, PRON_RULES }
