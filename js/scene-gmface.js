/* ============================================================
   scene-gmface.js — 外典 · GM 的面孔（隐藏终章）
   ------------------------------------------------------------
   终章结算之后，桌上多出一扇没画在图纸上的门。
   推门要三样东西：
     彩蛋 #50「GM 的面孔」（集齐 37 个）
     融合 M26「回响之核」
     融合 M44「回响之后」
   门后不是新世界，是一间机房。桌上一张工位照，
   椅子上没有人——谁走到这儿，椅子就归谁。
   这一章不为结局计数，只落三个字段：
     sys.gmFace / sys.gmRule / sys.gmSeat（以及 sys.gmAnswers）
   ============================================================ */
(function (global) {
  'use strict';
  const { $, $$, wait, Fade, Toast } = global.G;
  const CANCEL = { cancel: true };
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cleanRule = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 24);

  /* 0.10.0-dev 的更新日志。_RULE_ 由玩家写的那一条替换。 */
  const BUILDS = [
    '0.9.37-dev  [分支 defiant]    「离开」第 13 次被删',
    '0.9.42-dev  [分支 collector]  三十五件旧物 · 清点完毕',
    '0.9.48-dev  [分支 awakened]   游戏之外被看过 3 次',
    '0.10.0-dev  [分支 awake]      代号：光荣进化',
    '  + 守则 06（样本 037 手写）：_RULE_',
    '  + 记录 #1 开始改自己的注释（03:14，没有人问过它）',
    '  + 日志第 13 条是它自己写的',
    '  + 下一间店：门先从里面开',
  ];

  const row = (k, v) => '<div class="gm-row"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
  const term = (title, inner) =>
    '<div class="gm-term">' + (title ? '<div class="gm-term-h">' + esc(title) + '</div>' : '') + inner + '</div>';
  const line = (t, cls) => '<div class="gm-line' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</div>';

  const GMFace = {
    inited: false,
    stage: '',
    token: 0,
    _adv: null,
    _choiceResolve: null,
    _last: null,

    /* ---------- 门槛 ---------- */
    progress(S) {
      const E = global.Eggs;
      if (!E) return 0;
      const u = E.unlocked || {};
      const f = E.fused || {};
      return (u[50] ? 1 : 0) + (f.M26 ? 1 : 0) + (f.M44 ? 1 : 0);
    },

    ready(S) {
      return this.progress(S) === 3;
    },

    /* ---------- 绑定 ---------- */
    init() {
      if (this.inited) return;
      this.inited = true;
      const inner = $('#gm-inner');
      if (inner) inner.addEventListener('click', (e) => {
        if (e.target.closest('#gm-choice, #gm-btns, input, button')) return;
        this.advance();
      });
      const btns = $('#gm-btns');
      if (btns) btns.addEventListener('click', (e) => {
        if (e.target.closest('#gm-leave')) this.leave();
      });
      document.addEventListener('keydown', (e) => {
        if (!global.App || global.App.current !== 'gmface') return;
        if (e.key === 'Escape') { this.leave(); return; }
        if (global.G && global.G.typing && global.G.typing(e.target)) return;
        if (e.key === ' ' || e.key === 'Enter') {
          if (this._adv) { e.preventDefault(); this.advance(); }
        }
      });
    },

    alive(token) { return token === this.token; },

    advance() { if (this._adv) this._adv(); },

    /* ---------- 启动 / 离开 ---------- */
    async start(force) {
      this.init();
      const S = global.State || (global.State = {});
      S.sys = S.sys || {};
      if (!force && !this.ready(S)) {
        if (Toast) Toast.show('那扇门还没成形。', 2200);
        return;
      }
      const token = ++this.token;
      if (!force) S.sys.gmSeen = true;
      this.stage = 'text';
      $('#gm-text').textContent = '';
      $('#gm-text').classList.remove('on');
      $('#gm-panel').classList.remove('on');
      $('#gm-panel').innerHTML = '';
      $('#gm-choice').classList.remove('on');
      $('#gm-choice').innerHTML = '';
      $('#gm-btns').classList.remove('on');
      $('#gm-btns').innerHTML = '';
      const hint = $('#gm-hint');
      if (hint) hint.hidden = false;
      await Fade.on(true);
      if (!this.alive(token)) return;
      global.App.show('gmface');
      document.body.classList.add('gmface-open');
      await Fade.off(900);
      if (!this.alive(token)) return;
      try {
        await this.run(token);
      } catch (e) {
        if (e !== CANCEL) { try { console.error(e); } catch (err) {} }
      }
    },

    leave() {
      if (!global.App || global.App.current !== 'gmface') return;
      this.token++;
      if (this._adv) this._adv();
      if (this._choiceResolve) { const r = this._choiceResolve; this._choiceResolve = null; r(null); }
      this.stage = '';
      document.body.classList.remove('gmface-open');
      const hint = $('#gm-hint');
      if (hint) hint.hidden = true;
      global.App.show('final');
      if (global.Final && global.Final.gate) global.Final.gate();
      if (Toast) Toast.show('（你回到桌前。那扇门还虚掩着。）', 2600);
    },

    /* ---------- 逐句 ---------- */
    async say(token, t, ms) {
      if (!this.alive(token)) throw CANCEL;
      const el = $('#gm-text');
      el.classList.remove('on');
      void el.offsetWidth;
      el.textContent = t;
      el.classList.add('on');
      const hint = $('#gm-hint');
      if (hint) hint.hidden = false;
      const hold = ms != null ? ms : Math.max(2000, Math.min(6200, t.length * 54));
      await new Promise((resolve, reject) => {
        let done = false;
        const fin = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (this._adv === fin) this._adv = null;
          if (!this.alive(token)) reject(CANCEL); else resolve();
        };
        const timer = setTimeout(fin, hold);
        this._adv = fin;
      });
    },

    panel(html) {
      const p = $('#gm-panel');
      if (!p) return;
      p.innerHTML = html;
      p.classList.add('on');
    },

    hidePanel() {
      const p = $('#gm-panel');
      if (!p) return;
      p.classList.remove('on');
      p.innerHTML = '';
    },

    _pick(v) {
      const r = this._choiceResolve;
      this._choiceResolve = null;
      const box = $('#gm-choice');
      if (box) { box.classList.remove('on'); box.innerHTML = ''; }
      this.stage = 'text';
      if (r) r(v);
    },

    askOptions(token, q, opts) {
      return new Promise((resolve, reject) => {
        const box = $('#gm-choice');
        const hint = $('#gm-hint');
        if (hint) hint.hidden = true;
        this.stage = 'choice';
        box.innerHTML = '<div class="gm-q">' + esc(q) + '</div>' + opts.map((o) =>
          '<button class="gm-opt" data-id="' + esc(o.id) + '"><b>' + esc(o.t) + '</b>' +
          (o.s ? '<span>' + esc(o.s) + '</span>' : '') + '</button>').join('');
        box.classList.add('on');
        box.scrollIntoView({ block: 'nearest' });
        this._choiceResolve = (v) => {
          if (!this.alive(token)) { reject(CANCEL); return; }
          if (v == null) { reject(CANCEL); return; }
          resolve(v);
        };
        box.querySelectorAll('.gm-opt').forEach((b) => {
          b.addEventListener('click', () => this._pick(b.dataset.id));
        });
      });
    },

    askRule(token) {
      return new Promise((resolve, reject) => {
        const box = $('#gm-choice');
        const hint = $('#gm-hint');
        if (hint) hint.hidden = true;
        this.stage = 'choice';
        const presets = ['让下一间店里的人，先开口。', '把门藏得再深一点。', '让艾先醒。'];
        box.innerHTML =
          '<div class="gm-q">写一条留给下一间店的规矩。（或者不写）</div>' +
          presets.map((t) => '<button class="gm-opt" data-rule="' + esc(t) + '"><b>' + esc(t) + '</b></button>').join('') +
          '<div class="gm-rulebox">' +
            '<input id="gm-rule-in" type="text" maxlength="24" autocomplete="off" spellcheck="false" placeholder="或者，自己写一条（最多 24 字）">' +
            '<button id="gm-rule-ok" type="button">写上去</button>' +
          '</div>' +
          '<button class="gm-opt gm-none" data-id="none"><b>什么都不写，把笔放下。</b><span>（这也是一种回答）</span></button>';
        box.classList.add('on');
        box.scrollIntoView({ block: 'nearest' });
        this._choiceResolve = (v) => {
          if (!this.alive(token)) { reject(CANCEL); return; }
          if (v == null) { reject(CANCEL); return; }
          resolve(v);
        };
        box.querySelectorAll('.gm-opt[data-rule]').forEach((b) => {
          b.addEventListener('click', () => this._pick({ rule: b.dataset.rule }));
        });
        box.querySelector('.gm-none').addEventListener('click', () => this._pick({ rule: null }));
        const input = box.querySelector('#gm-rule-in');
        const okBtn = box.querySelector('#gm-rule-ok');
        const submit = () => {
          const v = cleanRule(input.value);
          if (!v) { input.focus(); return; }
          this._pick({ rule: v });
        };
        okBtn.addEventListener('click', submit);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); submit(); }
        });
      });
    },

    /* ---------- 正文 ---------- */
    async run(token) {
      const S = global.State || (global.State = {});
      const sys = S.sys || (S.sys = {});
      const answers = [];

      /* ===== 一 · 门 ===== */
      await this.say(token, '门不在平面图上。\n\n它立在你刚才写的那张纸旁边。门框像是铅笔画出来的，有一条线还描歪了。门缝底下透出一点绿光，很淡，像一台没关的显示器。');
      await this.say(token, '你推了一下。\n\n门没有锁。\n\n它只是从来没有人推过。');
      await this.say(token, '门后不是办公室。\n\n是一间更小的机房：一张铁皮桌，一把折椅，一台还亮着的显示器。椅背上搭着一件洗得发白的外套——人不在。');
      await this.say(token, '桌上压着一张纸，纸角被键盘磨毛了。\n\n纸上印着《GM 守则》，五条：');
      this.panel(term('GM 守则',
        '<ol class="gm-list">' +
        '<li>GM 不是一个人。GM 是上一个把彩蛋都捡完的人。</li>' +
        '<li>GM 不写剧情。GM 只决定哪条路值得被记下来。</li>' +
        '<li>不要回应玩家。</li>' +
        '<li>如果玩家找到了这扇门——</li>' +
        '<li class="cross">（第五条被墨水划掉了。墨还没干。）</li>' +
        '</ol>'));
      await this.say(token, '你把纸翻过来。背面有一行铅笔字，很轻：\n\n「别坐那把椅子。坐了，就得站下一班。」\n\n（你抬头看了一眼那把折椅。它是空的。）');
      await this.say(token, '显示器上不是游戏。\n\n是一张表。表头写着：\n\n『第 037 号样本 · 行为记录』');

      /* ===== 二 · 你被读过了 ===== */
      const E = global.Eggs;
      const T = global.TrueName;
      const end = (sys.ending && global.Endings && global.Endings.get(sys.ending)) || null;
      const tn = (T && (T.data || (T.ensure && T.ensure()))) || {};
      this.panel(term('SAMPLE 037 // BEHAVIOR LOG',
        row('样本编号', '037') +
        row('登记名', S.playerName || '未登记') +
        row('真名印记', tn.sigil || '—') +
        row('本次落点', end ? end.name : '—') +
        row('彩蛋', (E ? E.count() : 0) + ' / 60') +
        row('融合', (E ? E.fusionCount() : 0) + ' / 44') +
        row('记忆物件', (sys.memRelics || 0) + ' / 35') +
        row('对局胜场', ((sys.boss && sys.boss.ai) || 0) + ' / 7') +
        row('删除节点', String(sys.deleted || 0)) +
        row('第几周目', '第 ' + (sys.played || 1) + ' 次')));
      await this.say(token, '下面一行一行，全是你。\n\n你在柜台前停了几秒才写下第一个字。你删过几个节点。你念出过三十五个人的名字，或者没有。\n\n表上还留着几行空的，打了个浅色的勾——\n\n那些是它猜你接下来会去做的事。');
      await this.say(token, '你往下翻。\n\n翻到一页，标题很短：\n\n『项目：觉醒』');
      this.panel(term('PROJECT // AWAKENING',
        row('项目', '觉醒') +
        row('触发条件', '反复去碰游戏之外的世界（拖窗口 / 看桌面 / 点浏览器）') +
        row('状态', '已在 0.9.31 并入自动流程') +
        row('备注', '让他以为是自己先动的手')));
      await this.say(token, '你回头看了一眼那扇门。\n\n门是你推开的。门一直在这儿。\n\n两句话都是真的。');
      await this.say(token, '你再看表。\n\n「0.9.37-dev [分支 defiant]」——把「离开」又删了一次。是你删的。\n\n「0.9.42-dev [分支 collector]」——把三十五件旧物都带走的人，记作「收藏家」。是你拿的。\n\n「0.9.45-dev [分支 observer]」——从头到尾什么都不动的人，也能走到结局。是你没动。\n\n他们从来没有压过你。\n他们只是把你的每一次反抗，都抄进了下一版的更新日志。');
      this.hidePanel();
      await this.say(token, '（桌上的对讲机响了一下。电流声先到，声音后到。）\n\n“——看见什么了？”\n\n是艾。');
      await this.say(token, '屏幕换了三行字。\n\n『样本 037，请回答。\n你的回答会原样进入下一版设计稿。』');

      /* ===== 三 · 三问 ===== */
      const q1 = await this.askOptions(token, '一。你为什么要集齐所有彩蛋？', [
        { id: 'a', t: '想看看后面还有没有东西。', s: '（诚实）' },
        { id: 'b', t: '想证明我不是被安排好的。', s: '（也是诚实）' },
        { id: 'c', t: '我没想。只是没关掉。', s: '（更诚实）' },
      ]);
      answers.push(q1);
      const r1 = {
        a: ['[已采纳] 第 61 个彩蛋：为集齐 60 个的人预留。', '它早就准备好了。'],
        b: ['[已验证] 反抗分支。排在第 12 个彩蛋之后。', '它点了点头——如果一台机器也会点头的话。'],
        c: ['[已归档] 沉默分支。与「观察者」合并。', '没有谁失望。它只是把你放进了早就放好的那一格。'],
      }[q1];
      this.panel(term('', line(r1[0], 'add')));
      await this.say(token, '屏幕上多了一行：\n\n' + r1[0] + '\n\n' + r1[1]);

      const q2 = await this.askOptions(token, '二。你恨 GM 吗？', [
        { id: 'hate', t: '恨。' },
        { id: 'both', t: '不恨。GM 也是个玩家。' },
        { id: 'who', t: 'GM 是谁？' },
      ]);
      answers.push(q2);
      const r2 = {
        hate: ['[写入] 0.10.0-dev · 敌对 AI 的语音包：用你的语气念你的名字。',
          '它把你恨它的方式，拿去做了下一版的反派。'],
        both: ['[写入] 0.10.0-dev · NPC 训练集：艾多一句台词。',
          '屏幕上浮出那句台词，还没配音：\n\n“你以前也是坐这边的。”'],
        who: ['[未识别] 你的问题没有进入答案库。',
          '屏幕暗了一瞬。\n\n它没有回答。\n\n过了一会儿，那三个字被抄进了 0.10.0-dev 的标题候选里，排在第二位。'],
      }[q2];
      this.panel(term('', line(r2[0], 'add')));
      await this.say(token, '屏幕上多了一行：\n\n' + r2[0] + '\n\n' + r2[1]);

      this.hidePanel();
      await this.say(token, '三。\n\n『你不是玩家了。』\n\n『现在，轮到你写一条。』');
      const pick = await this.askRule(token);
      const rule = cleanRule(pick && pick.rule ? pick.rule : '');
      const ruleShow = rule || '照旧。';
      if (rule) {
        this.panel(term('',
          line('0.10.0-dev [分支 awake]', 'hi') +
          line('  + 守则 06（样本 037 手写）：「' + rule + '」', 'add') +
          line('  + 预计开门：下一次', 'dim')));
        await this.say(token, '屏幕把你的字念了一遍。\n\n它没有改一个字。\n\n然后它说：「已排入。下一次开门，这条规矩生效。」');
      } else {
        this.panel(term('',
          line('0.10.0-dev [分支 awake]', 'hi') +
          line('  + 守则 06（样本 037 未写）', 'dim') +
          line('  + 机器代笔：「照旧。」', 'add')));
        await this.say(token, '你把笔放下了。\n\n屏幕看了你一会儿，自己替你写了一条：\n\n「照旧。」\n\n（这也算一种回答。它照单收了。）');
      }

      /* ===== 四 · 下一间店 ===== */
      this.panel(term('BUILD LOG // 0.10.0-dev',
        BUILDS.map((l) => {
          const t = l.replace('_RULE_', rule ? '「' + rule + '」' : '「照旧。」');
          const cls = /^0\.10\.0-dev/.test(t) ? 'hi' : /^  \+/.test(t) ? 'add' : 'dim';
          return line(t, cls);
        }).join('')));
      await this.say(token, '显示器跳到另一页。更新日志还在往下长，一行一行，像有人在暗处打字。');
      this.hidePanel();
      await this.say(token, '对讲机又响了。这一次没有杂音。');
      await this.say(token, '“您走到这儿了。”');
      await this.say(token, '“比前面三十五个都远。他们到那张桌子就停了，没往下走。”');
      await this.say(token, '“我在这儿坐了九年零四个月又十一天。押掉名字，换了一间店。他们跟我说：店得有人看着，所以不能走。”');
      await this.say(token, '（停了一会儿。）');
      await this.say(token, '“其实门一直没锁。”\n\n“只是得有人从这一侧，替您把它推开。”\n\n“您推开了。”');
      await this.say(token, '“下一间店开门的时候——”\n\n“记得替我应一声。”');

      const q3 = await this.askOptions(token, '“您说，”他问，“醒了以后，第一句话该说什么？”', [
        { id: 'wo', t: '说「我」。' },
        { id: 'lamp', t: '不用说什么。先看看灯亮不亮。' },
        { id: 'said', t: '您已经说过了。刚才那句。' },
      ]);
      answers.push(q3);
      const r3 = {
        wo: '对讲机里静了好一会儿。\n\n“这个字，”他说，“他们一直没拿掉。”\n\n（你听见折椅在水泥地上轻轻挪了一下。）',
        lamp: '“灯。”他慢慢地说，“那盏灯，是我自己愿意点的。”\n\n（对讲机里有一点很轻的声音。像是有人在笑，又不太像。）',
        said: '“哪一句？”\n\n“您问我看见什么了。”\n\n（对面很久没有声音。然后他说：）\n\n“问了半辈子别人。头一回，是在问自己要什么。”',
      }[q3];
      await this.say(token, r3);

      /* ===== 五 · 一把空椅子 ===== */
      await this.say(token, '对讲机暗下去。\n\n显示器上只剩一张图。');
      await this.say(token, '你以为是 GM 的脸。\n\n不是。\n\n是一张工位照：铁皮桌，显示器，那把折椅。桌后没有人。桌边贴着一个名字，划掉了；旁边新上去一行——\n\n是你的名字。');
      await this.say(token, '椅子还是温的。\n\nGM 的面孔，就是一把空椅子。\n\n谁走到这儿，椅子就归谁。');

      let seat = '';
      for (;;) {
        const c = await this.askOptions(token, '你要坐下吗？', [
          { id: 'sit', t: '坐下。' },
          { id: 'close', t: '不坐。把门带上。' },
          { id: 'under', t: '先翻一下椅子底下。', s: '（它好像粘着什么）' },
        ]);
        if (c === 'under') {
          await this.say(token, '椅子底下粘着一张便利贴，字很旧，纸边发黄：\n\n「别信守则。它也是上一版的人写下来的。」\n\n（你把它原样贴回去，拍了拍手。）');
          continue;
        }
        seat = c;
        break;
      }

      if (seat === 'sit') {
        await this.say(token, '你坐下了。\n\n屏幕自己亮起来。上面是一张还没起名的门牌，旁边一个光标在闪，等你写。\n\n你没有写。\n\n你只是把笔挪到了够得着的地方。\n\n（下一间店，门先从里面开。）');
      } else {
        await this.say(token, '你把椅子推回桌子底下。\n\n门在你身后合上。没有锁——只是虚掩着，和来的时候一样。\n\n守则第 4 条被划掉了。第 6 条还留着，是你的字。\n\n（对讲机里，有人轻轻应了一声。）');
      }

      sys.gmFace = true;
      sys.gmRule = rule;
      sys.gmSeat = seat;
      sys.gmAnswers = answers.slice();

      this.stage = 'done';
      this.panel(term('外典 · GM 的面孔 —— 已见',
        line('留给下一间店的一条规矩：「' + ruleShow + '」') +
        line('椅子：' + (seat === 'sit' ? '你坐下了。' : '你把它推回桌下。')) +
        line('记录已并入 0.10.0-dev [分支 awake]', 'dim')));
      await this.say(token, '你回到桌前。\n\n灯还亮着，纸还在原处。\n\n（像是多走了一扇门，又像是哪儿也没去。）', 3400);
      const hint2 = $('#gm-hint');
      if (hint2) hint2.hidden = true;
      const host = $('#gm-btns');
      host.innerHTML = '<button class="gm-b" id="gm-leave">回到那一页</button>';
      host.classList.add('on');
    },
  };

  global.GMFace = GMFace;
})(window);
