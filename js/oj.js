/* ============================================================
   oj.js — 那台机器
   ------------------------------------------------------------
   第二章以后，柜台上多一台机器。

   客人押下它的时候说：替我看八天。别让它空着。
   机器里跑着一间评测站 —— 机器、题库、用户、钱。
   你每天有两次动作：添一台机器、出一批题、办一场赛、接一条广告。
   撑住，或者看着它空。

   八天以后他会回来取。回不来，就归你。
   ============================================================ */
(function (global) {
  'use strict';

  const { $, Toast } = global.G;
  const S = () => global.State;
  const sy = () => { const s = S(); s.sys = s.sys || {}; return s.sys; };

  const DAYS = 8;
  const COST_MACHINE = 50;
  const COST_RUN = 6;          // 每台机器每天的电
  const CAP_PER = 55;          // 一台机器扛得住的活人
  const AP = 2;

  /* 每天关门以后，站上自己会发生一件事 */
  const EVENTS = {
    2: ['凌晨三点，有人提交了一份空文件。判了 AC。', '（他自己撤回了。讨论区没有人说话。）', 0],
    4: ['讨论区有人贴了一段题解。署名是你。', '（你没有写过那道题。你也没有写过题解。）', 6],
    6: ['一个账号连续登录了 1204 天。今天没来。', '（他最后一份提交，编译错误。）'],
  };

  const OJ = {
    S: null,
    _busy: false,

    /* ---------------- 数字 ---------------- */
    cap() { return this.S.machines * CAP_PER; },
    grow() { return Math.round(this.S.problems * 1.1 + this.S.machines * 3); },
    fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); },

    init() {
      this.S = {
        day: 1, ap: AP,
        money: 120, machines: 1, problems: 5, users: 30,
        crashes: 0, days: 0, log: [], end: null,
      };
      this.log('（开机。风扇转了两声，停了，又转起来。）');
      this.log('站上现在有 30 个人。题库里 5 道题。');
    },

    restore() {
      const o = sy().oj;
      if (!o) {
        /* 已经结过账：不重开一局，只把那张纸拿出来给人看 */
        if (sy().ojDone) { this.S = null; return; }
        this.init();
        return;
      }
      this.S = {
        day: o.day || 1, ap: (o.ap === undefined ? AP : o.ap),
        money: o.money || 0, machines: o.machines || 1,
        problems: o.problems || 0, users: o.users || 0,
        crashes: o.crashes || 0, days: o.days || 0,
        log: (o.log || []).slice(-40), end: o.end || null,
      };
    },

    persist() {
      if (!this.S) return;
      sy().oj = {
        day: this.S.day, ap: this.S.ap, money: this.S.money,
        machines: this.S.machines, problems: this.S.problems,
        users: this.S.users, crashes: this.S.crashes, days: this.S.days,
        log: this.S.log.slice(-40), end: this.S.end,
      };
      if (global.Save) { try { global.Save.touch(); } catch (e) {} }
    },

    log(t, cls) {
      if (!this.S) return;
      this.S.log.push({ t: t, c: cls || '' });
      if (this.S.log.length > 60) this.S.log.shift();
    },

    /* ---------------- 入口（柜台的菜单里那一行） ---------------- */
    entry() {
      const s = S();
      if (!s || (s.ch2 || 0) < 1) return null;
      const o = sy().oj;
      if ((o && o.end) || (!o && sy().ojDone)) {
        return {
          text: '（那台机器关着了。盖子上的灰有一层。）',
          to: null, act: 'OJReview', key: false,
        };
      }
      return {
        text: '（柜台上那台机器还开着。风扇在转。）',
        to: null, act: 'OJStart', key: true,
      };
    },

    /* ---------------- 进入 ---------------- */
    start(opts) {
      if (global.Dlg && global.Dlg.active) { try { global.Dlg.close(); } catch (e) {} }
      this.restore();

      if (!document.getElementById('screen-oj')) {
        const sec = document.createElement('section');
        sec.className = 'screen';
        sec.id = 'screen-oj';
        sec.dataset.screen = 'oj';
        sec.innerHTML =
          '<div class="oj-wrap">' +
          '<div class="oj-box" id="oj-box">' +

          '<div class="oj-hd">' +
          '<div class="oj-hd-l">' +
          '<div class="oj-hd-t">評 測 站</div>' +
          '<div class="oj-hd-c">寄存 · 第八日取</div>' +
          '</div>' +
          '<div class="oj-hd-r">' +
          '<span id="oj-day">第 1 天</span>' +
          '<span id="oj-ap">行动 2 / 2</span>' +
          '</div>' +
          '</div>' +

          '<div class="oj-stats" id="oj-stats"></div>' +
          '<div class="oj-meter"><i id="oj-fill"></i><b id="oj-cap"></b></div>' +

          '<div class="oj-log" id="oj-log"></div>' +

          '<div class="oj-acts" id="oj-acts"></div>' +
          '<div class="oj-foot">' +
          '<span class="oj-tip" id="oj-tip"></span>' +
          '<button class="oj-next" id="oj-next">守 一 夜</button>' +
          '</div>' +

          '<div class="oj-veil" id="oj-veil"></div>' +
          '</div></div>';
        document.body.appendChild(sec);
      }

      const box = $('#oj-box');
      if (!box.dataset.bound) {
        box.dataset.bound = '1';
        box.addEventListener('click', (e) => {
          const a = e.target.closest('[data-oj]');
          if (a) { this.act(a.dataset.oj); return; }
          if (e.target.closest('#oj-next')) { this.nextDay(); return; }
          const v = e.target.closest('[data-oj-close]');
          if (v) { this.close(); return; }
        });
        box.addEventListener('pointerover', (e) => {
          if (e.target.closest('[data-oj], #oj-next, [data-oj-close]')) {
            if (global.Snd) { try { global.Snd.hover(); } catch (err) {} }
          }
        });
      }

      if (global.App) global.App.show('oj');
      document.body.classList.add('oj-open');

      this.render();
      this.paintVeil();
    },

    close() {
      document.body.classList.remove('oj-open');
      this.persist();
      if (global.App) global.App.show('counter');
      if (global.Toast) global.Toast.show('（你把盖子合上。风扇的声音隔着铁皮，还听得见。）', 3200);
    },

    /* ---------------- 画 ---------------- */
    render() {
      const s = this.S;
      if (!s) return;

      $('#oj-day').textContent = '第 ' + s.day + ' 天';
      $('#oj-ap').textContent = s.end ? '已结' : '行动 ' + s.ap + ' / ' + AP;

      const cap = this.cap();
      const pct = Math.min(100, Math.round(s.users / cap * 100));
      $('#oj-fill').style.width = pct + '%';
      $('#oj-fill').className = pct > 92 ? 'hot' : (pct > 75 ? 'warm' : '');
      $('#oj-cap').textContent = s.users + ' / ' + cap;

      $('#oj-stats').innerHTML =
        this.cell('钱', '¥' + this.fmt(s.money), s.money < 30 ? 'bad' : '') +
        this.cell('机器', s.machines + ' 台', '') +
        this.cell('题库', s.problems + ' 道', s.problems < 3 ? 'warn' : '') +
        this.cell('用户', this.fmt(s.users) + ' 人', s.users > cap ? 'bad' : '');

      const box = $('#oj-log');
      box.innerHTML = s.log.map((l) => '<p class="' + l.c + '">' + l.t + '</p>').join('');
      box.scrollTop = box.scrollHeight;

      if (s.end) {
        $('#oj-acts').innerHTML = '';
        $('#oj-foot') && ($('#oj-foot').style.display = 'none');
        $('#oj-next').style.display = 'none';
        $('#oj-tip').textContent = '';
        this.paintVeil();
        return;
      }
      $('#oj-next').style.display = '';

      const dead = s.ap <= 0;
      $('#oj-acts').innerHTML =
        this.actBtn('buy', '添一台机器', '¥' + COST_MACHINE, dead || s.money < COST_MACHINE) +
        this.actBtn('prob', '出一批题', '+3 道', dead) +
        this.actBtn('race', '办一场赛', '题库 ≥ 3', dead || s.problems < 3) +
        this.actBtn('ads', '接一条广告', '+¥45 · 掉人', dead);

      $('#oj-tip').textContent = dead
        ? '今天的两次都用完了 —— 守一夜，等明天。'
        : (s.users > cap ? '站已经在喘了。再加人就要塌。' : '');
    },

    cell(k, v, cls) {
      return '<div class="oj-cell ' + (cls || '') + '"><i>' + k + '</i><b>' + v + '</b></div>';
    },

    actBtn(k, name, note, off) {
      return '<button class="oj-a" data-oj="' + k + '"' + (off ? ' disabled' : '') + '>' +
        '<b>' + name + '</b><i>' + note + '</i></button>';
    },

    /* ---------------- 动作 ---------------- */
    act(k) {
      const s = this.S;
      if (!s || s.end || s.ap <= 0) { if (global.Snd) global.Snd.deny(); return; }
      if (global.Snd) { try { global.Snd.click(); } catch (e) {} }

      if (k === 'buy') {
        if (s.money < COST_MACHINE) { this.log('钱不够。柜台上那台机器的风扇停了一下。', 'bad'); this.render(); return; }
        s.money -= COST_MACHINE; s.machines += 1; s.ap -= 1;
        this.log('添了一台。铁皮柜里多了一层的热度。');
      } else if (k === 'prob') {
        s.problems += 3; s.ap -= 1;
        this.log('出了三道题。有一道的测试数据是你随手编的。');
      } else if (k === 'race') {
        if (s.problems < 3) { this.log('题库太薄，办不成。', 'bad'); this.render(); return; }
        s.problems -= 3; s.users += 18; s.money += 30; s.ap -= 1;
        this.log('办了一场。榜单一夜没停，钱和人都进来一点。', 'good');
      } else if (k === 'ads') {
        s.money += 45; s.users = Math.max(0, s.users - 4); s.ap -= 1;
        this.log('挂了一条广告。有几个人把页面关了。', 'warn');
      }

      this.persist();
      this.render();
    },

    /* ---------------- 过夜 ---------------- */
    nextDay() {
      const s = this.S;
      if (!s || s.end) return;
      if (global.Snd) { try { global.Snd.click(); } catch (e) {} }

      const cap = this.cap();
      const g = this.grow();
      s.users += g;
      this.log('天亮了。站上多了 ' + g + ' 个人。', 'dim');

      /* 撑不住 */
      if (s.users > cap) {
        const before = s.users;
        s.users = Math.floor(s.users * 0.5);
        s.money -= 25;
        s.crashes += 1;
        this.log('站塌了。' + before + ' 个人掉到 ' + s.users + ' 个。', 'bad');
        this.log('（硬盘灯一直亮着，没有在转。）', 'bad');
      }

      /* 电费 */
      const run = s.machines * COST_RUN;
      s.money -= run;
      if (s.money < 0 && s.machines > 1) {
        s.machines -= 1;
        s.money += 60;
        this.log('电费交不上。卖了一台机器。', 'warn');
      }

      s.ap = AP;
      s.day += 1;
      s.days += 1;

      /* 那几件事 */
      const ev = EVENTS[s.day - 1];
      if (ev) {
        this.log(ev[0], 'ghost');
        if (ev[1]) this.log(ev[1], 'ghost');
        if (ev[2]) s.users += ev[2];
      }

      this.persist();

      if (s.day > DAYS) { this.finish(); return; }
      this.render();
    },

    /* ---------------- 第八天以后 ---------------- */
    finish() {
      const s = this.S;
      const cap = this.cap();
      s.users = Math.min(s.users, cap + 20);

      let end = 'empty';
      if (s.users >= 170 && s.money >= 110 && s.crashes === 0) end = 'up';
      else if (s.users >= 45) end = 'keep';

      s.end = { key: end, users: s.users, money: s.money, crashes: s.crashes, at: Date.now() };
      sy().oj = null;   // 让 entry() 走「关着了」那一支
      sy().ojDone = s.end;
      this.persist();
      s.end = this.S.end;

      this.render();
      this.paintVeil();
    },

    /* ---------------- 那层纸 ---------------- */
    paintVeil() {
      const veil = $('#oj-veil');
      const s = this.S;
      if (!veil) return;

      const done = sy().ojDone;
      const started = s && (s.days > 0 || s.ap < AP || s.log.length > 2);

      /* 已经结过账，不重开，只回看 */
      if (done && (!s || !s.end)) {
        veil.className = 'oj-veil on';
        veil.innerHTML = this.veilHTML(
          '第 八 日',
          '关 着 的',
          [
            '那台机器已经关了。',
            '站上最后有 ' + done.users + ' 个人。你手里剩下 ¥' + this.fmt(done.money) + '。',
            done.crashes ? '塌过 ' + done.crashes + ' 次。' : '一次也没塌。',
            this.endLine(done.key),
          ],
          '合 上'
        );
        return;
      }

      if (!s) return;

      if (s.end) {
        veil.className = 'oj-veil on';
        veil.innerHTML = this.veilHTML(
          '第 八 日',
          this.endTitle(s.end.key),
          [
            '站上最后有 ' + s.end.users + ' 个人。你手里剩下 ¥' + this.fmt(s.end.money) + '。',
            s.end.crashes ? '这八天里，站塌过 ' + s.end.crashes + ' 次。' : '这八天里，站一次也没塌。',
            this.endLine(s.end.key),
          ],
          '盖 上 盖 子'
        );
        return;
      }

      if (!started) {
        veil.className = 'oj-veil on intro';
        veil.innerHTML =
          '<div class="oj-card">' +
          '<div class="oj-card-k">寄 存 · 第 八 日 取</div>' +
          '<div class="oj-card-t">那 台 机 器</div>' +
          '<div class="oj-card-b">' +
          '<p>（客人把机器推过来的时候，屏还是亮的。）</p>' +
          '<p>「替我看着。八天。」他说，「别让它空着。」</p>' +
          '<p>（他没说空着会怎么样。他走的时候，门上的铃没有响。）</p>' +
          '<p class="oj-card-n">你每天有两次动作。机器扛得住多少人，站上就还剩多少人。<br>' +
          '撑到第八天，他会来取。回不来，就归你。</p>' +
          '</div>' +
          '<button class="oj-go" data-oj-begin="1">打 开 它</button>' +
          '</div>';
        veil.querySelector('[data-oj-begin]').addEventListener('click', () => {
          veil.classList.remove('on');
          veil.innerHTML = '';
        });
        return;
      }

      veil.classList.remove('on');
      veil.innerHTML = '';
    },

    veilHTML(k, title, lines, btn) {
      return '<div class="oj-card">' +
        '<div class="oj-card-k">' + k + '</div>' +
        '<div class="oj-card-t">' + title + '</div>' +
        '<div class="oj-card-b">' + lines.map((x) => '<p>' + x + '</p>').join('') + '</div>' +
        '<button class="oj-go" data-oj-close="1">' + btn + '</button>' +
        '</div>';
    },

    endTitle(k) {
      return { up: '站 还 在', keep: '还 在 转', empty: '空 了' }[k] || '还 在 转';
    },

    endLine(k) {
      if (k === 'up') return '（他回来的时候，站在门口看了一会儿。他没有进去。）';
      if (k === 'keep') return '（他回来的时候，站上有几十个人。他说：「够了。」）';
      return '（他没有回来。机器一直开着，屏上是一个人的提交记录。）';
    },

    /* 结过账以后，从菜单里再点一次 */
    review() {
      this.S = null;
      this.start({ from: 'review' });
      this.paintVeil();
    },
  };

  global.OJ = OJ;
  global.OJStart = function () { OJ.start({ from: 'menu' }); };
  global.OJReview = function () { OJ.review(); };
})(window);
