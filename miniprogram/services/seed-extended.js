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
  { _id: 'l-a1-v', level: 'A1', order: 3, title: 'Les mots du quotidien', subtitle: 'A1 高频词 20 选（上）', card_count: 10, corpus_ids: [] },
  { _id: 'l-a1-p', level: 'A1', order: 4, title: 'Les phrases de survie', subtitle: 'A1 生存句式 20 选（下）', card_count: 10, corpus_ids: [] },
  { _id: 'l-a2-v', level: 'A2', order: 3, title: 'Les mots qui servent', subtitle: 'A2 日常高频词（上）', card_count: 10, corpus_ids: [] },
  { _id: 'l-a2-p', level: 'A2', order: 4, title: 'Les phrases du quotidien', subtitle: 'A2 日常句式（下）', card_count: 10, corpus_ids: [] },
  { _id: 'l-b1-v', level: 'B1', order: 3, title: 'Nuancer son propos', subtitle: 'B1 让表达更准确的词（上）', card_count: 10, corpus_ids: [] },
  { _id: 'l-b1-p', level: 'B1', order: 4, title: 'Argumenter sans avoir l\'air fâché', subtitle: 'B1 委婉论证句式（下）', card_count: 10, corpus_ids: [] },
  { _id: 'l-b2-v', level: 'B2', order: 3, title: 'Le vocabulaire de l\'analyse', subtitle: 'B2 分析与评论词汇（上）', card_count: 10, corpus_ids: [] },
  { _id: 'l-b2-p', level: 'B2', order: 4, title: 'Prendre position avec finesse', subtitle: 'B2 高级立场表达（下）', card_count: 10, corpus_ids: [] },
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

const extendedFlashcards = [
  ...a1Vocab, ...a1Phrase,
  ...a2Vocab, ...a2Phrase,
  ...b1Vocab, ...b1Phrase,
  ...b2Vocab, ...b2Phrase,
]

module.exports = { extendedLessons, extendedFlashcards }
