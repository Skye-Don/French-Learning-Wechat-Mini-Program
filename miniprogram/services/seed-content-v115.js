/**
 * V1.1.5 内容扩充 —— A1 词汇分类补货 + 刚需场景分级
 *
 * 为什么要单独开一个文件：
 *   seed.js（基础 130 张）和 seed-extended.js（上一轮 60 张 A1 场景句）都改过好几轮，
 *   再往里塞会让文件变成一堵墙。新内容独立成文件，两边（运行时 mock / 云端 seed JSON）
 *   都从这里读，避免同一批内容写两遍、走样。
 *
 * 两块内容：
 *
 * 【一】A1 词汇按 DELF A1 词汇主题补货（12 课 × 10 = 120 张）
 *   上一轮只补了句卡，词卡只有 l-a1-v 一课 10 张，且全塞在「Les mots du quotidien」里。
 *   这次按 CECR / DELF A1 的词汇主题表拆开，让每个场景都有对应词汇：
 *     Identité · Famille · Alimentation · Argent & achats · Temps & dates
 *     Logement · Transports · Santé · Travail · Nature & météo
 *     Nombres & quantités · Vêtements & couleurs
 *   数字 1–10 单独立课 —— DELF A1 明确要求能说能写 1–10，这是最低配。
 *
 * 【二】刚需场景分级（4 个场景 × A1/A2 各一课 = 8 课 × 10 = 80 句）
 *   邮局 / 看医生 / 银行 / 租房。分级依据是「这个场景需要完成几层沟通」：
 *
 *   场景   A1（能问、能应付一个动作）              A2（能把事办完）
 *   ────  ─────────────────────────────────      ─────────────────────────────────
 *   邮局   寄信、买邮票、寄小包裹                挂号寄件、保价、查件、取回丢失包裹
 *   医院   说症状（J'ai mal à la tête）、预约      挂号全流程、过敏史、化验、复诊与病假条
 *   银行   取钱、换汇、刷卡                      开户、转账、账户维护、卡被锁、对账单
 *   租房   看房、问价、问朝向与配套               签约、押金、杂费、担保人、租约与提前解约
 *
 *   为什么不放 B1：这四个场景在真实生活里主要说给「柜台后面的人」听，
 *   核心是程序性信息交换，句式固定、词汇具体，属于 A1–A2 范畴；
 *   真到 B1 才是「跟律师谈条款」「跟房东争论押金」这类协商与论证，那才需要修辞。
 *
 * 卡片字段沿用既有约定：_id / lesson_id / lemma / pos / ipa / zh
 *   - pos: 'phrase' 表示整句；其余是词性
 *   - ipa: 国际音标，方括号包裹
 *   - zh: 中文释义 + 用法提示（这批卡的重点在「怎么用」，不是词义翻译）
 */

/* ============ 一、A1 词汇 12 课 ============ */

const A1_VOCAB_LESSONS = [
  { _id: 'l-a1-v1', level: 'A1', order: 11, title: 'Identité & présentation', subtitle: 'A1 · Identité et présentation (16)', card_count: 16 },
  { _id: 'l-a1-v2', level: 'A1', order: 12, title: 'La famille', subtitle: 'A1 · Famille et parents (16)', card_count: 16 },
  { _id: 'l-a1-v3', level: 'A1', order: 13, title: 'Nourriture & boissons', subtitle: 'A1 · Nourriture et boissons (17)', card_count: 17 },
  { _id: 'l-a1-v4', level: 'A1', order: 14, title: 'Argent & achats', subtitle: 'A1 · Argent et achats (15)', card_count: 15 },
  { _id: 'l-a1-v5', level: 'A1', order: 15, title: 'Temps & dates', subtitle: 'A1 · Temps et dates (20)', card_count: 20 },
  { _id: 'l-a1-v6', level: 'A1', order: 16, title: 'Logement & maison', subtitle: 'A1 · Logement (13)', card_count: 13 },
  { _id: 'l-a1-v7', level: 'A1', order: 17, title: 'Les transports', subtitle: 'A1 · Transports (16)', card_count: 16 },
  { _id: 'l-a1-v8', level: 'A1', order: 18, title: 'Santé & corps', subtitle: 'A1 · Santé et corps (14)', card_count: 14 },
  { _id: 'l-a1-v9', level: 'A1', order: 19, title: 'Travail & activités', subtitle: 'A1 · Travail et activités (13)', card_count: 13 },
  { _id: 'l-a1-v10', level: 'A1', order: 20, title: 'Nature & météo', subtitle: 'A1 · Nature et météo (10)', card_count: 10 },
  { _id: 'l-a1-v11', level: 'A1', order: 21, title: 'Nombres & quantités', subtitle: 'A1 · Nombres 1–10 (10)', card_count: 10 },
  { _id: 'l-a1-v12', level: 'A1', order: 22, title: 'Vêtements & couleurs', subtitle: 'A1 · Vêtements et couleurs (10)', card_count: 10 },
]

const A1_VOCAB = [
  /* — v1 Identité & présentation — */
  { _id: 'fa1-w-001', lesson_id: 'l-a1-v1', lemma: 'le prénom', pos: 'n.m.', ipa: '[pʁənɛ̃]', zh: '名字 —— 自我介绍用 Je m\'appelle + le prénom；名字前不加冠词' },
  { _id: 'fa1-w-002', lesson_id: 'l-a1-v1', lemma: 'le nom', pos: 'n.m.', ipa: '[nɔ̃]', zh: '姓 —— 填表时写在 prénom 后面；也可以指「名字」泛指' },
  { _id: 'fa1-w-003', lesson_id: 'l-a1-v1', lemma: 'l\'âge', pos: 'n.m.', ipa: '[aʒ]', zh: '年龄 —— 问年龄 Quel âge avez-vous ?；说年龄时不说 de ans 以外的单位' },
  { _id: 'fa1-w-004', lesson_id: 'l-a1-v1', lemma: 'habiter', pos: 'v.', ipa: '[abi.te]', zh: '居住 —— J\'habite à Paris. 后面跟 à + 城市，不能用 dans' },
  { _id: 'fa1-w-005', lesson_id: 'l-a1-v1', lemma: 'travailler', pos: 'v.', ipa: '[tʁavaje]', zh: '工作 —— Je travaille dans une école. à 表示地点，dans 表示场所内部' },
  { _id: 'fa1-w-006', lesson_id: 'l-a1-v1', lemma: 'la profession', pos: 'n.f.', ipa: '[pʁɔfɛsjɔ̃]', zh: '职业 —— 正式说法；日常更常说 le métier' },
  { _id: 'fa1-w-007', lesson_id: 'l-a1-v1', lemma: 'célibataire', pos: 'adj.', ipa: '[selibatɛʁ]', zh: '单身的 —— 阴性 célibataire 不变；也可用 célibataire pour le dire' },
  { _id: 'fa1-w-008', lesson_id: 'l-a1-v1', lemma: 'marié', pos: 'adj.', ipa: '[maʁje]', zh: '已婚的 —— 阴性 mariée；结婚动作是 se marier（avec）' },
  { _id: 'fa1-w-009', lesson_id: 'l-a1-v1', lemma: 'divorcé', pos: 'adj.', ipa: '[divɔʁse]', zh: '离异的 —— 阴性 divorcée；离的动作是 divorcer' },
  { _id: 'fa1-w-010', lesson_id: 'l-a1-v1', lemma: 'l\'anniversaire', pos: 'n.m.', ipa: '[ɑ̃ivɛʁsɛ]', zh: '生日 —— 庆祝生日说 C\'est mon anniversaire ; l\'anniversaire de… 表示「…的周年/生日」' },

  /* — v2 La famille — */
  { _id: 'fa1-w-011', lesson_id: 'l-a1-v2', lemma: 'la famille', pos: 'n.f.', ipa: '[famij]', zh: '家庭 —— 一家人称 une famille；成员称 les membres de la famille' },
  { _id: 'fa1-w-012', lesson_id: 'l-a1-v2', lemma: 'le fils', pos: 'n.m.', ipa: '[fils]', zh: '儿子 —— 复数 les fils；注意不是 fille 的阴性形式' },
  { _id: 'fa1-w-013', lesson_id: 'l-a1-v2', lemma: 'la fille', pos: 'n.f.', ipa: '[fij]', zh: '女儿 —— 口语里也可指女孩' },
  { _id: 'fa1-w-014', lesson_id: 'l-a1-v2', lemma: 'les parents', pos: 'n.m.pl.', ipa: '[paʁɑ̃]', zh: '父母（复数）—— 单个父亲是 le père；也可指「亲属」泛指' },
  { _id: 'fa1-w-015', lesson_id: 'l-a1-v2', lemma: 'le couple', pos: 'n.m.', ipa: '[kupl]', zh: '一对夫妇、情侣 —— Je vis en couple 表示「我们同居」' },
  { _id: 'fa1-w-016', lesson_id: 'l-a1-v2', lemma: 'le grand-père', pos: 'n.m.', ipa: '[ɡʁɑ̃pɛʁ]', zh: '祖父、外公 —— 复数 les grands-pères；口语常说 pépé / papi' },
  { _id: 'fa1-w-017', lesson_id: 'l-a1-v2', lemma: 'la grand-mère', pos: 'n.f.', ipa: '[ɡʁɑ̃mɛʁ]', zh: '祖母、外婆 —— 口语常说 mamie' },
  { _id: 'fa1-w-018', lesson_id: 'l-a1-v2', lemma: 'le petit-fils', pos: 'n.m.', ipa: '[pətifils]', zh: '孙子、外孙 —— 复数 les petits-fils（不加 s 给 fils）' },
  { _id: 'fa1-w-019', lesson_id: 'l-a1-v2', lemma: 'la belle-sœur', pos: 'n.f.', ipa: '[bɛlsœʁ]', zh: '嫂子、弟媳、姐夫/妹妹的配偶 —— 复数 les belles-sœurs' },
  { _id: 'fa1-w-020', lesson_id: 'l-a1-v2', lemma: 'le cousin', pos: 'n.m.', ipa: '[kuzɛ̃]', zh: '堂/表兄弟 —— 阴性 la cousine；法语 cousin 不区分堂表' },

  /* — v3 Nourriture & boissons — */
  { _id: 'fa1-w-021', lesson_id: 'l-a1-v3', lemma: 'le petit-déjeuner', pos: 'n.m.', ipa: '[pətideʒœʁ]', zh: '早餐 —— 口语常说 le petit-déj 或 le breakfast / le café' },
  { _id: 'fa1-w-022', lesson_id: 'l-a1-v3', lemma: 'le déjeuner', pos: 'n.m.', ipa: '[deʒœʁ]', zh: '午餐；也指「午餐时间」—— 动词形式 déjeuner 同时是「吃午饭」' },
  { _id: 'fa1-w-023', lesson_id: 'l-a1-v3', lemma: 'le dîner', pos: 'n.m.', ipa: '[dine]', zh: '晚餐 —— 同形动词 dîner 是「吃晚饭」；正式场合说 le souper 更常见' },
  { _id: 'fa1-w-024', lesson_id: 'l-a1-v3', lemma: 'le steak', pos: 'n.m.', ipa: '[stɛk]', zh: '牛排 —— 泛指牛排；点单时说 une bavette / un entrecôte 更好懂' },
  { _id: 'fa1-w-025', lesson_id: 'l-a1-v3', lemma: 'le poulet', pos: 'n.m.', ipa: '[pulɛ]', zh: '鸡（鸡肉）—— grilled 表示烤的；做菜名时不加冠词' },
  { _id: 'fa1-w-026', lesson_id: 'l-a1-v3', lemma: 'la crevette', pos: 'n.f.', ipa: '[kʁəvɛt]', zh: '虾 —— 复数 les crevettes；常见 la crevette rose' },
  { _id: 'fa1-w-027', lesson_id: 'l-a1-v3', lemma: 'l\'œuf', pos: 'n.m.', ipa: '[œf]', zh: '鸡蛋 —— 复数 les œufs（œ 变成 e）；读音是 /œ/ 不是 /e/' },
  { _id: 'fa1-w-028', lesson_id: 'l-a1-v3', lemma: 'le riz', pos: 'n.m.', ipa: '[ʁi]', zh: '米饭 —— 不可数，s\'il vous plaît 不加 s' },
  { _id: 'fa1-w-029', lesson_id: 'l-a1-v3', lemma: 'les pâtes', pos: 'n.f.pl.', ipa: '[pat]', zh: '意面 —— 总是复数；les pâtes au pesto 是最常见的点法' },
  { _id: 'fa1-w-030', lesson_id: 'l-a1-v3', lemma: 'la salade', pos: 'n.f.', ipa: '[salad]', zh: '沙拉；也指生菜 —— 要问清是「沙拉」还是「拌一盘蔬菜」：une salade de...' },

  /* — v4 Argent & achats — */
  { _id: 'fa1-w-031', lesson_id: 'l-a1-v4', lemma: 'le budget', pos: 'n.m.', ipa: '[bydʒɛ]', zh: '预算 —— Il faut gérer le budget 是「得管好预算」' },
  { _id: 'fa1-w-032', lesson_id: 'l-a1-v4', lemma: 'la monnaie', pos: 'n.f.', ipa: '[mɔnɛ]', zh: '零钱、硬币 —— 也指「货币」；法国常说 la monnaie（美式是 change）' },
  { _id: 'fa1-w-033', lesson_id: 'l-a1-v4', lemma: 'le ticket', pos: 'n.m.', ipa: '[tikɛ]', zh: '小票、收据 —— 超市结账后拿到的那张小票' },
  { _id: 'fa1-w-034', lesson_id: 'l-a1-v4', lemma: 'les courses', pos: 'n.f.pl.', ipa: '[kuʁs]', zh: '采购、买菜 —— faire les courses 是最高频的「买菜」说法' },
  { _id: 'fa1-w-035', lesson_id: 'l-a1-v4', lemma: 'la boutique', pos: 'n.f.', ipa: '[butik]', zh: '小店 —— 相比 le magasin（商场/大店）规模更小' },
  { _id: 'fa1-w-036', lesson_id: 'l-a1-v4', lemma: 'le solde', pos: 'n.m.', ipa: '[sɔld]', zh: '账户余额；结账时的打折额 —— en solde 表示「在打折处理」' },
  { _id: 'fa1-w-037', lesson_id: 'l-a1-v4', lemma: 'le paiement', pos: 'n.m.', ipa: '[pɛmɑ̃]', zh: '付款 —— 动词是 payer；paiement en espèces 是「现金支付」' },
  { _id: 'fa1-w-038', lesson_id: 'l-a1-v4', lemma: 'dépenser', pos: 'v.', ipa: '[depɑ̃se]', zh: '花钱 —— Je dépense beaucoup en vêtements；比 payer 更强调「花掉」' },
  { _id: 'fa1-w-039', lesson_id: 'l-a1-v4', lemma: 'le pourboire', pos: 'n.m.', ipa: '[puʁbwaʁ]', zh: '小费 —— 法国不强制、服务员通常不收；留小费说 donner un pourboire' },
  { _id: 'fa1-w-040', lesson_id: 'l-a1-v4', lemma: 'le portemonnaie', pos: 'n.m.', ipa: '[pɔʁtəmɔnɛ]', zh: '钱包 —— 零钱钱包是 la monnaie；现代人常说 le portefeuille' },

  /* — v5 Temps & dates — */
  { _id: 'fa1-w-041', lesson_id: 'l-a1-v5', lemma: 'le soir', pos: 'n.m.', ipa: '[swɑʁ]', zh: '晚上 —— 问候语用的是 le bonsoir；名词是 le soir' },
  { _id: 'fa1-w-042', lesson_id: 'l-a1-v5', lemma: 'la semaine', pos: 'n.f.', ipa: '[səmɛn]', zh: '星期（周）—— la semaine prochaine 是「下周」，注意是 la' },
  { _id: 'fa1-w-043', lesson_id: 'l-a1-v5', lemma: 'le mois', pos: 'n.m.', ipa: '[mwa]', zh: '月 —— le mois prochain / le mois dernier' },
  { _id: 'fa1-w-044', lesson_id: 'l-a1-v5', lemma: 'l\'année', pos: 'n.f.', ipa: '[ane]', zh: '年 —— l\'année prochaine；也说 cette année' },
  { _id: 'fa1-w-045', lesson_id: 'l-a1-v5', lemma: 'le dimanche', pos: 'n.m.', ipa: '[dimaʃ]', zh: '星期日 —— 法语里星期几都带冠词 le' },
  { _id: 'fa1-w-046', lesson_id: 'l-a1-v5', lemma: 'la date', pos: 'n.f.', ipa: '[dat]', zh: '日期 —— Quel est le jour de la semaine ? / Quelle est la date ? 是两个不同问法' },
  { _id: 'fa1-w-047', lesson_id: 'l-a1-v5', lemma: 'le moment', pos: 'n.m.', ipa: '[mɔmɑ̃]', zh: '时刻 —— C\'est le bon moment 是「时机正好」' },
  { _id: 'fa1-w-048', lesson_id: 'l-a1-v5', lemma: 'tôt', pos: 'adv.', ipa: '[to]', zh: '早 —— Je me lève tôt；tôt 也可作形容词「早的」' },
  { _id: 'fa1-w-049', lesson_id: 'l-a1-v5', lemma: 'tard', pos: 'adv.', ipa: '[taʁ]', zh: '晚 —— Il arrive tard ; à plus tard 是「回头见」' },
  { _id: 'fa1-w-050', lesson_id: 'l-a1-v5', lemma: 'toujours', pos: 'adv.', ipa: '[tuʒuʁ]', zh: '总是 —— Il est toujours en retard 是「他总是迟到」' },

  /* — v6 Logement & maison — */
  { _id: 'fa1-w-051', lesson_id: 'l-a1-v6', lemma: 'le studio', pos: 'n.m.', ipa: '[stydjo]', zh: '单间公寓 —— 法国租房的基本单位，一室一厅' },
  { _id: 'fa1-w-052', lesson_id: 'l-a1-v6', lemma: 'la chambre', pos: 'n.f.', ipa: '[ʃɑ̃bʁ]', zh: '房间、卧室 —— 也可以指「床位」：un chambre pour la nuit' },
  { _id: 'fa1-w-053', lesson_id: 'l-a1-v6', lemma: 'la cuisine', pos: 'n.f.', ipa: '[kɥizin]', zh: '厨房 —— 也可指「菜式」：la cuisine française' },
  { _id: 'fa1-w-054', lesson_id: 'l-a1-v6', lemma: 'la douche', pos: 'n.f.', ipa: '[duʃ]', zh: '淋浴 —— 相关动词 se doucher' },
  { _id: 'fa1-w-055', lesson_id: 'l-a1-v6', lemma: 'le lit', pos: 'n.m.', ipa: '[li]', zh: '床 —— 卧室是 la chambre à coucher' },
  { _id: 'fa1-w-056', lesson_id: 'l-a1-v6', lemma: 'la clé', pos: 'n.f.', ipa: '[kle]', zh: '钥匙 —— 复数 les clés；也可以指「答案、关键」' },
  { _id: 'fa1-w-057', lesson_id: 'l-a1-v6', lemma: 'le propriétaire', pos: 'n.m.', ipa: '[pʁɔpʁjetɛʁ]', zh: '房东 —— 租客是 le locataire；这是租房场景的关键词' },
  { _id: 'fa1-w-058', lesson_id: 'l-a1-v6', lemma: 'le locataire', pos: 'n.m.', ipa: '[lɔkataʁ]', zh: '租客 —— 对面就是房东，别弄反' },
  { _id: 'fa1-w-059', lesson_id: 'l-a1-v6', lemma: 'l\'électricité', pos: 'n.f.', ipa: '[elekʁisite]', zh: '电 —— 口语常说 le courant；开不了电要找房东' },
  { _id: 'fa1-w-060', lesson_id: 'l-a1-v6', lemma: 'la fenêtre', pos: 'n.f.', ipa: '[fənɛtʁ]', zh: '窗户 —— 复数 les fenêtres；开窗说 ouvrir la fenêtre' },

  /* — v7 Transports — */
  { _id: 'fa1-w-061', lesson_id: 'l-a1-v7', lemma: 'le train', pos: 'n.m.', ipa: '[tʁɛ̃]', zh: '火车 —— 法国人更常说 le TGV（高铁）；动词 prendre le train' },
  { _id: 'fa1-w-062', lesson_id: 'l-a1-v7', lemma: 'la voiture', pos: 'n.f.', ipa: '[vwatyʁ]', zh: '汽车 —— 也指「车厢」；打车说 prendre un taxi' },
  { _id: 'fa1-w-063', lesson_id: 'l-a1-v7', lemma: 'le tramway', pos: 'n.m.', ipa: '[tʁamwɛ]', zh: '有轨电车 —— 欧洲多城通行卡 Navette 可以刷' },
  { _id: 'fa1-w-064', lesson_id: 'l-a1-v7', lemma: 'l\'avion', pos: 'n.m.', ipa: '[avjɔ̃]', zh: '飞机 —— 起飞/延误时最常听到的词' },
  { _id: 'fa1-w-065', lesson_id: 'l-a1-v7', lemma: 'l\'arrêt', pos: 'n.m.', ipa: '[aʁɛ]', zh: '（公交）站点 —— Je descends à l\'arrêt suivant；动词 s\'arrêter' },
  { _id: 'fa1-w-066', lesson_id: 'l-a1-v7', lemma: 'le bagage', pos: 'n.m.', ipa: '[baɡaʒ]', zh: '行李 —— 单数用不带 s；一堆行李是 des bagages' },
  { _id: 'fa1-w-067', lesson_id: 'l-a1-v7', lemma: 'partir', pos: 'v.', ipa: '[paʁtiʁ]', zh: '出发、离开 —— Je pars demain à huit heures' },
  { _id: 'fa1-w-068', lesson_id: 'l-a1-v7', lemma: 'arriver', pos: 'v.', ipa: '[aʁive]', zh: '到达 —— 开头 h 不发音，直接说 J\'arrive' },
  { _id: 'fa1-w-069', lesson_id: 'l-a1-v7', lemma: 'à pied', pos: 'loc.', ipa: '[a pje]', zh: '步行 —— 对应 en voiture / en bus / en métro' },
  { _id: 'fa1-w-070', lesson_id: 'l-a1-v7', lemma: 'l\'autobus', pos: 'n.m.', ipa: '[otobys]', zh: '公交车 —— 市区公交统称 le bus；城际是 l\'autocar' },

  /* — v8 Santé & corps — */
  { _id: 'fa1-w-071', lesson_id: 'l-a1-v8', lemma: 'le mal de tête', pos: 'n.m.', ipa: '[maldətɛt]', zh: '头痛 —— 身体不适统一说 J\'ai mal à la + 部位' },
  { _id: 'fa1-w-072', lesson_id: 'l-a1-v8', lemma: 'la gorge', pos: 'n.f.', ipa: '[ɡɔʁʒ]', zh: '喉咙 —— J\'ai mal à la gorge 是最常见的感冒主诉' },
  { _id: 'fa1-w-073', lesson_id: 'l-a1-v8', lemma: 'le ventre', pos: 'n.m.', ipa: '[vɑ̃tʁ]', zh: '肚子 —— 口语也说 le ventre；à Mal à l\'estomac 则是胃' },
  { _id: 'fa1-w-074', lesson_id: 'l-a1-v8', lemma: 'le bras', pos: 'n.m.', ipa: '[bʁa]', zh: '手臂 —— 复数 les bras' },
  { _id: 'fa1-w-075', lesson_id: 'l-a1-v8', lemma: 'la jambe', pos: 'n.f.', ipa: '[ʒɑ̃b]', zh: '腿 —— 复数 les jambes' },
  { _id: 'fa1-w-076', lesson_id: 'l-a1-v8', lemma: 'les yeux', pos: 'n.m.pl.', ipa: '[jø]', zh: '眼睛 —— 总是复数，且不发 s；œ 读 /ø/' },
  { _id: 'fa1-w-077', lesson_id: 'l-a1-v8', lemma: 'la bouche', pos: 'n.f.', ipa: '[buʃ]', zh: '嘴 —— 别和 le bouche（书店老板的绰号）混' },
  { _id: 'fa1-w-078', lesson_id: 'l-a1-v8', lemma: 'le nez', pos: 'n.m.', ipa: '[ne]', zh: '鼻子 —— 复数 les nez' },
  { _id: 'fa1-w-079', lesson_id: 'l-a1-v8', lemma: 'l\'oreille', pos: 'n.f.', ipa: '[ɔʁɛj]', zh: '耳朵 —— 复数 les oreilles；r 发 /ʁ/' },
  { _id: 'fa1-w-080', lesson_id: 'l-a1-v8', lemma: 'guéri', pos: 'adj.', ipa: '[ɡeri]', zh: '痊愈的 —— 阴性 guérie；Je suis guéri 是「我好了」' },

  /* — v9 Travail & activités — */
  { _id: 'fa1-w-081', lesson_id: 'l-a1-v9', lemma: 'le bureau', pos: 'n.m.', ipa: '[byʁo]', zh: '办公室 —— 也指「桌子、书桌」，看语境' },
  { _id: 'fa1-w-082', lesson_id: 'l-a1-v9', lemma: 'le patron', pos: 'n.m.', ipa: '[patʁɔ̃]', zh: '老板 —— 口语；正式场合说 le directeur / le supérieur' },
  { _id: 'fa1-w-083', lesson_id: 'l-a1-v9', lemma: 'le contrat', pos: 'n.m.', ipa: '[kɔ̃tʁa]', zh: '合同 —— 签合同用 signer un contrat；工作合同是 CDI / CDD' },
  { _id: 'fa1-w-084', lesson_id: 'l-a1-v9', lemma: 'le salaire', pos: 'n.m.', ipa: '[salɛʁ]', zh: '工资 —— 领工资的说法是 toucher son salaire' },
  { _id: 'fa1-w-085', lesson_id: 'l-a1-v9', lemma: 'l\'horaire', pos: 'n.m.', ipa: '[ɔʁɛʁ]', zh: '作息时间表 —— Je travaille de 9h à 18h 是最实用的句型' },
  { _id: 'fa1-w-086', lesson_id: 'l-a1-v9', lemma: 'le week-end', pos: 'n.m.', ipa: '[wikɛnd]', zh: '周末 —— 法国人说周末带连字符' },
  { _id: 'fa1-w-087', lesson_id: 'l-a1-v9', lemma: 'la pause', pos: 'n.f.', ipa: '[poz]', zh: '休息、暂停 —— On fait une pause à midi 是「中午休息一下」' },
  { _id: 'fa1-w-088', lesson_id: 'l-a1-v9', lemma: 'l\'apprenti', pos: 'n.m.', ipa: '[apʁɑ̃ti]', zh: '学徒 —— 有经验的师傅是 le maître d\'apprentissage' },
  { _id: 'fa1-w-089', lesson_id: 'l-a1-v9', lemma: 'le projet', pos: 'n.m.', ipa: '[pʁɔʒɛ]', zh: '项目 —— 动词是 entreprendre un projet；B1 的 argumenter 也常拿它当主语' },
  { _id: 'fa1-w-090', lesson_id: 'l-a1-v9', lemma: 'commencer', pos: 'v.', ipa: '[kɔmɑ̃se]', zh: '开始 —— 后面接 à + 不定式：commencer à travailler' },

  /* — v10 Nature & météo — */
  { _id: 'fa1-w-091', lesson_id: 'l-a1-v10', lemma: 'le ciel', pos: 'n.m.', ipa: '[sjɛl]', zh: '天空 —— 天气对话必用：Le ciel est clair' },
  { _id: 'fa1-w-092', lesson_id: 'l-a1-v10', lemma: 'la tempête', pos: 'n.f.', ipa: '[tɑ̃pɛt]', zh: '暴风雨 —— 风暴等级用 la tempête 级' },
  { _id: 'fa1-w-093', lesson_id: 'l-a1-v10', lemma: 'le brouillard', pos: 'n.m.', ipa: '[bʁujɑʁ]', zh: '雾 —— 配介词 dans le brouillard 或 sous le brouillard' },
  { _id: 'fa1-w-094', lesson_id: 'l-a1-v10', lemma: 'le gel', pos: 'n.m.', ipa: '[ʒɛl]', zh: '冰冻、结冰 —— 也指「零下」：les températures sous zéro' },
  { _id: 'fa1-w-095', lesson_id: 'l-a1-v10', lemma: 'l\'été', pos: 'n.m.', ipa: '[ete]', zh: '夏天 —— 季节前用 en：en été' },
  { _id: 'fa1-w-096', lesson_id: 'l-a1-v10', lemma: 'l\'automne', pos: 'n.m.', ipa: '[otɔ̃n]', zh: '秋天 —— 口语常说 à l\'automne' },
  { _id: 'fa1-w-097', lesson_id: 'l-a1-v10', lemma: 'le printemps', pos: 'n.m.', ipa: '[pʁɛ̃tɑ̃]', zh: '春天 —— 也是动词「发芽」' },
  { _id: 'fa1-w-098', lesson_id: 'l-a1-v10', lemma: 'l\'hiver', pos: 'n.m.', ipa: '[ivɛʁ]', zh: '冬天 —— en hiver 最常用' },
  { _id: 'fa1-w-099', lesson_id: 'l-a1-v10', lemma: 'le pays', pos: 'n.m.', ipa: '[pei]', zh: '国家、地区 —— 家乡是 mon pays natal' },
  { _id: 'fa1-w-100', lesson_id: 'l-a1-v10', lemma: 'la montagne', pos: 'n.f.', ipa: '[mɔ̃taɲ]', zh: '山 —— à la montagne 是「去山里」' },

  /* — v11 Nombres & quantités 1–10 — */
  { _id: 'fa1-w-101', lesson_id: 'l-a1-v11', lemma: 'un', pos: 'num.', ipa: '[œ̃]', zh: '一 —— 只用于阳性单数阴性数词；阴性是 une，0 是 zéro' },
  { _id: 'fa1-w-102', lesson_id: 'l-a1-v11', lemma: 'deux', pos: 'num.', ipa: '[dø]', zh: '二 —— 后面名词加 s：deux cafés' },
  { _id: 'fa1-w-103', lesson_id: 'l-a1-v11', lemma: 'trois', pos: 'num.', ipa: '[tʁwa]', zh: '三 —— 名词不变：trois livres' },
  { _id: 'fa1-w-104', lesson_id: 'l-a1-v11', lemma: 'quatre', pos: 'num.', ipa: '[katʁ]', zh: '四 —— 数字里含 s 的词要加 s：quatre chats' },
  { _id: 'fa1-w-105', lesson_id: 'l-a1-v11', lemma: 'cinq', pos: 'num.', ipa: '[sɛ̃k]', zh: '五 —— 元音开头，前面用 un：cinq euros' },
  { _id: 'fa1-w-106', lesson_id: 'l-a1-v11', lemma: 'six', pos: 'num.', ipa: '[sis]', zh: '六 —— 后面名词加 s：six boîtes（s 不发音）' },
  { _id: 'fa1-w-107', lesson_id: 'l-a1-v11', lemma: 'sept', pos: 'num.', ipa: '[sɛt]', zh: '七 —— 元音前不加 un：sept enfants' },
  { _id: 'fa1-w-108', lesson_id: 'l-a1-v11', lemma: 'huit', pos: 'num.', ipa: '[ɥit]', zh: '八 —— 发 /ɥit/，不要读成 /uit/' },
  { _id: 'fa1-w-109', lesson_id: 'l-a1-v11', lemma: 'neuf', pos: 'num.', ipa: '[nœf]', zh: '九 —— 元音前不加 un：neuf heures' },
  { _id: 'fa1-w-110', lesson_id: 'l-a1-v11', lemma: 'dix', pos: 'num.', ipa: '[dis]', zh: '十 —— 读 /dis/，但 sixteen / seize 是 /sɛz/' },

  /* — v12 Vêtements & couleurs — */
  { _id: 'fa1-w-111', lesson_id: 'l-a1-v12', lemma: 'le vêtement', pos: 'n.m.', ipa: '[vɛtmɑ̃]', zh: '衣服（总称）—— des vêtements；具体那件说 ce vêtement' },
  { _id: 'fa1-w-112', lesson_id: 'l-a1-v12', lemma: 'la chemise', pos: 'n.f.', ipa: '[ʃəmiz]', zh: '衬衫 —— 睡衣是 la chemise de nuit' },
  { _id: 'fa1-w-113', lesson_id: 'l-a1-v12', lemma: 'le pantalon', pos: 'n.m.', ipa: '[pɑ̃talɔ̃]', zh: '裤子 —— 总是单数：un pantalon' },
  { _id: 'fa1-w-114', lesson_id: 'l-a1-v12', lemma: 'la robe', pos: 'n.f.', ipa: '[ʁɔb]', zh: '连衣裙 —— 试衣间说 Je peux l\'essayer ?' },
  { _id: 'fa1-w-115', lesson_id: 'l-a1-v12', lemma: 'les chaussures', pos: 'n.f.pl.', ipa: '[ʃot yʁ]', zh: '鞋 —— 总是复数；一双是 une paire de chaussures' },
  { _id: 'fa1-w-116', lesson_id: 'l-a1-v12', lemma: 'le manteau', pos: 'n.m.', ipa: '[mɑ̃to]', zh: '大衣、外套 —— 动词 porter un manteau' },
  { _id: 'fa1-w-117', lesson_id: 'l-a1-v12', lemma: 'le chapeau', pos: 'n.m.', ipa: '[ʃapo]', zh: '帽子 —— 复数 les chapeaux' },
  { _id: 'fa1-w-118', lesson_id: 'l-a1-v12', lemma: 'rouge', pos: 'adj.', ipa: '[ʁuʒ]', zh: '红色的 —— 阴性 rouge；交通信号灯 un feu rouge' },
  { _id: 'fa1-w-119', lesson_id: 'l-a1-v12', lemma: 'bleu', pos: 'adj.', ipa: '[blø]', zh: '蓝色的 —— 阴性 bleue；海军蓝是 bleu marine' },
  { _id: 'fa1-w-120', lesson_id: 'l-a1-v12', lemma: 'noir', pos: 'adj.', ipa: '[nwaʁ]', zh: '黑色的 —— 阴性 noire；也说 noir 如「我不挑食」' },
]

/* ============ 二、刚需场景分级（A1 + A2） ============ */

const SCENE_LESSONS = [
  /* — A1 场景：能问、能应付一个动作 — */
  { _id: 'l-a1-p7', level: 'A1', order: 23, title: 'À la poste', subtitle: 'A1 · La poste : lettres et timbres (10)', card_count: 10 },
  { _id: 'l-a1-p8', level: 'A1', order: 24, title: 'Chez le médecin', subtitle: 'A1 · Chez le médecin : les symptômes (10)', card_count: 10 },
  { _id: 'l-a1-p9', level: 'A1', order: 25, title: 'À la banque', subtitle: 'A1 · À la banque : retrait et change (10)', card_count: 10 },
  { _id: 'l-a1-p10', level: 'A1', order: 26, title: 'Chercher un logement', subtitle: 'A1 · Chercher un logement (10)', card_count: 10 },
  /* — A2 场景：能把事办完 — */
  { _id: 'l-a2-p1', level: 'A2', order: 5, title: 'À la poste : envois et services', subtitle: 'A2 · La poste : recommandé et suivi (10)', card_count: 10 },
  { _id: 'l-a2-p2', level: 'A2', order: 6, title: 'À l\'hôpital : le parcours de soins', subtitle: 'A2 · Santé : rendez-vous et arrêt de travail (10)', card_count: 10 },
  { _id: 'l-a2-p3', level: 'A2', order: 7, title: 'À la banque : compte et virements', subtitle: 'A2 · Banque : compte et virements (10)', card_count: 10 },
  { _id: 'l-a2-p4', level: 'A2', order: 8, title: 'Signer un bail : propriétaire et dépôt', subtitle: 'A2 · Location : bail et dépôt (10)', card_count: 10 },
]

const SCENE_CARDS = [
  /* — A1 · 邮局 — */
  { _id: 'fa1-s-001', lesson_id: 'l-a1-p7', lemma: 'Je voudrais envoyer cette lettre à l\'étranger.', pos: 'phrase', ipa: '[ʒə vudʁɛ ɑ̃vwaʁ set lɛtʁ a letʁɑ̃ʒe]', zh: '我想把这封信寄到国外。—— à l\'étranger 用单数泛指「国外」' },
  { _id: 'fa1-s-002', lesson_id: 'l-a1-p7', lemma: 'Où est le guichet des envois ?', pos: 'phrase', ipa: '[u ɛt lə ɡiʃɛ des ɑ̃vwa]', zh: '寄件窗口在哪？—— 法国邮局把窗口按业务分开，这个说法很实用' },
  { _id: 'fa1-s-003', lesson_id: 'l-a1-p7', lemma: 'Ça coûte combien, le timbre ?', pos: 'phrase', ipa: '[sa kut kɔ̃bjɛ̃ lə tɛ̃bʁ]', zh: '一个邮票多少钱？—— le timbre 是邮票，le timbre-poste 更正式' },
  { _id: 'fa1-s-004', lesson_id: 'l-a1-p7', lemma: 'J\'ai besoin d\'un timbre pour une carte postale.', pos: 'phrase', ipa: '[ʒe bəzwɛ dœ̃ tɛ̃bʁ puʁ yn kaʁt pɔstal]', zh: '我需要一张明信片的邮票。—— une carte postale 是明信片' },
  { _id: 'fa1-s-005', lesson_id: 'l-a1-p7', lemma: 'Quel est le code postal de cette adresse ?', pos: 'phrase', ipa: '[kɛl ɛt lə kɔd pɔstal də set adʁɛs]', zh: '这个地址的邮政编码是多少？—— 法国邮编前四位是省代码' },
  { _id: 'fa1-s-006', lesson_id: 'l-a1-p7', lemma: 'C\'est en tarif national ou international ?', pos: 'phrase', ipa: '[sɛ ɑ̃ taʁif nasjɔnal u ɑ̃tɛʁnasjɔnal]', zh: '这是国内价还是国际价？—— 法国邮局有 zone 1 / zone 2 的差别' },
  { _id: 'fa1-s-007', lesson_id: 'l-a1-p7', lemma: 'Je voudrais enregistrer ce paquet.', pos: 'phrase', ipa: '[ʒə vudʁɛ ɑ̃ʁəjistʁe sə pake]', zh: '我要寄这个包裹。—— 动词 enregistrer，也可以说 déposer un colis' },
  { _id: 'fa1-s-008', lesson_id: 'l-a1-p7', lemma: 'Ça prend combien de temps ?', pos: 'phrase', ipa: '[sa pʁɑ̃ kɔ̃bjɛ̃ də tɑ̃]', zh: '要多久？—— 问等待时长最省事的说法' },
  { _id: 'fa1-s-009', lesson_id: 'l-a1-p7', lemma: 'Je n\'ai pas reçu le colis que j\'attends.', pos: 'phrase', ipa: '[ʒə nɛ pa ʁəsy lə kɔli kə ʒatɑ̃]', zh: '我在等的包裹没收到。—— 关系从句的入门句式' },
  { _id: 'fa1-s-010', lesson_id: 'l-a1-p7', lemma: 'Merci beaucoup, bonne journée !', pos: 'phrase', ipa: '[mɛʁsi boku ʒuʁne]', zh: '非常感谢，祝您今天愉快！—— 法国邮局柜员常用这句收尾' },

  /* — A1 · 看医生 — */
  { _id: 'fa1-s-011', lesson_id: 'l-a1-p8', lemma: 'J\'ai mal à la tête.', pos: 'phrase', ipa: '[ʒɛ mal a la tɛt]', zh: '我头疼。—— 身体不适万能句型：avoir mal à + 身体部位' },
  { _id: 'fa1-s-012', lesson_id: 'l-a1-p8', lemma: 'J\'ai mal à la gorge et je suis enrhumé.', pos: 'phrase', ipa: '[ʒɛ mal a la ɡɔʁʒ e ʒə sɥi ɑ̃ʁyme]', zh: '我嗓子疼，还感冒了。—— enrhumé 是感冒的形容词' },
  { _id: 'fa1-s-013', lesson_id: 'l-a1-p8', lemma: 'Je voudrais prendre un rendez-vous chez le médecin.', pos: 'phrase', ipa: '[ʒə vudʁɛ pʁɑ̃dʁ œ̃ ʁɑ̃devu ʃe lə medsɛ̃]', zh: '我想预约看医生。—— prendre un rendez-vous 是固定搭配' },
  { _id: 'fa1-s-014', lesson_id: 'l-a1-p8', lemma: 'Vous avez rendez-vous ?', pos: 'phrase', ipa: '[vu avɛ ʁɑ̃devu]', zh: '您预约了吗？—— 医院/诊所前台第一句' },
  { _id: 'fa1-s-015', lesson_id: 'l-a1-p8', lemma: 'Je vous prie, asseyez-vous.', pos: 'phrase', ipa: '[ʒə vu pʁi aseje vu]', zh: '请坐。—— 医生/前台的标准礼貌用语' },
  { _id: 'fa1-s-016', lesson_id: 'l-a1-p8', lemma: 'Depuis quand avez-vous mal ?', pos: 'phrase', ipa: '[dəpwi kɔ̃ ave vu mal]', zh: '从什么时候开始疼的？—— depuis + 起点时间' },
  { _id: 'fa1-s-017', lesson_id: 'l-a1-p8', lemma: 'Vous avez de la fièvre ?', pos: 'phrase', ipa: '[vu avɛ də la fjɛʁ]', zh: '您发烧吗？—— de la fièvre 有省音，不能说 de la la fièvre' },
  { _id: 'fa1-s-018', lesson_id: 'l-a1-p8', lemma: 'Je voudrais un certificat médical.', pos: 'phrase', ipa: '[ʒə vudʁɛ œ̃ sɛʁtifikat medikal]', zh: '我想要一份医疗证明（病假条）。—— 上班请病假就靠它' },
  { _id: 'fa1-s-019', lesson_id: 'l-a1-p8', lemma: 'C\'est combien, la consultation ?', pos: 'phrase', ipa: '[sɛ kɔ̃bjɛ̃ la kɔ̃syltasjɔ̃]', zh: '挂号费多少钱？—— 法国看全科医生要先付 consultation' },
  { _id: 'fa1-s-020', lesson_id: 'l-a1-p8', lemma: 'Je vais prendre ce médicament.', pos: 'phrase', ipa: '[ʒə vɛ pʁɑ̃dʁ sə medikamɑ̃]', zh: '我要开这个药。—— 动词 prendre 在这里不是「吃」而是「开」' },

  /* — A1 · 银行 — */
  { _id: 'fa1-s-021', lesson_id: 'l-a1-p9', lemma: 'Je voudrais retirer de l\'argent.', pos: 'phrase', ipa: '[ʒə vudʁɛ ʁətiʁ də laʁɑ̃]', zh: '我想取钱。—— retirer 是「取出」，动词和名词都用它' },
  { _id: 'fa1-s-022', lesson_id: 'l-a1-p9', lemma: 'Je voudrais changer des euros en dollars.', pos: 'phrase', ipa: '[ʒə vudʁɛ ʃɑ̃ʒe de øʁo ɑ̃ dɔlaʁ]', zh: '我想把欧元换成美元。—— changer A en B 的语序' },
  { _id: 'fa1-s-023', lesson_id: 'l-a1-p9', lemma: 'Il y a un distributeur près d\'ici ?', pos: 'phrase', ipa: '[il j a œ̃ distʁibytœʁ pʁɛ disi]', zh: '附近有 ATM 吗？—— 法国说 distributeur（自动取款机），英式说 cash point' },
  { _id: 'fa1-s-024', lesson_id: 'l-a1-p9', lemma: 'Je voudrais ouvrir un compte.', pos: 'phrase', ipa: '[ʒə vudʁɛ ouvʁi œ̃ kɔ̃t]', zh: '我想开个账户。—— 正式账户是 compte courant' },
  { _id: 'fa1-s-025', lesson_id: 'l-a1-p9', lemma: 'Quelle est la devise ?', pos: 'phrase', ipa: '[kɛl ɛt la dəviz]', zh: '货币是什么？—— 也指国家的「国币」' },
  { _id: 'fa1-s-026', lesson_id: 'l-a1-p9', lemma: 'Je n\'ai pas ma carte bancaire.', pos: 'phrase', ipa: '[ʒə nɛ pa ma kaʁt bankɛʁ]', zh: '我没带银行卡。—— 银行卡是 carte bancaire / carte de crédit' },
  { _id: 'fa1-s-027', lesson_id: 'l-a1-p9', lemma: 'Je peux payer par carte ?', pos: 'phrase', ipa: '[ʒə pø peje paʁ kaʁt]', zh: '我能刷卡吗？—— par 后接方式：par carte / en espèces' },
  { _id: 'fa1-s-028', lesson_id: 'l-a1-p9', lemma: 'Vous me donnez un reçu, s\'il vous plaît.', pos: 'phrase', ipa: '[vu mə dɔne œ̃ ʁəsy sil vu plɛ]', zh: '请给我一张凭证。—— 银行柜台常用 receipt 的法语说法' },
  { _id: 'fa1-s-029', lesson_id: 'l-a1-p9', lemma: 'C\'est gratuit, ce service ?', pos: 'phrase', ipa: '[sɛ ɡʁatwi sə sɛʁvis]', zh: '这项服务免费吗？—— gratuit 是免费' },
  { _id: 'fa1-s-030', lesson_id: 'l-a1-p9', lemma: 'Merci, bonne journée !', pos: 'phrase', ipa: '[mɛʁsi bɔn ʒuʁne]', zh: '谢谢，祝您今天愉快！—— 法国柜员几乎必说的收尾语' },

  /* — A1 · 找住处 — */
  { _id: 'fa1-s-031', lesson_id: 'l-a1-p10', lemma: 'Je cherche un appartement à louer.', pos: 'phrase', ipa: '[ʒə ʃɛʁʃ œ̃ apartamɑ̃ a lwe]', zh: '我要找一套出租公寓。—— à louer 是「出租的」' },
  { _id: 'fa1-s-032', lesson_id: 'l-a1-p10', lemma: 'C\'est combien, par mois ?', pos: 'phrase', ipa: '[sɛ kɔ̃bjɛ̃ paʁ mwa]', zh: '一个月多少钱？—— 法国租房报价单位是月租 charges 另算' },
  { _id: 'fa1-s-033', lesson_id: 'l-a1-p10', lemma: 'Il y a combien de pièces ?', pos: 'phrase', ipa: '[il j a kɔ̃bjɛ̃ də pjɛs]', zh: '有几个房间？—— 房间数说法 pièces，不是 chambres' },
  { _id: 'fa1-s-034', lesson_id: 'l-a1-p10', lemma: 'La cuisine est-elle équipée ?', pos: 'phrase', ipa: '[la kɥizin ɛtɛl ekipe]', zh: '厨房带设备吗？—— 三十六问句式，读作 est-ce qu\'elle' },
  { _id: 'fa1-s-035', lesson_id: 'l-a1-p10', lemma: 'L\'immeuble est-il près du métro ?', pos: 'phrase', ipa: '[limœbl ɛtil pʁɛ dy metʁo]', zh: '这栋楼离地铁近吗？—— 法国人真的很在意离地铁多远' },
  { _id: 'fa1-s-036', lesson_id: 'l-a1-p10', lemma: 'Je peux visiter l\'appartement ?', pos: 'phrase', ipa: '[ʒə pø vizite lapartamɑ̃]', zh: '我能看一下房子吗？—— visiter 是「参观」，看房必备' },
  { _id: 'fa1-s-037', lesson_id: 'l-a1-p10', lemma: 'Le loyer est-il compris dans les charges ?', pos: 'phrase', ipa: '[lə lwa jɛtil kɔ̃pʁi dɛ̃ le ʃaʁʒ]', zh: '房租含杂费吗？—— charges 指水电、物业等' },
  { _id: 'fa1-s-038', lesson_id: 'l-a1-p10', lemma: 'Je préfère un studio.', pos: 'phrase', ipa: '[ʒə pʁɛfɛʁ œ̃ stydjo]', zh: '我更想要一个单间。—— 表达偏好用 Je préfère + 名词' },
  { _id: 'fa1-s-039', lesson_id: 'l-a1-p10', lemma: 'Quand est-ce que je peux emménager ?', pos: 'phrase', ipa: '[kɑ̃ ɛskə ʒə pø ɑ̃mənaje]', zh: '我什么时候能搬进来？—— emménager 才是「搬进」' },
  { _id: 'fa1-s-040', lesson_id: 'l-a1-p10', lemma: 'Voici mon numéro de téléphone.', pos: 'phrase', ipa: '[vwasi mɔ̃ nymeʁɔ də tɛlɛfɔn]', zh: '这是我的电话号码。—— 看房时留给中介或房东，下一句常接 Vous pouvez m\'appeler ?' },

  /* — A2 · 邮局（进阶） — */
  { _id: 'fa2-s-001', lesson_id: 'l-a2-p1', lemma: 'Je voudrais envoyer ce colis en express.', pos: 'phrase', ipa: '[ʒə vudʁɛ ɑ̃vwaʁ sə kɔli ɑ̃n ɛkspʁɛs]', zh: '我想寄这个快递（国际快递）。—— express 指优先处理，比 la Poste 普通的快' },
  { _id: 'fa2-s-002', lesson_id: 'l-a2-p1', lemma: 'Quel est le tarif pour un envoi vers la Chine ?', pos: 'phrase', ipa: '[kɛl ɛt lə taʁif puʁ œ̃ ɑ̃vwa vɛʁ la ʃin]', zh: '寄往中国的邮费是多少？—— tarif 是官方的价目表说法' },
  { _id: 'fa2-s-003', lesson_id: 'l-a2-p1', lemma: 'Je voudrais déclarer la valeur de ce colis.', pos: 'phrase', ipa: '[ʒə vudʁɛ deklɑʁe la valœʁ də sə kɔli]', zh: '我想给这个包裹保价。—— 超过一定金额必须申报，否则丢件不赔' },
  { _id: 'fa2-s-004', lesson_id: 'l-a2-p1', lemma: 'Il manque la fiche de dépôt.', pos: 'phrase', ipa: '[il mɑ̃k la fiʃ də depo]', zh: '缺少寄件单。—— la fiche de dépôt 是寄件时填的单子' },
  { _id: 'fa2-s-005', lesson_id: 'l-a2-p1', lemma: 'Je suis venu réclamer un envoi qui n\'est pas arrivé.', pos: 'phrase', ipa: '[ʒə sɥi vəny ʁeklame œ̃ ɑ̃vwa ki nɛ pa aʁive]', zh: '我来取一个没送到的包裹。—— réclamer 是「来领取/索赔」' },
  { _id: 'fa2-s-006', lesson_id: 'l-a2-p1', lemma: 'Combien de temps le courrier met-il pour arriver ?', pos: 'phrase', ipa: '[kɔ̃bjɛ̃ də tɑ̃ lə kuʁje mɛtil puʁ aʁive]', zh: '邮件要多久到？—— met-il 是 mettre 的倒装疑问形式' },
  { _id: 'fa2-s-007', lesson_id: 'l-a2-p1', lemma: 'Pouvez-vous me donner une preuve d\'envoi ?', pos: 'phrase', ipa: '[puve vu mə dɔne yn pʁɛv dɑ̃vwa]', zh: '能给我一张寄件凭证吗？—— 寄重要文件一定索要证明' },
  { _id: 'fa2-s-008', lesson_id: 'l-a2-p1', lemma: 'Y a-t-il une boîte aux lettres juste à côté ?', pos: 'phrase', ipa: '[ja til yn bwat o lɛtʁ ʒyst a kote]', zh: '旁边有邮箱吗？—— boîte aux lettres 是投信口' },
  { _id: 'fa2-s-009', lesson_id: 'l-a2-p1', lemma: 'Je voudrais un carnet de timbres.', pos: 'phrase', ipa: '[ʒə vudʁɛ œ̃ kaʁnɛ də tɛ̃bʁ]', zh: '我要一本集邮册。—— le carnet（册子）在法语里也指小本子' },
  { _id: 'fa2-s-010', lesson_id: 'l-a2-p1', lemma: 'Le colis est-il arrivé à destination ?', pos: 'phrase', ipa: '[lə kɔli ɛtil aʁive a destinasjɔ̃]', zh: '包裹送到目的地了吗？—— 查询物流时最实用的一句' },

  /* — A2 · 医院（进阶） — */
  { _id: 'fa2-s-011', lesson_id: 'l-a2-p2', lemma: 'Je voudrais prendre un rendez-vous avec un spécialiste.', pos: 'phrase', ipa: '[ʒə vudʁɛ pʁɑ̃dʁ œ̃ ʁɑ̃devu avɛk œ̃ spɛsjalist]', zh: '我想约专科医生。—— 心内科是 le cardiologue，牙医 le dentiste' },
  { _id: 'fa2-s-012', lesson_id: 'l-a2-p2', lemma: 'J\'ai de la fièvre depuis trois jours.', pos: 'phrase', ipa: '[ʒɛ də la fjɛʁ dəpwi tʁwa ʒuʁ]', zh: '我发烧三天了。—— depuis + 时间段，表示持续' },
  { _id: 'fa2-s-013', lesson_id: 'l-a2-p2', lemma: 'Je suis allergique à la pénicilline.', pos: 'phrase', ipa: '[ʒə sɥi alɛʁʒik a la penisilin]', zh: '我对青霉素过敏。—— 过敏史一定要主动说，否则开错药' },
  { _id: 'fa2-s-014', lesson_id: 'l-a2-p2', lemma: 'Est-ce que je dois prendre des analyses avant ?', pos: 'phrase', ipa: '[ɛskə ʒə dwa pʁɑ̃dʁ de zanaliz avɑ̃]', zh: '我需要先做检查吗？—— des analyses 是「化验」的复数形式' },
  { _id: 'fa2-s-015', lesson_id: 'l-a2-p2', lemma: 'Je vous prie de remplir ce formulaire.', pos: 'phrase', ipa: '[ʒə vu pʁi də ʁɑ̃jɛʁ sə fɔʁjulɛʁ]', zh: '请填写这张表。—— formulaire 是医院/银行通用表单' },
  { _id: 'fa2-s-016', lesson_id: 'l-a2-p2', lemma: 'On m\'a dit de passer aux urgences.', pos: 'phrase', ipa: '[ɔ̃ ma di də pase o zyʁʒɑ̃s]', zh: '有人让我去急诊。—— les urgences 是急诊科' },
  { _id: 'fa2-s-017', lesson_id: 'l-a2-p2', lemma: 'Il faut jeûner avant l\'analyse.', pos: 'phrase', ipa: '[il fo ʒœ̃n avɑ̃ lanaliz]', zh: '检查前需要禁食。—— jeûner 是禁食；注意 huit heures de jeûne' },
  { _id: 'fa2-s-018', lesson_id: 'l-a2-p2', lemma: 'Je voudrais un arrêt de travail.', pos: 'phrase', ipa: '[ʒə vudʁɛ œ̃ aʁɛ də tʁavaj]', zh: '我想要一份病假条。—— 法国生病要给雇主看 arrêt de travail' },
  { _id: 'fa2-s-019', lesson_id: 'l-a2-p2', lemma: 'Comment puis-je régler la consultation ?', pos: 'phrase', ipa: '[kɔ̃mɛ̃ pɥi ʁeɡle la kɔ̃syltasjɔ̃]', zh: '我怎么付挂号费？—— régler 是「结账、付清」' },
  { _id: 'fa2-s-020', lesson_id: 'l-a2-p2', lemma: 'Vous reverrez le Dr Martin dans trois mois.', pos: 'phrase', ipa: '[vu ʁəvɛʁe lə dɔktɛʁ maʁtɛ̃ dɛ̃ tʁwa mwa]', zh: '三个月后您再看 Mart 医生。—— 复诊安排；标题缩写是 Dr' },

  /* — A2 · 银行（进阶） — */
  { _id: 'fa2-s-021', lesson_id: 'l-a2-p3', lemma: 'Je voudrais ouvrir un compte courant.', pos: 'phrase', ipa: '[ʒə vudʁɛ ouvʁi œ̃ kɔ̃t kuʁɑ̃]', zh: '我想开个活期账户。—— compte courant 活期 / compte épargne 储蓄' },
  { _id: 'fa2-s-022', lesson_id: 'l-a2-p3', lemma: 'Il me faut un justificatif de domicile.', pos: 'phrase', ipa: '[il mə fo œ̃ ʒystifikatif də dɔmikil]', zh: '我需要一份住址证明。—— 开户必交，名字不能是「外星人」' },
  { _id: 'fa2-s-023', lesson_id: 'l-a2-p3', lemma: 'Quel est le taux d\'intérêt de ce compte ?', pos: 'phrase', ipa: '[kɛl ɛt lə to dintɛʁɛ də sə kɔ̃t]', zh: '这个账户的利率是多少？—— le taux 是比率' },
  { _id: 'fa2-s-024', lesson_id: 'l-a2-p3', lemma: 'Je voudrais faire un virement.', pos: 'phrase', ipa: '[ʒə vudʁɛ fɛʁ ʏ̃ viʁmɑ̃]', zh: '我想转账。—— 法国跨行转账叫 virement，跨行小额是 virement instantané' },
  { _id: 'fa2-s-025', lesson_id: 'l-a2-p3', lemma: 'Sur quel compte puis-je faire le virement ?', pos: 'phrase', ipa: '[syʁ kɛl kɔ̃t pɥi fɛʁ lə viʁmɑ̃]', zh: '我可以从哪个账户转？—— puis-je 是第一人称 je 的倒装' },
  { _id: 'fa2-s-026', lesson_id: 'l-a2-p3', lemma: 'Puis-je retirer de l\'argent à l\'étranger ?', pos: 'phrase', ipa: '[pɥi ʁətiʁ də laʁɑ̃ a letʁɑ̃ʒe]', zh: '我能在国外取钱吗？—— 境外取现手续费要看银行' },
  { _id: 'fa2-s-027', lesson_id: 'l-a2-p3', lemma: 'Ma carte a été bloquée.', pos: 'phrase', ipa: '[ma kaʁt a ete blokɛ]', zh: '我的卡被锁了。—— Passé composé + 被动态（être + 过去分词）' },
  { _id: 'fa2-s-028', lesson_id: 'l-a2-p3', lemma: 'Je vous prie de déblocer ma carte.', pos: 'phrase', ipa: '[ʒə vu pʁi də debloke ma kaʁt]', zh: '请帮我解锁。—— déblocer 是动词加前缀 dé-' },
  { _id: 'fa2-s-029', lesson_id: 'l-a2-p3', lemma: 'Je voudrais un relevé de compte.', pos: 'phrase', ipa: '[ʒə vudʁɛ œ̃ ʁəlve də kɔ̃t]', zh: '我要一份对账单。—— le relevé 是「账单、明细」' },
  { _id: 'fa2-s-030', lesson_id: 'l-a2-p3', lemma: 'Y a-t-il des frais de tenue de compte ?', pos: 'phrase', ipa: '[ja til de fʁɛ də tənə də kɔ̃t]', zh: '有账户管理费吗？—— des frais 是「各项费用」' },

  /* — A2 · 租房签约（进阶） — */
  { _id: 'fa2-s-031', lesson_id: 'l-a2-p4', lemma: 'Je suis intéressé par l\'appartement du deuxième étage.', pos: 'phrase', ipa: '[ʒə sɥi intsɛʁese pa lapartamɑ̃ dy dəʒjɛm etɑʒ]', zh: '我对二楼那套公寓感兴趣。—— 楼层：premier / deuxième / troisième étage' },
  { _id: 'fa2-s-032', lesson_id: 'l-a2-p4', lemma: 'Le bail est-il de trois ans ?', pos: 'phrase', ipa: '[lə baj ɛtil də tʁwa ɑ̃]', zh: '租约是三年吗？—— le bail 是租约合同；法国标准租约多为 3 年' },
  { _id: 'fa2-s-033', lesson_id: 'l-a2-p4', lemma: 'Quelle est la valeur du dépôt de garantie ?', pos: 'phrase', ipa: '[kɛl ɛt la valœʁ dy depo də ɡaʁɑ̃ti]', zh: '押金是多少？—— 法国押金通常是月租的一半到一个月' },
  { _id: 'fa2-s-034', lesson_id: 'l-a2-p4', lemma: 'Le dépôt de garantie est-il remboursé ?', pos: 'phrase', ipa: '[lə depo də ɡaʁɑ̃ti ɛtil ʁəmbɔʁse]', zh: '押金会退吗？—— 若有损坏会扣，remboursé 是被动分词' },
  { _id: 'fa2-s-035', lesson_id: 'l-a2-p4', lemma: 'Les charges sont-elles comprises dans le loyer ?', pos: 'phrase', ipa: '[le ʃaʁʒ sɔtɛl kɔ̃pʁiz dɛ̃ lə lwa]', zh: '杂费包含在房租里吗？—— charges＝水电物业；不含就要问清楚' },
  { _id: 'fa2-s-036', lesson_id: 'l-a2-p4', lemma: 'L\'agence me demande une caution.', pos: 'phrase', ipa: '[laʒɑ̃s mə dəmɑ̃d yn kosɔ̃]', zh: '中介要我提供担保人。—— caution 是人（担保），押金是 dépôt de garantie' },
  { _id: 'fa2-s-037', lesson_id: 'l-a2-p4', lemma: 'Est-ce que le mobilier est compris ?', pos: 'phrase', ipa: '[ɛskə lə mɔbilyɛʁ ɛt kɔ̃pʁi]', zh: '家具包含在内吗？—— le mobilier 是家具总称，不可数' },
  { _id: 'fa2-s-038', lesson_id: 'l-a2-p4', lemma: 'Je voudrais faire inspecter l\'appartement avant de signer.', pos: 'phrase', ipa: '[ʒə vudʁɛ fɛʁ ɛ̃spektɛ lapartamɑ̃ avɑ̃ də siɲe]', zh: '我想签约前检查一下房子。—— faire inspecter 是使役结构' },
  { _id: 'fa2-s-039', lesson_id: 'l-a2-p4', lemma: 'Y a-t-il des travaux prévus dans l\'appartement ?', pos: 'phrase', ipa: '[ja til de tʁavo pʁevu dɛ̃ lapartamɑ̃]', zh: '房子有计划中的装修吗？—— les travaux 是施工作业' },
  { _id: 'fa2-s-040', lesson_id: 'l-a2-p4', lemma: 'Quand commence le préavis ?', pos: 'phrase', ipa: '[kɑ̃ kɔ̃mɛ̃s lə pʁeavi]', zh: '退租通知什么时候开始算？—— préavis 是提前通知期，法国租客通常 3 个月' },
]

const lessonsV115 = A1_VOCAB_LESSONS.concat(SCENE_LESSONS)
const flashcardsV115 = A1_VOCAB.concat(SCENE_CARDS)

module.exports = { lessonsV115, flashcardsV115 }
