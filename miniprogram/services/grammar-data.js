/* 语法点全集（V1.1.4 内容扩充后）：
 *   A1 20 条 / A2 20 条 / B1 5 条 / B2 5 条，共 50 条。
 *   A1/A2 按 CECR（DELF 官方大纲）补齐到覆盖该等级全部核心语法点。
 *
 * 字段说明：
 *   lv    等级（A1/A2/B1/B2）
 *   t     中文标题
 *   zh    法语标题（显示在法语主标位置）
 *   f     公式行：结构式拆解，如 'futur proche = Ob. + aller (conjugué) + v.inf.'
 *   p     讲解段落（数组，每段一句）
 *   ex    例句，[[法语句子, 中文译文], ...]，每个语法点至少 2 句
 *   exAudio 例句音频，与 ex 一一对应，[fileID, ...]；TTS 填充，教师可逐句重录覆盖
 *   audio 遗留字段（语法点整体录音，V1.1.2 起已弃用）
 *
 * 这份数据同时是「离线兜底」——云端 grammar_points 集合为空或读取失败时用它，
 * 保证学员端永远能看到内容。结构与云端完全一致。
 */
const GRAMMAR_DEMO = [
  /* ==================== A1 ==================== */
  {
    lv: 'A1', t: '名词的阴阳性', zh: 'Le genre des noms',
    f: 'nom = article + nom  →  le / la (masc. / fém.)',
    p: [
      '法语名词分阴性和阳性，没有中性。冠词、形容词、过去分词都要跟着变性别和数。',
      '词尾常能提示性别：-tion、-té、-ette、-ette 多为阴性；-ment、-age、-eau、-isme 多为阳性。但有大量例外，必须连同冠词一起记。',
      '阴阳性不跟事物本身的自然属性走：le soleil（太阳，阳性）、la lune（月亮，阴性）、la mer（海，阴性）。',
    ],
    ex: [
      ['un livre / une table', '一本书（阳） / 一张桌子（阴）'],
      ['le soleil et la lune', '太阳和月亮'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '定冠词与不定冠词', zh: 'Les articles définis et indéfinis',
    f: 'indéfini = un / une / des   |   défini = le / la / les',
    p: [
      '不定冠词 un / une / des 指「不确定的某一个」，中文通常不译出「一」：un chat = 一只猫（泛指一只）。',
      '定冠词 le / la / les 指已知、特指或整体概念，第一次提到用不定冠词，之后再提到就换成定冠词。',
      'des 后面接复数名词；如果后面接的是单数，des 要变成 de（un / une / de）。',
    ],
    ex: [
      ["J'ai un chat. Le chat est noir.", '我有一只猫。那只猫是黑色的。'],
      ['Il y a des fleurs et un arbre.', '有花，还有一棵树。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: 'être 与 avoir 的变位', zh: 'Les verbes être et avoir',
    f: 'être: je suis / tu es / il est · avoir: j\'ai / tu as / il a',
    p: [
      '这两个动词是法语的骨架，几乎所有时态都要用到它们，必须背到条件反射。',
      'être 的现在时：je suis, tu es, il / elle / on est, nous sommes, vous êtes, ils / elles sont。',
      'avoir 的现在时：j\'ai, tu as, il / elle a, nous avons, vous avez, ils / elles ont。être 还是复合过去时里 14 个动词的助动词。',
    ],
    ex: [
      ["Je suis étudiant. J'ai vingt ans.", '我是学生。我二十岁。'],
      ['Nous sommes à Paris. Vous avez raison.', '我们在巴黎。你们说得对。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '第一组动词变位（-er）', zh: 'Les verbes en -er',
    f: 'parler: je parle / tu parles / il parle / nous parlons / vous parlez / ils parlent',
    p: [
      '绝大多数 -er 结尾动词按这套变位，只在 je / tu / il / vous 四个形式上加 -e / -es / -e / -ez，nous 和 ils 端元音不变。',
      'parler、habiter、travailler、regarder、finir（-ir 但也按 -er 变位）等都属于这一类。',
      '变位时要看人称有没有音节交联：je parle 读作 [ʒə parl]，tu parles 读作 [ty parl]，中间的辅音不发音。',
    ],
    ex: [
      ['Je travaille à Lyon et nous habitons ici.', '我在里昂工作，我们住在这儿。'],
      ['Vous regardez un film ?', '你们在看电影吗？'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '阴阳性形容词的位置', zh: 'La place des adjectifs',
    f: 'adj. = B-E-A → beautiful (B) / grand (E) / petit (A)',
    p: [
      '法语的形容词通常放在名词后面：un chat noir。中文的「黑色的猫」正好相反，这是最需要刻意纠正的语序习惯。',
      '少数几个形容词习惯前置：grand, petit, gros, jeune, vieux, beau, joli, nouveau, bon, meilleur。',
      '形容词要和名词保持阴阳性数一致：un film nouveau / une maison nouvelle / des livres nouveaux。',
    ],
    ex: [
      ['une petite maison blanche', '一栋白色的小房子'],
      ['un très grand et joli jardin', '一个非常大又漂亮的花园'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '主语人称代词', zh: 'Les pronoms personnels sujets',
    f: 'je / tu / il / elle / on / nous / vous / ils / elles',
    p: [
      '法语的主语不能省略，每句话都必须有一个明确的主语代词，这是和中文最大的差别之一。',
      'je（我）在元音或哑音 h 前要缩写成 j\'：j\'aime, j\'habite。tu 只用于熟人和小孩，对陌生人一律用 vous。',
      'on 是「我们」的口语说法，动词按第三人称单数变位：on va、on a。它也可以泛指「人们」。',
    ],
    ex: [
      ['Je m\'appelle Marie et j\'habite à Lille.', '我叫玛丽，住在里尔。'],
      ['On va au cinéma ce soir ?', '我们今晚去看电影吗？'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '否定句', zh: 'La négation',
    f: 'ne + verbe + pas  →  je ne parle pas',
    p: [
      '最基本的否定是 ne...pas，把动词夹在中间：je parle → je ne parle pas。',
      'ne 在元音或哑音 h 前缩写成 n\'：j\'aime → je n\'aime pas。',
      '口语里 ne 常常省略，说成 je sais pas、j\'ai pas le temps。听力里会大量出现，要习惯；写作时还是写全。',
    ],
    ex: [
      ['Je ne comprends pas, vous pouvez répéter ?', '我没听懂，您能重复一下吗？'],
      ['Il n\'a pas mangé ce matin.', '他今天早上没吃东西。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '疑问句', zh: 'Les questions',
    f: 'est-ce que…  |  inversion  |  intonation montante',
    p: [
      '法语有三种问法。最省事的是句首加 est-ce que，后面语序不变：Est-ce que tu viens ?',
      '正式一点用倒装：Viens-tu ? 把动词和主语对调，中间加连字符。第三人称有元音冲突时要加 -t-：Où va-t-il ?',
      '口语中最常见的是陈述句语调上扬：Tu viens ? 句尾抬高就变成问句，写作时仍要加问号。',
    ],
    ex: [
      ['Est-ce que vous parlez chinois ?', '您说中文吗？'],
      ['Où habite-t-il ? — Il habite à Paris.', '他住在哪儿？——他住在巴黎。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '主有形容词', zh: 'Les adjectifs possessifs',
    f: 'mon / ma / mes · ton / ta / tes · son / sa / ses',
    p: [
      'mon、ton、son 后面跟阳性单数名词，ma、ta、sa 跟阴性单数，mes、tes、ses 跟复数。',
      'son 的意思是「他的」或「她的」，看的是被拥有物的性别，不是主人的性别：sa voiture 可以是「他的车」也可以是「她的车」。',
      '阴性单数名词以元音或哑音 h 开头时，ma 要换成 mon：mon amie（我的女性朋友）。',
    ],
    ex: [
      ['C\'est ma sœur et son mari.', '这是我姐姐和她丈夫。'],
      ['Où sont mes clés ? Je ne les trouve pas.', '我的钥匙在哪儿？我找不到了。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '指示形容词', zh: 'Les adjectifs démonstratifs',
    f: 'ce / cet / cette / ces',
    p: [
      'ce 用于阳性单数，cette 用于阴性单数，ces 用于所有复数。',
      '阳性单数名词以元音或哑音 h 开头时用 cet：cet homme、cet été。',
      '要表达「这个 / 那个」，在名词后加 -ci 或 -là：ce livre-ci（这本书）、ce livre-là（那本书）。',
    ],
    ex: [
      ['Cette maison est très grande.', '这栋房子很大。'],
      ['Je préfère cet appareil-là.', '我更喜欢那一台设备。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '重音代词', zh: 'Les pronoms toniques',
    f: 'moi / toi / lui / elle / nous / vous / eux / elles',
    p: [
      '重音代词用来强调人或做介词宾语，不能单独作主语。',
      '常见场合：回答「是谁」时单独用（Qui ? — Moi.），或者跟介词连用（avec moi、pour toi、chez lui）。',
      '它还能和主语代词搭配加强语气： moi, je… / lui, il…，中文常译成「我嘛……」。',
    ],
    ex: [
      ['Tu viens avec moi ?', '你和我一起去吗？'],
      ['Moi, je préfère le thé.', '我嘛，我更喜欢茶。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '地点介词', zh: 'Les prépositions de lieu',
    f: 'à / en / dans / sur / sous / chez / au / aux',
    p: [
      'à 表示在某人某处或去某地：à Paris、à l\'école。dans 强调「在……里面」：dans la maison。',
      ' chez 后面接人：chez Marie（在玛丽家）、chez le médecin（在医生那儿）。',
      'à + le 缩合成 au，à + les 缩合成 aux：je vais au marché、il habite aux États-Unis。',
    ],
    ex: [
      ['Je suis à la banque, je reviens dans dix minutes.', '我在银行，十分钟回来。'],
      ['Les clés sont sur la table.', '钥匙在桌上。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '时间介词', zh: 'Les prépositions de temps',
    f: 'à / en / de…à… / depuis / pour',
    p: [
      '具体时刻用 à：à huit heures、à midi。月份、年份、季节用 en：en janvier、en 2024、en été。',
      'depuis 表示「从……以来一直」，用于延续到现在的动作：J\'habite ici depuis 2020.',
      'il y a 表示「多久以前」，动作已经结束：Je suis arrivé il y a deux jours.',
    ],
    ex: [
      ['Le rendez-vous est à quinze heures.', '预约在下午三点。'],
      ['J\'apprends le français depuis six mois.', '我学法语六个月了。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '数量表达', zh: 'Les expressions de quantité',
    f: 'beaucoup de / un peu de / trop de / assez de + nom',
    p: [
      '数量短语后面接名词时，要用 de 而非 des：beaucoup de livres、un peu d\'eau。',
      'beaucoup de（很多）、un peu de（一点）、trop de（太多）、assez de（足够）都是不变的短语。',
      '表示「好几个」可以用 plusieurs + 名词（不加 de）：plusieurs personnes.',
    ],
    ex: [
      ['J\'ai beaucoup de travail aujourd\'hui.', '我今天有很多工作。'],
      ['Il y a trop de monde dans le métro.', '地铁里人太多了。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '形容词性数配合', zh: 'L\'accord de l\'adjectif',
    f: 'adj. + nom → -e (fém.) / -s (plur.) / -es (fém. pl.)',
    p: [
      '形容词必须和它修饰的名词在性别和数上一致：阳性加 -s 变复数，阴性加 -e，阴性复数加 -es。',
      'petit → petite → petits → petites。这个规则适用于绝大多数形容词。',
      '以 -eux 结尾的阳性形容词变阴性是 -euse（heureux → heureuse），以 -if 结尾变 -ive（sportif → sportive）。',
    ],
    ex: [
      ['Une petite fille heureuse.', '一个快乐的小女孩。'],
      ['Ce sont des étudiants sérieux.', '这些是用功的学生。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '名词复数', zh: 'Le pluriel des noms',
    f: 'nom + -s  →  des amis, des maisons',
    p: [
      '名词变复数一般在词尾加 -s，而且这个 -s 不发音：un ami → des amis。',
      '以 -al 结尾的名词多数变 -aux：un cheval → des chevaux；以 -eau 结尾的直接加 -s：un bateau → des bateaux。',
      '以 -s、-x、-z 结尾的名词复数形式不变：un prix → des prix。',
    ],
    ex: [
      ['J\'ai deux frères et trois sœurs.', '我有两个兄弟和三个姐妹。'],
      ['Des maisons et des jardins.', '房子和花园。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '近过去时', zh: 'Le passé récent',
    f: 'venir (conjugué) + de + infinitif',
    p: [
      '用 venir 的现在时 + de + 动词原形，表示「刚刚做完」：Je viens de manger.（我刚吃完。）',
      'de 在元音前要缩写成 d\'：Il vient d\'arriver.',
      '它和 futur proche（aller + 原形）是一对，一个说刚过去，一个说马上要发生。',
    ],
    ex: [
      ['Je viens de recevoir un message.', '我刚收到一条消息。'],
      ['Elle vient de partir, tu l\'as manquée.', '她刚走，你错过了。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '命令式', zh: 'L\'impératif',
    f: 'tu / nous / vous 三身：parle / parlons / parlez',
    p: [
      '命令式只有 tu、nous、vous 三个人称，没有主语：Regarde ! / Allons-y ! / Écoutez !',
      '-er 动词的命令式直接去掉主语，用现在时的词干。être 和 avoir 是不规则：sois / soyons / soyez；aie / ayons / ayez。',
      '否定命令式把 ne...pas 包住动词：Ne fume pas ici. / Ne vous inquiétez pas.',
    ],
    ex: [
      ['Ouvre la porte, s\'il te plaît.', '请把门打开。'],
      ['Ne t\'inquiète pas, ça va aller.', '别担心，会没事的。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '代词式动词', zh: 'Les verbes pronominaux',
    f: 'se + verbe  →  je me lève, tu te lèves, il se lève',
    p: [
      '代词式动词的代词 se 要随主语变化：me / te / se / nous / vous / se。',
      '这类动词表达「自己对自己做」或互相的动作：se laver（洗漱）、se lever（起床）、s\'appeler（叫……名字）。',
      '否定时代词放在 ne 后面：Je ne me sens pas bien.（我不太舒服。）',
    ],
    ex: [
      ['Je me lève à sept heures tous les jours.', '我每天七点起床。'],
      ['Elle s\'appelle Sophie.', '她叫索菲。'],
    ],
    audio: '',
  },
  {
    lv: 'A1', t: '常用不规则动词', zh: 'Les verbes irréguliers fréquents',
    f: 'aller: vais / vas / va  ·  venir: viens / viens / vient',
    p: [
      'aller（去）和 venir（来）是最高频的不规则动词，必须整背：je vais、tu vas、il va、nous allons、vous allez、ils vont。',
      'faire（做）也很不规则：je fais、tu fais、il fait、nous faisons、vous faites、ils font。',
      '这两组动词还要和 aller + 原形（近将来）、venir de + 原形（近过去）搭配使用，所以优先记牢。',
    ],
    ex: [
      ['Je vais à l\'université en métro.', '我坐地铁去大学。'],
      ['Viens ici, s\'il te plaît.', '请到这儿来。'],
    ],
    audio: '',
  },

  /* ==================== A2 ==================== */
  {
    lv: 'A2', t: '近将来时', zh: 'Le futur proche',
    f: 'futur proche = Ob. + aller (conjugué) + v.inf.',
    p: [
      '用 aller 的现在时 + 动词原形，表示马上要发生的事。口语里比简单将来时常用得多。',
      '主语是 je 时用 je vais，tu vas，il / elle va，nous allons，vous allez，ils / elles vont。',
      '否定时把否定词放在 aller 后面：Je ne vais pas partir.（我不是要走）——助动词只跟否定词走。',
    ],
    ex: [
      ['Je vais partir dans cinq minutes.', '我五分钟后就出发。'],
      ['Nous allons manger au restaurant.', '我们要去餐厅吃饭。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '复合过去时', zh: 'Le passé composé',
    f: 'passé composé = avoir/être (conjugué) + participe passé',
    p: [
      '助动词 avoir 或 être 的现在时 + 过去分词。这是法语最常用的过去时。',
      '绝大多数动词用 avoir；表示移动和状态变化的 14 个动词（aller, venir, partir, arriver, entrer, sortir, monter, descendre, rester, tomber, naître, mourir, passer, retourner）用 être。',
      '用 être 的动词，过去分词要和主语保持性数一致：elle est partie / ils sont partis / elle est partie（阴性）。',
    ],
    ex: [
      ['Elle est partie hier. / J\'ai mangé une pomme.', '她昨天走了。/ 我吃了一个苹果。'],
      ['Nous sommes arrivés en retard.', '我们迟到了。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '代词 y 与 en', zh: 'Les pronoms y et en',
    f: 'y = à + lieu / chose   |   en = de + nom / quantité',
    p: [
      'y 替代「à + 地点或事物」，en 替代「de + 名词」或表示数量。两者都放在动词前面。',
      'y 单独用时是「去那里」；en 单独用时是「有那个数量」。',
      '代词放在动词前，但若动词前已经有省定冠词或不定冠词，de 要收缩成 y / en：Je vais au café → J\'y vais。',
    ],
    ex: [
      ['— Tu vas à Paris ? — J\'y vais demain.', '—你去巴黎吗？—我明天去那儿。'],
      ['— Tu as des frères ? — J\'en ai deux.', '—你有兄弟吗？—我有两个。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '部分冠词与 de 代替 des', zh: 'Les articles partitifs',
    f: 'partitif = du / de la / de l\'  +  de (après la négation)',
    p: [
      '部分冠词用于不可数名词，表示「一部分」：du pain（一些面包）、de l\'eau（一些水）、du fromage。',
      '否定句里部分冠词一律变成 de：C\'est du café → Ce n\'est pas de café。',
      '泛指用法也用 de：Je mange de la viande.（我吃肉，不特指哪一块）',
    ],
    ex: [
      ['Je voudrais du café et de l\'eau.', '我想要一些咖啡和一些水。'],
      ['Il ne boit pas de vin.', '他不喝葡萄酒。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '简单将来时', zh: 'Le futur simple',
    f: 'futur simple = inf. + terminaisons (ai / as / a / ons / ez / ont)',
    p: [
      '在动词原形后加将来词尾：-ai, -as, -a, -ons, -ez, -ont。几乎所有动词都这么变，avoir 和 être 是唯一的例外。',
      'avoir → j\'aurai, tu auras, il aura… / être → je serai, tu seras, il sera…',
      '简单将来时表示将要发生的事，也可以表示猜测（Ça sera trois euros. 准是三欧元）和礼貌语气（Vous attendrez ici. 请在这儿等）。',
    ],
    ex: [
      ['Demain, je travaillerai à huis.', '明天我会在家工作。'],
      ['Il pleuvra cet après-midi.', '今天下午会下雨。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '未完成过去时', zh: 'L\'imparfait',
    f: 'imparfait = nous (présent) -ons + ais/ais/ait/ions/iez/aient',
    p: [
      '词干取现在时 nous 形式去掉 -ons，再加词尾 -ais、-ais、-ait、-ions、-iez、-aient。只有 être 例外，词干是 ét-。',
      '它表示过去的习惯、持续状态或背景描写：Quand j\'étais petit, je jouais souvent dehors.',
      '和复合过去时分工：imparfait 铺背景、写习惯，passé composé 讲具体发生的事件。这是 A2 最核心的难点。',
    ],
    ex: [
      ['Il faisait beau et les oiseaux chantaient.', '天气晴好，鸟儿在歌唱。'],
      ['Je lisais quand le téléphone a sonné.', '我正看书的时候电话响了。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: 'imparfait 与 passé composé 的对比', zh: 'Imparfait ou passé composé ?',
    f: 'imparfait = 背景/习惯  |  passé composé = 事件/动作',
    p: [
      '同一个句子里两种过去时经常同时出现：imparfait 交代当时的情形，passé composé 说突然发生的事。',
      '表示「正在做……这时……」：Je dormais quand il est entré.（我正睡着，这时他进来了。）',
      '有明确次数、时间长度且动作完成时，用 passé composé：J\'ai visité trois musées hier.',
    ],
    ex: [
      ['Je marchais dans la rue quand j\'ai vu Marie.', '我走在街上时看见了玛丽。'],
      ['Quand j\'étais étudiant, je travaillais le soir.', '我当学生时，晚上打工。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '宾语代词', zh: 'Les pronoms objets (COD / COI)',
    f: 'COD: me/te/le/la/nous/vous/les  ·  COI: me/te/lui/nous/vous/leur',
    p: [
      '直接宾语代词（COD）代替动词后面的直接宾语：Je vois Marie → Je la vois. 放在动词前面。',
      '间接宾语代词（COI）代替 à + 人：Je parle à Marie → Je lui parle. lui 和 leur 不分性别。',
      '两者同时出现时，顺序是 me/te/nous/vous → le/la/les → lui/leur：Il me le donne.（他把它给我。）',
    ],
    ex: [
      ['Tu connais Paul ? — Oui, je le connais bien.', '你认识保罗吗？——认识，我很了解他。'],
      ['J\'ai téléphoné à mes parents, je leur ai parlé longtemps.', '我给父母打了电话，跟他们聊了很久。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '关系代词', zh: 'Les pronoms relatifs',
    f: 'qui (sujet) / que (COD) / où (lieu) / dont (de)',
    p: [
      'qui 在从句里作主语：l\'homme qui parle（说话的那个人）。que 作直接宾语：le livre que je lis（我读的那本书）。',
      'où 代替地点或时间：la ville où j\'habite（我住的城市）、le jour où…（……的那一天）。',
      'dont 代替 de + 名词，常和 parler、avoir besoin 等搭配：le sujet dont je parle（我谈的话题）。',
    ],
    ex: [
      ['C\'est la femme qui habite en face.', '就是住在对面那位女士。'],
      ['Voilà le livre dont je t\'ai parlé.', '这就是我跟你说过的那本书。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '比较级与最高级', zh: 'Les comparatifs et les superlatifs',
    f: 'plus / moins / aussi + adj. + que  |  le plus + adj.',
    p: [
      '比较级：plus...que（比……更）、moins...que（不如）、aussi...que（和……一样）：Ce livre est plus intéressant que l\'autre.',
      '最高级在形容词前加 le / la / les plus（或 moins）：C\'est le meilleur restaurant de la ville.',
      'bon 的比较级是不规则 mieux，最高级是 le meilleur；bien 的比较级也是 mieux。',
    ],
    ex: [
      ['Il travaille plus vite que moi.', '他工作比我快。'],
      ['C\'est la plus belle ville que j\'aie jamais vue.', '这是我见过最美的城市。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '条件式现在时', zh: 'Le conditionnel présent',
    f: 'futur simple 词干 + imparfait 词尾 (ais/ais/ait/ions/iez/aient)',
    p: [
      '条件式常用在礼貌请求：Je voudrais un café.（我想要一杯咖啡。）比 Je veux 委婉得多。',
      '也用来表达愿望、建议和假设：Tu devrais dormir.（你该睡觉了。）',
      '词干和简单将来时一样，只是词尾换成未完成过去时的那套。',
    ],
    ex: [
      ['Je voudrais réserver une chambre pour deux nuits.', '我想订一个住两晚的房间。'],
      ['Tu devrais voir un médecin.', '你该去看看医生。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: 'si 引导的条件句', zh: 'La phrase avec si',
    f: 'si + présent → présent/futur  |  si + imparfait → conditionnel',
    p: [
      '真实条件：si + 现在时，主句用现在时或简单将来时。Si tu veux, je t\'aide. / Si tu viens, je serai content.',
      '假设条件：si + 未完成过去时，主句用条件式现在时。Si j\'avais le temps, je viendrais.',
      '最关键的一条：si 后面永远不能直接跟将来时或条件式，这是中国学生最容易犯的错。',
    ],
    ex: [
      ['Si tu as faim, il y a du pain.', '如果你饿了，那儿有面包。'],
      ['Si je gagnais au loto, je ferais le tour du monde.', '要是中了彩票，我就去环游世界。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '主有代词与指示代词', zh: 'Les pronoms possessifs et démonstratifs',
    f: 'le mien/le tien/le sien…  |  celui/celle/ceux/celles',
    p: [
      '主有代词代替「我的某物」：C\'est mon livre → C\'est le mien. 形式随被代替物的性别数变化：le mien / la mienne / les miens。',
      '指示代词 celui / celle / ceux / celles 用来指代前面提到的名词，避免重复。',
      '后面常跟 -ci、-là 或关系从句：Celui que je préfère est ici.（我更喜欢的那个在这儿。）',
    ],
    ex: [
      ['Ton café est froid, le mien est encore chaud.', '你的咖啡凉了，我的还热着。'],
      ['Ces photos sont belles, celles-là surtout.', '这些照片很漂亮，尤其是那几张。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '泛指词', zh: 'Les indéfinis',
    f: 'quelque(s) / plusieurs / tous / chacun / rien / personne',
    p: [
      'quelque 表示「某个」，复数 quelques 表示「几个」：quelques amis。plusieurs 表示「好几个」。',
      'tout / toute / tous / toutes 表示「所有的」，也随性别数变化：tous les jours、toute la journée。',
      'rien（没有什么）和 personne（没有人）是不定代词，作主语时要加 ne 与动词配合：Rien ne presse.',
    ],
    ex: [
      ['J\'ai invité plusieurs amis ce soir.', '我今晚请了好几个朋友。'],
      ['Tout va bien, ne t\'inquiète pas.', '一切都好，别担心。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '副词', zh: 'Les adverbes',
    f: 'adj. + -ment  →  lent → lentement',
    p: [
      '法语副词通常由形容词加 -ment 构成：lent → lentement、clair → clairement。',
      '以 -e 结尾的形容词直接加 -ment：facile → facilement；以 -ant/-ent 结尾的变成 -amment/-emment：constant → constamment。',
      '有些副词是不规则的：bien、mal、vite、much（beaucoup）。副词修饰动词，一般放在动词后面。',
    ],
    ex: [
      ['Il parle lentement pour que je comprenne.', '他慢慢说，好让我听懂。'],
      ['Elle a fini facilement l\'exercice.', '她轻松完成了练习。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '疑问词', zh: 'Les mots interrogatifs',
    f: 'qui / que / où / quand / pourquoi / comment / combien',
    p: [
      'qui 问人（谁），que 问物（什么），où 问地点（哪里），quand 问时间（何时）。',
      'pourquoi 问原因（为什么），回答常用 parce que；comment 问方式（怎样）；combien 问数量（多少）。',
      '疑问词可以放在句首配合倒装：Où vas-tu ? 也可以直接接 est-ce que：Où est-ce que tu vas ?',
    ],
    ex: [
      ['Pourquoi es-tu en retard ? — Parce que le train a été supprimé.', '你为什么迟到？——因为火车取消了。'],
      ['Combien coûte ce billet ?', '这张票多少钱？'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '引出原因与结果', zh: 'Exprimer la cause et la conséquence',
    f: 'parce que / car (cause)  |  donc / alors (conséquence)',
    p: [
      'parce que 后面接完整的句子，口语里最常用：Je reste parce qu\'il pleut. car 更书面。',
      '表示结果用 donc（因此）或 alors（那么）：Il pleut, donc je reste à la maison.',
      '注意 parce que 和 parce qu\'（元音前缩写）的写法，以及句子之间用逗号断开。',
    ],
    ex: [
      ['Je suis content parce que tu es là.', '我很高兴，因为你在这儿。'],
      ['Il était tard, alors nous sommes rentrés.', '时间晚了，于是我们回去了。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '代词式动词的复合过去时', zh: 'Les verbes pronominaux au passé composé',
    f: 'être + participe passé (accord avec le sujet)',
    p: [
      '所有代词式动词的复合过去时都用 être 作助动词：je me suis levé(e)、elle s\'est lavée。',
      '过去分词要和主语性数配合：elle s\'est levée、ils se sont levés。',
      '否定形式是 ne pas s\'être + 分词：Je ne me suis pas bien reposé.',
    ],
    ex: [
      ['Je me suis réveillé à six heures ce matin.', '我今天早上六点醒来。'],
      ['Elles se sont bien amusées à la fête.', '她们在聚会上玩得很开心。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '使役结构 faire + 原形', zh: 'La structure causative faire + infinitif',
    f: 'faire + infinitif  →  faire réparer sa voiture',
    p: [
      'faire + 动词原形表示「让别人做某事」或「请人做」：Je fais réparer ma voiture.（我让人修车。）',
      'faire 后面的原形永远不变位，动作的执行者可以不写出来。',
      '常见搭配：se faire couper les cheveux（剪头发）、faire venir quelqu\'un（叫人来）。',
    ],
    ex: [
      ['Je vais me faire couper les cheveux demain.', '我明天要去剪头发。'],
      ['Elle a fait préparer un gâteau pour son fils.', '她让人给儿子准备了一个蛋糕。'],
    ],
    audio: '',
  },
  {
    lv: 'A2', t: '过去分词的配合', zh: 'L\'accord du participe passé',
    f: 'avoir + COD placé avant → participe passé accordé',
    p: [
      '用 avoir 的复合过去时，过去分词一般不变：J\'ai mangé une pomme.',
      '但如果直接宾语放在动词前面，过去分词要和这个宾语性数配合：La pomme que j\'ai mangée.',
      '用 être 的动词（含所有代词式动词），过去分词直接和主语配合：Elle est partie、ils sont arrivés.',
    ],
    ex: [
      ['Les lettres que j\'ai écrites sont sur la table.', '我写的那些信在桌上。'],
      ['Elle est allée à Lyon la semaine dernière.', '她上周去了里昂。'],
    ],
    audio: '',
  },

  /* ==================== B1 ==================== */
  {
    lv: 'B1', t: '虚拟式', zh: 'Le subjonctif',
    f: 'subjonctif = que + subjonctif  ( subj. de être: sois / soit / soyons )',
    p: [
      '虚拟式用于表达愿望、情感、怀疑、建议，以及某些固定搭配（Il faut que…, il vaut mieux que…）。',
      '只有 avoir 和 être 有不规则形式，其他动词一律取第三人称单数（parler → qu\'il parle），这是最容易上手的规则。',
      '现在时词尾：que je sois, que tu sois, qu\'il soit, que nous soyons, que vous soyez, qu\'ils soient。',
    ],
    ex: [
      ['Il faut que tu partes maintenant.', '你现在必须走了。'],
      ['Je veux que tu sois là.', '我希望你在那儿。'],
    ],
    audio: '',
  },
  {
    lv: 'B1', t: '条件式（现在时）', zh: 'Le conditionnel présent',
    f: 'conditionnel = inf. + terminaisons (ais / ais / ait / ions / iez / aient)',
    p: [
      '表示假设、礼貌请求或委婉表达，也是 si 引导的条件句（第三步）所用的时态。',
      '词尾：-ais, -ais, -ait, -ions, -iez, -aient。avoir → j\'aurais；être → je serais。',
      '条件式常和 si 一起用：如果主句用条件式，从句用简单过去时：Si j\'avais le temps, je viendrais.',
    ],
    ex: [
      ['Je voudrais un café, s\'il vous plaît.', '我想要一杯咖啡，谢谢。'],
      ['Si j\'étais riche, j\'achèterais une maison.', '如果我有钱，我就买房子了。'],
    ],
    audio: '',
  },
  {
    lv: 'B1', t: '复合过去时的先过去时', zh: 'L\'antériorité',
    f: 'plus-que-parfait = avoir/être (imparfait) + participe passé',
    p: [
      '表示「过去的过去」，用来交代另一个过去动作之前就已完成的事。',
      '助动词用未完成过去时（avais / étais）+ 过去分词。',
      '常见搭配是 si + plus-que-parfait + conditionnel：Si j\'avais su, je ne serais pas venu.（早知道的话我就不来了。）',
    ],
    ex: [
      ['Quand je suis arrivé, le train était déjà parti.', '我到的时候，火车已经开走了。'],
      ['Elle avait fini ses études avant de partir.', '她出发前就完成了学业。'],
    ],
    audio: '',
  },
  {
    lv: 'B1', t: '关系代词', zh: 'Les pronoms relatifs',
    f: 'qui (suj.) / que (obj.) / où (lieu) / dont (de) / lequel (après prép.)',
    p: [
      'qui 作主语、que 作宾语，où 代替 à + 地点，dont 代替 de + 名词。',
      '关系代词要和它所代替的名词保持阴阳性数：la femme que j\'ai vue / le livre que j\'ai lu。',
      'dont 可以代替 de + 名词：le pays dont je parle（我谈论的那个国家）。',
    ],
    ex: [
      ['C\'est un ami qui habite à Lyon.', '这是一个住在里昂的朋友。'],
      ['La ville où je travaille est très grande.', '我工作的城市非常大。'],
    ],
    audio: '',
  },
  {
    lv: 'B1', t: ' impersonal 表达与 il y a', zh: 'Les constructions impersonnelles',
    f: 'il y a (q.q.c.)  |  il est / c\'est + adj.',
    p: [
      'il y a 表示「有」：后面跟单数或复数名词都可以，不区分数量。Il y a un problème. / Il y a des problèmes.',
      'il est（c\'est）后面接形容词或名词：Il est important de … / C\'est mon père.',
      '很多动词可以用作 impersonal：il faut, il pleut, il neige, il reste, il arrive que…',
    ],
    ex: [
      ['Il y a beaucoup de monde au marché.', '市场上有很多人。'],
      ['Il faut réserver une table.', '必须订一张桌子。'],
    ],
    audio: '',
  },

  /* ==================== B2 ==================== */
  {
    lv: 'B2', t: '副词性代词', zh: 'Les pronoms adverbiaux',
    f: 'y / en / z + place avant le verbe (excepté en tête de phrase)',
    p: [
      'y 和 en 之外，法语还有一批只能作状语的代词：z（à + le）、y（à + 词）、en（de + 词）、lui、leur、moi、toi、nous、vous、soi。',
      '它们一般放在动词前；如果放在句首，后面必须跟一个代词宾语：Moi, je ne veux pas. → Je ne veux pas moi.',
      'en 还可以代替不定代词：ça / cela / ce。J\'en pense beaucoup.（我很重视这件事。）',
    ],
    ex: [
      ['Je pense à toi. / J\'y pense tout le temps.', '我想着你。/ 我一直在想这件事。'],
      ['C\'est une bonne idée. J\'en suis convaincu.', '这是个好主意。我深信如此。'],
    ],
    audio: '',
  },
  {
    lv: 'B2', t: '分词结构', zh: 'Le participe suivi / le participe passé',
    f: 'en + participe présent  |  (être/avoir) + participe passé',
    p: [
      '分词短语在句中起状语作用，说明伴随动作或原因。分词本身要和主语有逻辑主语关系。',
      '现在分词（participe présent）表示同时进行：En chantant, elle sourit.（她一边唱一边笑。）',
      '过去分词独立使用（复合过去时之外）表示被动或状态：Une porte fermée. / Photographié par moi.',
    ],
    ex: [
      ['En arrivant, j\'ai vu la mer.', '我到的时候看见了海。'],
      ['Compris ! / Merci pour votre aide.', '明白了！/ 谢谢你的帮助。'],
    ],
    audio: '',
  },
  {
    lv: 'B2', t: '间接引语', zh: 'Le discours indirect',
    f: 'discours indirect = (que) + subjonctif / indicatif + temps ajusté',
    p: [
      '把直接引语变成间接引语：1) 去掉引号；2) 加 que / de / si 等连接词；3) 时态配合（现在时→过去时，未完成过去时→条件式）。',
      '疑问句变成间接疑问句时不再用问号，语序改成陈述句：Tu viens où ? → Il m\'a demandé d\'où je venais.',
      '常见的引导词：il dit que, il demande si, il explique que / pourquoi / comment, il répète que.',
    ],
    ex: [
      ['« Je pars demain » → Il a dit qu\'il partait demain.', '「我明天走」→ 他说他明天走。'],
      ['« Quand arrives-tu ? » → Elle m\'a demandé quand j\'arrivais.', '「你什么时候到？」→ 她问我什么时候到。'],
    ],
    audio: '',
  },
  {
    lv: 'B2', t: '让步与双重否定', zh: 'La concession et la double négation',
    f: 'bien que + subjonctif  |  ne ... pas ...  |  ne ... rien / personne / jamais',
    p: [
      '让步用 bien que + 虚拟式（尽管），ou bien que + 虚拟式，toujours est-il que + 直陈式（尽管如此）。',
      '双重否定表示肯定：ne…pas（不）、ne…jamais（从不）、ne…rien（什么也没有）、ne…personne（谁也不）、ne…plus（不再）。',
      '注意 ne 放在动词前，pas 放在动词后：Je ne comprends pas. / Il ne dit rien.',
    ],
    ex: [
      ['Bien qu\'il soit fatigué, il continue à travailler.', '尽管他很累，他还在继续工作。'],
      ['Je ne comprends rien à cette leçon.', '这一课我一点也听不懂。'],
    ],
    audio: '',
  },
  {
    lv: 'B2', t: '过去分词的两种用法与被动式', zh: 'Le passif et le participe passé',
    f: 'passif = être (conjugué) + participe passé  ( + par l\'agent )',
    p: [
      '被动语态用 être 的现在时 + 过去分词，施动者用 par 引出。',
      '不及物动词（所有形式）没有被动式，这一点很关键：arriver, partir, venir 等不能变成被动。',
      '过去分词还用于复合时态和半被动式（être + 过去分词表示状态）：La porte est fermée. / La table est en bois.（用 en 而不是 par。）',
    ],
    ex: [
      ['Ce livre a été écrit par Victor Hugo.', '这本书是维克多·雨果写的。'],
      ['La porte est fermée à clé.', '门被锁上了。'],
    ],
    audio: '',
  },
]

/* V1.1.4 内容扩充：为每条语法点的例句补 exAudio 占位。
   exAudio 与 ex 一一对应，每条例句一个可播放音频（TTS 先填，教师后期可逐句重录覆盖）。
   本地兜底值为空字符串；云端 grammar_points 里的真实 fileID 会覆盖它。 */
GRAMMAR_DEMO.forEach((g) => {
  if (!Array.isArray(g.exAudio)) {
    g.exAudio = (g.ex || []).map(() => '')
  }
})

module.exports = { GRAMMAR_DEMO }
