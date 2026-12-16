/**
 * V1 静态教学数据 —— 与 prototype/index.html 完全一致
 * 等级测试题库 30 题 / 字母 26 / 组合音 9 / 语法点 6 / 配套练习 5 题
 * 这些数据不落库，随小程序包分发，改题库只需改这里。
 */

const LV_TITLES = {
  A1: 'Débutant',
  A2: 'Junior',
  B1: 'Intermédiaire',
  B2: 'Intermédiaire avancé',
}

const LESSON_EXERCISES = [
  { type: 'Choice', label: '选择题', q: "« Je voudrais un café » — je voudrais 是什么时态？",
    zh: '点单时最常用的委婉说法', options: ['条件式现在时', '简单将来时', '未完成过去时', '虚拟式'],
    answer: '条件式现在时', ex: 'vouloir 的条件式现在时，把「我要」说得委婉，几乎成了点单标配。' },
  { type: 'Fill', label: '填空题', q: "Complétez : s'il ___ plaît（对熟人）",
    zh: '把 vous 换成对应的熟人说法', answer: 'te',
    ex: "对熟人用 tu，所以是 s'il te plaît；对陌生人用 vous，才是 s'il vous plaît。" },
  { type: 'Choice', label: '翻译题', q: "« L'addition, s'il vous plaît » 是什么意思？",
    zh: '餐厅里最常说的一句', options: ['请结账', '请点单', '请稍等', '请再说一遍'],
    answer: '请结账', ex: 'addition 是账单。吃完想走，这句话比挥手管用。' },
  { type: 'Choice', label: '选择题', q: "« Une baguette, bien cuite » — bien cuite 修饰什么？",
    zh: '面包店里怎么指定烤法', options: ['baguette', 'une', '动词', '说话的人'],
    answer: 'baguette', ex: 'cuite 是过去分词作形容词，要与阴性名词 baguette 一致；bien 只是加重语气。' },
  { type: 'Fill', label: '填空题', q: "Complétez : Je ___ un café, s'il vous plaît.（vouloir 的条件式）",
    zh: '点单时把「我要」说得委婉', answer: 'voudrais',
    ex: 'vouloir 条件式现在时第一人称单数是 voudrais；用 je veux 会显得像命令。' },
]

const LEVEL_TEST_BANK = {
  A2: [
    { q: "Choisissez le bon article : ___ livre est sur la table.", zh: "选出正确的冠词：___ 书在桌上。",
      options: ["Le", "La", "Les", "Une"], answer: "Le",
      ex: "livre 是阳性单数，定冠词用 le。la 是阴性、les 是复数、une 是不定冠词，这里指特定的那本书。" },
    { q: "Hier, je ___ au cinéma avec Marie.", zh: "昨天我和玛丽去了电影院。",
      options: ["vais", "suis allé", "ai allé", "allais"], answer: "suis allé",
      ex: "aller 属于用 être 作助动词的移动动词，复合过去时是 je suis allé(e)。ai allé 是典型错误。" },
    { q: "Elle est ___ que sa sœur.", zh: "她比她姐姐高。",
      options: ["plus grande", "plus grand", "la plus grande", "grande plus"], answer: "plus grande",
      ex: "比较级用 plus + 形容词，形容词要与主语 elle（阴性单数）一致，所以是 grande。" },
    { q: "Je bois ___ eau tous les matins.", zh: "我每天早上喝水。",
      options: ["du", "de l'", "la", "des"], answer: "de l'",
      ex: "不可数名词表部分量用部分冠词；eau 以元音开头，du 要缩合成 de l'。" },
    { q: "Tu connais Marie ? — Oui, je ___ connais.", zh: "你认识玛丽吗？——认识。",
      options: ["le", "la", "lui", "elle"], answer: "la",
      ex: "直接宾语代词替代 Marie（阴性单数）用 la；lui 是间接宾语，le 是阳性。" },
    { q: "Quand j'étais petit, j'___ souvent au parc.", zh: "我小时候常去公园。",
      options: ["vais", "suis allé", "allais", "irai"], answer: "allais",
      ex: "未完成过去时表示过去的习惯性动作，aller 的 j' 形式是 allais（省音省掉 e，写作 j'allais）。" },
    { q: "Je vais ___ Paris demain matin.", zh: "我明天早上去巴黎。",
      options: ["à", "en", "au", "de"], answer: "à",
      ex: "城市名前用介词 à（à Paris）。国家名前才可能用 en / au。" },
    { q: "___ enfants jouent dans le jardin.", zh: "孩子们在花园里玩。",
      options: ["Le", "La", "Les", "Des"], answer: "Les",
      ex: "复数名词前用定冠词 les，表示特定的那群孩子。" },
    { q: "Je ___ mange pas de viande.", zh: "我不吃肉。",
      options: ["ne", "pas", "non", "ni"], answer: "ne",
      ex: "否定句结构是 ne + 动词 + pas，ne 放在动词前。" },
    { q: "C'est une ___ maison.", zh: "这是一栋大房子。",
      options: ["grand", "grande", "grands", "grandes"], answer: "grande",
      ex: "maison 是阴性单数，形容词 grand 要变成 grande。" },
  ],
  B1: [
    { q: "Si j'avais le temps, je ___ avec toi.", zh: "如果我有时间，我会和你一起来。",
      options: ["viendrai", "viendrais", "viens", "serais venu"], answer: "viendrais",
      ex: "si + 未完成过去时，主句用条件式现在时，这是非现实假设的标准搭配。viendrai 是简单将来时。" },
    { q: "Je cherche un appartement ___ est près du métro.", zh: "我在找一套靠近地铁的公寓。",
      options: ["qui", "que", "dont", "où"], answer: "qui",
      ex: "关系代词在从句里作主语用 qui。que 作宾语，dont 替代 de 补语，où 表地点或时间。" },
    { q: "___ il pleut, on reste à la maison.", zh: "因为下雨，我们待在家里。",
      options: ["Parce qu'", "Comme il", "Puisqu'", "Donc il"], answer: "Comme il",
      ex: "comme 表原因时可以放在句首，后面直接接主语 il。parce que 一般不放在句首。" },
    { q: "Tu vas à Paris ? — Oui, j'___ vais demain.", zh: "你去巴黎吗？——去，我明天去。",
      options: ["y", "en", "le", "lui"], answer: "y",
      ex: "y 替代 à + 地点，放在动词前：j'y vais。" },
    { q: "Tu veux du café ? — Oui, j'___ veux bien.", zh: "你要咖啡吗？——要，我很想喝。",
      options: ["y", "en", "le", "la"], answer: "en",
      ex: "en 替代 de + 名词或数量词，du café 用 en 替代：j'en veux。" },
    { q: "Il faut que tu ___ à l'heure.", zh: "你必须准时到。",
      options: ["viens", "viennes", "viendras", "venais"], answer: "viennes",
      ex: "il faut que 后面接虚拟式，venir 的第二人称单数虚拟式是 viennes。" },
    { q: "Elle est ___ hier soir.", zh: "她昨晚走了。",
      options: ["parti", "partie", "partis", "parties"], answer: "partie",
      ex: "partir 用 être 作助动词，过去分词要与主语 elle 的阴性单数一致：partie。" },
    { q: "Voici le livre ___ j'ai lu la semaine dernière.", zh: "这就是我上周读的那本书。",
      options: ["qui", "que", "dont", "où"], answer: "que",
      ex: "关系代词在从句中作直接宾语用 que：j'ai lu le livre。" },
    { q: "Demain, je ___ pour Lyon.", zh: "明天我去里昂。",
      options: ["pars", "partirai", "partirais", "suis parti"], answer: "partirai",
      ex: "简单将来时表示将来发生的动作，partir 的 je 形式是 partirai。" },
    { q: "C'est le ___ restaurant de la ville.", zh: "这是城里最好的餐厅。",
      options: ["meilleur", "mieux", "plus bon", "bon"], answer: "meilleur",
      ex: "bon 的最高级是 le meilleur。mieux 是副词，修饰动词而不是名词。" },
  ],
  B2: [
    { q: "Bien qu'il ___ fatigué, il a terminé le travail.", zh: "尽管他累了，他还是完成了工作。",
      options: ["soit", "est", "serait", "fût"], answer: "soit",
      ex: "bien que 引导让步从句要用虚拟式，être 的第三人称单数虚拟式是 soit。" },
    { q: "Ce roman, ___ j'ai lu le début, m'intéresse beaucoup.", zh: "这本小说我读了个开头，很感兴趣。",
      options: ["dont", "que", "duquel", "lequel"], answer: "dont",
      ex: "lire le début de ce roman 里的 de 补语用 dont 替代，并且放在从句首。" },
    { q: "Il faudrait qu'on ___ ce problème avant vendredi.", zh: "我们得在周五前解决这个问题。",
      options: ["résout", "résolve", "résoudra", "résolvait"], answer: "résolve",
      ex: "il faudrait que 后接虚拟式，résoudre 的第三人称单数虚拟式是 résolve。" },
    { q: "Si j'avais su, je ___ plus tôt.", zh: "早知道的话，我会早点来。",
      options: ["viendrais", "serais venu", "viendrai", "venais"], answer: "serais venu",
      ex: "si + 愈过去时，主句用条件式过去时，表示对过去的假设：je serais venu。" },
    { q: "La lettre ___ par Paul hier.", zh: "这封信昨天被保罗写了。",
      options: ["a écrit", "a été écrite", "est écrit", "était écrit"], answer: "a été écrite",
      ex: "被动语态：助动词 être + 过去分词。lettre 是阴性，过去分词要配合成 écrite。" },
    { q: "Le sujet ___ je pense est très complexe.", zh: "我想到的这个话题很复杂。",
      options: ["que", "dont", "auquel", "duquel"], answer: "auquel",
      ex: "penser à quelque chose，替代 à + 事物用复合关系代词 auquel。" },
    { q: "___ fatigué, il s'est couché tôt.", zh: "因为累了，他很早就睡了。",
      options: ["Étant", "Être", "Été", "Est"], answer: "Étant",
      ex: "现在分词表示原因，être 的现在分词是 étant，句首大写 Étant。" },
    { q: "Je doute qu'il ___ demain.", zh: "我怀疑他明天会不会来。",
      options: ["vient", "vienne", "viendra", "venait"], answer: "vienne",
      ex: "douter que 表示怀疑，从句用虚拟式，venir 的第三人称单数虚拟式是 vienne。" },
    { q: "Les fleurs que j'ai ___ sont belles.", zh: "我摘的那些花很漂亮。",
      options: ["cueilli", "cueillie", "cueillies", "cueillis"], answer: "cueillies",
      ex: "助动词 avoir + 前置直接宾语（les fleurs）时，过去分词要与宾语性数一致：cueillies。" },
    { q: "Il a réussi ___ travaillant beaucoup.", zh: "他靠大量努力成功了。",
      options: ["en", "à", "par", "pour"], answer: "en",
      ex: "en + 现在分词构成副动词（gérondif），表示方式或同时发生：en travaillant。" },
  ],
}

const ALPHA_DEMO = [
  ['A','[a]'],['B','[be]'],['C','[se]'],['D','[de]'],['E','[ə]'],['F','[ɛf]'],['G','[ʒe]'],['H','[aʃ]'],
  ['I','[i]'],['J','[ʒi]'],['K','[ka]'],['L','[ɛl]'],['M','[ɛm]'],['N','[ɛn]'],['O','[o]'],['P','[pe]'],
  ['Q','[ky]'],['R','[ɛʁ]'],['S','[ɛs]'],['T','[te]'],['U','[y]'],['V','[ve]'],['W','[dubləve]'],['X','[iks]'],
  ['Y','[igʁɛk]'],['Z','[zɛd]'],
]

const COMBOS_DEMO = [
  { g:'au / eau', ipa:'[o]', ex:'beau, château' },
  { g:'ch', ipa:'[ʃ]', ex:'chat, chocolat' },
  { g:'ph', ipa:'[f]', ex:'photo, téléphone' },
  { g:'ou', ipa:'[u]', ex:'rouge, bonjour' },
  { g:'on / om', ipa:'[ɔ̃]', ex:'bon, maison' },
  { g:'in / ain', ipa:'[ɛ̃]', ex:'vin, pain' },
  { g:'ç', ipa:'[s]', ex:'ça, garçon' },
  { g:'é / è / ê', ipa:'[e]/[ɛ]', ex:'été, père' },
  { g:'词末辅音', ipa:'不发音', ex:'petit, grand' },
]

/* 语法点全集（A1/A2/B1/B2 各 5 个，共 20 个）。
   独立成文件，便于教师端编辑后与云端 grammar_points 集合对齐结构。
   这里作为离线兜底：云端读取失败时仍能展示内容。 */
const { GRAMMAR_DEMO } = require('./grammar-data')

/* 每天一句地道法语（首页每日推荐，按日期取模） */
 const DAILY_LINES = [
  { fr: "Bonjour, je voudrais un café, s'il vous plaît.", zh: '你好，我想要一杯咖啡，谢谢。', scene: '早上进咖啡馆，站在吧台前点单', level: 'A1' },
  { fr: "Une baguette, bien cuite, s'il vous plaît.", zh: '一根法棍，烤透一点，谢谢。', scene: '傍晚面包店排队', level: 'A1' },
  { fr: "C'est ouf, ce truc !", zh: '这东西也太夸张了吧！', scene: '朋友展示新东西，表示惊叹', level: 'A2' },
  { fr: "Ça vaut le détour.", zh: '这值得一去。', scene: '推荐一个地方给别人', level: 'B1' },
]

module.exports = {
  LV_TITLES,
  LESSON_EXERCISES,
  LEVEL_TEST_BANK,
  ALPHA_DEMO,
  COMBOS_DEMO,
  GRAMMAR_DEMO,
  DAILY_LINES,
}
