#!/usr/bin/env node
/**
 * V1.1.4 内容扩充：往 A1/A2 追加单词与表达（幂等）
 *
 * 规则：
 *   - A1、A2 各 +50 个单词（column=word）、+20 个表达（column=phrase）
 *   - 按 CECR 话题均匀分布，避开 seed 中已有 lemma
 *   - 幂等：以 _id 为键，已存在的跳过；重复运行不会重复追加
 *   - 写入 scripts/seed/flashcards.json（mock 直接读它；云端用 upload-content-a1a2.js 同步）
 *
 * 用法：node scripts/expand-content-a1a2.js          # 写入 seed
 *       node scripts/expand-content-a1a2.js --dry    # 只检查
 */
'use strict'
const fs = require('fs')
const path = require('path')

const SEED = path.join(__dirname, 'seed', 'flashcards.json')
const dry = process.argv.includes('--dry')

/* ---------------- A1 新增 50 词（CECR A1 话题） ---------------- */
/* 话题分布：问候/身份 6 · 家庭人物 6 · 数字时间 6 · 日常饮食 7 ·
   购物金钱 5 · 交通出行 6 · 居家物品 5 · 身体健康 4 · 学校工作 5 */
const A1_WORDS = [
  // 问候与身份
  ['bonsoir', 'interj.', '[bɔ̃swaʁ]', '晚上好'],
  ['à bientôt', 'loc.', '[a bjɛ̃to]', '回头见'],
  ['mademoiselle', 'n.f.', '[mad mwazɛl]', '小姐（未婚女性）'],
  ['monsieur', 'n.m.', '[mə sjø]', '先生'],
  ['madame', 'n.f.', '[madam]', '夫人、女士'],
  ['la nationalité', 'n.f.', '[nɑsjɔnalite]', '国籍'],
  // 家庭与人物
  ['la mère', 'n.f.', '[mɛʁ]', '母亲'],
  ['le père', 'n.m.', '[pɛʁ]', '父亲'],
  ['le frère', 'n.m.', '[fʁɛʁ]', '兄弟'],
  ['la sœur', 'n.f.', '[sœʁ]', '姐妹'],
  ['l\'enfant', 'n.m/f.', '[ɑ̃fɑ̃]', '孩子'],
  ['l\'ami', 'n.m.', '[ami]', '朋友（阴性 amie）'],
  // 数字与时间
  ['lundi', 'n.m.', '[lœ̃di]', '星期一'],
  ['mardi', 'n.m.', '[maʁdi]', '星期二'],
  ['mercredi', 'n.m.', '[mɛʁkʁədi]', '星期三'],
  ['jeudi', 'n.m.', '[ʒødi]', '星期四'],
  ['vendredi', 'n.m.', '[vɑ̃dʁədi]', '星期五'],
  ['samedi', 'n.m.', '[samdi]', '星期六'],
  ['le matin', 'n.m.', '[matɛ̃]', '早上'],
  ['aujourd\'hui', 'adv.', '[oʒuʁdɥi]', '今天'],
  ['demain', 'adv.', '[dəmɛ̃]', '明天'],
  ['hier', 'adv.', '[jɛʁ]', '昨天'],
  // 日常饮食
  ['le lait', 'n.m.', '[lɛ]', '牛奶'],
  ['le fromage', 'n.m.', '[fʁɔmaʒ]', '奶酪'],
  ['la viande', 'n.f.', '[vjɑ̃d]', '肉'],
  ['le poisson', 'n.m.', '[pwasɔ̃]', '鱼'],
  ['les légumes', 'n.m.pl.', '[leɡym]', '蔬菜'],
  ['la pomme', 'n.f.', '[pɔm]', '苹果'],
  ['le sucre', 'n.m.', '[sykʁ]', '糖'],
  // 购物金钱
  ['le magasin', 'n.m.', '[maɡazɛ̃]', '商店'],
  ['le prix', 'n.m.', '[pʁi]', '价格'],
  ['l\'argent', 'n.m.', '[aʁʒɑ̃]', '钱'],
  ['payer', 'v.', '[pɛje]', '付款'],
  ['la carte', 'n.f.', '[kaʁt]', '卡、卡片'],
  // 交通出行
  ['le métro', 'n.m.', '[metʁo]', '地铁'],
  ['le bus', 'n.m.', '[bys]', '公交车'],
  ['le taxi', 'n.m.', '[taksi]', '出租车'],
  ['la rue', 'n.f.', '[ʁy]', '街道'],
  ['à gauche', 'loc.', '[a ɡoʃ]', '在左边'],
  ['tout droit', 'loc.', '[tu dʁwa]', '一直往前'],
  // 居家物品
  ['la maison', 'n.f.', '[mɛzɔ̃]', '房子'],
  ['la porte', 'n.f.', '[pɔʁt]', '门'],
  ['la table', 'n.f.', '[tabl]', '桌子'],
  // 身体与健康
  ['la tête', 'n.f.', '[tɛt]', '头'],
  ['la main', 'n.f.', '[mɛ̃]', '手'],
  ['malade', 'adj.', '[malad]', '生病的'],
  ['le médecin', 'n.m.', '[medsɛ̃]', '医生'],
  // 学校与工作
  ['l\'école', 'n.f.', '[ekɔl]', '学校'],
  ['le livre', 'n.m.', '[livʁ]', '书'],
  ['le travail', 'n.m.', '[tʁavaj]', '工作'],
]

/* ---------------- A1 新增 20 表达 ---------------- */
const A1_PHRASES = [
  ['Comment ça va ?', 'loc.', '[kɔmɑ̃ sa va]', '你好吗？——熟人间日常问候'],
  ['Ça va bien, merci.', 'loc.', '[sa va bjɛ̃ mɛʁsi]', '我很好，谢谢。'],
  ['Quel est votre nom ?', 'loc.', '[kɛl ɛ vɔtʁ nɔ̃]', '您叫什么名字？——较正式'],
  ['D\'où venez-vous ?', 'loc.', '[du vəne vu]', '您来自哪里？'],
  ['J\'habite en Chine.', 'loc.', '[ʒabit ɑ̃ ʃin]', '我住在中国。'],
  ['Je suis chinois / chinoise.', 'loc.', '[ʒə sɥi ʃinwa / ʃinwaz]', '我是中国人（男/女）。'],
  ['Il est quelle heure ?', 'loc.', '[il ɛ kɛl œʁ]', '现在几点？——口语最常用'],
  ['C\'est mon anniversaire.', 'loc.', '[sɛ mɔ̃ nanivɛʁsɛʁ]', '今天是我的生日。'],
  ['Bonne nuit !', 'loc.', '[bɔn nɥi]', '晚安！'],
  ['À demain !', 'loc.', '[a dəmɛ̃]', '明天见！'],
  ['Je t\'aime.', 'loc.', '[ʒə tɛm]', '我爱你。'],
  ['Félicitations !', 'loc.', '[felisitasjɔ̃]', '恭喜！'],
  ['Bon appétit !', 'loc.', '[bɔn apeti]', '祝你好胃口！——开饭前必说'],
  ['Santé !', 'loc.', '[sɑ̃te]', '干杯！——碰杯时说'],
  ['Je voudrais un café.', 'loc.', '[ʒə vudʁɛ œ̃ kafe]', '我想要一杯咖啡。'],
  ['L\'addition, s\'il vous plaît.', 'loc.', '[ladisjɔ̃ sil vu plɛ]', '请结账。'],
  ['C\'est délicieux !', 'loc.', '[sɛ delisjø]', '太好吃了！'],
  ['Je n\'ai pas faim.', 'loc.', '[ʒə ne pa fɛ̃]', '我不饿。'],
  ['Où est la gare, s\'il vous plaît ?', 'loc.', '[u ɛ la ɡaʁ sil vu plɛ]', '请问火车站在哪儿？'],
  ['Merci beaucoup !', 'loc.', '[mɛʁsi bokup]', '非常感谢！'],
]

/* ---------------- A2 新增 50 词（CECR A2 话题） ---------------- */
/* 话题：日常事务 6 · 住房家居 6 · 工作学习 6 · 交通旅行 6 ·
   健康身体 5 · 购物消费 5 · 休闲娱乐 5 · 天气环境 5 · 抽象表达 6 */
const A2_WORDS = [
  // 日常事务
  ['une démarche', 'n.f.', '[de maʁʃ]', '手续、步骤'],
  ['un formulaire', 'n.m.', '[fɔʁmylɛʁ]', '表格'],
  ['un dossier', 'n.m.', '[dɔsje]', '档案、材料'],
  [' une attestation', 'n.f.', '[atestasjɔ̃]', '证明、凭证'],
  ['un délai', 'n.m.', '[delɛ]', '期限、时延'],
  ['disponible', 'adj.', '[disponibl]', '有空的、可获得的'],
  // 住房家居
  ['un appartement', 'n.m.', '[apaʁtəmɑ̃]', '公寓'],
  ['le loyer', 'n.m.', '[lwaje]', '房租'],
  ['le quartier', 'n.m.', '[kaʁtje]', '街区'],
  ['le voisin', 'n.m.', '[vwazɛ̃]', '邻居'],
  ['meublé', 'adj.', '[mœble]', '带家具的'],
  ['le chauffage', 'n.m.', '[ʃofaʒ]', '暖气'],
  // 工作学习
  ['un emploi', 'n.m.', '[ɑ̃plwa]', '工作、职位'],
  ['un collègue', 'n.m.', '[kɔlɛɡ]', '同事'],
  ['un entretien', 'n.m.', '[ɑ̃tʁətjɛ̃]', '面试、会谈'],
  ['un stage', 'n.m.', '[staʒ]', '实习'],
  ['un diplôme', 'n.m.', '[diplom]', '文凭'],
  ['une réunion', 'n.f.', '[ʁeynjɔ̃]', '会议'],
  // 交通旅行
  ['un itinéraire', 'n.m.', '[itineʁɛʁ]', '路线'],
  ['une réservation', 'n.f.', '[ʁezɛʁvasjɔ̃]', '预订'],
  ['une valise', 'n.f.', '[valiz]', '行李箱'],
  ['un passeport', 'n.m.', '[paspɔʁ]', '护照'],
  ['un vol', 'n.m.', '[vɔl]', '航班'],
  ['un péage', 'n.m.', '[peaʒ]', '收费站'],
  // 健康身体
  ['une douleur', 'n.f.', '[dulœʁ]', '疼痛'],
  ['la fièvre', 'n.f.', '[fjɛvʁ]', '发烧'],
  ['une ordonnance', 'n.f.', '[ɔʁdɔnɑ̃s]', '处方'],
  ['un médicament', 'n.m.', '[medikamɑ̃]', '药'],
  ['une clinique', 'n.f.', '[klinik]', '诊所'],
  // 购物消费
  ['une remise', 'n.f.', '[ʁəmiz]', '折扣'],
  ['une caisse', 'n.f.', '[kɛs]', '收银台'],
  ['un reçu', 'n.m.', '[ʁəsy]', '收据'],
  ['échanger', 'v.', '[eʃɑ̃ʒe]', '退换'],
  ['un emballage', 'n.m.', '[ɑ̃balɑʒ]', '包装'],
  // 休闲娱乐
  ['un loisir', 'n.m.', '[lwaziʁ]', '业余爱好'],
  ['un spectacle', 'n.m.', '[spɛktakl]', '演出'],
  ['une sortie', 'n.f.', '[sɔʁti]', '外出、出游'],
  ['un voyage', 'n.m.', '[vwajaʒ]', '旅行'],
  ['la lecture', 'n.f.', '[lɛktyʁ]', '阅读'],
  // 天气环境
  ['la pluie', 'n.f.', '[plɥi]', '雨'],
  ['la neige', 'n.f.', '[nɛʒ]', '雪'],
  ['le vent', 'n.m.', '[vɑ̃]', '风'],
  ['le soleil', 'n.m.', '[sɔlɛj]', '太阳'],
  ['nuageux', 'adj.', '[nɥaʒø]', '多云的'],
  // 抽象表达
  ['une habitude', 'n.f.', '[abitɥd]', '习惯'],
  ['une envie', 'n.f.', '[ɑ̃vi]', '愿望、想做某事'],
  ['un avis', 'n.m.', '[avi]', '看法、意见'],
  ['une raison', 'n.f.', '[ʁɛzɔ̃]', '原因、理由'],
  ['un problème', 'n.m.', '[pʁɔblɛm]', '问题'],
  ['une solution', 'n.f.', '[solysjɔ̃]', '解决办法'],
]

/* ---------------- A2 新增 20 表达 ---------------- */
const A2_PHRASES = [
  ['Ça ne fait rien.', 'loc.', '[sa nə fɛ ʁjɛ̃]', '没关系。'],
  ['Je vous en prie.', 'loc.', '[ʒə vuz ɑ̃ pʁi]', '不客气（回应感谢）。'],
  ['Pouvez-vous m\'aider ?', 'loc.', '[puve vu mede]', '您能帮我一下吗？'],
  ['Je cherche…', 'loc.', '[ʒə ʃɛʁʃ]', '我在找……——买东西、找路都好用'],
  ['C\'est à quel prix ?', 'loc.', '[sɛ a kɛl pʁi]', '这个什么价？'],
  ['Vous acceptez la carte ?', 'loc.', '[vu aksɛpte la kaʁt]', '可以刷卡吗？'],
  ['Je voudrais changer cet article.', 'loc.', '[ʒə vudʁɛ ʃɑ̃ʒe sɛt aʁtikl]', '我想换这件商品。'],
  ['Il faut que je parte.', 'loc.', '[il fo kə ʒə paʁt]', '我得走了。'],
  ['Je suis en train de…', 'loc.', '[ʒə sɥi ɑ̃ tʁɛ̃ də]', '我正在……——强调动作进行中'],
  ['Ça fait longtemps que…', 'loc.', '[sa fɛ lɔ̃tɑ̃ kə]', '……已经很久了'],
  ['Je me demande si…', 'loc.', '[ʒə mə dəmɑ̃d si]', '我想知道是否……'],
  ['Tu veux qu\'on se retrouve ?', 'loc.', '[ty vø kɔ̃ sə ʁətʁuv]', '我们要不要碰个面？'],
  ['Ça te convient ?', 'loc.', '[sa tə kɔ̃vjɛ̃]', '这样你方便吗？——约时间用'],
  ['J\'ai du mal à…', 'loc.', '[ʒe dy mal a]', '我做……有点困难'],
  ['Je n\'y peux rien.', 'loc.', '[ʒə ni pø ʁjɛ̃]', '我无能为力。'],
  ['Autant valoir attendre.', 'loc.', '[otɑ̃ valwaʁ atɑ̃dʁ]', '还是等等比较好。'],
  ['Le temps passe vite.', 'loc.', '[lə tɑ̃ pas vit]', '时间过得真快。'],
  ['Je préfère rester à la maison.', 'loc.', '[ʒə pʁefɛʁ ʁəste a la mɛzɔ̃]', '我更想待在家里。'],
  ['Qu\'est-ce que tu fais comme loisir ?', 'loc.', '[kɛs kə ty fɛ kɔm lwaziʁ]', '你有什么业余爱好？'],
  ['On pourrait…', 'loc.', '[ɔ̃ puʁɛ]', '我们可以……——提建议的委婉说法'],
]

function buildNew() {
  const out = []
  // 单词：A1 从 a1-w11 起、A2 从 a2-w11 起
  A1_WORDS.forEach((w, i) => out.push(mk(`fa1-w${String(i + 11).padStart(2, '0')}`, 'l-a1-v', w, 'word', 'A1')))
  A2_WORDS.forEach((w, i) => out.push(mk(`fa2-w${String(i + 11).padStart(2, '0')}`, 'l-a2-v', w, 'word', 'A2')))
  // 表达：A1 从 a1-p21 起、A2 从 a2-p21 起
  A1_PHRASES.forEach((w, i) => out.push(mk(`fa1-p${String(i + 21).padStart(2, '0')}`, 'l-a1-p', w, 'phrase', 'A1')))
  A2_PHRASES.forEach((w, i) => out.push(mk(`fa2-p${String(i + 21).padStart(2, '0')}`, 'l-a2-p', w, 'phrase', 'A2')))
  return out
}

function mk(_id, lesson_id, w, column, level) {
  const [lemma, pos, ipa, zh] = w
  return { _id, lesson_id, lemma, pos, ipa, zh, column, level }
}

function main() {
  const rows = JSON.parse(fs.readFileSync(SEED, 'utf8'))
  const existingIds = new Set(rows.map((r) => r._id))
  const existingLemma = new Set(rows.map((r) => r.lemma.trim().toLowerCase()))
  const fresh = buildNew()

  let added = 0, skippedId = 0, dupLemma = 0
  const seenLemma = new Set()
  for (const r of fresh) {
    const key = r.lemma.trim().toLowerCase()
    if (existingIds.has(r._id)) { skippedId++; continue }
    if (existingLemma.has(key) || seenLemma.has(key)) { dupLemma++; console.log(`  ! 跳过重复 lemma: ${r.lemma}`); continue }
    seenLemma.add(key)
    rows.push(r)
    added++
  }

  console.log(`\n新增 ${added} 条（A1/A2 单词各 50 + 表达各 20）`)
  if (skippedId) console.log(`跳过已存在 _id ${skippedId} 条（幂等）`)
  if (dupLemma) console.log(`跳过重复 lemma ${dupLemma} 条`)

  const cnt = {}
  rows.forEach((r) => { const k = `${r.level}/${r.column}`; cnt[k] = (cnt[k] || 0) + 1 })
  console.log('当前分布:', JSON.stringify(cnt), '总计', rows.length)

  if (dry) { console.log('\n[dry] 未写文件'); return }
  fs.writeFileSync(SEED, JSON.stringify(rows, null, 2) + '\n')
  console.log(`\n[OK] 已写入 ${SEED}`)
}

main()
