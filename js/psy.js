/* ============================================================
   psy.js — 观 察 者
   ------------------------------------------------------------
   这间店卖的是记忆，收的是抵押。
   它不问你想要什么，它看你什么时候不肯动。

   这里记的东西，一样都不进选项：
     你在门口站了多久才碰第一样东西
     你回到同一屏几次
     你在同一个地方按了几下
     你跳过多少行字
     你的手离开窗口几回
     你在哪一句话上停得最久

   这些数不进界面、不进提示、不进成就条。
   它们只进一个人的本子，和柜台后面那双眼睛。

   还热着一层：这不是结算页。你在动，它就在变。
   ============================================================ */
(function (global) {
  'use strict';

  const { $ } = global.G;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const VK = ['pause', 'rush', 'back', 'probe', 'watch', 'away', 'care'];

  /* ---------------- 数据 ---------------- */
  function blank() {
    return {
      v: { pause: 0, rush: 0, back: 0, probe: 0, watch: 0, away: 0, care: 0 },
      n: {
        clicks: 0, fast: 0, keys: 0, skips: 0, back: 0, probe: 0, blurs: 0,
        stares: 0, idleMs: 0, ms: 0, watchMs: 0, snoop: 0, adv: 0, firstClick: 0,
      },
      scr: {},          // 每一屏：进过几次、待了多久
      path: [],         // 走过的顺序
      guests: {},       // 在谁身上看了多久
      gaps: [],         // 最近几十次选择的停顿
      t: {},            // 当前这一屏的进入时间
      long: { text: '', ms: 0 },
      lastAsk: '',
      ev: {},           // 已经说过的事，说过就不再提
      first: Date.now(),
      last: Date.now(),
    };
  }

  /* sys.psy 是存档里的一块。老档没有，就补齐。 */
  function S() {
    const St = global.State;
    if (!St) return null;
    St.sys = St.sys || {};
    let p = St.sys.psy;
    if (!p || typeof p !== 'object') p = St.sys.psy = blank();
    const b = blank();
    if (!p.v) p.v = b.v;
    if (!p.n) p.n = b.n;
    if (!p.scr) p.scr = {};
    if (!p.path) p.path = [];
    if (!p.guests) p.guests = {};
    if (!p.gaps) p.gaps = [];
    if (!p.t) p.t = {};
    if (!p.long) p.long = { text: '', ms: 0 };
    if (!p.ev) p.ev = {};
    if (!p.first) p.first = Date.now();
    VK.forEach((k) => { if (typeof p.v[k] !== 'number') p.v[k] = 0; });
    Object.keys(b.n).forEach((k) => { if (typeof p.n[k] !== 'number') p.n[k] = 0; });
    return p;
  }

  const Psy = {
    cur: '',
    _choicesAt: 0,
    _t: 0,
    _booted: false,

    /* ============================================================
       采集
       ============================================================ */
    boot() {
      if (this._booted) return;
      this._booted = true;
      const self = this;

      let lx = 0, ly = 0, lt = 0, spdAcc = 0, spdN = 0, idleSince = performance.now();

      document.addEventListener('pointermove', (e) => {
        const now = performance.now();
        const dt = now - lt;
        if (lt && dt > 0 && dt < 180) {
          const d = Math.hypot(e.clientX - lx, e.clientY - ly);
          if (d > 0.6) { spdAcc += d / dt; spdN++; }
        }
        lx = e.clientX; ly = e.clientY; lt = now;
        idleSince = now;
        self._idle = 0;
      }, { passive: true });

      /* 按一下 —— 记的是间隔与落点，不是内容 */
      let lastSig = '', lastAt = 0;
      document.addEventListener('click', (e) => {
        const p = S(); if (!p) return;
        const now = performance.now();
        if (!p.n.firstClick && p.n.clicks === 0) p.n.firstClick = now;
        p.n.clicks++;
        const gap = lastAt ? now - lastAt : 9999;
        if (gap < 900) p.n.fast++;
        const sig = self.sig(e.target);
        if (sig && sig === lastSig && gap < 1600) {
          p.n.probe++;
          if (p.n.probe === 2 || p.n.probe === 5 || p.n.probe === 12) self.react('probe', p.n.probe);
        }
        lastSig = sig; lastAt = now;
        idleSince = now;

        /* 打字机正在走，你点了一下 —— 那是跳过 */
        if (global.Dlg && global.Dlg.typing) {
          const panel = $('#cs-dlg');
          if (panel && panel.classList.contains('on')) p.n.skips++;
        }
        if (p.n.clicks % 60 === 0) self.touch();
      }, true);

      document.addEventListener('keydown', (e) => {
        const p = S(); if (!p) return;
        const k = (e.key || '').toLowerCase();
        p.n.keys++;
        idleSince = performance.now();
        if (e.key === 'F12' ||
            (e.ctrlKey && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
            (e.ctrlKey && k === 'u')) {
          p.n.snoop++;
          if (p.n.snoop === 1) self.react('snoop');
        }
      });

      document.addEventListener('visibilitychange', () => {
        const p = S(); if (!p) return;
        if (document.hidden) { p.n.blurs++; p.ev.blur = 1; }
        else if (p.n.blurs) self.react('back');
      });
      window.addEventListener('blur', () => {
        const p = S(); if (!p) return;
        p.n.blurs++;
      });

      document.addEventListener('screenchange', (e) => self.screen(e.detail));

      this.patchDlg();
      this.nodes();
      this.cur = (global.App && global.App.current) || 'mail';

      this._t = setInterval(() => self.tick(), 1200);
      setTimeout(() => self.react('open'), 2600);
    },

    /* 落点的名字：先认 id，再认数据属性，最后认标签 */
    sig(el) {
      let n = el;
      for (let i = 0; i < 4 && n && n !== document.body; i++) {
        if (n.id) return '#' + n.id;
        const d = n.dataset || {};
        const key = d.hot || d.ask || d.w || d.st || d.t || d.choice || d.q;
        if (key) return '@' + (d.hot || d.ask || d.w || d.st || d.t || 'c') + key;
        n = n.parentElement;
      }
      return el && el.tagName ? el.tagName + '.' + (el.className || '').split(' ')[0] : '';
    },

    screen(name) {
      const p = S(); if (!p) return;
      const now = performance.now();
      if (p.t[this.cur]) {
        const s = p.scr[this.cur] = p.scr[this.cur] || { n: 0, ms: 0 };
        s.ms += now - p.t[this.cur];
      }
      const s = p.scr[name] = p.scr[name] || { n: 0, ms: 0 };
      s.n++;
      if (p.path[p.path.length - 1] !== name) {
        p.path.push(name);
        if (p.path.length > 30) p.path.shift();
      }
      p.t[name] = now;
      if (s.n >= 2) {
        p.n.back++;
        if (s.n === 3 || s.n === 6) this.react('return', name);
      }
      this.cur = name;
      this.touch();
    },

    /* 看一个人看了多久。给当班用。 */
    stare(ms, id) {
      const p = S(); if (!p) return;
      p.n.stares++;
      p.n.watchMs += Math.max(0, ms || 0);
      if (id) p.guests[id] = (p.guests[id] || 0) + Math.max(0, ms || 0);
      this.touch();
    },

    mark(kind) {
      const p = S(); if (!p) return;
      p.n[kind] = (p.n[kind] || 0) + 1;
      this.touch();
    },

    touch() {
      try { if (global.Save && global.Save.touch) global.Save.touch(); } catch (e) {}
    },

    /* ---------------- 对话：停顿与手速 ---------------- */
    patchDlg() {
      const D = global.Dlg;
      if (!D || D._psyPatched) return;
      D._psyPatched = true;
      const self = this;
      const orig = D.showChoices;
      D.showChoices = function (list) {
        self._choicesAt = performance.now();
        return orig.call(this, list);
      };
      const origAdv = D.advance;
      D.advance = function () {
        const p = S();
        if (p) p.n.adv++;
        return origAdv.call(this);
      };
      document.addEventListener('click', (e) => {
        const c = e.target && e.target.closest && e.target.closest('.dlg-choice');
        if (!c || !self._choicesAt) return;
        const gap = performance.now() - self._choicesAt;
        self._choicesAt = 0;
        self.choiceGap(gap, (c.textContent || '').trim());
      }, true);
    },

    choiceGap(ms, text) {
      const p = S(); if (!p) return;
      p.gaps.push(Math.round(ms));
      if (p.gaps.length > 40) p.gaps.shift();
      p.lastAsk = text || p.lastAsk;
      if (ms > p.long.ms) p.long = { text: text || '', ms: Math.round(ms) };
      this.touch();
    },

    /* 打字机跟着人走：急的人看快字，慢的人看慢字 */
    typeDelay() {
      const p = S();
      if (!p) return 26;
      return Math.round(clamp(26 + p.v.pause * 7 - p.v.rush * 6.5, 19, 34));
    },

    /* ============================================================
       模型
       ============================================================ */
    tick() {
      const p = S(); if (!p) return;
      const now = performance.now();
      const n = p.n;

      if (!document.hidden) n.ms += 1200;
      this._idle = (this._idle || 0) + 1200;
      if (this._idle > 5000 && !document.hidden) n.watchMs += 1200;
      if (this._idle > 22000 && !document.hidden) n.idleMs += 1200;

      const gaps = p.gaps.slice(-10);
      const avg = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
      const spd = this._spd = this._spd || 0;

      const tgt = {
        pause: clamp((avg - 2400) / 5600, 0, 1),
        rush: clamp((n.fast / Math.max(12, n.clicks)) * 1.35 + (this._fastMove ? 0.15 : 0), 0, 1),
        back: clamp(n.back / 7, 0, 1),
        probe: clamp(n.probe / 5, 0, 1),
        watch: clamp(n.watchMs / 90000, 0, 1),
        away: clamp(n.blurs / 5, 0, 1),
        care: clamp(n.adv / 90 * 0.5 + ((global.State.sys.reads || 0) / 24) * 0.5, 0, 1),
      };
      void spd;

      VK.forEach((k) => { p.v[k] = p.v[k] * 0.82 + tgt[k] * 0.18; });
      this.body();

      if (now - (this._lastWhisper || 0) > 46000 && Math.random() < 0.42) this.say(null);
      p.last = Date.now();
    },

    /* 身上的气：不是给眼睛看的字，是给身体的一点点差别 */
    body() {
      const p = S(); if (!p) return;
      const b = document.body;
      if (!b) return;
      const hot = Math.max(p.v.rush, p.v.probe);
      const cold = p.v.away;
      b.style.setProperty('--psy-veil', (0.06 + hot * 0.16 - cold * 0.04).toFixed(3));
      b.classList.toggle('psy-hot', hot > 0.5);
      b.classList.toggle('psy-cold', cold > 0.45);
    },

    dom() {
      const p = S(); if (!p) return 'quiet';
      let best = 'quiet', bv = 0.34;
      [['rush', 'rush'], ['pause', 'pause'], ['probe', 'probe'],
        ['back', 'back'], ['watch', 'watch'], ['away', 'away']].forEach(([k]) => {
        if (p.v[k] > bv) { bv = p.v[k]; best = k; }
      });
      return best;
    },

    /* ============================================================
       实时反应：话说在边上
       ============================================================ */
    say(force, opts) {
      const p = S(); if (!p) return;
      if (document.hidden) return;
      if (document.body.classList.contains('dlging')) return;
      if (document.body.classList.contains('paper-view')) return;
      if (global.App && global.App.current === 'cross') return;
      const layer = $('#psy-layer');
      if (!layer) return;
      if (layer.querySelectorAll('.psy-w').length >= 2) return;

      const key = force || this.dom();
      const bank = BANK[key] || BANK.quiet;
      const pool = bank.filter((l) => !p.ev['w:' + l]);
      if (!pool.length) return;
      const line = pool[Math.floor(Math.random() * pool.length)];
      p.ev['w:' + line] = 1;

      this.whisper(line, opts);
      this._lastWhisper = performance.now();
      this.touch();
    },

    whisper(text, opts) {
      if (global.App && global.App.current === 'cross') return;
      const layer = $('#psy-layer');
      if (!layer) return;
      const at = ['tl', 'br', 'tr', 'bl'][Math.floor(Math.random() * 4)];
      const d = document.createElement('div');
      d.className = 'psy-w ' + at;
      d.textContent = text;
      layer.appendChild(d);
      requestAnimationFrame(() => d.classList.add('on'));
      const ms = (opts && opts.ms) || 5200;
      setTimeout(() => {
        d.classList.remove('on');
        setTimeout(() => d.remove(), 1800);
      }, ms);
    },

    /* 一次性的：只在某个动作第一次发生时开口 */
    react(kind, arg) {
      const p = S(); if (!p) return;
      const k = 'r:' + kind + (arg ? ':' + arg : '');
      if (p.ev[k]) return;
      const table = {
        open: '（灯比你先到。它已经亮了一会儿了。）',
        snoop: '（你在找这间屋子的后面。它不在这边。）',
        back: '（你刚才把眼睛挪开了。没关系，我不记这个。）',
        probe2: '（第二下。它还是这样。）',
        probe5: '（第五下。它认你了。）',
        probe12: '（你还按。它已经旧了。）',
      };
      let line = table[kind] || null;
      if (kind === 'probe') line = table['probe' + arg] || null;
      if (kind === 'return') {
        if (arg === 'counter') line = p.n.back >= 5 ? '（回来第五次了。柜台的位置没动。）' : null;
        else line = p.n.back >= 4 ? '（你又回到这儿。门在你身后，没关严。）' : null;
      }
      if (!line) return;
      p.ev[k] = 1;
      setTimeout(() => this.whisper(line, { ms: 6200 }), kind === 'open' ? 0 : 900);
    },

    /* 收摊时的一句话：看你怎么写，不看写了什么 */
    dutyLine(d) {
      if (!d) return '';
      const picks = d.picks || [];
      const n = picks.length;
      if (!n) return '';
      const c = { truth: 0, rule: 0, theirs: 0, refuse: 0, selfpay: 0 };
      picks.forEach((x) => { c[x.kind] = (c[x.kind] || 0) + 1; });
      if ((d.peek || 0) >= 4) {
        return '（你看他们的手，比看他们的脸多。手不太会撒谎。）';
      }
      if (c.theirs >= n - 1 && n >= 3) {
        return '（你几乎每一笔都照他们说的写。不是信他们，是信“不用我担”这四个字。）';
      }
      if (c.refuse >= 3) {
        return '（你拒了 ' + c.refuse + ' 笔。拒绝比接受更像一种权力，你尝到了。）';
      }
      if (c.truth >= 4) {
        return '（你一直掏自己那一份。这不叫善良。这叫不习惯让别人受损。）';
      }
      if (c.rule >= n - 1 && n >= 3) {
        return '（你每一笔都按规矩。规矩最好用——它替你签了名。）';
      }
      return '（七个人，你没有一个统一的写法。人都是这样：一笔一笔当场决定，事后才编一个原则。）';
    },

    /* ============================================================
       菜单里的实时岔口：只对某一种人开
       ============================================================ */
    menuChoices() {
      const p = S(); if (!p) return [];
      const out = [];
      if (p.v.rush > 0.46 && !p.ev.sit) {
        out.push({ text: '（先坐一会儿。你比刚才快了。）', to: 'psy_sit', key: true });
      }
      if (p.v.probe > 0.4 && !p.ev.repeat) {
        out.push({ text: '（这句话，我是不是问过？）', to: 'psy_repeat', key: true });
      }
      if (p.v.away > 0.34 && !p.ev.awayAsk) {
        out.push({ text: '我刚才走开了一下。', to: 'psy_away', key: true });
      }
      if (p.n.stares >= 6 && !p.ev.stareAsk) {
        out.push({ text: '（你刚才一直看着我。）', to: 'psy_stare', key: true });
      }
      return out;
    },

    /* 这几个节点写在这里，不写在剧情表里：
       它们不是剧情，是你刚才那个动作的回声。 */
    nodes() {
      const D = global.DLG;
      if (!D || D.psy_sit) return;
      const self = this;

      D.psy_sit = {
        who: '艾',
        enter() { const p = S(); if (p) { p.ev.sit = 1; p.v.rush *= 0.35; self.touch(); } },
        lines: () => {
          const p = S() || { n: { probe: 0 } };
          return [
            '（他把灯往你这边挪了半寸。）',
            '坐一会儿。',
            '你从进门到现在，一直在往前赶。赶得对——这儿的东西，翻慢了会散，翻快了也会散。',
            '（他停了一下。）',
            '你刚才在同一个地方按了 ' + Math.max(2, p.n.probe) + ' 下。它没有第二个答案。',
            '有些东西不是卡住了。是你还没肯让它过去。',
          ];
        },
        next: 'menu',
      };

      D.psy_repeat = {
        who: '艾',
        enter() { const p = S(); if (p) { p.ev.repeat = 1; self.touch(); } },
        lines: () => {
          const p = S() || { lastAsk: '那句话' };
          return [
            '（他没抬头。）',
            '问过了。',
            '你刚才问的是：「' + (p.lastAsk || '那句话') + '」。',
            '（他终于抬眼看你。）',
            '不用怕漏掉什么。漏掉的，我这儿都有记录。',
            '倒是你——你刚才那一下，停得比这句话该停的时间长。',
          ];
        },
        next: 'menu',
      };

      D.psy_away = {
        who: '艾',
        enter() { const p = S(); if (p) { p.ev.awayAsk = 1; self.touch(); } },
        lines: () => {
          const p = S() || { n: { blurs: 0 } };
          return [
            '（他等你坐下，才开口。）',
            '刚才那一下，你的手离开窗口了。',
            '（他没问你去做什么。）',
            '我不记这个。人总得有一会儿不在。',
            '……不过你要是每次都回来，我会记住这个。回来这件事，比一直坐着难。',
          ];
        },
        next: 'menu',
      };

      D.psy_stare = {
        who: '艾',
        enter() { const p = S(); if (p) { p.ev.stareAsk = 1; self.touch(); } },
        lines: () => {
          const p = S() || { n: { stares: 0 } };
          return [
            '（你把视线收回来。）',
            '看出来了？',
            '你一共在我脸上停了 ' + p.n.stares + ' 次，每次都比看别处长。',
            '（他笑了一下，很浅。）',
            '前面那些人看的是柜台。你看的是我。',
            '这不礼貌。不过我需要有人看看我，看看我还在不在这儿。',
          ];
        },
        next: 'menu',
      };
    },

    /* ============================================================
       侧写
       ============================================================ */
    report() {
      const p = S();
      const St = global.State || {};
      if (!p) return '<div class="ar-empty">还没有坐下。</div>';

      const n = p.n;
      const mins = Math.max(1, Math.round(n.ms / 60000));
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const sec = (no, k, v, body, mech) =>
        '<div class="psy-sec">' +
        '<div class="psy-k"><b>' + no + '</b><span>' + k + '</span><em>' + v + '</em></div>' +
        '<p>' + body + '</p>' +
        (mech ? '<p class="psy-mech">' + mech + '</p>' : '') +
        (NOTES[no] ? '<p class="psy-note">' + NOTES[no] + '</p>' : '') +
        '</div>';

      if (n.clicks < 4 && mins < 1) {
        return '<div class="psy-head"><div class="psy-h1">观 察 记 录</div>' +
          '<div class="psy-h2">第 036 号</div>' +
          '<div class="psy-h3">记录人 艾　·　方式：不问，只看</div></div>' +
          '<div class="ar-empty">你才刚坐下。<br>这本子要等你动过几回，才写得出来。</div>';
      }

      const out = [];
      out.push('<div class="psy-head">' +
        '<div class="psy-h1">观 察 记 录</div>' +
        '<div class="psy-h2">第 036 号 · 本局 ' + mins + ' 分钟</div>' +
        '<div class="psy-h3">记录人 艾　·　方式：不问，只看</div>' +
        '</div>');
      out.push('<p class="psy-intro">你从坐下到现在，一共按了 ' + n.clicks + ' 下，说了 ' +
        n.adv + ' 句话，跳过了 ' + n.skips + ' 行字。' +
        '说出来的那些不进这本子。没说的才进。</p>');

      /* 一 */
      const firstSec = Math.round(n.firstClick / 100) / 10;
      out.push(sec('一', '你在门口站了一会儿', firstSec + ' 秒',
        '你进门以后，停了 ' + firstSec + ' 秒才碰第一样东西。' +
        (firstSec > 8 ? '这个时间不算短。' : '这个时间不算长。') +
        '前面三十五个人里，有十一个在门口站过半分钟以上——那十一个人，后来都办了。' +
        '停得越久，越难空手走出去。',
        '陌生环境里的第一次动手，平均要等九秒。那九秒不是在思考，是在找：这里谁说了算。'));

      /* 二 */
      out.push(sec('二', '你的手比嘴快', n.clicks + ' 下',
        '一共按了 ' + n.clicks + ' 下，其中 ' + n.fast + ' 下和上一响隔不到一秒。' +
        (n.fast > n.clicks * 0.4
          ? '你按得有点急。急的人不是在赶时间，是在换一个确定：按下去，它总得有个反应。'
          : '你按得不快。这在这儿很少见——大多数人坐下来，先要把能按的都按一遍，才肯说话。'),
        '人需要的常常不是答案，是"有回应"这件事本身。这一点，和赌桌上的手是同一套东西。'));

      /* 三：路线 */
      const routeArr = (p.path || []).filter((x) => NAME_CN[x]).slice(0, 9);
      if (routeArr.length >= 3) {
        out.push(sec('三', '你走的这条路', routeArr.length + ' 个地方',
          '你的顺序是：' + routeArr.map(cnScreen).join(' → ') + '。' +
          '（有的地方你只站了几十秒，有的地方你坐了十几分钟。）' +
          '你回去的那几处，都是同一间屋子——只是换了个说法。',
          '人记住一条路，记的不是长度，是拐弯。所以多年以后你能想起楼梯，想不起走廊。'));
      }

      /* 四：回头 */
      let topName = '', topN = 0;
      Object.keys(p.scr).forEach((k) => {
        if (p.scr[k].n > topN) { topN = p.scr[k].n; topName = k; }
      });
      out.push(sec('四', '你回头了', n.back + ' 次',
        n.back
          ? '同一个地方，你回去过 ' + n.back + ' 次。回得最多的是「' + cnScreen(topName) + '」，' + topN + ' 次。' +
            '门在身后关上的时候，人总要回头看一眼。不是舍不得，是确认它真的关上了。'
          : '你一次也没回头。走哪儿算哪儿。这要么是心里很定，要么是已经不想再看第二眼。',
        '没做完的事，在记忆里占的分量比做完的重。这个不对称，一九二七年就有人量过。'));

      /* 五：同一处 */
      out.push(sec('五', '同一个地方，你按了几遍', n.probe + ' 遍',
        n.probe
          ? '有一处，你按了 ' + n.probe + ' 下。它没有变。你还是按了。'
          : '你没有在同一个地方多按过。一次没有。这比你想的难。',
        '反复确认的人，不信的通常不是那件东西，是自己刚才那一遍。'));

      /* 六：停 */
      if (p.long.ms > 1800 && p.long.text) {
        out.push(sec('六', '你停在哪一句上', fmt(p.long.ms),
          '这一局你停得最久的一次，是「' + esc(p.long.text.slice(0, 34)) + '」，' + fmt(p.long.ms) + '。' +
          (p.long.ms > 9000 ? '这个长度，已经不是在挑哪一句了。是在想能不能不挑。'
            : '不算长。但整局里，你只在这一句上停了这么久。'),
          '两个答案一样重的时候，人会开始看旁边——找一个不存在的第三个。'));
      }

      /* 七：读 */
      out.push(sec('七', '你跳过了多少行', n.skips + ' 次',
        n.skips
          ? '你把正在走的字按停了 ' + n.skips + ' 次。跳过的那些还是进了眼睛，只是没进脑子。' +
            (n.skips > 20 ? '你多半在等一件事：等它说到你能接得上的地方。' : '')
          : '你一次也没跳。字是一个一个走完的。这间店里，这样的人不多。',
        '人读对自己不利的句子会慢下来。你跳得快，说明那些句子还没轮到你。'));

      /* 八：走神 */
      out.push(sec('八', '你离开过几回', n.blurs + ' 次',
        n.blurs
          ? '你的手离开窗口 ' + n.blurs + ' 回。我没问你去做什么了。' +
            (n.idleMs > 30000 ? '其中有 ' + fmt(n.idleMs) + '，你人在这儿，眼睛不在。' : '')
          : '你一次也没离开。从坐下到现在，你一直在这儿。',
        '逃避不是没看见。是先看一眼，再把眼睛挪开——这一步有名字，叫经验性回避。'));

      /* 九：掀手 */
      const dd = (St.sys && St.sys.duty) || {};
      const peeks = dd.peek || 0;
      out.push(sec('九', '你掀开过几只手', peeks + ' 只',
        peeks
          ? '你掀开了 ' + peeks + ' 只。知道别人的秘密，会让自己那点秘密变轻。'
          : '七个人，你一只也没掀。你宁可少知道一点——或者说，你不想用那一格油去换。',
        '这不是残忍，是道德许可：人做完一件自认为正当的事，就更容易做下一件不那么正当的。'));

      /* 十：排 */
      const picks = dd.picks || [];
      if (picks.length) {
        const c = { truth: 0, rule: 0, theirs: 0, refuse: 0, selfpay: 0 };
        picks.forEach((x) => { c[x.kind] = (c[x.kind] || 0) + 1; });
        out.push(sec('十', '你给他们排了序', picks.length + ' 行',
          '照实 ' + c.truth + '，照规矩 ' + c.rule + '，照他说的 ' + c.theirs +
          '，不收 ' + c.refuse + '，拿自己的东西抵 ' + c.selfpay + '。' +
          (c.refuse >= 2 ? '你不是没算，你算完了还是写了「不收」。'
            : (c.theirs >= 3 ? '你把最难的那几笔，都交给了他们自己说的那句话。'
              : '你大体上按规矩走。规矩是最省力的那种善良。')),
          '不能全救的时候，人会开始排序，然后把排序说成原则。这是认知失调最省力的一种解法。'));
      }

      /* 十一：油 */
      if (typeof dd.oil === 'number') {
        out.push(sec('十一', '收摊时你手上还剩', dd.oil + ' 格油',
          dd.oil <= 0
            ? '一格也没剩。你把能烧的都烧了，还差一半。'
            : (dd.oil <= 3 ? '剩 ' + dd.oil + ' 格。够救一个人，不够救第二个。'
              : '剩 ' + dd.oil + ' 格。你留了底——留着底的人，通常还想着明天。'),
          '损失厌恶：同样一份代价，写成"失去"，比写成"没得到"，重两倍。'));
      }

      /* 十二：在谁身上看得久 */
      const gs = p.guests || {};
      const seen = Object.keys(gs).filter((k) => gs[k] > 0);
      const gid = seen.sort((a, b) => gs[b] - gs[a])[0];
      if (gid) {
        const list = global.DUTY_GUESTS || [];
        const g = list.filter((x) => x.id === gid)[0];
        const who = g ? g.name : '一位客人';
        const fast = seen.sort((a, b) => gs[a] - gs[b])[0];
        const g2 = list.filter((x) => x.id === fast)[0];
        out.push(sec('十二', '你在谁身上看得最久', fmt(gs[gid]),
          '你在「' + who + '」身上停了 ' + fmt(gs[gid]) + '。' +
          (g2 && g2.id !== gid ? '看「' + g2.name + '」只用了 ' + fmt(gs[fast]) + '。' : '') +
          '看得久，不一定是他更重要。是他更难看懂。',
          '人会把"看不懂"误当成"重要"。注视时长，是一种很不可靠的秤。'));
      }

      /* 十三：问 */
      const sides = (global.Sides && global.Sides.doneCount) ? global.Sides.doneCount() : 0;
      const talks = Object.keys((St.sys && St.sys.npcs) || {}).length;
      out.push(sec('十三', '你问过他几件事', sides + ' 件',
        '十三条旁支，你问开了 ' + sides + ' 条；六个纸人，你和 ' + talks + ' 个说过话。' +
        (sides >= 8 ? '他本来不打算说这么多。是你一直问。'
          : (sides === 0 ? '你一件也没问。他也没主动说。你们两个坐得很安静。'
            : '问得不快。每问一件，你都要先把上一件放回去。')),
        '人对沉默的人的兴趣，和他对沉默的恐惧，常常是同一个数。'));

      /* 十四：找 */
      out.push(sec('十四', '你找过这间屋子的后面吗', n.snoop ? '找过' : '没有',
        n.snoop
          ? '你按了 ' + n.snoop + ' 次不该按的键。你在找这间屋子的后面。'
          : '你没有找过。你信了它给你的正面。',
        '被观察的人，第一反应不是改变行为，是找出观察者。你没有找——这很少见。'));

      /* 十五：结论 */
      out.push(this.verdict(p));

      /* 附：他的手法 */
      const ap = [
        ['一', '先押小的', '我第一次没让你押记忆。我让你押一件小东西：一个愿望、一段日期、一个名字。' +
          '你押了。第二次就更容易。',
          '门槛一旦被跨过一次，就不再是门槛，是台阶。人对自己的判断，看的是上一次，不是这一次。'],
        ['二', '从不催你', '我从来不催。催出来的决定是假的，假的决定事后不认账，我要的是你认账的那一种。' +
          '我把时间给足，让你自己把自己劝服。',
          '时间压力会让人退回默认选项。反过来，时间一多，人就会替对方找理由——这叫理由化，不是理性。'],
        ['三', '数字要写细', '账上那些「八百六」「四块二」「四千八」，不是我算得细。是细了才有人信。' +
          '一个约数，人是记不住的；一个零头，人会记一辈子。',
          '具体的信息比抽象的信息更容易被当成真的。这不是逻辑，是手感。'],
        ['四', '先给一个能救的', '七个人里，我总把最容易的那个放在前面。' +
          '你要是一开始就发现一个也救不了，你会坐着不动。有一个能救，你就会往下走。',
          '全无希望时人放弃，有一线时人继续。希望不需要大，只需要具体。'],
        ['五', '让你自己写', '那一行从来不是我写的。我只把笔推过去。' +
          '你写过字的纸，你事后会替它说话。',
          '自己参与作出的决定，事后评价会更高。人不是在为结果辩护，是在为自己辩护。'],
        ['六', '油只给九格', '九格不是算出来的，是试出来的。给十二格，人会试着全救，救不动就恨我。' +
          '给九格，人一开始就知道不够，就会开始选。',
          '资源稀缺会收窄注意力：人只盯着眼前那一格，看不见整张桌子。'],
        ['七', '最后给你看这本子', '我本来不给人看。今天给你看，是因为你已经看见了。' +
          '被看着的人会变成另一个人；看得久了，那个人会留下来。',
          '观察者效应：测量本身会改变被测的东西。我量了你一整晚，你也量了我一整晚。'],
        ['八', '说你是最后一个', '外面没有人排队。这句话我说了三十五次。' +
          '一个人坐着的时候，答应得最快。',
          '孤独会降低人对风险的估计。这不是勇敢，是身边没有别人可以商量。'],
        ['九', '这本子我改了署名', '头三十五年，这本子登记的是「记录人：掌柜」。今年我改成了「记录人 艾」。' +
          '没什么原因，就是写着写着，想用自己的名字。' +
          '还有一件事：写到第 036 号这一页，我发现我不是在看你 —— 我是在看你眼里的我自己。',
          '观察者一旦走进被观察的位置，「客观」就结束了。我没有停笔。'],
      ];
      out.push('<div class="psy-app">' +
        '<div class="psy-app-h">附 · 这间店是这么做的</div>' +
        '<p class="psy-app-i">（这一节他本来不打算写下来。写下来，手法就不算手法了。）</p>' +
        ap.map(([no, k, body, mech]) =>
          '<div class="psy-sec"><div class="psy-k"><b>' + no + '</b><span>' + k + '</span></div>' +
          '<p>' + body + '</p><p class="psy-mech">' + mech + '</p></div>').join('') +
        '</div>');

      out.push('<div class="psy-foot">以上，没有一条是你说的。<br>' +
        '（这一页不用你填。你每动一下，它就变一点。）</div>');

      return out.join('');
    },

    verdict(p) {
      const k = this.dom();
      const n = p.n;
      const T = {
        rush: ['先做再说的人',
          '你这一局几乎没停过。手先到，脑子后到。这样的人在柜台前面活得下来，因为柜台最怕的是犹豫。',
          '（他把笔搁下。）你以后会做对很多事，也会做错一两件大的。错的那一两件，事后想起来，当时你其实知道。'],
        pause: ['算清楚才动的人',
          '你每一次都停。停得不算久，但没有一次是顺着惯性按下去的。',
          '（他看着你。）算得清是好事。不过这儿的账，最后都不是算平的。'],
        probe: ['要按第二遍才信的人',
          '同一样东西，你总要再看一次。不是不信它，是不信自己刚才那一遍。',
          '（他把纸推回来。）第二遍是对的。第三遍开始，就是你在跟自己较劲了。'],
        back: ['总会回头的人',
          '你走了又回来。回来的时候不说话，先看灯还亮不亮。',
          '（他往门口看了一眼。）回头不是舍不得。是还没跟它告别完。'],
        watch: ['看得太久的人',
          '你在人和东西上停的时间，比该停的长。看久了，会看出本来没有的东西。',
          '（他把灯芯拨了一下。）看出来的那些，有一半是真的。另一半，是你想让它真。'],
        away: ['常常走开的人',
          '你离开过几次。每次都回来。这比一直坐着难。',
          '（他没抬头。）走开没关系。我只是想知道，你回来的时候，是不是还想坐这张椅子。'],
        quiet: ['安静的人',
          '你既不急，也不磨。按下去，看一眼，再按下一个。这样的手，最难看懂。',
          '（他很久没说话。）我看了你半天，没看出你想干什么。这在我这儿是头一回。'],
      };
      const t = T[k] || T.quiet;
      return '<div class="psy-sec psy-end">' +
        '<div class="psy-k"><b>十五</b><span>结论</span><em>' + t[0] + '</em></div>' +
        '<p>' + t[1] + '</p>' +
        '<p class="psy-mech">' + t[2] + '</p>' +
        '<p class="psy-note">（他在下面画了一道线，没写字。）</p>' +
        '</div>';
    },
  };

  /* ---------------- 边上的话 ---------------- */
  const BANK = {
    pause: [
      '（你没动。灯也不催。）',
      '（想清楚再动。这里没有第二个小时。）',
      '（有些问题，想久了会自己变小。）',
      '（你刚才那口气，停在半路。）',
      '（他把手从柜台上收了回去，等你。）',
    ],
    rush: [
      '（你走得太快了。灰还没落。）',
      '（灯跟着你的手晃了一下。）',
      '（这里的东西，翻快了会散。）',
      '（你翻页的声音，比刚才急。）',
      '（慢一点。它不会跑。）',
    ],
    back: [
      '（你回来了。门没锁。）',
      '（同一个地方，看第二遍会不一样。第三遍就一样了。）',
      '（你又在门口站了一下。）',
      '（灯记得你。它闪的方式和刚才一样。）',
    ],
    probe: [
      '（你按的地方，已经有一点旧了。）',
      '（它不会因为你多按一次就换一个答案。）',
      '（手指比眼睛更不肯信。）',
      '（再按一下，它还是这样。）',
    ],
    watch: [
      '（你看得太久了。它在等你先眨眼。）',
      '（看久的东西，会长出你没看见的部分。）',
      '（你还没走。它也没动。）',
    ],
    away: [
      '（你刚才不在这里。）',
      '（回来就好。灯一直亮着。）',
      '（人总得有一会儿不在。）',
    ],
    quiet: [
      '（屋子比你安静。）',
      '（灯芯短了一点。你没听见它短的那一声。）',
      '（柜台上的灰，落得很慢。）',
      '（你坐着。他也坐着。谁也没先开口。）',
      '（外面有车过去。玻璃震了一下。）',
      '（纸边卷起来了。没有人去按。）',
    ],
  };

  /* 每一条旁边，他都写一行小字。不是结论，是他自己的那一份。 */
  const NOTES = {
    '一': '（旁注：这一栏我以前不记。后来发现，等得久的人，走得也快。）',
    '二': '（旁注：手快的人，心里通常已经先答应了。）',
    '三': '（旁注：路是记不住的。人记住的是在哪儿拐的弯。）',
    '四': '（旁注：回头的次数我记了十七年。最多的一个，回来了四十一次。）',
    '五': '（旁注：按到第二遍的时候，人其实已经知道答案了。）',
    '六': '（旁注：停得最久的那一句，往往不是最难的。是最像自己的。）',
    '七': '（旁注：跳过的字，后来都会以别的方式回来。）',
    '八': '（旁注：走开的人，回来得比坐着的人勤。）',
    '九': '（旁注：掀手的人，后来都不看脸了。）',
    '十': '（旁注：排过序的人，第二年排得更快。）',
    '十一': '（旁注：留底的人，救的从来不是别人。）',
    '十二': '（旁注：看一个人看得久，多半是在他身上找自己。）',
    '十三': '（旁注：问的人少。问到底的，更少。）',
    '十四': '（旁注：找过后面的，一般就坐不久了。）',
  };

  const NAME_CN = {
    mail: '邮件', download: '下载', login: '登录', hall: '记忆殿',
    contract: '登记', counter: '柜台', verify: '核验', stash: '木箱',
    street: '街', night: '守夜', duty: '当班', root: '根目录',
    anomaly: '异常', moyun: '墨云', space: '里间', final: '终章',
    end: '结局', win98: '旧系统', dark: '黑暗', doll: '纸人', soul: '叫魂',
    hands: '木箱', pry: '机箱', lock: '锁', print: '打印', ledger: '账本',
    film: '胶片', scale: '秤', oil: '油', clock: '钟', scratch: '刮',
    layer: '渲染层', rhythm: '断点',
  };
  function cnScreen(k) { return NAME_CN[k] || '别处'; }

  function fmt(ms) {
    ms = Math.max(0, Math.round(ms));
    if (ms < 1000) return ms + ' 毫秒';
    if (ms < 60000) return (ms / 1000).toFixed(1) + ' 秒';
    const m = Math.floor(ms / 60000), s = Math.round((ms % 60000) / 1000);
    return m + ' 分 ' + s + ' 秒';
  }

  global.Psy = Psy;
  if (global.G) global.G.Psy = Psy;

  /* 由 main.js 在读完存档之后叫它 —— 早于存档启动，会把自己的空白记录盖掉人家的。 */
})(window);
