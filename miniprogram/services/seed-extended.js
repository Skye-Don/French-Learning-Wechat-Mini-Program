/**
 * 扩展闪卡数据：每个 CEFR 级别新增 20 张（10 词 + 10 句），共 80 张。
 *
 * 设计原则
 * - 词卡：真实场景里出现频率高的词/固定搭配，pos 标词性，ipa 给国际音标，zh 给中文释义+用法提示
 * - 句卡：pos 一律标 'phrase'，lemma 是真的能说出口的一整句，zh 给口语化中文
 * - corpus_id 留空：这批卡独立于语料库，属于纯闪卡学习单元（V1 再考虑与语料挂钩）
 *
 * 课程划分：每级 2 课（vocab / phrase），每课 10 张，共 8 课。
 * lesson_id 规则：l-<级别>-v（词汇）、l-<级别>-p（句式），避开既有 l-a1-1 等编号。
 */

const extendedLessons = [
  { _id: 'l-a1-v', level: 'A1', order: 3, title: 'Les mots du quotidien', subtitle: 'A1 · Mots essentiels (20)', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p', level: 'A1', order: 4, title: 'Les phrases de survie', subtitle: 'A1 · Phrases de survie (20)', card_count: 10, corpus_ids: [] },
  { _id: 'l-a2-v', level: 'A2', order: 3, title: 'Les mots qui servent', subtitle: 'A2 · Mots du quotidien', card_count: 10, corpus_ids: [] },
  { _id: 'l-a2-p', level: 'A2', order: 4, title: 'Les phrases du quotidien', subtitle: 'A2 · Phrases du quotidien', card_count: 10, corpus_ids: [] },
  { _id: 'l-b1-v', level: 'B1', order: 3, title: 'Nuancer son propos', subtitle: 'B1 · Nuancer son propos', card_count: 10, corpus_ids: [] },
  { _id: 'l-b1-p', level: 'B1', order: 4, title: 'Argumenter sans avoir l\'air fâché', subtitle: 'B1 · Argumenter avec tact', card_count: 10, corpus_ids: [] },
  { _id: 'l-b2-v', level: 'B2', order: 3, title: 'Le vocabulaire de l\'analyse', subtitle: 'B2 · Vocabulaire de l’analyse', card_count: 10, corpus_ids: [] },
  { _id: 'l-b2-p', level: 'B2', order: 4, title: 'Prendre position avec finesse', subtitle: 'B2 · Prendre position avec finesse', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p1', level: 'A1', order: 5, title: 'À la boulangerie', subtitle: 'A1 · Boulangerie et marché (10)', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p2', level: 'A1', order: 6, title: 'En ville', subtitle: 'A1 · Se repérer en ville (12)', card_count: 12, corpus_ids: [] },
  { _id: 'l-a1-p3', level: 'A1', order: 7, title: 'Chez moi', subtitle: 'A1 · Maison et quotidien (10)', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p4', level: 'A1', order: 8, title: 'Le temps qu\'il fait', subtitle: 'A1 · Temps et saisons (10)', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p5', level: 'A1', order: 9, title: 'Faire connaissance', subtitle: 'A1 · Faire connaissance (10)', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p6', level: 'A1', order: 10, title: 'Premier jour au bureau', subtitle: 'A1 · Premier jour au bureau (10)', card_count: 10, corpus_ids: [] },
]

/* ============ A1 · 词汇 ============ */
const a1Vocab = [
  { _id: 'fa1-01', lesson_id: 'l-a1-v', lemma: 'l\'eau', pos: 'n.f.', ipa: '[lo]', zh: '水 —— 点单时说 une eau plate（不带气）/ une eau gazeuse（带气）' },
  { _id: 'fa1-02', lesson_id: 'l-a1-v', lemma: 'le pain', pos: 'n.m.', ipa: '[lə pɛ̃]', zh: '面包 —— 泛指；具体品种说法棍 une baguette' },
  { _id: 'fa1-03', lesson_id: 'l-a1-v', lemma: 'la gare', pos: 'n.f.', ipa: '[la gaʁ]', zh: '火车站 —— 地铁站是 la station，别混' },
  { _id: 'fa1-04', lesson_id: 'l-a1-v', lemma: 'l\'heure', pos: 'n.f.', ipa: '[lœʁ]', zh: '时间、钟点 —— Quelle heure est-il ? 几点了？' },
  { _id: 'fa1-05', lesson_id: 'l-a1-v', lemma: 'cher / chère', pos: 'adj.', ipa: '[ʃɛʁ]', zh: '贵的 —— C\'est trop cher. 太贵了。也用于称呼「亲爱的」' },
  { _id: 'fa1-06', lesson_id: 'l-a1-v', lemma: 'ouvert', pos: 'adj.', ipa: '[uvɛʁ]', zh: '开着的 —— 店门口挂牌 C\'est ouvert / fermé' },
  { _id: 'fa1-07', lesson_id: 'l-a1-v', lemma: 'à droite', pos: 'loc.', ipa: '[a dʁwat]', zh: '在右边 —— 问路三件套：à droite / à gauche / tout droit' },
  { _id: 'fa1-08', lesson_id: 'l-a1-v', lemma: 'tout de suite', pos: 'loc.', ipa: '[tu d(ə) sɥit]', zh: '马上 —— 比 bientôt 更急，服务员常说 J\'arrive tout de suite' },
  { _id: 'fa1-09', lesson_id: 'l-a1-v', lemma: 'un billet', pos: 'n.m.', ipa: '[œ̃ bijɛ]', zh: '票、纸币 —— 火车票、电影票都用它；钞票也叫 billet' },
  { _id: 'fa1-10', lesson_id: 'l-a1-v', lemma: 'fatigué', pos: 'adj.', ipa: '[fatige]', zh: '累的 —— 阴性 fatiguée，说人时形容词要变性' },
]

/* ============ A1 · 句式 ============ */
const a1Phrase = [
  { _id: 'fa1-11', lesson_id: 'l-a1-p', lemma: 'Vous parlez anglais ?', pos: 'phrase', ipa: '[vu paʁle ɑ̃glɛ]', zh: '您说英语吗？—— 实在卡住时的救命句，问之前先说 Excusez-moi' },
  { _id: 'fa1-12', lesson_id: 'l-a1-p', lemma: 'Combien ça coûte ?', pos: 'phrase', ipa: '[kɔ̃bjɛ̃ sa kut]', zh: '这个多少钱？—— 也可以只说 C\'est combien ?' },
  { _id: 'fa1-13', lesson_id: 'l-a1-p', lemma: 'Où sont les toilettes ?', pos: 'phrase', ipa: '[u sɔ̃ le twalɛt]', zh: '洗手间在哪？—— 法国公共厕所少，这句很实用' },
  { _id: 'fa1-14', lesson_id: 'l-a1-p', lemma: 'Je ne comprends pas.', pos: 'phrase', ipa: '[ʒə nə kɔ̃pʁɑ̃ pa]', zh: '我没听懂。—— 口语里常吞掉 ne：Je comprends pas' },
  { _id: 'fa1-15', lesson_id: 'l-a1-p', lemma: 'Pouvez-vous répéter, s\'il vous plaît ?', pos: 'phrase', ipa: '[puve vu ʁepete sil vu plɛ]', zh: '您能再说一遍吗？—— 礼貌程度刚好，不显得冒犯' },
  { _id: 'fa1-16', lesson_id: 'l-a1-p', lemma: 'Je voudrais payer, s\'il vous plaît.', pos: 'phrase', ipa: '[ʒə vudʁɛ peje sil vu plɛ]', zh: '我想买单。—— 在法国要主动叫服务员，不会主动送账单' },
  { _id: 'fa1-17', lesson_id: 'l-a1-p', lemma: 'C\'est combien de temps ?', pos: 'phrase', ipa: '[sɛ kɔ̃bjɛ̃ də tɑ̃]', zh: '要多久？—— 问路程、等待时间都能用' },
  { _id: 'fa1-18', lesson_id: 'l-a1-p', lemma: 'Je suis perdu.', pos: 'phrase', ipa: '[ʒə sɥi pɛʁdy]', zh: '我迷路了。—— 女性说 perdue，读音一样' },
  { _id: 'fa1-19', lesson_id: 'l-a1-p', lemma: 'Est-ce que je peux avoir un verre d\'eau ?', pos: 'phrase', ipa: '[ɛs kə ʒə pø avwaʁ œ̃ vɛʁ do]', zh: '能给我一杯水吗？—— 餐厅免费，直接要就行' },
  { _id: 'fa1-20', lesson_id: 'l-a1-p', lemma: 'Bonne journée !', pos: 'phrase', ipa: '[bɔn ʒuʁne]', zh: '祝你今天愉快！—— 结账后店员必说，回一句 Merci, à vous aussi' },
]

/* ============ A2 · 词汇 ============ */
const a2Vocab = [
  { _id: 'fa2-01', lesson_id: 'l-a2-v', lemma: 'un rendez-vous', pos: 'n.m.', ipa: '[ʁɑ̃devu]', zh: '预约、约会 —— 看医生、见客户都叫 rendez-vous，不限于恋爱' },
  { _id: 'fa2-02', lesson_id: 'l-a2-v', lemma: 'la grève', pos: 'n.f.', ipa: '[la gʁɛv]', zh: '罢工 —— 法国常见，看到 en grève 就说明交通可能瘫痪' },
  { _id: 'fa2-03', lesson_id: 'l-a2-v', lemma: 'un immeuble', pos: 'n.m.', ipa: '[œ̃n imœbl]', zh: '楼房 —— 法国的 immeuble 与 maison（独栋）相对' },
  { _id: 'fa2-04', lesson_id: 'l-a2-v', lemma: 'une assurance', pos: 'n.f.', ipa: '[yn asyʁɑ̃s]', zh: '保险 —— 租房、买车都强制要求，办事务必带' },
  { _id: 'fa2-05', lesson_id: 'l-a2-v', lemma: 'gratuit', pos: 'adj.', ipa: '[gʁatɥi]', zh: '免费的 —— 阴性 gratuite；博物馆每月有免费日 entrée gratuite' },
  { _id: 'fa2-06', lesson_id: 'l-a2-v', lemma: 'une facture', pos: 'n.f.', ipa: '[yn faktyʁ]', zh: '发票、账单 —— 报销、退换货都要它' },
  { _id: 'fa2-07', lesson_id: 'l-a2-v', lemma: 'dépanner', pos: 'v.', ipa: '[depane]', zh: '帮个大忙 —— Tu peux me dépanner ? 不是「修」，而是「救急」' },
  { _id: 'fa2-08', lesson_id: 'l-a2-v', lemma: 'un quai', pos: 'n.m.', ipa: '[œ̃ ke]', zh: '站台 —— 地铁和火车站都用 quai，看指示屏找 voie/quai 号' },
  { _id: 'fa2-09', lesson_id: 'l-a2-v', lemma: 'la caisse', pos: 'n.f.', ipa: '[la kɛs]', zh: '收银台 —— 超市结账排队的地方，也指自动取款机 la caisse' },
  { _id: 'fa2-10', lesson_id: 'l-a2-v', lemma: 'en retard', pos: 'loc.', ipa: '[ɑ̃ ʁətaʁ]', zh: '迟到了 —— être en retard；法国职场迟到线很模糊，但用它会先道歉' },
]

/* ============ A2 · 句式 ============ */
const a2Phrase = [
  { _id: 'fa2-11', lesson_id: 'l-a2-p', lemma: 'Je suis désolé de vous déranger.', pos: 'phrase', ipa: '[ʒə sɥi dezɔle də vu deʁɑ̃ʒe]', zh: '不好意思打扰您。—— 问路、求助前必备的开场白' },
  { _id: 'fa2-12', lesson_id: 'l-a2-p', lemma: 'Vous auriez quelque chose de plus simple ?', pos: 'phrase', ipa: '[vu zoʁje kɛlkə ʃoz də ply sɛ̃pl]', zh: '有更简单些的吗？—— 用条件式 vous auriez，比 vous avez 客气' },
  { _id: 'fa2-13', lesson_id: 'l-a2-p', lemma: 'Ça marche pour moi.', pos: 'phrase', ipa: '[sa maʁʃ puʁ mwa]', zh: '我没问题。—— 约时间时表示同意，很地道' },
  { _id: 'fa2-14', lesson_id: 'l-a2-p', lemma: 'On se tient au courant ?', pos: 'phrase', ipa: '[ɔ̃ sə tjɛ̃ o kuʁɑ̃]', zh: '保持联系？—— se tenir au courant 是「互相通气」' },
  { _id: 'fa2-15', lesson_id: 'l-a2-p', lemma: 'Je m\'excuse pour le retard.', pos: 'phrase', ipa: '[ʒə mɛkskyz puʁ lə ʁətaʁ]', zh: '抱歉我迟到了。—— 法国人迟到后会先说这句，别一上来就解释原因' },
  { _id: 'fa2-16', lesson_id: 'l-a2-p', lemma: 'Est-ce que ça vous dérange si je fume ?', pos: 'phrase', ipa: '[ɛs kə sa vu deʁɑ̃ʒ si ʒə fym]', zh: '我抽烟您介意吗？—— ça vous dérange si… 是万能征询句式' },
  { _id: 'fa2-17', lesson_id: 'l-a2-p', lemma: 'J\'en prends note.', pos: 'phrase', ipa: '[ʒɑ̃ pʁɑ̃ nɔt]', zh: '我记下了。—— 会议、电话里回应信息很自然' },
  { _id: 'fa2-18', lesson_id: 'l-a2-p', lemma: 'Ça vaut le coup.', pos: 'phrase', ipa: '[sa vo lə ku]', zh: '值得一试。—— valoir le coup 是高频熟语，评价体验、投资都行' },
  { _id: 'fa2-19', lesson_id: 'l-a2-p', lemma: 'Je n\'y arrive pas.', pos: 'phrase', ipa: '[ʒə ni aʁiv pa]', zh: '我搞不定。—— 口语常作 J\'y arrive pas，表达挫败感' },
  { _id: 'fa2-20', lesson_id: 'l-a2-p', lemma: 'Prenez votre temps.', pos: 'phrase', ipa: '[pʁəne vɔtʁ tɑ̃]', zh: '您慢慢来。—— 前台、医生、理发师嘴边最常挂的一句' },
]

/* ============ B1 · 词汇 ============ */
const b1Vocab = [
  { _id: 'fb1-01', lesson_id: 'l-b1-v', lemma: 'toutefois', pos: 'adv.', ipa: '[tutfwa]', zh: '不过 —— 书面转折，比 mais 正式，适合邮件和报告' },
  { _id: 'fb1-02', lesson_id: 'l-b1-v', lemma: 'un enjeu', pos: 'n.m.', ipa: '[œ̃n ɑ̃ʒø]', zh: '关键所在 —— 讨论议题时用，比 problème 更有分量' },
  { _id: 'fb1-03', lesson_id: 'l-b1-v', lemma: 'se pencher sur', pos: 'v.', ipa: '[sə pɑ̃ʃe syʁ]', zh: '着手研究 —— 会议里说 On va se pencher sur la question' },
  { _id: 'fb1-04', lesson_id: 'l-b1-v', lemma: 'incontournable', pos: 'adj.', ipa: '[ɛ̃kɔ̃tuʁnabl]', zh: '绕不开的 —— 评论类文本里极常见的形容词' },
  { _id: 'fb1-05', lesson_id: 'l-b1-v', lemma: 'un contretemps', pos: 'n.m.', ipa: '[œ̃ kɔ̃tʁətɑ̃]', zh: '临时变故 —— 委婉解释延期，暗示非本人的过错' },
  { _id: 'fb1-06', lesson_id: 'l-b1-v', lemma: 'prendre du recul', pos: 'loc.', ipa: '[pʁɑ̃dʁ dy ʁəkyl]', zh: '退一步看 —— 讨论判断力、视角时的固定说法' },
  { _id: 'fb1-07', lesson_id: 'l-b1-v', lemma: 'à mon sens', pos: 'loc.', ipa: '[a mɔ̃ sɑ̃s]', zh: '在我看来 —— 比 à mon avis 略微文雅，职场稳妥' },
  { _id: 'fb1-08', lesson_id: 'l-b1-v', lemma: 's\'avérer', pos: 'v.', ipa: '[saveʁe]', zh: '结果证明 —— s\'avérer vrai / faux，书面判断用' },
  { _id: 'fb1-09', lesson_id: 'l-b1-v', lemma: 'un malentendu', pos: 'n.m.', ipa: '[œ̃ malɑ̃tɑ̃dy]', zh: '误会 —— 处理人际摩擦时的标准词' },
  { _id: 'fb1-10', lesson_id: 'l-b1-v', lemma: 'faire le point', pos: 'loc.', ipa: '[fɛʁ lə pwɛ̃]', zh: '梳理现状 —— 会议阶段性小结必说 On fait le point ?' },
]

/* ============ B1 · 句式 ============ */
const b1Phrase = [
  { _id: 'fb1-11', lesson_id: 'l-b1-p', lemma: 'Je me permets d\'insister.', pos: 'phrase', ipa: '[ʒə mə pɛʁmɛ dɛ̃site]', zh: '请允许我坚持一下。—— 既礼貌又不让步，职场高频' },
  { _id: 'fb1-12', lesson_id: 'l-b1-p', lemma: 'Je comprends votre point de vue, mais…', pos: 'phrase', ipa: '[ʒə kɔ̃pʁɑ̃ vɔtʁ pwɛ̃ də vy mɛ]', zh: '我理解您的观点，不过…… —— 先认可再反驳，法式谈判标配' },
  { _id: 'fb1-13', lesson_id: 'l-b1-p', lemma: 'Il faudrait que l\'on en reparle.', pos: 'phrase', ipa: '[il fodʁɛ kə lɔ̃ ɑ̃ ʁəpaʁl]', zh: '我们恐怕得再聊聊这件事。—— 用虚拟式软化要求' },
  { _id: 'fb1-14', lesson_id: 'l-b1-p', lemma: 'Ce n\'est pas que je refuse, c\'est que…', pos: 'phrase', ipa: '[sə nɛ pa kə ʒə ʁəfyz sɛ kə]', zh: '不是我拒绝，而是…… —— 委婉说不的经典结构' },
  { _id: 'fb1-15', lesson_id: 'l-b1-p', lemma: 'Rien ne presse.', pos: 'phrase', ipa: '[ʁjɛ̃ nə pʁɛs]', zh: '不着急。—— 回信里安抚对方，比 pas de problème 更得体' },
  { _id: 'fb1-16', lesson_id: 'l-b1-p', lemma: 'Si je peux me permettre une remarque…', pos: 'phrase', ipa: '[si ʒə pø mə pɛʁmɛt yn ʁəmaʁk]', zh: '如果允许我提一点意见…… —— 提异议前的缓冲垫' },
  { _id: 'fb1-17', lesson_id: 'l-b1-p', lemma: 'On est bien d\'accord sur le principe.', pos: 'phrase', ipa: '[ɔ̃ nɛ bjɛ̃ dakɔʁ syʁ lə pʁɛ̃sip]', zh: '原则上我们是一致的。—— 下文往往接「但细节有分歧」' },
  { _id: 'fb1-18', lesson_id: 'l-b1-p', lemma: 'Je reviens vers vous rapidement.', pos: 'phrase', ipa: '[ʒə ʁəvjɛ̃ vɛʁ vu ʁapidmɑ̃]', zh: '我尽快回复您。—— 邮件结束语，比 Je vous réponds 更专业' },
  { _id: 'fb1-19', lesson_id: 'l-b1-p', lemma: 'Ça me paraît un peu juste.', pos: 'phrase', ipa: '[sa mə paʁɛ œ̃ pø ʒyst]', zh: '我觉得有点勉强。—— 婉拒定价、期限时的软钉子' },
  { _id: 'fb1-20', lesson_id: 'l-b1-p', lemma: 'Prenons le temps d\'y réfléchir.', pos: 'phrase', ipa: '[pʁənɔ̃ lə tɑ̃ di ʁefleʃiʁ]', zh: '我们花点时间考虑。—— 用命令式 nous 引导，缓和气氛' },
]

/* ============ B2 · 词汇 ============ */
const b2Vocab = [
  { _id: 'fb2-01', lesson_id: 'l-b2-v', lemma: 'un levier', pos: 'n.m.', ipa: '[œ̃ ləvje]', zh: '杠杆、抓手 —— 商业与政策文本里指「可施加影响的手段」' },
  { _id: 'fb2-02', lesson_id: 'l-b2-v', lemma: 'une carence', pos: 'n.f.', ipa: '[yn kaʁɑ̃s]', zh: '缺失、不足 —— 医学、行政都常用，比 manque 更书面' },
  { _id: 'fb2-03', lesson_id: 'l-b2-v', lemma: 'entériner', pos: 'v.', ipa: '[ɑ̃teʁine]', zh: '正式批准 —— 制度、决议通过时的动词' },
  { _id: 'fb2-04', lesson_id: 'l-b2-v', lemma: 'un paradoxe', pos: 'n.m.', ipa: '[œ̃ paʁadɔks]', zh: '悖论 —— 评论文章里引出反差的常用词' },
  { _id: 'fb2-05', lesson_id: 'l-b2-v', lemma: 'à terme', pos: 'loc.', ipa: '[a tɛʁm]', zh: '长期来看 —— 预测性句子里替代最终' },
  { _id: 'fb2-06', lesson_id: 'l-b2-v', lemma: 'une allégation', pos: 'n.f.', ipa: '[yn aleɡasjɔ̃]', zh: '（未证实的）主张 —— 新闻里暗示「有人这么说」' },
  { _id: 'fb2-07', lesson_id: 'l-b2-v', lemma: 's\'inscrire dans', pos: 'v.', ipa: '[sɛ̃skʁiʁ dɑ̃]', zh: '属于…… 的脉络 —— 学术、政策表述常用' },
  { _id: 'fb2-08', lesson_id: 'l-b2-v', lemma: 'un palliatif', pos: 'n.m.', ipa: '[œ̃ paljatif]', zh: '权宜之计 —— 指治标不治本的方案' },
  { _id: 'fb2-09', lesson_id: 'l-b2-v', lemma: 'prépondérant', pos: 'adj.', ipa: '[pʁepɔ̃deʁɑ̃]', zh: '占主导的 —— 分析权重、影响力时用' },
  { _id: 'fb2-10', lesson_id: 'l-b2-v', lemma: 'faire l\'unanimité', pos: 'loc.', ipa: '[fɛʁ lynanimite]', zh: '获得一致认可 —— 注意只用于肯定，否定说 ne pas faire l\'unanimité' },
]

/* ============ B2 · 句式 ============ */
const b2Phrase = [
  { _id: 'fb2-11', lesson_id: 'l-b2-p', lemma: 'Il n\'en demeure pas moins que…', pos: 'phrase', ipa: '[il nɑ̃ dəmœʁ pa mwɛ̃ kə]', zh: '尽管如此，仍然…… —— 高级让步，书面论证的骨架句' },
  { _id: 'fb2-12', lesson_id: 'l-b2-p', lemma: 'Force est de constater que…', pos: 'phrase', ipa: '[fɔʁs ɛ də kɔ̃state kə]', zh: '不得不承认…… —— 引出不利事实，语气客观而有分量' },
  { _id: 'fb2-13', lesson_id: 'l-b2-p', lemma: 'On aurait tort de croire que…', pos: 'phrase', ipa: '[ɔ̃ noʁɛ tɔʁ də kʁwaʁ kə]', zh: '认为…… 就错了 —— 用条件式委婉否定流行看法' },
  { _id: 'fb2-14', lesson_id: 'l-b2-p', lemma: 'Tout porte à croire que…', pos: 'phrase', ipa: '[tu pɔʁt a kʁwaʁ kə]', zh: '种种迹象表明…… —— 有依据的推断，新闻评论常用' },
  { _id: 'fb2-15', lesson_id: 'l-b2-p', lemma: 'C\'est là tout l\'enjeu de la question.', pos: 'phrase', ipa: '[sɛ la tul ɑ̃ʒø də la kɛstjɔ̃]', zh: '问题的关键正在于此。—— 收束一段论证的漂亮落点' },
  { _id: 'fb2-16', lesson_id: 'l-b2-p', lemma: 'Je ne saurais trop vous recommander de…', pos: 'phrase', ipa: '[ʒə nə soʁɛ tʁo vu ʁəkɔmɑ̃de də]', zh: '我强烈建议您…… —— 字面「我不会建议得太多」，实际是加强' },
  { _id: 'fb2-17', lesson_id: 'l-b2-p', lemma: 'Il y a lieu de s\'interroger sur…', pos: 'phrase', ipa: '[il ja ljø də sɛ̃tɛʁɔʒe syʁ]', zh: '有必要对…… 提出疑问 —— 评论写作的标准起手式' },
  { _id: 'fb2-18', lesson_id: 'l-b2-p', lemma: 'Loin s\'en faut.', pos: 'phrase', ipa: '[lwɛ̃ sɑ̃ fo]', zh: '差得远呢。—— 四词短句，语气克制地否定前文判断' },
  { _id: 'fb2-19', lesson_id: 'l-b2-p', lemma: 'À y regarder de plus près…', pos: 'phrase', ipa: '[a i ʁəɡaʁde də ply pʁɛ]', zh: '仔细看的话…… —— 引出让步与反转，衔接自然' },
  { _id: 'fb2-20', lesson_id: 'l-b2-p', lemma: 'Cela étant dit, rien n\'est joué.', pos: 'phrase', ipa: '[səla etɑ̃ di ʁjɛ̃ nɛ ʒwe]', zh: '话虽如此，胜负未定。—— 收尾留余地的老练说法' },
]

const a1Phrase2 = [
  { _id: 'fa1-21', lesson_id: 'l-a1-p1', lemma: 'Une baguette, s\'il vous plaît.', pos: 'phrase', ipa: '[yn bagɛt sil vu plɛ]', zh: '一根法棍，谢谢。—— 法棍是主食，出门顺手带一根' },
  { _id: 'fa1-22', lesson_id: 'l-a1-p1', lemma: 'Je voudrais un croissant, s\'il vous plaît.', pos: 'phrase', ipa: '[ʒə vudʁɛ œ̃ kʁwasɑ̃ sil vu plɛ]', zh: '我想要一个可颂，谢谢。—— 拼写是 croissant，不是 crescent（月牙）' },
  { _id: 'fa1-23', lesson_id: 'l-a1-p1', lemma: 'C\'est combien le kilo ?', pos: 'phrase', ipa: '[sɛ kɔ̃bjɛ̃ lə kilo]', zh: '一公斤多少钱？—— 买散装奶酪、火腿时用' },
  { _id: 'fa1-24', lesson_id: 'l-a1-p1', lemma: 'Je prends aussi deux baguettes.', pos: 'phrase', ipa: '[ʒə pʁɑ̃ osi dø bagɛt]', zh: '我还要另外两根法棍。—— aussi 是「也、还」，追加点单最自然' },
  { _id: 'fa1-25', lesson_id: 'l-a1-p1', lemma: 'Vous avez du pain de campagne ?', pos: 'phrase', ipa: '[vuz ave dy pɛ̃ də kɑ̃paɲ]', zh: '你们有乡村面包吗？—— 带壳的乡村长棍，比普通法棍更硬更香' },
  { _id: 'fa1-26', lesson_id: 'l-a1-p1', lemma: 'C\'est tout, merci.', pos: 'phrase', ipa: '[sɛ tu mɛʁsi]', zh: '就这些，谢谢。—— 法国人结账说「就这些」，不会说「我要这个那个」' },
  { _id: 'fa1-27', lesson_id: 'l-a1-p1', lemma: 'Je peux payer en espèces ?', pos: 'phrase', ipa: '[ʒə pø peje ɑ̃n espɛs]', zh: '我可以付现金吗？—— 现在小店也刷卡，但问一句不吃亏' },
  { _id: 'fa1-28', lesson_id: 'l-a1-p1', lemma: 'Il me faut deux baguettes pour ce soir.', pos: 'phrase', ipa: '[il mə fo dø bagɛt puʁ sə nwaʁ]', zh: '我今晚需要两根法棍。—— pour ce soir 是说明用途的固定说法' },
  { _id: 'fa1-29', lesson_id: 'l-a1-p1', lemma: 'La boulangerie est fermée le lundi.', pos: 'phrase', ipa: '[la bulɑ̃ʒʁi ɛ fɛʁme lə ləndi]', zh: '面包店周一休息。—— 法国很多店周一或周日休息，新手最容易踩的坑' },
  { _id: 'fa1-30', lesson_id: 'l-a1-p1', lemma: 'Ils sont encore frais, ces pains.', pos: 'phrase', ipa: '[il sɔ̃t ɑ̃kɔ̃ fʁɛ sɛ pɛ̃]', zh: '这些面包还新鲜。—— 说的是面包，不是「他们」' },
]

const a1Phrase3 = [
  { _id: 'fa1-31', lesson_id: 'l-a1-p2', lemma: 'C\'est loin d\'ici ?', pos: 'phrase', ipa: '[sɛ lwɛ̃ dis]', zh: '离这儿远吗？—— 问距离最省事的一句' },
  { _id: 'fa1-32', lesson_id: 'l-a1-p2', lemma: 'Je cherche la gare.', pos: 'phrase', ipa: '[ʒə ʃəʁʃ la gaʁ]', zh: '我在找火车站。—— 地铁站要说 la station de métro' },
  { _id: 'fa1-33', lesson_id: 'l-a1-p2', lemma: 'Vous pouvez me l\'indiquer ?', pos: 'phrase', ipa: '[vu pøv mə lɛ̃dikate]', zh: '您能指给我吗？—— 比 Où est… 礼貌，对陌生人用' },
  { _id: 'fa1-34', lesson_id: 'l-a1-p2', lemma: 'C\'est à droite ou à gauche ?', pos: 'phrase', ipa: '[sɛ a dʁwat u a ɡwat]', zh: '在右边还是左边？—— 听不清对方指路时，用这句反问' },
  { _id: 'fa1-35', lesson_id: 'l-a1-p2', lemma: 'Il y a un métro ici ?', pos: 'phrase', ipa: '[il jœ̃ metʁo isi]', zh: '这附近有地铁吗？—— 对方只会回答 oui 或 non' },
  { _id: 'fa1-36', lesson_id: 'l-a1-p2', lemma: 'Je suis perdu, excusez-moi.', pos: 'phrase', ipa: '[ʒə sɥi pɛʁdy ɛkskyze mwa]', zh: '我迷路了，不好意思。—— 实在找不到路时的开场白' },
  { _id: 'fa1-37', lesson_id: 'l-a1-p2', lemma: 'Combien de temps faut-il pour y aller ?', pos: 'phrase', ipa: '[kɔ̃bjɛ̃ də tɑ̃ fœtil puʁ ja ale]', zh: '去那里要多久？—— 用 de + 动词不定式，不用 infinitif 单独开头' },
  { _id: 'fa1-38', lesson_id: 'l-a1-p2', lemma: 'On peut marcher ?', pos: 'phrase', ipa: '[ɔ̃ pø maʃe]', zh: '可以走过去吗？—— 问距离近不近、能不能步行过去' },
  { _id: 'fa1-39', lesson_id: 'l-a1-p2', lemma: 'C\'est quel arrêt ?', pos: 'phrase', ipa: '[sɛ kɛl aʁɔʁ]', zh: '哪一站？—— 问公交或地铁的站名' },
  { _id: 'fa1-40', lesson_id: 'l-a1-p2', lemma: 'Attention, le train arrive.', pos: 'phrase', ipa: '[ɑ̃tɑ̃sjɔ̃ lə tʁɛ̃ aʁiv]', zh: '小心，火车进站了。—— 既能提醒人，也是站台上的广播常句' },
]

const a1Phrase4 = [
  { _id: 'fa1-41', lesson_id: 'l-a1-p3', lemma: 'Je suis chez moi.', pos: 'phrase', ipa: '[ʒə sɥi ʃɛ mwa]', zh: '我在家。—— 接电话时最常用的一句' },
  { _id: 'fa1-42', lesson_id: 'l-a1-p3', lemma: 'Tu es libre ce soir ?', pos: 'phrase', ipa: '[ty e libʁ sə nwaʁ]', zh: '你今晚有空吗？—— 先问空闲，再约人' },
  { _id: 'fa1-43', lesson_id: 'l-a1-p3', lemma: 'Je rentre du travail.', pos: 'phrase', ipa: '[ʒə ʁɑ̃tʁ dy tʁavaj]', zh: '我下班回来了。—— 也可以理解成「我到家了」' },
  { _id: 'fa1-44', lesson_id: 'l-a1-p3', lemma: 'Il faut que je fasse les courses.', pos: 'phrase', ipa: '[il fo kə ʒə fas le kɔʁs]', zh: '我得去买东西了。—— 强调语气，比 Je dois faire… 更有紧迫感' },
  { _id: 'fa1-45', lesson_id: 'l-a1-p3', lemma: 'Tu veux un café ?', pos: 'phrase', ipa: '[ty vø œ̃ kafe]', zh: '你要杯咖啡吗？—— 到朋友家坐下第一句' },
  { _id: 'fa1-46', lesson_id: 'l-a1-p3', lemma: 'Je suis fatigué, je vais me reposer.', pos: 'phrase', ipa: '[ʒə sɥi fatiɡe ʒə vɛ mə ʁəpoze]', zh: '我累了，要歇一会儿。—— 也可以只说 Je suis fatigué' },
  { _id: 'fa1-47', lesson_id: 'l-a1-p3', lemma: 'On dîne ensemble ?', pos: 'phrase', ipa: '[ɔ̃ din ɑ̃sɔ̃bl]', zh: '我们一起吃晚饭吗？—— 法语一天三餐都有专名：déjeuner / dîner / souper' },
  { _id: 'fa1-48', lesson_id: 'l-a1-p3', lemma: 'Je peux te prêter ce livre ?', pos: 'phrase', ipa: '[ʒə pø tə pʁete sə livʁ]', zh: '这本书我能借你吗？—— prêter 是「借出」，emprunter 才是「借入」' },
  { _id: 'fa1-49', lesson_id: 'l-a1-p3', lemma: 'Il fait froid chez moi.', pos: 'phrase', ipa: '[il fɛ fʁwa ʃɛ mwa]', zh: '我家这边有点冷。—— 在别人家说这句，语气像在抱怨' },
  { _id: 'fa1-50', lesson_id: 'l-a1-p3', lemma: 'Il fait chaud chez vous ?', pos: 'phrase', ipa: '[il fɛ ʃo ʃɛ vu]', zh: '你家那边热吗？—— 法国人进门常问这句，实际是问「能开窗或开空调吗」，直译会懵' },
]

const a1Phrase5 = [
  { _id: 'fa1-51', lesson_id: 'l-a1-p4', lemma: 'Quel temps fait-il aujourd\'hui ?', pos: 'phrase', ipa: '[kɛl tɑ̃ fɛtil odʒœ̃i]', zh: '今天天气怎么样？—— 完整问法，日常也常说 Quel temps fait-il ?' },
  { _id: 'fa1-52', lesson_id: 'l-a1-p4', lemma: 'Il fait beau.', pos: 'phrase', ipa: '[il fɛ bo]', zh: '天气很好。—— beau 不用于形容人，别对人说 Tu es beau' },
  { _id: 'fa1-53', lesson_id: 'l-a1-p4', lemma: 'Il fait froid.', pos: 'phrase', ipa: '[il fɛ fʁwa]', zh: '天冷。—— 冬天最常听的一句' },
  { _id: 'fa1-54', lesson_id: 'l-a1-p4', lemma: 'Il pleut.', pos: 'phrase', ipa: '[il plø]', zh: '下雨了。—— 也可以说 Ça pleut' },
  { _id: 'fa1-55', lesson_id: 'l-a1-p4', lemma: 'Il neige.', pos: 'phrase', ipa: '[il nɛʒ]', zh: '下雪了。' },
  { _id: 'fa1-56', lesson_id: 'l-a1-p4', lemma: 'Il fait trop chaud pour sortir.', pos: 'phrase', ipa: '[il fɛ tʁop ʃo puʁ sɔʁtʁi]', zh: '太热了，不想出门。—— 想出门时把 trop 换成 trop froid' },
  { _id: 'fa1-57', lesson_id: 'l-a1-p4', lemma: 'Il va pleuvoir cet après-midi.', pos: 'phrase', ipa: '[il va pløvwaʁ sɛt apʁɛmidi]', zh: '今天下午会下雨。—— va + 动词不定式表示将来' },
  { _id: 'fa1-58', lesson_id: 'l-a1-p4', lemma: 'On va aller à la plage.', pos: 'phrase', ipa: '[ɔ̃ va ale a la plaʒ]', zh: '我们去海滩吧。—— 提建议用 On va… 最自然' },
  { _id: 'fa1-59', lesson_id: 'l-a1-p4', lemma: 'C\'est l\'automne, les feuilles tombent.', pos: 'phrase', ipa: '[sɛ lotomn le føj tɔ̃b]', zh: '秋天到了，叶子在落。feuilles 是 feuille 的复数' },
  { _id: 'fa1-60', lesson_id: 'l-a1-p4', lemma: 'Il fait cinq degrés.', pos: 'phrase', ipa: '[il fɛ sɛ̃k dəɣʁe]', zh: '五度。法国说温度要带数字，听辨靠 cinq / trois / dix 的开头音' },
]

const a1Phrase6 = [
  { _id: 'fa1-61', lesson_id: 'l-a1-p5', lemma: 'Enchanté, ravi de vous rencontrer.', pos: 'phrase', ipa: '[ɑ̃ʃɑ̃te ʁavi də vu ʁɑ̃kɔ̃tʁe]', zh: '很高兴认识您。—— 男性说 ravi，女性说 ravie' },
  { _id: 'fa1-62', lesson_id: 'l-a1-p5', lemma: 'Ça va ? Et vous, ça va ?', pos: 'phrase', ipa: '[sa va e vu sa va]', zh: '你好吗？您呢？—— 法国人寒暄问的是「身体好吗」，不是「过得怎么样」' },
  { _id: 'fa1-63', lesson_id: 'l-a1-p5', lemma: 'Je m\'appelle Marie, et toi ?', pos: 'phrase', ipa: '[ʒə mapɛl maʁi e twa]', zh: '我叫玛丽，你呢？—— 用 et toi 而不是 et vous 时，说明对方是同龄人' },
  { _id: 'fa1-64', lesson_id: 'l-a1-p5', lemma: 'Tu viens d\'où ?', pos: 'phrase', ipa: '[ty vjɛ̃ dø]', zh: '你是哪儿来的？—— 刚认识时比 Où habites-tu 更自然' },
  { _id: 'fa1-65', lesson_id: 'l-a1-p5', lemma: 'Tu habites à Paris ?', pos: 'phrase', ipa: '[ty abit a paʁi]', zh: '你住在巴黎吗？—— 注意是 habiter à，不是 habiter dans' },
  { _id: 'fa1-66', lesson_id: 'l-a1-p5', lemma: 'Tu fais quoi dans la vie ?', pos: 'phrase', ipa: '[ty fɛ kwa dɑ̃ la vi]', zh: '你是做什么工作的？—— 日常问职业的固定说法' },
  { _id: 'fa1-67', lesson_id: 'l-a1-p5', lemma: 'C\'est ta première fois en France ?', pos: 'phrase', ipa: '[sɛ ta prɛmjɛʁ fɑ̃s ɑ̃ fʁɑ̃s]', zh: '这是你第一次来法国吗？—— 可以顺势聊旅游' },
  { _id: 'fa1-68', lesson_id: 'l-a1-p5', lemma: 'On se revoit demain ?', pos: 'phrase', ipa: '[ɔ̃ sə ʁəvwɛ dəmɛ̃]', zh: '我们明天再见？—— 对刚认识的人用，也可以在道别时提议' },
  { _id: 'fa1-69', lesson_id: 'l-a1-p5', lemma: 'Tu veux qu\'on prenne un verre ?', pos: 'phrase', ipa: '[ty vø kɔ̃ pʁɛn œ̃ vɛʁ]', zh: '要不要我们去喝一杯？—— verre 在这里是「一杯酒」的委婉说法' },
  { _id: 'fa1-70', lesson_id: 'l-a1-p5', lemma: 'Bonne soirée, à bientôt !', pos: 'phrase', ipa: '[bɔn swɛʁe a bjɑ̃to]', zh: '祝你晚上愉快，回头见！—— 告别时最常用的一句' },
]

const a1Phrase7 = [
  { _id: 'fa1-71', lesson_id: 'l-a1-p6', lemma: 'Bonjour, je suis Henri, c\'est mon premier jour.', pos: 'phrase', ipa: '[bɔ̃ʒuʁ ʒə sɥi ɑ̃ʁi sɛ mɔ̃ prɛmjɛʁ dɔ̃]', zh: '您好，我是亨利，今天是我第一天上班。—— 报名字用 Je m\'appelle 更常见' },
  { _id: 'fa1-72', lesson_id: 'l-a1-p6', lemma: 'Où est le bureau de M. Dupont ?', pos: 'phrase', ipa: '[u ɛtə byʁɛs də mø dypon]', zh: '杜邦先生的办公室在哪？—— 找人的万能句式' },
  { _id: 'fa1-73', lesson_id: 'l-a1-p6', lemma: 'Je vous en prie.', pos: 'phrase', ipa: '[ʒə vu ɑ̃ pʁi]', zh: '不客气。/ 请。—— 也可以用来回答对方的感谢' },
  { _id: 'fa1-74', lesson_id: 'l-a1-p6', lemma: 'Pardon, vous parlez français ?', pos: 'phrase', ipa: '[paʁdɔ̃ vu paʁl frɑ̃sɛ]', zh: '不好意思，您会说法语吗？—— 需要对方重复时用' },
  { _id: 'fa1-75', lesson_id: 'l-a1-p6', lemma: 'Je n\'ai pas bien compris.', pos: 'phrase', ipa: '[ʒə nɛ pa bjɛ̃ kɔ̃pʁi]', zh: '我没太听懂。—— 比 Je ne comprends pas 委婉' },
  { _id: 'fa1-76', lesson_id: 'l-a1-p6', lemma: 'Vous voulez le dire en français ?', pos: 'phrase', ipa: '[vu vuz lə diʁ ɑ̃ frɑ̃sɛ]', zh: '您用法语说一下好吗？—— 实在听不懂时的体面请求' },
  { _id: 'fa1-77', lesson_id: 'l-a1-p6', lemma: 'Je commence à travailler ici.', pos: 'phrase', ipa: '[ʒə kɔ̃mɑ̃s a travaje il]', zh: '我开始在这里工作。—— 也可以说 Je viens de commencer' },
  { _id: 'fa1-78', lesson_id: 'l-a1-p6', lemma: 'C\'est ma première réunion.', pos: 'phrase', ipa: '[sɛ ma prɛmjɛʁ ʁe.y.niɔ̃]', zh: '这是我第一次开会。' },
  { _id: 'fa1-79', lesson_id: 'l-a1-p6', lemma: 'Où est la salle de réunion ?', pos: 'phrase', ipa: '[u ɛt la sal də ʁe.y.niɔ̃]', zh: '会议室在哪？—— réunion 的第一个音是 /ʁ/，别念成 /r/' },
  { _id: 'fa1-80', lesson_id: 'l-a1-p6', lemma: 'Merci pour votre aide.', pos: 'phrase', ipa: '[mɛʁsi puʁ vɔtʁ ɛd]', zh: '谢谢您的帮助。—— 同事之间说 Merci pour ton aide 就够' },
]

/* V1.1.5 新增内容（A1 词汇 12 课 + 刚需场景 A1/A2 各 4 课）单独成文件，
   避免这个文件继续膨胀；来源见 seed-content-v115.js 头部说明。 */
const { lessonsV115, flashcardsV115 } = require('./seed-content-v115')

/* V1.1.5 发版前的数据归并：把只存在于云端 seed JSON 的 140 张卡搬回运行时并按主题归位，
   同时新增 15 门课程（A1 句式 3 门 + A2 词卡 9 门 + A2 句式 3 门）。
   背景与归位说明见 seed-content-v115-merge.js 头部。 */
const { lessonsV115Merge, flashcardsV115Merge } = require('./seed-content-v115-merge')

const extendedFlashcards = [
  ...a1Vocab, ...a1Phrase,
  ...a1Phrase2, ...a1Phrase3, ...a1Phrase4,
  ...a1Phrase5, ...a1Phrase6, ...a1Phrase7,
  ...a2Vocab, ...a2Phrase,
  ...b1Vocab, ...b1Phrase,
  ...b2Vocab, ...b2Phrase,
  ...flashcardsV115,
  ...flashcardsV115Merge,
]

module.exports = {
  extendedLessons: extendedLessons.concat(lessonsV115, lessonsV115Merge),
  extendedFlashcards,
}
