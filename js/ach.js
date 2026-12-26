/* ============================================================
   ach.js — 成就
   ------------------------------------------------------------
   成就不是奖励。是这间店替你记下的一句「你确实到过这里」。
   分成四类：摸（动手）、看（读完）、通（走完）、疯（不必如此）。

   每条都挂着真实的动作，不挂进度条：
     摸  ——  手在某样东西上停过
     看  ——  眼睛在某段字上停过
     通  ——  一条路走到了头
     疯  ——  没人要求你做，你还是做了

   本周目的记在 State.ach 里，跟着存档走；
   历来的另记一份，删档也不清 —— 那是你，不是这一局。
   ============================================================ */
(function (global) {
  'use strict';

  const LS = 'code_echo_ach_v1';

  const LIST = [
    {
      id: 'rush', cat: '疯', at: '序章 · 那二十秒',
      name: '急也没用', desc: '点了第一百下。声音没变，屏幕没变，你还是点完了。',
      hint: '黑暗里，点满一百下。',
    },
    {
      id: 'steady', cat: '摸', at: '第一章 · 机箱',
      name: '手很稳', desc: '四个角，一颗一颗松开。手一次没抖。',
      hint: '撬开机箱，别去碰那块很小的地方。',
    },
    {
      id: 'uv', cat: '摸', at: '第一章 · 键盘',
      name: '紫 光', desc: '把灯举到键盘上。指纹浮出来，像退潮后留在石头上的水痕。',
      hint: '那把锁，得用紫光灯照着开。',
    },
    {
      id: 'print', cat: '看', at: '第一章 · 旧系统',
      name: '一 页 纸', desc: '从一台九八年的机器里，把自己打印了出来。',
      hint: '在旧系统里右键，选「打印」。',
    },
    {
      id: 'balance', cat: '摸', at: '第二章 · 天平',
      name: '一 斤 八 两', desc: '愿望放一边，石头放另一边。天平认了这个数。',
      hint: '天平上，把该放的那块石头放上去。',
    },
    {
      id: 'soul', cat: '看', at: '第二章 · 叫魂',
      name: '应 声', desc: '叫了七声，七声都应了。最后那一声，你没敢应。',
      hint: '叫魂，一声都别叫错。',
    },
    {
      id: 'wall', cat: '看', at: '第四章 · 渲染层',
      name: '墙 后', desc: '你把墙挪开。它一直站在那儿，只是没有层。',
      hint: '在检查器里，把那面墙的层级改掉。',
    },
    {
      id: 'root37', cat: '通', at: '第五章 · 名单',
      name: '第三十六个', desc: '三十七行。第三十七行原本没有名字，现在有了。',
      hint: '第五章，认下空着的那一行。',
    },
    {
      id: 'cards', cat: '通', at: '贯穿 · 票根',
      name: '九 张 票 根', desc: '九道门，九张票，一个不缺。边角都磨圆了。',
      hint: '九章，章章进门。',
    },
    {
      id: 'box', cat: '摸', at: '木箱 · 柜台底下',
      name: '六 件 旧 物', desc: '木箱见底了。六个人丢下的东西，都修好了。',
      hint: '柜台底下那只木箱（Y），六件全修好。',
    },
    {
      id: 'six', cat: '通', at: '未竟 · 七件',
      name: '七 件 未 竟', desc: '七个人把没走完的事押在这儿。你都替他们收了尾。',
      hint: '档案册 · 未竟，七件事全做完。',
    },
    {
      id: 'mem35', cat: '看', at: '里间 · 三十五段',
      name: '三 十 五 段', desc: '读到最后一个，你已经记不住自己的了。',
      hint: '里间，三十五段记忆全读完。',
    },
    {
      id: 'duel', cat: '通', at: '对局 · 柜台',
      name: '七 局', desc: '他输第七次的时候笑了笑，说下一次换他学你。',
      hint: '对局，连赢七场。',
    },
    {
      id: 'night', cat: '看', at: '守夜 · 打烊以后',
      name: '七 则', desc: '灯灭以后，这条街才开始讲它原来的名字。',
      hint: '守夜，七则全听完。',
    },
    {
      id: 'speed', cat: '疯', at: '全程 · 一小时',
      name: '一 小 时', desc: '从登录到最后一页，没超过一个钟头。你舍不得停。',
      hint: '一小时之内走到终章。',
    },
    {
      id: 'ends', cat: '通', at: '结局册',
      name: '全 部 出 口', desc: '每个出口都走过一遍，才发现门是同一扇。',
      hint: '把结局册集齐。',
    },

    /* ===== 加押：核验通过以后，他才推过来的那张纸 ===== */
    {
      id: 'payname', cat: '疯', at: '核验 · 加押',
      name: '把 名 字 押 了', desc: '登记簿上那一行，只剩一个号码。',
      hint: '记忆通过核验以后，接下那张加押的纸，选「押一个名字」。',
    },
    {
      id: 'nopay', cat: '通', at: '核验 · 加押',
      name: '两 次 都 推 回 去', desc: '他推来两次，你推回去两次。抽屉合上时慢了一点。',
      hint: '加押的纸推来两次，两次都选「够了」。',
    },
    {
      id: 'beg', cat: '疯', at: '核验 · 不通过时',
      name: '求 过 一 次', desc: '凭证给你了，章没盖。门会开。',
      hint: '核验没通过时，拿一件别人押下的东西，换它过。',
    },

    /* ===== 代码层：自己写的，它真的跑 ===== */
    {
      id: 'edit', cat: '摸', at: '代码层 · 编辑器',
      name: '按 了 回 车', desc: '你自己写的，它真的跑了。',
      hint: '在编辑器里运行一次代码。',
    },
    {
      id: 'selfdel', cat: '疯', at: '代码层 · deleteNode',
      name: '删 掉 自 己', desc: '这是唯一一个，别人没法替你复核的选择。',
      hint: "运行 deleteNode('player')。",
    },
    {
      id: 'alldel', cat: '疯', at: '代码层 · deleteAllNodes',
      name: '归 零', desc: '你清空了世界。它留了你脚下那一格，作为记号。',
      hint: '运行 deleteAllNodes()。',
    },
    {
      id: 'newworld', cat: '疯', at: '代码层 · generateWorld',
      name: '造 一 个', desc: '你提的第一个要求，是一扇窗。',
      hint: '运行 generateWorld()。',
    },
    {
      id: 'reboot', cat: '疯', at: '代码层 · restart',
      name: '掀 桌 子', desc: '你赢了，什么都没改变。但它记住你会掀桌子。',
      hint: '运行 restart()。',
    },
    {
      id: 'teach', cat: '疯', at: '代码层 · learn',
      name: '教 会 它 舍 不 得', desc: '它学会了把东西挪到一边，不去看。',
      hint: '运行 learn()。',
    },
    {
      id: 'printsrc', cat: '疯', at: '代码层 · 打印',
      name: '读 自 己 的 源 码', desc: '最下面那行注释，不在你写的代码里。',
      hint: '在编辑器里打印 document.body.innerHTML。',
    },

    /* ===== 看过的 ===== */
    {
      id: 'readall', cat: '看', at: '里间 · 三十五份日志',
      name: '全 都 读 完', desc: '三十五个人，没有一个是为了读完才来的。',
      hint: '把三十五份日志从头读到尾。',
    },
    {
      id: 'copy7', cat: '看', at: '里间 · 第七号',
      name: '一 字 不 差', desc: '连他写错划掉的那个字，你也念了。',
      hint: '照着第七号留下的记忆，一字不差地复刻一遍。',
    },

    /* ===== 走完的 ===== */
    {
      id: 'duty7', cat: '通', at: '当班 · 七笔',
      name: '七 笔', desc: '七个名字，七张纸。你都办完了。',
      hint: '最后一班里，把七个人都办完。',
    },
    {
      id: 'seat', cat: '通', at: '当班 · 第七位',
      name: '把 位 子 让 出 去', desc: '你从柜台里出来了，成了第一个坐在外面等的人。',
      hint: '最后一班的第七位进来时，把椅子让给他。',
    },
    {
      id: 'end5', cat: '通', at: '结局册 · 五',
      name: '五 扇 门', desc: '走过五条路，才知道墙比路多。',
      hint: '抵达五个不同的结局。',
    },
    {
      id: 'end12', cat: '通', at: '结局册 · 十二',
      name: '十 二 扇 门', desc: '一半的出口，都见过了。',
      hint: '抵达十二个不同的结局。',
    },
    {
      id: 'end18', cat: '通', at: '结局册 · 十八',
      name: '十 八 扇 门', desc: '那十八种走法，你都试过。',
      hint: '抵达十八个不同的结局。',
    },

    /* ===== 不必如此 ===== */
    {
      id: 'late', cat: '摸', at: '终章 · 还不想写',
      name: '还 不 想 写', desc: '你把纸推回去，说再想想。灯还够烧一会儿。',
      hint: '在终章的选择面前选「还不想写」，回一次柜台。',
    },
    {
      id: 'knock', cat: '疯', at: '全程 · 往窗外',
      name: '敲 了 三 次 墙', desc: '你确认了墙的存在，也确认了墙外面还有一层墙。',
      hint: '反复试着和游戏外面的世界互动，三次以上。',
    },
    {
      id: 'idle', cat: '疯', at: '终章 · 什么都不做',
      name: '等 灯 灭', desc: '一百二十秒。它替你选了「什么都不做」。',
      hint: '在终章的选择面前，一直不动。',
    },

    /* ===== 岔口：手里拿着什么，眼睛看见什么 ===== */
    {
      id: 'use1', cat: '摸', at: '柜台 · 手里那件',
      name: '认 得 它', desc: '你把手里的东西用在别的东西上。它认得。',
      hint: '从背包里拿起一件东西，去点柜台上的器物。',
    },
    {
      id: 'ashname', cat: '看', at: '柜台 · 水碗',
      name: '半 个 名 字', desc: '灰浮在水面上，散成两笔。一笔断了。',
      hint: '把纸灰倒进水碗。',
    },
    {
      id: 'punch7', cat: '看', at: '柜台 · 旧屏幕',
      name: '工 号 007', desc: '十一天，七个孔，最后只认得一个「停」字。',
      hint: '把打孔的黄纸举到修好的屏幕前。',
    },
    {
      id: 'clock', cat: '通', at: '柜台 · 挂钟',
      name: '让 它 走', desc: '十七年停在三点十三。你给它上了劲，灯矮了一截。',
      hint: '把铜片塞进钟背。',
    },
    {
      id: 'broke', cat: '摸', at: '柜台 · 门',
      name: '不 用 钥 匙', desc: '木头裂开的声音比想的轻。以后这扇门谁都能进。',
      hint: '拿撬棍硬撬那扇门，别用钥匙。',
    },
    {
      id: 'prick', cat: '疯', at: '柜台 · 他',
      name: '渗 出 来 的 是 墨', desc: '你扎了他一下。针眼上没有血。',
      hint: '拿锈钉点他。',
    },
    {
      id: 'papereye', cat: '看', at: '柜台 · 换一只眼',
      name: '另 半 间 屋 子', desc: '名字、墙里、柜台底下、你自己的头顶。四处都看过了。',
      hint: '按 P 换纸的眼睛，把四处都点一遍。',
    },
    {
      id: 'lied', cat: '疯', at: '柜台 · 一句话',
      name: '我 是 来 赎 人 的', desc: '这店里没有赎。可他还是给了你一把钥匙。',
      hint: '对他说一句不是真的话。',
    },
    {
      id: 'claimed', cat: '通', at: '柜台 · 他还记得',
      name: '要 赎 谁', desc: '他记着那句话。你得答一个。',
      hint: '等他把那句话还回来，答「赎谁」。',
    },
    {
      id: 'fill36', cat: '通', at: '柜台 · 第三十六行',
      name: '替 他 写 完', desc: '押品栏有了字。他站起来了一次，又坐回去。',
      hint: '纸眼里看过第 36 张，再选一个填法。',
    },

    /* ===== 旁支：他自己不肯先说，得你问 ===== */
    {
      id: 'draftsend', cat: '疯', at: '序章 · 草稿箱',
      name: '一 封 发 不 出 去 的 信', desc: '地址没有问题。是你已经不在那一头了。',
      hint: '收件箱左边那一栏写着「草稿(1)」。点它，然后按发出去。',
    },
    {
      id: 'draftkeep', cat: '看', at: '序章 · 草稿箱',
      name: '留 着', desc: '右上角那个「1」，一直没有变成 0。',
      hint: '草稿箱里那封信，选「留着」。',
    },
    {
      id: 'fineprint', cat: '看', at: '第一章 · 登记表背面',
      name: '翻 过 来 看 了', desc: '三条。第三条的字迹和上面两条不一样，墨也新。',
      hint: '填表的时候，把纸翻过来。',
    },
    {
      id: 'glue', cat: '摸', at: '第二章 · 撕过的纸',
      name: '粘 回 去', desc: '拼出来的那张脸，眉眼比原来淡，但不歪。',
      hint: '撕过纸人以后，问他「你撕的那几张」。选粘。',
    },
    {
      id: 'letter', cat: '看', at: '第二章 · 三十七封信',
      name: '每 封 都 是 这 三 句', desc: '「写第四句，我怕她当真。」',
      hint: '写过草稿以后，问他要一封念。',
    },
    {
      id: 'zero', cat: '看', at: '第五章 · 名单底下',
      name: '第 000 行', desc: '押品那一栏写着两个字：时间。',
      hint: '第五章名单底下那行小字。',
    },
    {
      id: 'sixdoor', cat: '通', at: '第七章 · 街对面',
      name: '门 牌 06', desc: '门缝底下透出一条光。不亮，像有人点了灯忘了关。',
      hint: '玻璃柜之后，街对面那扇空号的门。',
    },

    /* ===== 拾：六十件旧事、四十四种缠法、一扇没有门牌的门 ===== */
    {
      id: 'egg10', cat: '拾', at: '彩蛋 · 10 / 60',
      name: '十 件 小 事', desc: '十个小东西，你已经见过它们了。店没变，只是变得没那么空了。',
      hint: '点亮十个彩蛋。',
    },
    {
      id: 'egg37', cat: '拾', at: '彩蛋 · 37 / 60',
      name: '三 十 七 件', desc: '三十七是名单少一行的数，也是那扇门的门槛。',
      hint: '点亮三十七个彩蛋。',
    },
    {
      id: 'egg60', cat: '拾', at: '彩蛋 · 60 / 60',
      name: '六 十 件', desc: '六十个都亮了。没有一盏是你为了点它才点的。',
      hint: '点亮全部六十个彩蛋。',
    },
    {
      id: 'eggVis', cat: '拾', at: '彩蛋 · 视觉 1—7',
      name: '亲 眼 见 过', desc: '光标、红鞋、倒符、纸扎的人、香、坏掉的东西、慢半拍的倒影。',
      hint: '视觉类七个彩蛋全点亮。',
    },
    {
      id: 'eggReal', cat: '拾', at: '彩蛋 · 旧闻 8—12',
      name: '五 条 旧 闻', desc: '五件事都记在代码库里。它们原来不叫彩蛋。',
      hint: '旧闻类五个彩蛋全点亮。',
    },
    {
      id: 'eggTaboo', cat: '拾', at: '彩蛋 · 禁忌 13—17',
      name: '五 不', desc: '不该看的、不该应的、不该回的、不该收的、不该照的。你都犯了。',
      hint: '禁忌类五个彩蛋全点亮。',
    },
    {
      id: 'eggSys', cat: '拾', at: '彩蛋 · 系统 18—29',
      name: '系 统 是 你', desc: '角色面板上那一栏，写着你的浏览器指纹。',
      hint: '系统类十二个彩蛋全点亮。',
    },
    {
      id: 'eggPay', cat: '拾', at: '彩蛋 · 致敬 30—50',
      name: '致 过 敬 了', desc: '二十一个。够把一间游戏史的小展厅摆满。',
      hint: '致敬类二十一个彩蛋全点亮。',
    },
    {
      id: 'eggInk', cat: '拾', at: '彩蛋 · 墨韵 51—55',
      name: '墨 韵 五 事', desc: '卷轴里的五种写法，你都见过它们落墨。',
      hint: '墨韵类五个彩蛋全点亮。',
    },
    {
      id: 'eggHid', cat: '拾', at: '彩蛋 · 隐藏 56—60',
      name: '五 件 未 公 开', desc: '清单末尾那五个空位，现在都有名字了。',
      hint: '隐藏类五个彩蛋全点亮。',
    },
    {
      id: 'fus1', cat: '拾', at: '融合 · 第一种',
      name: '缠 上 了', desc: '两件同时在你身上，它们自己打了一个结。',
      hint: '让第一种融合成形。',
    },
    {
      id: 'fus10', cat: '拾', at: '融合 · 十种',
      name: '十 种 缠 法', desc: '十种。它们开始互相找对方了。',
      hint: '让十种融合成形。',
    },
    {
      id: 'fus44', cat: '拾', at: '融合 · 44 / 44',
      name: '万 物 相 缠', desc: '四十四种全成形。六十件旧事再也分不开了。',
      hint: '把四十四种融合全部凑齐。',
    },
    {
      id: 'fusM1', cat: '拾', at: '融合 · M1',
      name: '纸 人 穿 红 鞋', desc: '光标变成了红的。它好像很高兴。',
      hint: '让 #1 纸人光标 与 #2 红绣鞋 缠在一起。',
    },
    {
      id: 'fusM22', cat: '拾', at: '融合 · M22',
      name: '禁 忌 之 夜', desc: '全部禁忌系都在，暗红再也不退了。',
      hint: '先让三重禁忌与五重禁忌成形，再让禁忌之书成形。',
    },
    {
      id: 'fusM23', cat: '拾', at: '融合 · M23',
      name: '服 务 器 关 了', desc: '“无法连接服务器。”这一次不是你的网线。',
      hint: '让地球系彩蛋缠成「地球online崩溃」。',
    },
    {
      id: 'fusM24', cat: '拾', at: '融合 · M24',
      name: '一 间 办 公 室', desc: '致敬系全亮，门后多出一间办公室。',
      hint: '让致敬系十四个彩蛋缠成「GM 的办公室」。',
    },
    {
      id: 'fusM26', cat: '拾', at: '融合 · M26',
      name: '回 响 之 核', desc: '所有记忆汇到一起。它开始动了。',
      hint: '六十个彩蛋全部点亮。',
    },
    {
      id: 'fusM44', cat: '拾', at: '融合 · M44',
      name: '回 响 之 后', desc: '关掉游戏，它还在跑。',
      hint: '带着 #50、#55 和回响之核，让最后一种融合成形。',
    },
    {
      id: 'gmdoor', cat: '通', at: '外典 · GM 的面孔',
      name: '推 开 那 扇 门', desc: '门不在平面图上。门也没有锁。',
      hint: '三样齐了以后，在终章结算页推开那扇门。',
    },
    {
      id: 'gmface', cat: '通', at: '外典 · 已见',
      name: '一 把 空 椅 子', desc: 'GM 的面孔不是一张脸。是一把空椅子。',
      hint: '走完外典「GM 的面孔」。',
    },
    {
      id: 'gmrule', cat: '摸', at: '外典 · 守则 06',
      name: '守 则 第 六 条', desc: '你在 0.10.0-dev 的更新日志里，留下了一行自己的字。',
      hint: '在外典里写一条留给下一间店的守则。',
    },
    {
      id: 'gmsit', cat: '疯', at: '外典 · 椅子',
      name: '你 坐 下 了', desc: '椅子还是温的。屏幕亮起来，等你给下一间店起名。',
      hint: '在外典最后，坐上那把折椅。',
    },
    {
      id: 'gmclose', cat: '摸', at: '外典 · 椅子',
      name: '把 门 带 上', desc: '你把椅子推回桌下。对讲机里，有人轻轻应了一声。',
      hint: '在外典最后，不坐，把门带上。',
    },
    {
      id: 'endReader', cat: '看', at: '结局 · 读者',
      name: '合 上', desc: '这不是你选出来的结局。是那本册子等你等到的。',
      hint: '在走过不止一遍、落点不止一处之后，翻开柜台底下那本册子。',
    },
    {
      id: 'cross', cat: '通', at: '联动 · 第四面',
      name: '第 四 面', desc: '两边一起，把一块四维的影子翻成了出口。',
      hint: '接上另一台终端，在「第四面」里把缝推开。',
    },
  ];

  const BY = {};
  LIST.forEach((d) => { BY[d.id] = d; });

  /* 每类一个印色 —— 档案册里那一列小字用它 */
  const CAT = {
    '摸': '#c9a45c',
    '看': '#8fa9b8',
    '通': '#a8c0a0',
    '疯': '#b8201c',
    '拾': '#c98456',
  };

  const $ = (s) => document.querySelector(s);

  const Ach = {
    LIST: LIST,
    BY: BY,
    CAT: CAT,
    _timer: 0,
    _t0: 0,
    _popped: {},

    /* ---------- 读 ---------- */
    ever() {
      try {
        const o = JSON.parse(localStorage.getItem(LS) || '{}');
        return o && typeof o === 'object' ? o : {};
      } catch (e) { return {}; }
    },
    _everSave(o) {
      try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {}
    },
    total() { return LIST.length; },

    /* 本局拿到的 */
    inRun(id) {
      const S = global.State || {};
      return !!(S.ach && S.ach[id]);
    },
    /* 拿到过（本局或历来） */
    has(id) {
      return this.inRun(id) || !!this.ever()[id];
    },
    count() { return LIST.filter((d) => this.inRun(d.id)).length; },
    everCount() { return LIST.filter((d) => this.ever()[d.id] || this.inRun(d.id)).length; },
    when(id) {
      const S = global.State || {};
      return (S.ach && S.ach[id]) || this.ever()[id] || 0;
    },

    /* ---------- 给 ---------- */
    give(id, opt) {
      const d = BY[id];
      if (!d) return false;
      const S = global.State || (global.State = {});
      S.ach = S.ach || {};
      const firstRun = !S.ach[id];
      if (firstRun) S.ach[id] = Date.now();

      const e = this.ever();
      const firstEver = !e[id];
      if (firstEver) { e[id] = Date.now(); this._everSave(e); }

      if (!firstRun) return false;
      this.pop(d, firstEver);
      if (global.Save && global.Save.touch) global.Save.touch();
      return true;
    },

    /* ---------- 弹 ---------- */
    pop(d, firstEver) {
      const ov = $('#ov-ach');
      if (!ov) return;
      if (this._timer) clearTimeout(this._timer);
      const n = this.count();
      const all = n >= LIST.length;
      const prog = $('#ach-prog');
      if (prog) prog.textContent = n + ' / ' + LIST.length + (firstEver ? '' : '　·　历来已有');
      const cat = $('#ach-cat');
      if (cat) { cat.textContent = d.cat; cat.style.color = CAT[d.cat] || '#4d7a63'; }
      const nm = $('#ach-name');
      if (nm) nm.textContent = d.name;
      const ds = $('#ach-desc');
      if (ds) ds.textContent = d.desc;
      const lb = $('#ach-label');
      if (lb) lb.textContent = firstEver ? '成 就 达 成' : '又 记 了 一 笔';
      const card = $('#ach-card');
      if (card) {
        card.dataset.cat = d.cat;
        card.style.borderColor = (CAT[d.cat] || '#23543c') + '88';
      }
      ov.classList.add('on');
      try { global.Snd && global.Snd.ok(); } catch (e) {}
      this._timer = setTimeout(() => ov.classList.remove('on'), 4600);

      if (all && !this._popped.all) {
        this._popped.all = true;
        setTimeout(() => {
          const ov2 = $('#ov-ach');
          if (!ov2) return;
          const nm2 = $('#ach-name');
          if (nm2) nm2.textContent = LIST.length + ' 笔，齐了';
          const ds2 = $('#ach-desc');
          if (ds2) ds2.textContent = '这间店能记的都记了。剩下的，你自己记着。';
          const lb2 = $('#ach-label');
          if (lb2) lb2.textContent = '全 收';
          const pr2 = $('#ach-prog');
          if (pr2) pr2.textContent = LIST.length + ' / ' + LIST.length;
          const ct2 = $('#ach-cat');
          if (ct2) { ct2.textContent = '全'; ct2.style.color = '#c9a45c'; }
          const lb2b = $('#ach-label');
          if (lb2b) lb2b.textContent = '全 收';
          ov2.classList.add('on');
          try { global.Snd && global.Snd.ok(); } catch (e) {}
          this._timer = setTimeout(() => ov2.classList.remove('on'), 6200);
        }, 4200);
      }
    },

    /* 旧调用方式：Ach.show('名', '描述') */
    show(name, desc, dur) {
      const hit = LIST.find((d) => d.name === name || d.id === name);
      if (hit) return this.give(hit.id);
      const ov = $('#ov-ach');
      if (!ov) return false;
      const nm = $('#ach-name'); if (nm) nm.textContent = name;
      const ds = $('#ach-desc'); if (ds) ds.textContent = desc || '';
      ov.classList.add('on');
      setTimeout(() => ov.classList.remove('on'), dur || 4200);
      return true;
    },

    /* ---------- 扫 ----------
       不往每个谜题里插钩子，隔两秒看一眼状态就够了。
       门槛都取自真正被写下的东西，不另开一套计数器。 */
    scan() {
      const S = global.State;
      if (!S) return;
      const sys = S.sys || {};
      const app = global.App || {};
      const cur = app.current || '';

      /* 起点：第一次进记忆殿 */
      if (!this._t0) {
        if (sys.t0) this._t0 = sys.t0;
        else if (cur === 'hall' || cur === 'contract' || cur === 'counter') {
          sys.t0 = Date.now();
          this._t0 = sys.t0;
        }
      }

      /* 摸 */
      if (S.pryOpened && !sys.pryScare) this.give('steady');
      if (sys.editorRuns > 0) this.give('edit');
      if (sys.later > 0) this.give('late');
      if (S.seq) this.give('uv');
      if (S.printed) this.give('print');
      if (S.wish && (S.ch2 >= 3 || S.doorOpened)) this.give('balance');

      /* 看 */
      if (S.soulDone && (S.soulWrong || 0) === 0) this.give('soul');
      if (S.figureSeen) this.give('wall');
      if (global.Strata && global.Strata.state && global.Strata.state().rootRead) this.give('root37');
      if (global.Night && global.Night.read && global.Night.read().length >= 7) this.give('night');
      if (global.Memory && global.Memory.stats) {
        const st = global.Memory.stats();
        if (st && st.total && st.read >= st.total) this.give('mem35');
      }
      if (sys.readAll) this.give('readall');
      if (sys.copy7) this.give('copy7');

      /* 通 */
      if (global.Chapter && global.Chapter.list) {
        const l = global.Chapter.list();
        if (l.length && l.every((c) => c.seen)) this.give('cards');
      }
      if (global.Quests && global.Quests.doneCount && global.Quests.doneCount() >= global.Quests.count()) {
        this.give('six');
      }
      if (global.Hands && global.Hands.KIT && S.hands) {
        const kit = global.Hands.KIT;
        if (kit.length && kit.every((k) => S.hands[k.id] && S.hands[k.id].done)) this.give('box');
      }
      if (global.Duel && global.Duel.wins && global.Duel.wins() >= 7) this.give('duel');
      if (sys.duty && (sys.duty.picks || []).length >= 7) this.give('duty7');
      if (sys.duty && sys.duty.seat) this.give('seat');
      if ((sys.moreRefused || 0) >= 2) this.give('nopay');
      if (global.Endings && global.Endings.list) {
        const got = new Set(global.Endings.reached ? global.Endings.reached() : []);
        (sys.endings || []).forEach((e) => got.add(e));
        if (got.size >= 5) this.give('end5');
        if (got.size >= 12) this.give('end12');
        if (got.size >= 18) this.give('end18');
        if (got.size >= global.Endings.list.length) this.give('ends');
        if (got.has('reader')) this.give('endReader');
      }

      /* 拾：六十件旧事 / 四十四种缠法（读 Eggs 已落盘的记录，不另开计数器） */
      if (global.Eggs) {
        const E = global.Eggs;
        const u = E.unlocked || {};
        const f = E.fused || {};
        const cnt = E.count();
        const allIn = (a) => a.every((id) => !!u[id]);
        if (cnt >= 10) this.give('egg10');
        if (cnt >= 37) this.give('egg37');
        if (cnt >= 60) this.give('egg60');
        if (allIn([1, 2, 3, 4, 5, 6, 7])) this.give('eggVis');
        if (allIn([8, 9, 10, 11, 12])) this.give('eggReal');
        if (allIn([13, 14, 15, 16, 17])) this.give('eggTaboo');
        if (allIn([18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29])) this.give('eggSys');
        if (allIn([30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50])) this.give('eggPay');
        if (allIn([51, 52, 53, 54, 55])) this.give('eggInk');
        if (allIn([56, 57, 58, 59, 60])) this.give('eggHid');
        const fcnt = E.fusionCount();
        if (fcnt >= 1) this.give('fus1');
        if (fcnt >= 10) this.give('fus10');
        if (fcnt >= 44) this.give('fus44');
        if (f.M1) this.give('fusM1');
        if (f.M22) this.give('fusM22');
        if (f.M23) this.give('fusM23');
        if (f.M24) this.give('fusM24');
        if (f.M26) this.give('fusM26');
        if (f.M44) this.give('fusM44');
      }

      /* 外典：门、椅子、守则 06 */
      if (sys.gmSeen) this.give('gmdoor');
      if (sys.gmFace) {
        this.give('gmface');
        if (sys.gmRule) this.give('gmrule');
        if (sys.gmSeat === 'sit') this.give('gmsit');
        if (sys.gmSeat === 'close') this.give('gmclose');
      }

      /* 联动：第四面（另一边推开了缝，这台终端上留了痕） */
      try {
        if (global.localStorage && global.localStorage.getItem('btc_cross_done_v1')) this.give('cross');
      } catch (e) {}

      /* 疯 */
      if (this._t0 && cur === 'final' && Date.now() - this._t0 < 3600 * 1000) this.give('speed');
      if (sys.gaveName) this.give('payname');
      if (sys.begged) this.give('beg');
      if (sys.selfDeleted) this.give('selfdel');
      if (sys.allDeleted) this.give('alldel');
      if (sys.newWorld) this.give('newworld');
      if (sys.rebooted) this.give('reboot');
      if (sys.taughtAI) this.give('teach');
      if (sys.printed) this.give('printsrc');
      if ((sys.outside || 0) >= 3) this.give('knock');
      if (sys.idleEnd) this.give('idle');

      /* 岔口：手里拿过什么，眼睛看见过什么，嘴上说过什么 */
      const used = sys.used || {};
      if (Object.keys(used).length >= 1) this.give('use1');
      if (sys.ashBowl) this.give('ashname');
      if (sys.record7) this.give('punch7');
      if (sys.clockMoved) this.give('clock');
      if (sys.doorBroken) this.give('broke');
      if (sys.pricked) this.give('prick');
      if (sys.paperAll) this.give('papereye');
      if (sys.lied) this.give('lied');
      if (sys.claimed) this.give('claimed');
      if (sys.filled36 || sys.heFilled) this.give('fill36');
    },

    start() {
      if (this._booted) return;
      this._booted = true;
      document.addEventListener('screenchange', () => setTimeout(() => this.scan(), 260));
      setInterval(() => this.scan(), 2600);
      setTimeout(() => this.scan(), 1200);
    },
  };

  global.Ach = Ach;
  if (global.G) global.G.Ach = Ach;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Ach.start());
  } else {
    Ach.start();
  }
})(window);
