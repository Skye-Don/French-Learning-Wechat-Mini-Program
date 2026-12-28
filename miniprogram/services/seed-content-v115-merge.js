/**
 * V1.1.5 内容归并 —— 把只存在于云端 seed JSON 的 140 张卡搬回运行时，并按主题归位
 *
 * 背景（V1.1.5 发版前发现的双数据路径分叉）：
 *   scripts/expand-content-a1a2.js 上一轮直接往云端 seed JSON 写了 140 张 A1/A2 扩充卡
 *   （50 个 A1 词 + 50 个 A2 词 + 20 句 A1 + 20 句 A2），但没有同步回运行时 mock 数据。
 *   结果：运行时 390 张 / 云端 530 张 —— 小程序 mock 模式下少 140 张内容，
 *   切到真云又是另一套数据，两条路径对不上。
 *
 * 处理方式：
 *   1. 把这 140 张卡按主题搬回运行时（就是本文件），顺带补上 15 门新课程；
 *   2. 归位而不是堆回「Les mots du quotidien」—— 用户明确提过 A1 内容不能全塞一课，
 *      所以 A1 词卡按 DELF A1 主题并入 l-a1-v1..v12，A2 词卡新开 l-a2-v1..v9 九门主题课；
 *   3. 运行时成为唯一真相源：scripts/export-seed.js 从运行时重新生成 scripts/seed/*.json，
 *      两条路径从此同源，不再各写一遍。
 *
 * 归位去向：
 *   A1 词（50）→ l-a1-v1..v9（身份 / 家庭 / 饮食 / 金钱 / 时间 / 居住 / 交通 / 健康 / 工作）
 *   A2 词（50）→ l-a2-v1..v9（办事 / 租房 / 求职 / 出行 / 症状 / 付款 / 休闲 / 天气 / 观点）
 *   A1 句（20）→ l-a1-p2（+2 城市问路）、l-a1-p11 打招呼、l-a1-p12 咖啡餐厅、l-a1-p13 节日祝福
 *   A2 句（20）→ l-a2-p5 商店柜台、l-a2-p6 出门约见、l-a2-p7 时间与局限
 *
 * 卡片字段沿用既有约定：_id / lesson_id / lemma / pos / ipa / zh
 *   - 句卡的 pos 统一归一为 'phrase'（云端那批写成 'loc.'，直接搬过来会被
 *     seed.js 的 column 推导规则判成 word，这里统一修正）
 */

/* ============ 一、新增课程（15 门） ============ */

const lessonsV115Merge = [
  { _id: 'l-a1-p11', level: 'A1', order: 27, title: 'Premiers échanges', subtitle: 'A1 · Salutations et présentation (9)', card_count: 9, corpus_ids: [] },
  { _id: 'l-a1-p12', level: 'A1', order: 28, title: 'Au café et au restaurant', subtitle: 'A1 · Café et restaurant (5)', card_count: 5, corpus_ids: [] },
  { _id: 'l-a1-p13', level: 'A1', order: 29, title: 'Bonnes occasions', subtitle: 'A1 · Fêtes et vœux (4)', card_count: 4, corpus_ids: [] },
  { _id: 'l-a2-v1', level: 'A2', order: 9, title: 'Administration & démarches', subtitle: 'A2 · Démarches et documents (6)', card_count: 6, corpus_ids: [] },
  { _id: 'l-a2-v2', level: 'A2', order: 10, title: 'Logement : location & entretien', subtitle: 'A2 · Location et réparations (6)', card_count: 6, corpus_ids: [] },
  { _id: 'l-a2-v3', level: 'A2', order: 11, title: 'Travail et études', subtitle: 'A2 · Emploi et études (6)', card_count: 6, corpus_ids: [] },
  { _id: 'l-a2-v4', level: 'A2', order: 12, title: 'Voyager et s\'organiser', subtitle: 'A2 · Voyage et réservation (6)', card_count: 6, corpus_ids: [] },
  { _id: 'l-a2-v5', level: 'A2', order: 13, title: 'Santé : symptômes et médicaments', subtitle: 'A2 · Symptômes et médicaments (5)', card_count: 5, corpus_ids: [] },
  { _id: 'l-a2-v6', level: 'A2', order: 14, title: 'Argent et achats', subtitle: 'A2 · Paiement et échange (5)', card_count: 5, corpus_ids: [] },
  { _id: 'l-a2-v7', level: 'A2', order: 15, title: 'Loisirs et culture', subtitle: 'A2 · Loisirs et culture (5)', card_count: 5, corpus_ids: [] },
  { _id: 'l-a2-v8', level: 'A2', order: 16, title: 'Météo et saisons', subtitle: 'A2 · Météo et saisons (5)', card_count: 5, corpus_ids: [] },
  { _id: 'l-a2-v9', level: 'A2', order: 17, title: 'Habitudes et opinions', subtitle: 'A2 · Habitudes et opinions (6)', card_count: 6, corpus_ids: [] },
  { _id: 'l-a2-p5', level: 'A2', order: 18, title: 'En magasin et au comptoir', subtitle: 'A2 · Magasin et comptoir (7)', card_count: 7, corpus_ids: [] },
  { _id: 'l-a2-p6', level: 'A2', order: 19, title: 'Sortir et se retrouver', subtitle: 'A2 · Sortir et se retrouver (7)', card_count: 7, corpus_ids: [] },
  { _id: 'l-a2-p7', level: 'A2', order: 20, title: 'Le temps et les limites', subtitle: 'A2 · Temps et limites (6)', card_count: 6, corpus_ids: [] },
]

/* ============ 二、归位后的卡片（140 张） ============ */

const flashcardsV115Merge = [
  /* l-a1-v1 —— 并入既有课程 */
  { _id: 'fa1-w11', lesson_id: 'l-a1-v1', lemma: 'bonsoir', pos: 'interj.', ipa: '[bɔ̃swaʁ]', zh: '晚上好' },
  { _id: 'fa1-w12', lesson_id: 'l-a1-v1', lemma: 'à bientôt', pos: 'loc.', ipa: '[a bjɛ̃to]', zh: '回头见' },
  { _id: 'fa1-w13', lesson_id: 'l-a1-v1', lemma: 'mademoiselle', pos: 'n.f.', ipa: '[mad mwazɛl]', zh: '小姐（未婚女性）' },
  { _id: 'fa1-w14', lesson_id: 'l-a1-v1', lemma: 'monsieur', pos: 'n.m.', ipa: '[mə sjø]', zh: '先生' },
  { _id: 'fa1-w15', lesson_id: 'l-a1-v1', lemma: 'madame', pos: 'n.f.', ipa: '[madam]', zh: '夫人、女士' },
  { _id: 'fa1-w16', lesson_id: 'l-a1-v1', lemma: 'la nationalité', pos: 'n.f.', ipa: '[nɑsjɔnalite]', zh: '国籍' },
  /* l-a1-v2 —— 并入既有课程 */
  { _id: 'fa1-w17', lesson_id: 'l-a1-v2', lemma: 'la mère', pos: 'n.f.', ipa: '[mɛʁ]', zh: '母亲' },
  { _id: 'fa1-w18', lesson_id: 'l-a1-v2', lemma: 'le père', pos: 'n.m.', ipa: '[pɛʁ]', zh: '父亲' },
  { _id: 'fa1-w19', lesson_id: 'l-a1-v2', lemma: 'le frère', pos: 'n.m.', ipa: '[fʁɛʁ]', zh: '兄弟' },
  { _id: 'fa1-w20', lesson_id: 'l-a1-v2', lemma: 'la sœur', pos: 'n.f.', ipa: '[sœʁ]', zh: '姐妹' },
  { _id: 'fa1-w21', lesson_id: 'l-a1-v2', lemma: 'l\'enfant', pos: 'n.m/f.', ipa: '[ɑ̃fɑ̃]', zh: '孩子' },
  { _id: 'fa1-w22', lesson_id: 'l-a1-v2', lemma: 'l\'ami', pos: 'n.m.', ipa: '[ami]', zh: '朋友（阴性 amie）' },
  /* l-a1-v3 —— 并入既有课程 */
  { _id: 'fa1-w33', lesson_id: 'l-a1-v3', lemma: 'le lait', pos: 'n.m.', ipa: '[lɛ]', zh: '牛奶' },
  { _id: 'fa1-w34', lesson_id: 'l-a1-v3', lemma: 'le fromage', pos: 'n.m.', ipa: '[fʁɔmaʒ]', zh: '奶酪' },
  { _id: 'fa1-w35', lesson_id: 'l-a1-v3', lemma: 'la viande', pos: 'n.f.', ipa: '[vjɑ̃d]', zh: '肉' },
  { _id: 'fa1-w36', lesson_id: 'l-a1-v3', lemma: 'le poisson', pos: 'n.m.', ipa: '[pwasɔ̃]', zh: '鱼' },
  { _id: 'fa1-w37', lesson_id: 'l-a1-v3', lemma: 'les légumes', pos: 'n.m.pl.', ipa: '[leɡym]', zh: '蔬菜' },
  { _id: 'fa1-w38', lesson_id: 'l-a1-v3', lemma: 'la pomme', pos: 'n.f.', ipa: '[pɔm]', zh: '苹果' },
  { _id: 'fa1-w39', lesson_id: 'l-a1-v3', lemma: 'le sucre', pos: 'n.m.', ipa: '[sykʁ]', zh: '糖' },
  /* l-a1-v4 —— 并入既有课程 */
  { _id: 'fa1-w40', lesson_id: 'l-a1-v4', lemma: 'le magasin', pos: 'n.m.', ipa: '[maɡazɛ̃]', zh: '商店' },
  { _id: 'fa1-w41', lesson_id: 'l-a1-v4', lemma: 'le prix', pos: 'n.m.', ipa: '[pʁi]', zh: '价格' },
  { _id: 'fa1-w42', lesson_id: 'l-a1-v4', lemma: 'l\'argent', pos: 'n.m.', ipa: '[aʁʒɑ̃]', zh: '钱' },
  { _id: 'fa1-w43', lesson_id: 'l-a1-v4', lemma: 'payer', pos: 'v.', ipa: '[pɛje]', zh: '付款' },
  { _id: 'fa1-w44', lesson_id: 'l-a1-v4', lemma: 'la carte', pos: 'n.f.', ipa: '[kaʁt]', zh: '卡、卡片' },
  /* l-a1-v5 —— 并入既有课程 */
  { _id: 'fa1-w23', lesson_id: 'l-a1-v5', lemma: 'lundi', pos: 'n.m.', ipa: '[lœ̃di]', zh: '星期一' },
  { _id: 'fa1-w24', lesson_id: 'l-a1-v5', lemma: 'mardi', pos: 'n.m.', ipa: '[maʁdi]', zh: '星期二' },
  { _id: 'fa1-w25', lesson_id: 'l-a1-v5', lemma: 'mercredi', pos: 'n.m.', ipa: '[mɛʁkʁədi]', zh: '星期三' },
  { _id: 'fa1-w26', lesson_id: 'l-a1-v5', lemma: 'jeudi', pos: 'n.m.', ipa: '[ʒødi]', zh: '星期四' },
  { _id: 'fa1-w27', lesson_id: 'l-a1-v5', lemma: 'vendredi', pos: 'n.m.', ipa: '[vɑ̃dʁədi]', zh: '星期五' },
  { _id: 'fa1-w28', lesson_id: 'l-a1-v5', lemma: 'samedi', pos: 'n.m.', ipa: '[samdi]', zh: '星期六' },
  { _id: 'fa1-w29', lesson_id: 'l-a1-v5', lemma: 'le matin', pos: 'n.m.', ipa: '[matɛ̃]', zh: '早上' },
  { _id: 'fa1-w30', lesson_id: 'l-a1-v5', lemma: 'aujourd\'hui', pos: 'adv.', ipa: '[oʒuʁdɥi]', zh: '今天' },
  { _id: 'fa1-w31', lesson_id: 'l-a1-v5', lemma: 'demain', pos: 'adv.', ipa: '[dəmɛ̃]', zh: '明天' },
  { _id: 'fa1-w32', lesson_id: 'l-a1-v5', lemma: 'hier', pos: 'adv.', ipa: '[jɛʁ]', zh: '昨天' },
  /* l-a1-v6 —— 并入既有课程 */
  { _id: 'fa1-w51', lesson_id: 'l-a1-v6', lemma: 'la maison', pos: 'n.f.', ipa: '[mɛzɔ̃]', zh: '房子' },
  { _id: 'fa1-w52', lesson_id: 'l-a1-v6', lemma: 'la porte', pos: 'n.f.', ipa: '[pɔʁt]', zh: '门' },
  { _id: 'fa1-w53', lesson_id: 'l-a1-v6', lemma: 'la table', pos: 'n.f.', ipa: '[tabl]', zh: '桌子' },
  /* l-a1-v7 —— 并入既有课程 */
  { _id: 'fa1-w45', lesson_id: 'l-a1-v7', lemma: 'le métro', pos: 'n.m.', ipa: '[metʁo]', zh: '地铁' },
  { _id: 'fa1-w46', lesson_id: 'l-a1-v7', lemma: 'le bus', pos: 'n.m.', ipa: '[bys]', zh: '公交车' },
  { _id: 'fa1-w47', lesson_id: 'l-a1-v7', lemma: 'le taxi', pos: 'n.m.', ipa: '[taksi]', zh: '出租车' },
  { _id: 'fa1-w48', lesson_id: 'l-a1-v7', lemma: 'la rue', pos: 'n.f.', ipa: '[ʁy]', zh: '街道' },
  { _id: 'fa1-w49', lesson_id: 'l-a1-v7', lemma: 'à gauche', pos: 'loc.', ipa: '[a ɡoʃ]', zh: '在左边' },
  { _id: 'fa1-w50', lesson_id: 'l-a1-v7', lemma: 'tout droit', pos: 'loc.', ipa: '[tu dʁwa]', zh: '一直往前' },
  /* l-a1-v8 —— 并入既有课程 */
  { _id: 'fa1-w54', lesson_id: 'l-a1-v8', lemma: 'la tête', pos: 'n.f.', ipa: '[tɛt]', zh: '头' },
  { _id: 'fa1-w55', lesson_id: 'l-a1-v8', lemma: 'la main', pos: 'n.f.', ipa: '[mɛ̃]', zh: '手' },
  { _id: 'fa1-w56', lesson_id: 'l-a1-v8', lemma: 'malade', pos: 'adj.', ipa: '[malad]', zh: '生病的' },
  { _id: 'fa1-w57', lesson_id: 'l-a1-v8', lemma: 'le médecin', pos: 'n.m.', ipa: '[medsɛ̃]', zh: '医生' },
  /* l-a1-v9 —— 并入既有课程 */
  { _id: 'fa1-w58', lesson_id: 'l-a1-v9', lemma: 'l\'école', pos: 'n.f.', ipa: '[ekɔl]', zh: '学校' },
  { _id: 'fa1-w59', lesson_id: 'l-a1-v9', lemma: 'le livre', pos: 'n.m.', ipa: '[livʁ]', zh: '书' },
  { _id: 'fa1-w60', lesson_id: 'l-a1-v9', lemma: 'le travail', pos: 'n.m.', ipa: '[tʁavaj]', zh: '工作' },
  /* l-a2-v1 —— Administration & démarches */
  { _id: 'fa2-w11', lesson_id: 'l-a2-v1', lemma: 'une démarche', pos: 'n.f.', ipa: '[de maʁʃ]', zh: '手续、步骤' },
  { _id: 'fa2-w12', lesson_id: 'l-a2-v1', lemma: 'un formulaire', pos: 'n.m.', ipa: '[fɔʁmylɛʁ]', zh: '表格' },
  { _id: 'fa2-w13', lesson_id: 'l-a2-v1', lemma: 'un dossier', pos: 'n.m.', ipa: '[dɔsje]', zh: '档案、材料' },
  { _id: 'fa2-w14', lesson_id: 'l-a2-v1', lemma: 'une attestation', pos: 'n.f.', ipa: '[atestasjɔ̃]', zh: '证明、凭证' },
  { _id: 'fa2-w15', lesson_id: 'l-a2-v1', lemma: 'un délai', pos: 'n.m.', ipa: '[delɛ]', zh: '期限、时延' },
  { _id: 'fa2-w16', lesson_id: 'l-a2-v1', lemma: 'disponible', pos: 'adj.', ipa: '[disponibl]', zh: '有空的、可获得的' },
  /* l-a2-v2 —— Logement : location & entretien */
  { _id: 'fa2-w17', lesson_id: 'l-a2-v2', lemma: 'un appartement', pos: 'n.m.', ipa: '[apaʁtəmɑ̃]', zh: '公寓' },
  { _id: 'fa2-w18', lesson_id: 'l-a2-v2', lemma: 'le loyer', pos: 'n.m.', ipa: '[lwaje]', zh: '房租' },
  { _id: 'fa2-w19', lesson_id: 'l-a2-v2', lemma: 'le quartier', pos: 'n.m.', ipa: '[kaʁtje]', zh: '街区' },
  { _id: 'fa2-w20', lesson_id: 'l-a2-v2', lemma: 'le voisin', pos: 'n.m.', ipa: '[vwazɛ̃]', zh: '邻居' },
  { _id: 'fa2-w21', lesson_id: 'l-a2-v2', lemma: 'meublé', pos: 'adj.', ipa: '[mœble]', zh: '带家具的' },
  { _id: 'fa2-w22', lesson_id: 'l-a2-v2', lemma: 'le chauffage', pos: 'n.m.', ipa: '[ʃofaʒ]', zh: '暖气' },
  /* l-a2-v3 —— Travail et études */
  { _id: 'fa2-w23', lesson_id: 'l-a2-v3', lemma: 'un emploi', pos: 'n.m.', ipa: '[ɑ̃plwa]', zh: '工作、职位' },
  { _id: 'fa2-w24', lesson_id: 'l-a2-v3', lemma: 'un collègue', pos: 'n.m.', ipa: '[kɔlɛɡ]', zh: '同事' },
  { _id: 'fa2-w25', lesson_id: 'l-a2-v3', lemma: 'un entretien', pos: 'n.m.', ipa: '[ɑ̃tʁətjɛ̃]', zh: '面试、会谈' },
  { _id: 'fa2-w26', lesson_id: 'l-a2-v3', lemma: 'un stage', pos: 'n.m.', ipa: '[staʒ]', zh: '实习' },
  { _id: 'fa2-w27', lesson_id: 'l-a2-v3', lemma: 'un diplôme', pos: 'n.m.', ipa: '[diplom]', zh: '文凭' },
  { _id: 'fa2-w28', lesson_id: 'l-a2-v3', lemma: 'une réunion', pos: 'n.f.', ipa: '[ʁeynjɔ̃]', zh: '会议' },
  /* l-a2-v4 —— Voyager et s'organiser */
  { _id: 'fa2-w29', lesson_id: 'l-a2-v4', lemma: 'un itinéraire', pos: 'n.m.', ipa: '[itineʁɛʁ]', zh: '路线' },
  { _id: 'fa2-w30', lesson_id: 'l-a2-v4', lemma: 'une réservation', pos: 'n.f.', ipa: '[ʁezɛʁvasjɔ̃]', zh: '预订' },
  { _id: 'fa2-w31', lesson_id: 'l-a2-v4', lemma: 'une valise', pos: 'n.f.', ipa: '[valiz]', zh: '行李箱' },
  { _id: 'fa2-w32', lesson_id: 'l-a2-v4', lemma: 'un passeport', pos: 'n.m.', ipa: '[paspɔʁ]', zh: '护照' },
  { _id: 'fa2-w33', lesson_id: 'l-a2-v4', lemma: 'un vol', pos: 'n.m.', ipa: '[vɔl]', zh: '航班' },
  { _id: 'fa2-w34', lesson_id: 'l-a2-v4', lemma: 'un péage', pos: 'n.m.', ipa: '[peaʒ]', zh: '收费站' },
  /* l-a2-v5 —— Santé : symptômes et médicaments */
  { _id: 'fa2-w35', lesson_id: 'l-a2-v5', lemma: 'une douleur', pos: 'n.f.', ipa: '[dulœʁ]', zh: '疼痛' },
  { _id: 'fa2-w36', lesson_id: 'l-a2-v5', lemma: 'la fièvre', pos: 'n.f.', ipa: '[fjɛvʁ]', zh: '发烧' },
  { _id: 'fa2-w37', lesson_id: 'l-a2-v5', lemma: 'une ordonnance', pos: 'n.f.', ipa: '[ɔʁdɔnɑ̃s]', zh: '处方' },
  { _id: 'fa2-w38', lesson_id: 'l-a2-v5', lemma: 'un médicament', pos: 'n.m.', ipa: '[medikamɑ̃]', zh: '药' },
  { _id: 'fa2-w39', lesson_id: 'l-a2-v5', lemma: 'une clinique', pos: 'n.f.', ipa: '[klinik]', zh: '诊所' },
  /* l-a2-v6 —— Argent et achats */
  { _id: 'fa2-w40', lesson_id: 'l-a2-v6', lemma: 'une remise', pos: 'n.f.', ipa: '[ʁəmiz]', zh: '折扣' },
  { _id: 'fa2-w41', lesson_id: 'l-a2-v6', lemma: 'une caisse', pos: 'n.f.', ipa: '[kɛs]', zh: '收银台' },
  { _id: 'fa2-w42', lesson_id: 'l-a2-v6', lemma: 'un reçu', pos: 'n.m.', ipa: '[ʁəsy]', zh: '收据' },
  { _id: 'fa2-w43', lesson_id: 'l-a2-v6', lemma: 'échanger', pos: 'v.', ipa: '[eʃɑ̃ʒe]', zh: '退换' },
  { _id: 'fa2-w44', lesson_id: 'l-a2-v6', lemma: 'un emballage', pos: 'n.m.', ipa: '[ɑ̃balɑʒ]', zh: '包装' },
  /* l-a2-v7 —— Loisirs et culture */
  { _id: 'fa2-w45', lesson_id: 'l-a2-v7', lemma: 'un loisir', pos: 'n.m.', ipa: '[lwaziʁ]', zh: '业余爱好' },
  { _id: 'fa2-w46', lesson_id: 'l-a2-v7', lemma: 'un spectacle', pos: 'n.m.', ipa: '[spɛktakl]', zh: '演出' },
  { _id: 'fa2-w47', lesson_id: 'l-a2-v7', lemma: 'une sortie', pos: 'n.f.', ipa: '[sɔʁti]', zh: '外出、出游' },
  { _id: 'fa2-w48', lesson_id: 'l-a2-v7', lemma: 'un voyage', pos: 'n.m.', ipa: '[vwajaʒ]', zh: '旅行' },
  { _id: 'fa2-w49', lesson_id: 'l-a2-v7', lemma: 'la lecture', pos: 'n.f.', ipa: '[lɛktyʁ]', zh: '阅读' },
  /* l-a2-v8 —— Météo et saisons */
  { _id: 'fa2-w50', lesson_id: 'l-a2-v8', lemma: 'la pluie', pos: 'n.f.', ipa: '[plɥi]', zh: '雨' },
  { _id: 'fa2-w51', lesson_id: 'l-a2-v8', lemma: 'la neige', pos: 'n.f.', ipa: '[nɛʒ]', zh: '雪' },
  { _id: 'fa2-w52', lesson_id: 'l-a2-v8', lemma: 'le vent', pos: 'n.m.', ipa: '[vɑ̃]', zh: '风' },
  { _id: 'fa2-w53', lesson_id: 'l-a2-v8', lemma: 'le soleil', pos: 'n.m.', ipa: '[sɔlɛj]', zh: '太阳' },
  { _id: 'fa2-w54', lesson_id: 'l-a2-v8', lemma: 'nuageux', pos: 'adj.', ipa: '[nɥaʒø]', zh: '多云的' },
  /* l-a2-v9 —— Habitudes et opinions */
  { _id: 'fa2-w55', lesson_id: 'l-a2-v9', lemma: 'une habitude', pos: 'n.f.', ipa: '[abitɥd]', zh: '习惯' },
  { _id: 'fa2-w56', lesson_id: 'l-a2-v9', lemma: 'une envie', pos: 'n.f.', ipa: '[ɑ̃vi]', zh: '愿望、想做某事' },
  { _id: 'fa2-w57', lesson_id: 'l-a2-v9', lemma: 'un avis', pos: 'n.m.', ipa: '[avi]', zh: '看法、意见' },
  { _id: 'fa2-w58', lesson_id: 'l-a2-v9', lemma: 'une raison', pos: 'n.f.', ipa: '[ʁɛzɔ̃]', zh: '原因、理由' },
  { _id: 'fa2-w59', lesson_id: 'l-a2-v9', lemma: 'un problème', pos: 'n.m.', ipa: '[pʁɔblɛm]', zh: '问题' },
  { _id: 'fa2-w60', lesson_id: 'l-a2-v9', lemma: 'une solution', pos: 'n.f.', ipa: '[solysjɔ̃]', zh: '解决办法' },
  /* l-a1-p2 —— 并入既有课程 */
  { _id: 'fa1-p27', lesson_id: 'l-a1-p2', lemma: 'Il est quelle heure ?', pos: 'phrase', ipa: '[il ɛ kɛl œʁ]', zh: '现在几点？——口语最常用' },
  { _id: 'fa1-p39', lesson_id: 'l-a1-p2', lemma: 'Où est la gare, s\'il vous plaît ?', pos: 'phrase', ipa: '[u ɛ la ɡaʁ sil vu plɛ]', zh: '请问火车站在哪儿？' },
  /* l-a1-p11 —— Premiers échanges */
  { _id: 'fa1-p21', lesson_id: 'l-a1-p11', lemma: 'Comment ça va ?', pos: 'phrase', ipa: '[kɔmɑ̃ sa va]', zh: '你好吗？——熟人间日常问候' },
  { _id: 'fa1-p22', lesson_id: 'l-a1-p11', lemma: 'Ça va bien, merci.', pos: 'phrase', ipa: '[sa va bjɛ̃ mɛʁsi]', zh: '我很好，谢谢。' },
  { _id: 'fa1-p23', lesson_id: 'l-a1-p11', lemma: 'Quel est votre nom ?', pos: 'phrase', ipa: '[kɛl ɛ vɔtʁ nɔ̃]', zh: '您叫什么名字？——较正式' },
  { _id: 'fa1-p24', lesson_id: 'l-a1-p11', lemma: 'D\'où venez-vous ?', pos: 'phrase', ipa: '[du vəne vu]', zh: '您来自哪里？' },
  { _id: 'fa1-p25', lesson_id: 'l-a1-p11', lemma: 'J\'habite en Chine.', pos: 'phrase', ipa: '[ʒabit ɑ̃ ʃin]', zh: '我住在中国。' },
  { _id: 'fa1-p26', lesson_id: 'l-a1-p11', lemma: 'Je suis chinois / chinoise.', pos: 'phrase', ipa: '[ʒə sɥi ʃinwa / ʃinwaz]', zh: '我是中国人（男/女）。' },
  { _id: 'fa1-p29', lesson_id: 'l-a1-p11', lemma: 'Bonne nuit !', pos: 'phrase', ipa: '[bɔn nɥi]', zh: '晚安！' },
  { _id: 'fa1-p30', lesson_id: 'l-a1-p11', lemma: 'À demain !', pos: 'phrase', ipa: '[a dəmɛ̃]', zh: '明天见！' },
  { _id: 'fa1-p40', lesson_id: 'l-a1-p11', lemma: 'Merci beaucoup !', pos: 'phrase', ipa: '[mɛʁsi bokup]', zh: '非常感谢！' },
  /* l-a1-p12 —— Au café et au restaurant */
  { _id: 'fa1-p33', lesson_id: 'l-a1-p12', lemma: 'Bon appétit !', pos: 'phrase', ipa: '[bɔn apeti]', zh: '祝你好胃口！——开饭前必说' },
  { _id: 'fa1-p35', lesson_id: 'l-a1-p12', lemma: 'Je voudrais un café.', pos: 'phrase', ipa: '[ʒə vudʁɛ œ̃ kafe]', zh: '我想要一杯咖啡。' },
  { _id: 'fa1-p36', lesson_id: 'l-a1-p12', lemma: 'L\'addition, s\'il vous plaît.', pos: 'phrase', ipa: '[ladisjɔ̃ sil vu plɛ]', zh: '请结账。' },
  { _id: 'fa1-p37', lesson_id: 'l-a1-p12', lemma: 'C\'est délicieux !', pos: 'phrase', ipa: '[sɛ delisjø]', zh: '太好吃了！' },
  { _id: 'fa1-p38', lesson_id: 'l-a1-p12', lemma: 'Je n\'ai pas faim.', pos: 'phrase', ipa: '[ʒə ne pa fɛ̃]', zh: '我不饿。' },
  /* l-a1-p13 —— Bonnes occasions */
  { _id: 'fa1-p28', lesson_id: 'l-a1-p13', lemma: 'C\'est mon anniversaire.', pos: 'phrase', ipa: '[sɛ mɔ̃ nanivɛʁsɛʁ]', zh: '今天是我的生日。' },
  { _id: 'fa1-p31', lesson_id: 'l-a1-p13', lemma: 'Je t\'aime.', pos: 'phrase', ipa: '[ʒə tɛm]', zh: '我爱你。' },
  { _id: 'fa1-p32', lesson_id: 'l-a1-p13', lemma: 'Félicitations !', pos: 'phrase', ipa: '[felisitasjɔ̃]', zh: '恭喜！' },
  { _id: 'fa1-p34', lesson_id: 'l-a1-p13', lemma: 'Santé !', pos: 'phrase', ipa: '[sɑ̃te]', zh: '干杯！——碰杯时说' },
  /* l-a2-p5 —— En magasin et au comptoir */
  { _id: 'fa2-p21', lesson_id: 'l-a2-p5', lemma: 'Ça ne fait rien.', pos: 'phrase', ipa: '[sa nə fɛ ʁjɛ̃]', zh: '没关系。' },
  { _id: 'fa2-p22', lesson_id: 'l-a2-p5', lemma: 'Je vous en prie.', pos: 'phrase', ipa: '[ʒə vuz ɑ̃ pʁi]', zh: '不客气（回应感谢）。' },
  { _id: 'fa2-p23', lesson_id: 'l-a2-p5', lemma: 'Pouvez-vous m\'aider ?', pos: 'phrase', ipa: '[puve vu mede]', zh: '您能帮我一下吗？' },
  { _id: 'fa2-p24', lesson_id: 'l-a2-p5', lemma: 'Je cherche…', pos: 'phrase', ipa: '[ʒə ʃɛʁʃ]', zh: '我在找……——买东西、找路都好用' },
  { _id: 'fa2-p25', lesson_id: 'l-a2-p5', lemma: 'C\'est à quel prix ?', pos: 'phrase', ipa: '[sɛ a kɛl pʁi]', zh: '这个什么价？' },
  { _id: 'fa2-p26', lesson_id: 'l-a2-p5', lemma: 'Vous acceptez la carte ?', pos: 'phrase', ipa: '[vu aksɛpte la kaʁt]', zh: '可以刷卡吗？' },
  { _id: 'fa2-p27', lesson_id: 'l-a2-p5', lemma: 'Je voudrais changer cet article.', pos: 'phrase', ipa: '[ʒə vudʁɛ ʃɑ̃ʒe sɛt aʁtikl]', zh: '我想换这件商品。' },
  /* l-a2-p6 —— Sortir et se retrouver */
  { _id: 'fa2-p28', lesson_id: 'l-a2-p6', lemma: 'Il faut que je parte.', pos: 'phrase', ipa: '[il fo kə ʒə paʁt]', zh: '我得走了。' },
  { _id: 'fa2-p29', lesson_id: 'l-a2-p6', lemma: 'Je suis en train de…', pos: 'phrase', ipa: '[ʒə sɥi ɑ̃ tʁɛ̃ də]', zh: '我正在……——强调动作进行中' },
  { _id: 'fa2-p30', lesson_id: 'l-a2-p6', lemma: 'Ça fait longtemps que…', pos: 'phrase', ipa: '[sa fɛ lɔ̃tɑ̃ kə]', zh: '……已经很久了' },
  { _id: 'fa2-p32', lesson_id: 'l-a2-p6', lemma: 'Tu veux qu\'on se retrouve ?', pos: 'phrase', ipa: '[ty vø kɔ̃ sə ʁətʁuv]', zh: '我们要不要碰个面？' },
  { _id: 'fa2-p33', lesson_id: 'l-a2-p6', lemma: 'Ça te convient ?', pos: 'phrase', ipa: '[sa tə kɔ̃vjɛ̃]', zh: '这样你方便吗？——约时间用' },
  { _id: 'fa2-p39', lesson_id: 'l-a2-p6', lemma: 'Qu\'est-ce que tu fais comme loisir ?', pos: 'phrase', ipa: '[kɛs kə ty fɛ kɔm lwaziʁ]', zh: '你有什么业余爱好？' },
  { _id: 'fa2-p40', lesson_id: 'l-a2-p6', lemma: 'On pourrait…', pos: 'phrase', ipa: '[ɔ̃ puʁɛ]', zh: '我们可以……——提建议的委婉说法' },
  /* l-a2-p7 —— Le temps et les limites */
  { _id: 'fa2-p31', lesson_id: 'l-a2-p7', lemma: 'Je me demande si…', pos: 'phrase', ipa: '[ʒə mə dəmɑ̃d si]', zh: '我想知道是否……' },
  { _id: 'fa2-p34', lesson_id: 'l-a2-p7', lemma: 'J\'ai du mal à…', pos: 'phrase', ipa: '[ʒe dy mal a]', zh: '我做……有点困难' },
  { _id: 'fa2-p35', lesson_id: 'l-a2-p7', lemma: 'Je n\'y peux rien.', pos: 'phrase', ipa: '[ʒə ni pø ʁjɛ̃]', zh: '我无能为力。' },
  { _id: 'fa2-p36', lesson_id: 'l-a2-p7', lemma: 'Autant valoir attendre.', pos: 'phrase', ipa: '[otɑ̃ valwaʁ atɑ̃dʁ]', zh: '还是等等比较好。' },
  { _id: 'fa2-p37', lesson_id: 'l-a2-p7', lemma: 'Le temps passe vite.', pos: 'phrase', ipa: '[lə tɑ̃ pas vit]', zh: '时间过得真快。' },
  { _id: 'fa2-p38', lesson_id: 'l-a2-p7', lemma: 'Je préfère rester à la maison.', pos: 'phrase', ipa: '[ʒə pʁefɛʁ ʁəste a la mɛzɔ̃]', zh: '我更想待在家里。' },
]

module.exports = { lessonsV115Merge, flashcardsV115Merge }
