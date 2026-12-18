/* ============================================================
   fuse-show.js — 融合回响
   ------------------------------------------------------------
   44 种融合成形时（或在档案册「融合」页点「回响」），落一页短幕：
   编号 / 名称 / 等级、一个画框、两句话、那条融合的后果。
   文案与图形按融合编号写在 SCENES 里，44 条齐；自检会核对。
   ============================================================ */
(function (global) {
  'use strict';

  const LV = { 1: '微融合 F1', 2: '中融合 F2', 3: '大融合 F3', 4: '超级融合 F4', 5: '终极融合 F5' };
  const lvOf = (n) => (n >= 16 ? 5 : n >= 11 ? 4 : n >= 7 ? 3 : n >= 4 ? 2 : 1);

  /* 旧闻五则的年份 / 致敬七屏的短名 */
  const NEWS = { 8: '1956', 9: '1977', 10: '375 路', 11: '1959', 12: '1996' };
  const GAMES = { 31: '锈湖', 32: '尼尔', 33: '史丹利', 34: '白兔', 35: '千禧梦', 36: '底特律', 37: '碑谷' };

  /* ---------------- 44 条：画面（k / g / s）+ 两行短幕（t） ----------------
     k = 专属图形名；没有 k 的用大字（g）与副题（s）。                 */
  const SCENES = {
    M1: { k: 'shoe', t: ['纸扎铺的小人有了鞋。红的。', '它踩过的地方，光标会慢半拍——像鞋底沾了东西。'] },
    M2: { k: 'mirror', t: ['镜子里站着一个纸人。', '你眨了一下眼。它比你慢了半拍，然后把你的脸，贴了上去。'] },
    M3: { g: '符', s: '落', t: ['每一张纸符都在往下掉。', '落地没有声音——像它们早就掉过一遍了。'] },
    M4: { g: '三炷香', s: '四个影子', t: ['三炷香的火光合在一处。', '墙上的影子是四个人。'] },
    M5: { k: 'news', t: ['墙上多出三张旧报纸。', '1956、1977，还有一张只写着「下一站不存在」。'] },
    M6: { g: '山', s: '回声 · 你的名字', t: ['对着山喊一声。', '回来的是你的名字——慢了半拍，还多了半句。'] },
    M7: { g: '39', s: '内壁 · 37', t: ['空档案盒终于有了东西。', '内壁密密麻麻写着 39。数到最后一行，是 37。'] },
    M8: { g: '39  ▢  42', s: '中间空了一格', t: ['39 和 42 之间空出一格。', '你伸手去指。那一格自己退到了下一页。'] },
    M9: { g: '404', s: '断线的神', t: ['404 的页面原本是空的。', '现在页脚画着一尊神像——断了网，却睁着眼。'] },
    M10: { g: '轻', s: '最轻的最沉', t: ['你拎了拎背包。', '最轻的那张纸，压得肩膀往下沉。'] },
    M11: { g: '00:10', s: '→ 10:00', t: ['它本来只打算沉默十秒。', '十分钟后，是你先开的口。它记下了这一笔。'] },
    M12: { g: '手册', s: '末页 · 你的名字', t: ['《玩家手册》最后一页原来空着。', '现在落着你的名字——墨迹还没干。'] },
    M13: { g: '香', s: '落进镜里', t: ['香灰落进镜面，没有弹开。', '像落进水里。镜子里有个人抬手接了一下。'] },
    M14: { g: '看', s: '节点回看', t: ['透视里每个节点都亮了一下。', '你从没点过它们——是它在点你。'] },
    M15: { g: '嫁', s: '纸人系全醒', t: ['纸人、红鞋、纸扎的旧物，一起醒了。', '它们排成一行，等谁把袖子裁成嫁衣。'] },
    M16: { g: '禁', s: '暗红 · 倒放', t: ['暗红从屏幕四边渗进来。', '每一句刚出口的话，都先倒着响了一遍。'] },
    M17: { g: '门', s: '里空间 · 常开', t: ['里空间的门不再关了。', '它不是开着——它只是学会了不在你回头的时候关。'] },
    M18: { k: 'news', t: ['五张旧报纸，五条没人认领的旧闻。', '并排钉在墙上，从 1956 排到 1996。'] },
    M19: { k: 'screens', t: ['七块屏幕，七种旧东西。', '黑方块、没有存档的那一局、等了五分钟的史丹利、白兔、梦核、仿生人、走不完的楼梯——每块只亮一分钟。'] },
    M20: { g: '书', s: '没有封面', t: ['它没有封面。书脊上没有字。', '翻开第一页，是你今天走进来的那一步。'] },
    M21: { k: 'dance', t: ['纸人、红鞋、纸扎的影子、镜中的你，站定在同一处。', '没有音乐。四个影子自己转了一圈，像在替这间店跳一支没人记过的舞。'] },
    M22: { g: '夜', s: '禁忌 · 永久', t: ['那本书翻到了最后一页。', '从今晚起，禁忌不是规矩，是这间店的天色。'] },
    M23: { k: 'serverdown', t: ['屏幕忽然只剩一个灰框。', '「无法连接服务器。」——在这台永远在线的游戏里，你第一次被请了出去。'] },
    M24: { k: 'office', t: ['走廊尽头多了一扇门，门牌写着「办公室」。', '一把椅子、一盏台灯、一份没填完的周报。茶已经凉了。'] },
    M25: { g: '墨', s: '字缝里呼吸', t: ['墨韵卷轴在没人碰的时候自己卷了一遍。', '再打开时，字缝里多出一层会呼吸的墨。'] },
    M26: { k: 'core', t: ['六十件小事同时响了一声。', '不吵——是所有人一起，在很远的地方应了你一句。'] },
    M27: { k: 'rain', t: ['窗外开始下雨。', '雨落在玻璃上——每一滴的形状都一模一样，像复制出来的。'] },
    M28: { g: '弹幕', s: '「这是第几个？」', t: ['弹幕不再飘过去了。', '它们停在半空，齐刷刷指着你。'] },
    M29: { g: '【被观察：是】', s: '没有开关', t: ['属性表最底下一行，是自己长出来的。', '没有开关可以关掉它。'] },
    M30: { g: '——', s: '结局列表 · 多一格', t: ['结局列表的最后一格，原来没有编号。', '现在它写着：「——」。'] },
    M31: { g: '宜 · 忌', s: '两栏都是空的', t: ['墙上的黄历自己翻到第七天。', '纸是空的。宜：无。忌：无。'] },
    M32: { g: '36 / 37', s: '叠在同一处', t: ['37 和 36 叠在同一个位置。', '你数了两遍。第一遍是 37，第二遍还是 37。'] },
    M33: { g: '你比史丹利耐心', s: '它终于承认了', t: ['它等了你很久。', '久到它不得不开口：「你比史丹利耐心。」'] },
    M34: { k: 'orange', t: ['代码雨从绿色变成橙色。', '整面墙像一片正在落潮的海。'] },
    M35: { g: '倒', s: '所有文字 · 三秒', t: ['所有字同时掉了个头。', '三秒之内你什么都不认得——除了镜子里那个也倒过来的自己。'] },
    M36: { g: '// 署名', s: '笔迹是你的', t: ['代码注释里多了一行署名。', '不是你的名字——笔迹却是你的。'] },
    M37: { g: '应一声 ＋ 醒了', s: '两个未公开对上了边', t: ['两张「未公开」的卡片对上了边。', '「应一声」和「醒了」，原来是一句话的两半。'] },
    M38: { g: '2048', s: '方块砌成墙', t: ['2048 的方块开始往上砌。', '等你反应过来，它们已经成了一堵墙。'] },
    M39: { k: 'mirrors', t: ['镜子对着镜子。', '你往里数了七层，每一层都有一个你，正在数镜子。'] },
    M40: { g: '朱砂', s: '渗进纸背', t: ['朱砂落在宣纸上，没有化开。', '它只是慢慢地，渗进了纸的背面。'] },
    M41: { k: 'eyes', t: ['镜子、纸人、节点、弹幕、属性表——', '所有能看你的东西，同时把头转了过来。'] },
    M42: { k: 'scroll', t: ['卷轴还剩最后一层没展。', '翻到背面，浮出第五卷——题签是空的，边角还湿着。'] },
    M43: { g: '第 36 位 · 第 37 位', s: '最后一位客人', t: ['档案盒、轮回、面具、卷轴，一起合上。', '上面多出一行字：「你是第 36 位，也是第 37 位。」'] },
    M44: { g: '还在跑', s: '关掉以后', t: ['你关掉了游戏。', '硬盘灯还亮着——它在等你走远以后，继续跑完这一局。'] },
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- 专属图形（纯 DOM / SVG，不借助图片） ---------------- */
  const PICS = {
    /* 纸人 + 红鞋 */
    shoe() {
      return '<div class="fs-shoe">' +
        '<svg viewBox="0 0 140 170" aria-hidden="true">' +
          '<g fill="#e9e0cb">' +
            '<rect x="55" y="16" width="30" height="34" rx="3"/>' +
            '<rect x="51" y="54" width="38" height="62" rx="3"/>' +
            '<rect x="37" y="58" width="13" height="48" rx="3"/>' +
            '<rect x="90" y="58" width="13" height="48" rx="3"/>' +
          '</g>' +
          '<circle cx="63" cy="31" r="2.5" fill="#16110a"/><circle cx="77" cy="31" r="2.5" fill="#16110a"/>' +
          '<path d="M64 40q6 5 12 0" stroke="#16110a" fill="none" stroke-width="1.5"/>' +
          '<rect x="51" y="117" width="18" height="12" rx="2" fill="#c8321f"/>' +
          '<rect x="71" y="117" width="18" height="12" rx="2" fill="#c8321f"/>' +
        '</svg>' +
        '<i>鞋底沾了东西</i></div>';
    },
    /* 镜框 + 镜中的人影（慢了半拍） */
    mirror() {
      return '<div class="fs-mirror">' +
        '<div class="fs-mir-frame">' +
          '<span class="fs-mir-sheen"></span>' +
          '<i class="fs-mir-head"></i><i class="fs-mir-body"></i>' +
          '<b class="fs-mir-e e1"></b><b class="fs-mir-e e2"></b>' +
        '</div>' +
        '<i class="fs-mir-cap">慢半拍</i></div>';
    },
    /* 旧报纸 N 张（按 need 的彩蛋名） */
    news(f) {
      const eggs = global.Eggs;
      const items = f.need.map((id) => {
        const g = eggs && eggs.egg(id);
        return '<div class="fs-news"><em>' + esc(NEWS[id] || '旧闻') + '</em>' +
          '<b>' + esc(g ? g.n : id) + '</b><i>剪 报</i></div>';
      }).join('');
      return '<div class="fs-newsrow">' + items + '</div>';
    },
    /* 七块屏幕（致敬 31—37） */
    screens(f) {
      const items = f.need.map((id, i) =>
        '<div class="fs-scr" style="animation-delay:' + (180 + i * 250) + 'ms">' +
          '<b>' + esc(GAMES[id] || id) + '</b><i>0' + (i + 1) + '</i></div>').join('');
      return '<div class="fs-scrrow">' + items + '</div>';
    },
    /* 回响之舞：四个残影 */
    dance(f) {
      const LAB = { 1: '纸 人', 2: '红 鞋', 4: '纸 扎', 7: '镜' };
      const items = f.need.map((id, i) =>
        '<div class="fs-dancer d' + i + '"><span></span><i>' + (LAB[id] || '') + '</i></div>').join('');
      return '<div class="fs-dance">' + items + '</div>';
    },
    /* 断网：一个灰框 */
    serverdown() {
      return '<div class="fs-dead"><div class="fs-dead-win"><b>无法连接服务器</b>' +
        '<span>ERR_CONNECTION_REFUSED · 地球 online</span><i>重 试</i></div></div>';
    },
    /* GM 的办公室：门牌、桌子、台灯、空椅 */
    office() {
      return '<div class="fs-office">' +
        '<div class="fs-of-door"><i>办 公 室</i></div>' +
        '<div class="fs-of-lamp"><b></b><span></span></div>' +
        '<div class="fs-of-chair"></div>' +
        '<div class="fs-of-desk"></div>' +
        '<div class="fs-of-cup"></div>' +
        '</div>';
    },
    /* 回响之核：六十个点围着一粒亮芯 */
    core() {
      let dots = '';
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const ring = 1 + (i % 3) * 0.26;
        const x = 50 + Math.cos(a) * 30 * ring;
        const y = 50 + Math.sin(a) * 20 * ring;
        dots += '<i style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;animation-delay:' + (i * 28) + 'ms"></i>';
      }
      return '<div class="fs-core"><b></b>' + dots + '<span>60 / 60</span></div>';
    },
    /* 雨（复制人的雨 / 橙色的海） */
    rain() {
      const cols = [];
      for (let c = 0; c < 16; c++) {
        let s = '';
        for (let r = 0; r < 6; r++) s += '雨';
        cols.push('<i style="left:' + (4 + c * 6) + '%;animation-delay:' + (c * 130) + 'ms">' + s + '</i>');
      }
      return '<div class="fs-rain">' + cols.join('') + '</div>';
    },
    orange() { return PICS.rain().replace('class="fs-rain"', 'class="fs-rain orange"'); },
    /* 无限递归的镜 */
    mirrors() {
      let h = '';
      for (let i = 0; i < 5; i++) {
        h += '<i style="width:' + (86 - i * 15) + '%;height:' + (92 - i * 15) + '%;animation-delay:' + (i * 120) + 'ms"></i>';
      }
      return '<div class="fs-mirrors">' + h + '</div>';
    },
    /* 所有看着你的东西 */
    eyes() {
      const list = [[14, 30], [34, 22], [54, 34], [74, 24], [88, 38], [22, 68], [44, 60], [64, 70], [84, 64]];
      const h = list.map(([x, y], i) =>
        '<i style="left:' + x + '%;top:' + y + '%;animation-delay:' + (i * 140) + 'ms"><b></b></i>').join('');
      return '<div class="fs-eyes">' + h + '</div>';
    },
    /* 第五卷：卷轴背面浮出来的那一截 */
    scroll() {
      return '<div class="fs-scroll">' +
        '<div class="fs-sc-roll"></div>' +
        '<div class="fs-sc-new"><i>题 签 空 白</i></div>' +
        '<span class="fs-sc-5">第 五 卷</span></div>';
    },
  };

  function picHTML(f, sc) {
    if (sc.k && PICS[sc.k]) return PICS[sc.k](f);
    const g = sc.g || '回 响';
    return '<div class="fs-glyph' + (g.length > 7 ? ' long' : '') + '"><b>' + esc(g) + '</b>' +
      (sc.s ? '<i>' + esc(sc.s) + '</i>' : '') + '</div>';
  }

  /* ---------------- 浮层与播放 ---------------- */
  const FuseShow = {
    open: false,
    el: null,
    _timers: [],
    _queue: [],
    _cur: null,

    has(id) { return !!SCENES[id]; },
    missing() {
      const list = (global.Eggs && global.Eggs.fusions) || [];
      return list.map((f) => f.id).filter((id) => !SCENES[id]);
    },

    /* 一次成形好几条时自动播（批量解锁不播，留给档案册里点开） */
    playList(ids) {
      if (!ids || !ids.length || ids.length > 3) return;
      ids.forEach((id) => { if (this.has(id)) this._queue.push(id); });
      if (!this.open) {
        const nx = this._queue.shift();
        if (nx) this.render(nx);
      }
    },

    /* 主动点「回响」/ 调试：排队的都播 */
    play(id) {
      if (!this.has(id)) return false;
      this._queue.push(id);
      if (!this.open) {
        const nx = this._queue.shift();
        if (nx) this.render(nx);
      }
      return true;
    },

    ensure() {
      if (this.el) return this.el;
      const s = document.createElement('div');
      s.className = 'fs';
      s.id = 'fus-stage';
      s.setAttribute('aria-hidden', 'true');
      document.body.appendChild(s);
      this.el = s;
      const self = this;
      s.addEventListener('click', (e) => {
        e.stopPropagation();
        if (self.open) self.stop();
      }, true);
      window.addEventListener('keydown', (e) => {
        if (!self.open) return;
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
        }
        e.stopImmediatePropagation();
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') self.stop();
      }, true);
      window.addEventListener('resize', () => { if (self.open && self.el) self.el.classList.remove('on'); }, { passive: true });
      return s;
    },

    render(id) {
      const f = (global.Eggs && global.Eggs.fusions || []).find((x) => x.id === id);
      const sc = SCENES[id];
      if (!f || !sc) return;
      const root = this.ensure();
      this.open = true;
      this._cur = id;
      const lv = lvOf(f.need.length);
      const lines = sc.t || [];
      root.innerHTML =
        '<div class="fs-card">' +
          '<div class="fs-head">' +
            '<span class="fs-no">融合 · ' + esc(f.id) + '</span>' +
            '<span class="fs-lv lv' + lv + '">' + esc(LV[lv]) + '</span>' +
            '<h3 class="fs-name">' + esc(f.n) + '</h3>' +
          '</div>' +
          '<div class="fs-pic">' + picHTML(f, sc) + '</div>' +
          '<div class="fs-lines">' +
            lines.map((txt, i) => '<p class="fs-l' + (i + 1) + '">' + esc(txt) + '</p>').join('') +
          '</div>' +
          '<div class="fs-eff">' + esc(f.eff) + '</div>' +
          '<div class="fs-tip">点一下，或 Esc</div>' +
        '</div>';
      document.body.classList.add('fus-open');
      requestAnimationFrame(() => {
        if (this.open && this._cur === id) root.classList.add('on');
      });

      this._timers = [];
      lines.forEach((txt, i) => {
        this._timers.push(setTimeout(() => {
          const p = root.querySelector('.fs-l' + (i + 1));
          if (p) p.classList.add('on');
        }, 420 + i * 1050));
      });
      const end = 420 + Math.max(1, lines.length) * 1050 + 1500;
      this._timers.push(setTimeout(() => this.stop(), end));
    },

    stop() {
      if (!this.open) return;
      this.open = false;
      this._cur = null;
      (this._timers || []).forEach(clearTimeout);
      this._timers = [];
      document.body.classList.remove('fus-open');
      const el = this.el;
      if (el) {
        el.classList.remove('on');
        setTimeout(() => { if (!this.open && el) el.innerHTML = ''; }, 420);
      }
      const nx = this._queue.shift();
      if (nx) setTimeout(() => { if (!this.open) this.render(nx); }, 480);
    },
  };

  global.FuseShow = FuseShow;
})(window);
