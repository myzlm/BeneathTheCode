/* ============================================================
   main.js — 场景管理 / 启动
   ============================================================ */
(function (global) {
  'use strict';
  const { $, $$, wait } = global.G;

  /* 每个场景配一首曲子；null = 让这一关自己发声（节奏关有它自己的鼓） */
  const THEME_OF = {
    mail: 'mail', download: 'mail',
    login: 'login',
    hall: 'hall', contract: 'hall',
    dark: 'void', doll: 'hollow', soul: 'hollow',
    counter: 'counter', verify: 'verify', stash: 'hands',
    pry: 'counter', lock: 'counter', print: 'counter',
    ledger: 'ch2', film: 'ch2', scale: 'ch2',
    oil: 'ch2', clock: 'ch2', scratch: 'ch2',
    hands: 'hands',
    street: 'street',
    night: 'night',
    win98: 'ch2',
    layer: 'chase',
    rhythm: null,
    root: 'deep', anomaly: 'hollow', duty: 'duty',
    moyun: 'moyun',
    space: 'paper',
    case: 'night',
    oj: 'ch2',
    end: 'final', final: 'final',
    gmface: 'deep',
    cross: null,
  };
  const TENSION_OF = {
    chase: 0.82, deep: 0.56, root: 0.56, anomaly: 0.66,
    void: 0.62, hall: 0.34, mail: 0.45, login: 0.5,
    counter: 0.4, ch2: 0.44, moyun: 0.3, final: 0.48,
    paper: 0.6, night: 0.32, hands: 0.36, verify: 0.56,
    hollow: 0.68, tide: 0.44, street: 0.46, duty: 0.42,
    gmface: 0.5,
  };

  const App = {
    current: '',

    show(name) {
      $$('.screen').forEach((s) => s.classList.toggle('active', s.dataset.screen === name));
      this.current = name;
      document.dispatchEvent(new CustomEvent('screenchange', { detail: name }));
      // 隐藏背包（除柜台/密码场景外）
      const inv = $('#inventory');
      if (name === 'counter' || name === 'lock') inv.classList.add('on');
      else inv.classList.remove('on');
      // 侧边坞只在这间屋子里出现（序章、下载页、终章、卷轴里都不该有）
      const outside = ['mail', 'download', 'login', 'contract', 'dark', 'doll', 'final', 'gmface', 'moyun', 'end', 'space', 'duty', 'street', 'night', 'verify', 'case', 'oj', 'cross'];
      document.body.classList.toggle('in-game', outside.indexOf(name) < 0);

      // 配乐：同一首不重起，换首就交叉淡变
      if (global.Music) {
        const tid = THEME_OF[name];
        if (tid === null) global.Music.stop(1.2);
        else if (tid) {
          global.Music.tension(TENSION_OF[tid] == null ? 0.42 : TENSION_OF[tid]);
          global.Music.play(tid);
        }
      }
    },

    isCurrent(name) { return this.current === name; },
  };

  global.App = App;

  /* ---------- 记账：说过话的人、动过手的人 ---------- */
  global.Sys = {
    /* 说过话：同一个人只算一次。艾 + 六个纸人 = 7 */
    talk(id) {
      const S = global.State;
      if (!S) return 0;
      S.sys = S.sys || {};
      S.sys.npcs = S.sys.npcs || {};
      S.sys.npcs[id] = true;
      S.sys.talks = Object.keys(S.sys.npcs).length;
      return S.sys.talks;
    },
    /* 动过手：撕掉一个，仁慈就没了 */
    hurt(id) {
      const S = global.State;
      if (!S) return 0;
      S.sys = S.sys || {};
      S.sys.torn = S.sys.torn || {};
      S.sys.torn[id] = true;
      S.sys.hurt = Object.keys(S.sys.torn).length;
      S.sys.mercy = false;
      return S.sys.hurt;
    },
    /* 对局：同一个对手的胜场 */
    win(id, d) {
      const S = global.State;
      if (!S) return 0;
      S.sys = S.sys || {};
      S.sys.boss = S.sys.boss || {};
      S.sys.boss[id] = Math.max(0, (S.sys.boss[id] || 0) + (d || 1));
      S.sys.wins = Math.max(S.sys.wins || 0, S.sys.boss[id]);
      S.sys.bossMax = Math.max(S.sys.bossMax || 0, S.sys.boss[id]);
      return S.sys.boss[id];
    },
  };

  /* ---------- 自检（?selftest=1）---------- */
  function selftest() {
    global.__noFuseShow = true;   /* 自检不弹融合回响 */
    const log = [];
    const errs = [];
    window.addEventListener('error', (e) => errs.push('ERR ' + e.message));
    const run = (name, fn) => {
      try { fn(); log.push(name + ' ok'); }
      catch (e) { log.push(name + ' FAIL:' + e.message); }
    };

    // 谜题逻辑（每局随机，所以用本局答案自检）
    const ans = PUZZLE.answer;
    log.push('N=' + PUZZLE.length + ' ans=' + ans);
    log.push('prints=' + JSON.stringify(PUZZLE.prints));
    log.push('ans=' + checkSequence(ans));
    log.push('bad=' + checkSequence('z'.repeat(PUZZLE.length)));
    log.push('short=' + checkSequence(ans.slice(1)));

    run('Mail', () => Mail.init());
    run('Download', () => { App.show('download'); Download.init(); });
    run('Hall', () => { App.show('hall'); Hall.init(); });
    run('Contract', () => { App.show('contract'); Contract.init(); Contract.resetForm(); $('#form-wrap').classList.add('on'); });
    run('Counter', () => { App.show('counter'); Counter.init(); });
    run('Rhythm', () => { App.show('rhythm'); Rhythm.init(); });
    run('Pry', () => { App.show('pry'); Pry.start(); });
    run('Lock', () => { App.show('lock'); Lock.start(); });
    run('Win98', () => { App.show('win98'); Win98.start(); });
    run('Print', () => { App.show('print'); Print.init(); });
    run('Ledger', () => { App.show('ledger'); Ledger.start(); });
    run('Film', () => { App.show('film'); Film.start(); });
    run('Scale', () => { App.show('scale'); Scale.start(); });
    run('Soul', () => {
      if (!global.SOUL_CALLS || global.SOUL_CALLS.length !== 6) throw new Error('calls');
      const bad = global.SOUL_CALLS.filter((c) => c.right !== 'yes' && c.right !== 'no');
      if (bad.length) throw new Error('bad answer');
      log.push('soul calls=' + global.SOUL_CALLS.length);
    });
    run('Press', () => { App.show('stash'); Press.refresh(); });
    run('ProofMap', () => {
      const miss = [];
      global.CLAIM_ORDER.forEach((cid) => {
        const c = global.CLAIMS[cid];
        if (!c) { miss.push('claim:' + cid); return; }
        if (!global.PROOFS[c.proof]) miss.push(cid + '->' + c.proof);
      });
      Object.keys(global.PROOFS).forEach((pid) => {
        const p = global.PROOFS[pid];
        if (!global.CLAIMS[p.claim]) miss.push(pid + '->' + p.claim);
      });
      if (miss.length) throw new Error(miss.join(','));
      log.push('proofs=' + Object.keys(global.PROOFS).length);
    });
    run('DlgTree', () => {
      const ids = Object.keys(DLG);
      const missing = [];
      ids.forEach((id) => {
        const n = DLG[id];
        const nxt = typeof n.next === 'function' ? n.next() : n.next;
        if (nxt && !DLG[nxt]) missing.push(id + '->' + nxt);
        const ch = typeof n.choices === 'function' ? (n.choices() || []) : (n.choices || []);
        ch.forEach((c) => { if (c.to && !DLG[c.to]) missing.push(id + '=>' + c.to); });
      });
      if (missing.length) throw new Error('dead link: ' + missing.join(','));
      log.push('dlg nodes=' + ids.length);
    });
    run('Wishes', () => {
      const bad = WISHES.filter((w) => {
        // 1/2/4/8/16 五块砝码能不能凑出这个重量
        for (let m = 0; m < 32; m++) {
          let s = 0;
          for (let i = 0; i < 5; i++) if (m & (1 << i)) s += [1, 2, 4, 8, 16][i];
          if (s === w.weight) return false;
        }
        return true;
      });
      if (bad.length) throw new Error('unweighable: ' + bad.map((w) => w.id).join(','));
      log.push('wishes=' + WISHES.length);
    });
    run('hwFp', () => { log.push('hw=' + G.hwFingerprint()); });

    run('Ach', () => {
      const A = global.Ach;
      if (!A) throw new Error('no Ach');
      if (A.total() !== A.LIST.length || A.LIST.length < 12) throw new Error('list ' + A.LIST.length);
      const ids = A.LIST.map((d) => d.id);
      if (new Set(ids).size !== ids.length) throw new Error('dup id');
      const bad = A.LIST.filter((d) => !d.name || !d.desc || !d.hint || !d.at || !A.CAT[d.cat]);
      if (bad.length) throw new Error('incomplete: ' + bad.map((d) => d.id).join(','));
      const h = global.Archive && Archive.achHTML ? Archive.achHTML() : '';
      if (h.indexOf('本局') < 0 || h.indexOf('未 记') < 0) throw new Error('archive page');
      if (typeof A.has('rush') !== 'boolean') throw new Error('has');
      if (!A.CAT['拾']) throw new Error('no cat 拾');
      const pick = A.LIST.filter((d) => d.cat === '拾');
      if (pick.length < 19) throw new Error('拾=' + pick.length);
      ['egg10', 'egg60', 'eggHid', 'fus1', 'fus44', 'fusM26', 'gmdoor', 'gmface', 'gmclose', 'endReader']
        .forEach((id) => { if (!A.BY[id]) throw new Error('缺成就 ' + id); });
      log.push('ach=' + A.total() + ' ever=' + A.everCount() + ' 拾=' + pick.length);
    });

    /* 岔口：组合表、纸眼四处、那句谎的三个答法 */
    run('Branch', () => {
      const B = global.BRANCH;
      if (!B || !global.Carry || !global.PaperEye) throw new Error('no branch');
      const U = B.USES;
      let n = 0;
      const dead = [];
      Object.keys(U).forEach((it) => Object.keys(U[it]).forEach((t) => {
        n++;
        if (typeof U[it][t].run !== 'function') dead.push(it + '/' + t);
      }));
      if (n < 8) throw new Error('combos=' + n);
      if (dead.length) throw new Error('no run: ' + dead.join(','));
      ['pp-toggle', 'pp-name', 'pp-wall', 'pp-under', 'pp-self'].forEach((id) => {
        if (!document.getElementById(id)) throw new Error('missing #' + id);
      });
      ['lie1', 'lieCall', 'lieSelf', 'lieThey', 'lieDun', 'liePay', 'fill36', 'watchFill']
        .forEach((id) => { if (!DLG[id]) throw new Error('DLG ' + id); });
      log.push('branch combos=' + n);
    });

    /* 观察者：数据、口子、回声，还有那一页 */
    run('Psy', () => {
      const P = global.Psy;
      if (!P) throw new Error('no Psy');
      const p = State.sys && State.sys.psy;
      if (!p || !p.v || typeof p.v.pause !== 'number') throw new Error('no state');
      const d = P.typeDelay();
      if (!(d >= 18 && d <= 36)) throw new Error('delay=' + d);
      if (!Array.isArray(P.menuChoices())) throw new Error('menu');
      ['psy_sit', 'psy_repeat', 'psy_away', 'psy_stare'].forEach((k) => {
        if (!global.DLG[k]) throw new Error('node ' + k);
      });
      P.stare(1000);
      const h = P.report();
      if (typeof h !== 'string' || h.length < 400) throw new Error('report len');
      if (h.indexOf('观 察 记 录') < 0) throw new Error('report head');
      if (h.indexOf('psy-sec') < 0) throw new Error('report sec');
      log.push('psy=' + h.length);
    });

    /* ---- 旁支：十三条，条条要有节点，节点条条要能回到菜单 ---- */
    run('Sides', () => {
      const Sd = global.Sides;
      if (!Sd) throw new Error('no Sides');
      const L = Sd.LIST;
      if (L.length < 10) throw new Error('sides=' + L.length);
      const bad = [];
      const seenNode = {};
      L.forEach((s) => {
        if (s.scene) return;                      // 场景型（邮件/契约/名单/街上）不走对话树
        const n = global.DLG['sd_' + s.id];
        if (!n) { bad.push(s.id); return; }
        if (!n.lines && !n.choices) bad.push(s.id + ':empty');
        if (!n.choices && n.next !== 'sd_hub' && n.next !== 'menu') bad.push(s.id + ':dead');
      });
      /* 每条支线底下那几个分岔，也得有去处 */
      Object.keys(global.DLG).forEach((k) => {
        if (k.indexOf('sd_') !== 0) return;
        const n = global.DLG[k];
        seenNode[k] = 1;
        if (Array.isArray(n.choices)) {
          n.choices.forEach((c) => {
            if (c.to && !global.DLG[c.to]) bad.push(k + '→' + c.to);
          });
        }
        if (n.next && n.next !== 'menu' && !global.DLG[n.next]) bad.push(k + '→' + n.next);
      });
      if (bad.length) throw new Error(bad.slice(0, 3).join(','));
      log.push('sides=' + L.length + '/' + Object.keys(seenNode).length);
    });

    /* ---- v11 新系统 ---- */
    run('Cipher', () => {
      const key = global.TrueName.key('base');
      ['caesar', 'vigenere', 'rail', 'ancient'].forEach((alg) => {
        const pt = '不要相信典当行主人 v37';
        const ct = Cipher.enc(pt, key, alg);
        if (typeof ct !== 'string' || !ct.length) throw new Error(alg + ' enc');
        const back = Cipher.decSync(ct, key, alg);
        if (back !== pt) throw new Error(alg + ' roundtrip: ' + String(back).slice(0, 20));
      });
      // 古法五层：键盘上打得出来的一切都要能来回，落到纸上是 0—9 与 A—J
      const hard = 'a\tb\r\nc 100% ¤ 与 emoji 😀';
      const anc = Cipher.enc(hard, key, 'ancient');
      if (!/^[0-9A-J]+$/.test(anc)) throw new Error('ancient 字表不对');
      if (Cipher.decSync(anc, key, 'ancient') !== hard) throw new Error('ancient 转义往返');
      if (Cipher.decSync(anc, key + 'x', 'ancient') !== null) throw new Error('ancient 错钥匙不该解出东西');
      if (Cipher.decSync(anc.replace(/(.{7})/g, '$1 '), key, 'ancient') !== hard) throw new Error('ancient 容错空格');
      const bad = Cipher.solve('随便一段话', key);
      if (!bad || !bad.then) log.push('aes=async');
    });
    run('TrueName', () => {
      const d = TrueName.ensure();
      const ks = ['base', 'memory', 'action', 'sigil'].map((k) => TrueName.key(k));
      if (ks.some((k) => !k || typeof k !== 'string')) throw new Error('key');
      if (ks[0] === ks[3]) throw new Error('keys equal');
      if (d.base.length !== 8) throw new Error('base len');
      if (d.sigil.length !== 32) throw new Error('sigil len');
      log.push('tn=' + d.base + '/' + d.sigil.slice(0, 6));
    });
    run('Verify', () => {
      const a = Verify.analyze(Verify.SAMPLES[0]);
      const b = Verify.analyze(Verify.SAMPLES[1]);
      const c = Verify.analyze(Verify.SAMPLES[2]);
      if (!(a.score > b.score)) throw new Error('真实样本应高于模板样本 ' + a.score + '/' + b.score);
      if (!a.detail || a.detail < 3 || a.detail > 8) throw new Error('detail ' + a.detail);
      if (!(a.senses.ch >= 3)) throw new Error('五感通道 ' + a.senses.ch);
      if (!(b.senses.ch <= 1)) throw new Error('模板样本不该开通道 ' + b.senses.ch);
      if (!c.timeline.conflict) throw new Error('时间线没推出冲突');
      if (!c.ask || c.ask.indexOf('生年') < 0) throw new Error('追问没问生年');
      if (typeof a.solid.v !== 'number') throw new Error('solid');
      const good = Verify.scoreReply('皮是青的，一指头按下去一个坑，凉的。', c);
      const none = Verify.scoreReply(null, c);
      if (!(good.v > none.v)) throw new Error('答了应高于不答 ' + good.v + '/' + none.v);
      log.push('v=' + a.score + '/' + b.score + '/' + c.score + ' 五感' + a.senses.ch + ' 追问' + good.v);
      Verify.reset();
    });
    run('Endings', () => {
      if (Endings.list.length !== 23) throw new Error('count=' + Endings.list.length);
      const ids = Endings.list.map((e) => e.id);
      if (new Set(ids).size !== Endings.list.length) throw new Error('dup id');
      const nos = Endings.list.map((e) => e.no);
      if (nos.join(',') !== nos.slice().sort((x, y) => x - y).join(',')) throw new Error('编号乱序');
      const names = Endings.list.map((e) => e.name);
      if (new Set(names).size !== names.length) throw new Error('结局重名');
      const S = { playerName: '测试', sys: { verified: 0, deleted: 0, endings: [], ending: 'observer' } };
      const e = Endings.evaluate(S);
      if (!e || !e.text(S) || e.text(S).length < 80) throw new Error('text');
      log.push('endings=' + e.name);
    });
    run('Eggs', () => {
      if (Eggs.eggs.length !== 60) throw new Error('eggs=' + Eggs.eggs.length);
      if (Eggs.fusions.length !== 44) throw new Error('fus=' + Eggs.fusions.length);
      const bad = Eggs.fusions.filter((f) => f.need.some((id) => id < 1 || id > 60));
      if (bad.length) throw new Error('bad need');
      // 融合编号必须唯一、且是 M1—M44
      const fids = Eggs.fusions.map((f) => f.id);
      if (new Set(fids).size !== 44) throw new Error('dup fusion id');
      const wrong = fids.filter((id, i) => id !== 'M' + (i + 1));
      if (wrong.length) throw new Error('fusion id order: ' + wrong[0]);
      // needF 必须指向真实存在的融合，且不能指向自己
      const badF = Eggs.fusions.filter((f) => (f.needF || []).some((id) => id === f.id || fids.indexOf(id) < 0));
      if (badF.length) throw new Error('bad needF: ' + badF[0].id);
      // 彩蛋编号连续、分类齐全
      const eids = Eggs.eggs.map((e) => e.id);
      if (eids.some((id, i) => id !== i + 1)) throw new Error('egg id order');
      const cats = ['vis', 'real', 'taboo', 'sys', 'pay', 'ink', 'hid'];
      if (cats.some((c) => !Eggs.byCat(c).length)) throw new Error('empty cat');
      // 44 条融合回响：每条都要有短幕文案
      if (!global.FuseShow) throw new Error('no FuseShow');
      const fmiss = global.FuseShow.missing();
      if (fmiss.length) throw new Error('fuse show missing: ' + fmiss.slice(0, 4).join(','));
      log.push('eggs/fus=60/44 fusionID ok · fuseShow=44');
    });
    run('Quests', () => {
      const qs = global.Quests ? Quests.quests : null;
      if (!qs || qs.length !== 7) throw new Error('quests=' + (qs ? qs.length : 0));
      const ids = qs.map((q) => q.id);
      if (new Set(ids).size !== 7) throw new Error('dup quest');
      const nos = qs.map((q) => q.no);
      if (new Set(nos).size !== 7) throw new Error('dup no');
      const noTest = qs.filter((q) => typeof q.test !== 'function');
      if (noTest.length) throw new Error('no test: ' + noTest[0].id);
      // 每个 test 都要能在"什么都没做"的状态下返回 false（否则一进游戏就全完成）
      const cold = { moyun: [], algsByKey: {}, compiled: false, lock: false, rec22: false };
      const auto = qs.filter((q) => { try { return q.test(cold); } catch (e) { return false; } });
      if (auto.length) throw new Error('auto done: ' + auto.map((q) => q.id).join(','));
      // 反过来：给一个"全做完"的状态，七条都得判为完成（防止条件写死写错）
      const hot = { moyun: ['photo', 'diary'], algsByKey: { photo: ['caesar', 'vigenere'] },
        compiled: true, lock: true, rec22: true, eggs: 25 };
      const stuck = qs.filter((q) => { try { return !q.test(hot); } catch (e) { return true; } });
      if (stuck.length) throw new Error('unreachable: ' + stuck.map((q) => q.id).join(','));
      log.push('quests=7 未竟 ok');
    });
    run('Persp', () => {
      const ids = new Set(global.PERSP_NODES.map((n) => n.id));
      if (ids.size !== global.PERSP_NODES.length) throw new Error('dup node');
      if (!global.PERSP_NODES.some((n) => n.id === 'player')) throw new Error('no player');
      log.push('nodes=' + ids.size + ' lv=' + global.Persp.levelName());
    });
    run('Moyun', () => {
      const page = document.querySelector('#screen-moyun');
      if (!page) throw new Error('no screen');
      if (!document.querySelector('#my-cipher')) throw new Error('no cipher box');
      log.push('moyun ok');
    });
    run('Final', () => {
      if (!document.querySelector('#fn-choice')) throw new Error('no choice');
      if (!document.querySelector('#fn-end-text')) throw new Error('no end text');
    });
    run('Scenes', () => {
      ['login', 'verify', 'moyun', 'final', 'oil', 'clock', 'scratch', 'anomaly'].forEach((s) => {
        if (!document.querySelector('#screen-' + s)) throw new Error('missing screen ' + s);
      });
      log.push('new screens ok');
    });

    /* ---- 柜台底下的木箱 ---- */
    run('Hands', () => {
      if (!global.Hands) throw new Error('no Hands');
      const K = global.Hands.KIT;
      if (K.length !== 6) throw new Error('件数=' + K.length);
      const chs = K.map((k) => k.ch).join(',');
      if (chs !== '1,2,3,4,5,6') throw new Error('章不对 ' + chs);
      const ids = new Set(K.map((k) => k.id));
      if (ids.size !== 6) throw new Error('重名');
      K.forEach((k) => {
        if (!k.no || !k.name) throw new Error('缺号 ' + k.id);
        if (!k.solve || k.solve.length < 60) throw new Error('补记太短 ' + k.id);
        if (!k.hints || k.hints.length < 3) throw new Error('提示不够 ' + k.id);
        ['give', 'keep', 'burn'].forEach((a) => {
          if (!k.acts || !k.acts[a] || !k.acts[a].text) throw new Error('缺处置 ' + k.id + '/' + a);
        });
      });
      if (!document.querySelector('#screen-hands')) throw new Error('no screen');
      if (!document.querySelector('#hx-grid') || !document.querySelector('#hx-stage')) throw new Error('no grid');
      // 解锁：第几章就开几件
      const S0 = { ch2: 1 };
      if (!global.Hands.need('candle', S0)) throw new Error('第一章该开蜡');
      if (global.Hands.need('punch', S0)) throw new Error('第五章不该开');
      if (!global.Hands.need('punch', { ch5: 1 })) throw new Error('第五章该开纸带');
      if (!global.Hands.need('roster', { ch6: 1 })) throw new Error('第六章该开表');
      log.push('hands=6 蜡/纸/带/片/孔/表 ok');
    });

    /* ---- 第七章 · 门外 ---- */
    run('Street', () => {
      if (!global.Street) throw new Error('no Street');
      const D = global.Street.data();
      if (D.length !== 5) throw new Error('门数=' + D.length);
      const ids = D.map((x) => x.id).join(',');
      if (ids !== 'zhao,liu,girl,zhou,chen') throw new Error('门不对 ' + ids);
      D.forEach((d) => {
        if (!d.no || !d.name || !d.relic) throw new Error('缺牌子 ' + d.id);
        ['kept', 'stripped', 'voided', 'other'].forEach((f) => {
          if (!d.now || !d.now[f] || d.now[f].length < 2) throw new Error('缺此刻 ' + d.id + '/' + f);
        });
        ['truth', 'rule', 'theirs', 'refuse'].forEach((k) => {
          if (!d.say || !d.say[k]) throw new Error('缺台词 ' + d.id + '/' + k);
        });
        if (!d.near || !d.back || !d.away) throw new Error('缺动作 ' + d.id);
        if (!d.prop) throw new Error('缺道具 ' + d.id);
      });
      if (!document.querySelector('#screen-street')) throw new Error('no screen');
      if (!document.querySelector('#st-houses') || !document.querySelector('#st-end')) throw new Error('no run');

      /* 判决归一到四档：其余（没办/抵了/让位）都算 other */
      const S = global.State;
      const bak = (S.sys || {}).duty;
      S.sys = S.sys || {};
      S.sys.duty = { picks: [{ id: 'zhao', fate: 'paid' }, { id: 'liu', fate: 'stripped' }] };
      if (global.Street.fateOf('zhao') !== 'other') throw new Error('paid 应归 other');
      if (global.Street.fateOf('liu') !== 'stripped') throw new Error('stripped 不对');
      if (global.Street.kindOf('zhao') !== 'refuse') throw new Error('缺 kind 应兜底 refuse');
      S.sys.duty = bak;
      log.push('street=5 五个门 · 四档此刻 · 四句台词 ok');
    });

    /* ---- 五层空间：两个在源码里，第三个在记录里，第四个在墙皮下 ---- */
    run('Strata', () => {
      if (!global.Strata) throw new Error('no Strata');
      const L = global.Strata.layers();
      if (L.length !== 5) throw new Error('层数=' + L.length);
      if (L[0].key !== 'earth' || !L[0].outer) throw new Error('第 0 层丢了');
      const inner = L.filter((x) => !x.outer);
      if (inner.map((x) => x.ch).join('') !== '无人认领') throw new Error('四个字不对');
      if (global.Strata.password() !== '无人认领') throw new Error('口令不对');
      ['shop', 'render', 'root', 'src'].forEach((k, i) => {
        const l = inner[i];
        if (l.key !== k || !l.hint || !l.at) throw new Error('层定义缺 ' + k);
      });
      /* 三处 data-st 要在 DOM 上，第四层要有一块能被删的墙皮 */
      ['无', '人', '认'].forEach((c) => {
        if (!document.querySelector('[data-st="' + c + '"]')) throw new Error('缺藏字 ' + c);
      });
      if (!document.querySelector('#strata-under')) throw new Error('no under');
      if (!document.querySelector('#screen-counter .cs-wall')) throw new Error('no wall');

      const S = global.State;
      const bak = (S.sys || {}).strata;
      S.sys = S.sys || {};
      S.sys.strata = { peel: false, rootRead: false, chars: [], open: false };

      /* 第 37 行：押品那一栏是「认」 */
      const t37 = global.__mv.records(37);
      if (!/"collateral": "认"/.test(t37)) throw new Error('37 行没有「认」');
      if (!/待认领/.test(t37)) throw new Error('37 行状态不对');
      if (global.Strata.isRootRead()) throw new Error('还没读就说读过了');
      if (global.Strata.open('test').ok) throw new Error('墙还在、字不齐也能念');

      /* 读一次 37 → 第三个字到手，但墙还盖着第四个 */
      global.Strata.markRoot('test');
      if (!global.Strata.isRootRead()) throw new Error('读了 37 还不算');
      if (global.Strata.open('test').ok) throw new Error('墙还在也能念');

      /* 把墙藏起来，看它认不认 */
      const w = document.querySelector('#screen-counter .cs-wall');
      const prev = w.style.display;
      w.style.display = 'none';
      global.Strata.watch();
      if (!global.Strata.isPeeled()) throw new Error('墙没了还说不算');
      const r2 = global.Strata.open('test');
      if (!r2.ok) throw new Error('字齐了却不开');
      if (!/第五层/.test(r2.text)) throw new Error('没提第 0 层');
      if (!/已认领/.test(global.__mv.records(37))) throw new Error('念完了 37 行没认领');
      w.style.display = prev;
      S.sys.strata = bak;
      log.push('strata=5 无人认领 · 37 行认领 ok');
    });

    /* ---- 守夜 · 七则：七件旧事，一条街的来历 ---- */
    run('Night', () => {
      if (!global.Night) throw new Error('no Night');
      const T = global.Night.data();
      if (T.length !== 7) throw new Error('则数=' + T.length);
      const ids = T.map((x) => x.id).join(',');
      if (ids !== 'pass,sev,double,call,wed,corpse,cave') throw new Error('顺序不对 ' + ids);
      T.forEach((t) => {
        if (!t.no || !t.name) throw new Error('缺名 ' + t.id);
        if (!t.lines || t.lines.length < 14) throw new Error('太短 ' + t.id + '=' + (t.lines || []).length);
        ['old', 'street', 'thing', 'back'].forEach((k) => {
          if (!t.lines.some((l) => l.k === k)) throw new Error('缺段 ' + t.id + '/' + k);
        });
        if (!t.lines.some((l) => l.k === 'back' && l.q)) throw new Error('缺艾的话 ' + t.id);
      });
      const R = global.Night.revealLines();
      if (R.length < 20) throw new Error('说破太短 ' + R.length);
      if (!document.querySelector('#screen-night')) throw new Error('no screen');
      if (!document.querySelector('#ng-text') || !document.querySelector('#ng-more')) throw new Error('no dom');
      if (!document.querySelector('#nt-next')) throw new Error('no next');

      /* 打烊之前不开讲 */
      const S = global.State;
      const bak = { ch6: S.ch6, ch7: S.ch7, night: (S.sys || {}).night };
      S.sys = S.sys || {};
      S.ch6 = 0; S.ch7 = 0; S.sys.night = null;
      if (global.Night.can()) throw new Error('没打烊也能进');
      S.ch6 = 2;
      if (!global.Night.can()) throw new Error('打烊了进不去');
      if (global.Night.mix('寄：{NAME} 收') !== '寄：' + (S.playerName || '陈默') + ' 收') throw new Error('名字没进');
      S.ch6 = bak.ch6; S.ch7 = bak.ch7; S.sys.night = bak.night;
      const chars = T.reduce((n, t) => n + t.lines.reduce((m, l) => m + l.t.length, 0), 0)
        + R.reduce((n, l) => n + (typeof l === 'string' ? l.length : l.t.length), 0);
      log.push('night=7 四段式 · ' + chars + ' 字 ok');
    });

    /* ---- 档案册「当班」页：那张纸翻得到 ---- */
    run('DutyBook', () => {
      if (!global.Archive || !global.Archive.dutyHTML) throw new Error('no Archive.dutyHTML');
      if (!global.Duty.FATE_CN || !global.Duty.WRITE_CN) throw new Error('缺字表导出');
      const S = global.State;
      const bak = (S.sys || {}).duty;
      S.sys = S.sys || {};
      S.sys.duty = null;
      if (global.Archive.dutyHTML().indexOf('还没到你手里') < 0) throw new Error('空态没话说');
      /* 七笔四种写法都摆上，其中一笔是改判 */
      const KINDS = ['truth', 'rule', 'theirs', 'refuse', 'selfpay', 'truth', 'rule'];
      const FATES = ['kept', 'stripped', 'voided', 'refused', 'paid', 'kept', 'stripped'];
      S.sys.duty = { picks: global.DUTY_GUESTS.map((g, i) => ({
        no: i + 1, id: g.id, name: g.name, relic: g.relic,
        kind: KINDS[i], fate: FATES[i], rewritten: i === 2,
      })), oil: 2, book: 4, lamp: true, seat: false };
      const h = global.Archive.dutyHTML();
      if ((h.match(/class="ar-dt-row/g) || []).length !== 7) throw new Error('行数不对');
      if (h.indexOf('undefined') >= 0) throw new Error('渲染出 undefined');
      if (h.indexOf('替徒工挡刀') < 0) throw new Error('没写出他写的那一行');
      if (h.indexOf('这一笔没有写') < 0) throw new Error('不收这一笔没留痕');
      if (h.indexOf('抵了这一笔') < 0) throw new Error('拿自己的东西抵没留痕');
      if (h.indexOf('↺') < 0) throw new Error('改判没留印子');
      S.sys.duty = bak;
      log.push('dutybook 七行 · 四种写法 · 改判留印 ok');
    });

    /* ---- 里间 / 二十二个结局 ---- */
    run('Memory', () => {
      if (!global.Memory || Memory.total !== 35) throw new Error('total=' + (global.Memory ? Memory.total : 0));
      const nos = Memory.list.map((m) => m.no);
      if (new Set(nos).size !== 35) throw new Error('dup no');
      if (nos.some((n, i) => n !== i + 1)) throw new Error('编号不连续');
      Memory.list.forEach((m) => {
        if (!m.name || !m.relic || !m.last || !m.icon) throw new Error('缺字段 ' + m.no);
        if (!m.logs || m.logs.length !== 3) throw new Error('日志数 ' + m.no);
        if (m.logs.some((t) => !t || t.length < 6)) throw new Error('日志太短 ' + m.no);
      });
      const c7 = Memory.copy7();
      if (!c7 || c7.length !== 3) throw new Error('copy7');
      c7.forEach((q) => { if (q.opts.indexOf(q.a) < 0) throw new Error('copy7 选项不含答案'); });
      log.push('mem=35 copy7=3');
    });
    run('Reach22', () => {
      const mk = (patch, choice) => {
        const S = { playerName: '测试', finalChoice: choice || 'nothing', sys: { endings: [], npcs: {}, boss: {}, bossMax: 0 } };
        Object.assign(S.sys, patch || {});
        return S;
      };
      const cases = [
        ['recycler', mk({ selfDeleted: true })],
        ['eraser', mk({ allDeleted: true })],
        ['brain', mk({ coreDeleted: true })],
        ['compiler', mk({ newWorld: true })],
        ['rebel', mk({ rebooted: true })],
        ['cooperator', mk({ taughtAI: true })],
        ['recursive', mk({ printed: true })],
        ['collector', mk({ memRelics: 35, memRead: 35 })],
        ['imitator', mk({ copy7: true })],
        ['destroyer', mk({ deleted: 12 })],
        ['bystander', mk({ readAll: true, verified: 0, memRelics: 0 })],
        ['revolutionary', mk({ talks: 7, hurt: 0 })],
        ['conqueror', mk({ bossMax: 7 })],
        ['awakened', mk({ outside: 3 })],
        ['nightwatch', mk({ played: 2, sameAsLast: true })],
        ['clerk', mk({ duty: { rule: 5, truth: 1, theirs: 1, picks: [{}, {}, {}, {}, {}, {}, {}] } })],
        ['lastguest', mk({ duty: { seat: true, rule: 2, total: 6 } })],
        ['nightkeeper', mk({ duty: { oil: 0, kept: 2, hurt: 5, paid: 0, voided: 0,
          picks: [{}, {}, {}, {}, {}, {}, {}] } })],
        ['insider', mk({ duty: { peek: 5, kept: 2, hurt: 0, voided: 5, oil: 4 } })],
        ['inherit', mk({}, 'fail')],
        ['observer', mk({}, 'nothing')],
        ['nameless', mk({}, 'overwrite')],
        ['reader', mk({}, 'read')],
      ];
      const bad = [];
      cases.forEach(([id, S]) => {
        const e = Endings.evaluate(S);
        if (!e || e.id !== id) bad.push(id + '→' + (e ? e.id : 'null'));
      });
      if (bad.length) throw new Error(bad.join(' , '));
      // 每一个都得有文案
      Endings.list.forEach((e) => {
        const t = e.text({ playerName: '测试', sys: {} });
        if (!t || t.length < 120) throw new Error('文案太短 ' + e.id);
      });
      log.push('reach=' + Endings.list.length + '/' + Endings.list.length);
    });
    run('Book', () => {
      if (!global.Book) throw new Error('no Book');
      const K = 'code_echo_book_v1';
      const bak = localStorage.getItem(K);
      try {
        localStorage.removeItem(K);
        if (global.Book.ok()) throw new Error('空账也够格');

        global.Book.run({ playerName: '甲', sys: { hurt: 2, deleted: 3, memRelics: 5, memRead: 6, duty: { peek: 2 } } }, { id: 'inherit' });
        if (global.Book.ok()) throw new Error('一遍就够格了');

        global.Book.run({ playerName: '乙', sys: { duty: { picks: [1, 2], oil: 4, lamp: true, peek: 0 } } }, { id: 'observer' });
        if (!global.Book.ok()) throw new Error('两遍还不够格');

        const d = global.Book.read();
        if (d.runs !== 2) throw new Error('run 计数 ' + d.runs);
        if (d.names.join(',') !== '甲,乙') throw new Error('名字 ' + d.names.join(','));
        if (d.hurt !== 2) throw new Error('纸人没累加 ' + d.hurt);

        const rpt = global.Book.report({ sys: {} }).join('');
        if (rpt.length < 20) throw new Error('册子没话可说');
        if (rpt.indexOf('甲') < 0 || rpt.indexOf('乙') < 0) throw new Error('册子没提名字');
        if (rpt.indexOf('你走到这里 2 次') < 0) throw new Error('没数次数 ' + rpt);

        /* 只走同一种：不算够格 */
        global.Book.clear();
        global.Book.run({ playerName: '丙', sys: {} }, { id: 'inherit' });
        global.Book.run({ playerName: '丙', sys: {} }, { id: 'inherit' });
        if (global.Book.ok()) throw new Error('同一种结局也算够格');

        /* 两种：够格；合上之后，册子记得 */
        global.Book.run({ playerName: '丙', sys: {} }, { id: 'observer' });
        if (!global.Book.ok()) throw new Error('两种结局还不够格');
        const first = Endings.get('reader').text({ playerName: '丙', sys: {} });
        if (first.indexOf('真的疼过') < 0) throw new Error('第一遍缺那句');
        if (first.indexOf('又是这本') >= 0) throw new Error('没合过就说第二遍');
        global.Book.seal();
        if (global.Book.read().sealed !== 1) throw new Error('合上没记');
        const again = Endings.get('reader').text({ playerName: '丙', sys: {} });
        if (again.indexOf('又是这本') < 0) throw new Error('第二遍没变样');
        if (again.indexOf('只活了一次') < 0) throw new Error('第二遍缺那句');
      } finally {
        if (bak === null) localStorage.removeItem(K); else localStorage.setItem(K, bak);
      }
      log.push('ledger ok');
    });
    run('Cards', () => {
      if (!global.Chapter) throw new Error('no Chapter');
      const L = global.Chapter.list();
      if (L.length !== 9) throw new Error('票根数=' + L.length);
      const ids = L.map((c) => c.id).join(',');
      if (ids !== 'ch0,ch1,ch2,ch3,ch4,ch5,ch6,ch7,ch8') throw new Error('顺序不对 ' + ids);
      L.forEach((c) => {
        if (!c.no || !c.name) throw new Error('缺章号章名 ' + c.id);
        if (!c.epi || c.epi.length < 2) throw new Error('题记太短 ' + c.id);
        if (!c.back || c.back.length < 30) throw new Error('票根背面太短 ' + c.id);
        if (!c.seall || c.seall.length !== 1) throw new Error('章不是单字 ' + c.id);
      });
      if (new Set(L.map((c) => c.name)).size !== 9) throw new Error('票根重名');
      if (new Set(L.map((c) => c.seall)).size !== 9) throw new Error('章重复');
      /* 票根能记存根，且不弄脏玩家的存根 */
      const KEY = 'code_echo_cards_v1';
      const bak = localStorage.getItem(KEY);
      try {
        localStorage.removeItem(KEY);
        if (global.Chapter.count() !== 0) throw new Error('清不掉');
        global.Chapter.mark('ch3');
        if (!global.Chapter.seen('ch3')) throw new Error('记不住看过');
        if (global.Chapter.miss().length !== 8) throw new Error('缺页算出 ' + global.Chapter.miss().length);
      } finally {
        if (bak === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, bak);
      }
      log.push('cards=9');
    });
    run('Spend', () => {
      if (!global.Memory || typeof global.Memory.spend !== 'function') throw new Error('no Memory.spend');
      const LSKEY = 'code_echo_mem_v1';
      const bak = localStorage.getItem(LSKEY);
      try {
        localStorage.setItem(LSKEY, JSON.stringify({ read: [], relics: [] }));
        Memory.sync();
        if (Memory.spend() !== null) throw new Error('空身上也能花掉');
        Memory.takeRelic(3); Memory.takeRelic(9);
        const got = Memory.spend();
        if (!got || !got.relic) throw new Error('花掉没返回物件');
        if (Memory.stats().relics !== 1) throw new Error('花掉后剩 ' + Memory.stats().relics);
        if (Memory.hasRelic(3) && Memory.hasRelic(9)) throw new Error('花了却没少');
        if (State.sys.memRelics !== 1) throw new Error('sys 没同步 ' + State.sys.memRelics);
      } finally {
        if (bak === null) localStorage.removeItem(LSKEY); else localStorage.setItem(LSKEY, bak);
        Memory.sync();
      }
      log.push('spend ok');
    });
    run('Ch6', () => {
      if (!global.Duty) throw new Error('no Duty');
      const G = global.DUTY_GUESTS;
      if (!G || G.length !== 7) throw new Error('人数=' + (G ? G.length : 0));
      const ids = {};
      G.forEach((g) => {
        if (ids[g.id]) throw new Error('重复 ' + g.id);
        ids[g.id] = 1;
        if (!g.name || !g.relic || !g.want) throw new Error('缺字段 ' + g.id);
        if (!g.lines || g.lines.length < 5) throw new Error('独白太短 ' + g.id);
        if (!g.asks || g.asks.length !== 3) throw new Error('问话数=' + (g.asks ? g.asks.length : 0) + ' @' + g.id);
        const ok = g.asks.filter((a) => a.ok);
        if (ok.length !== 1) throw new Error('正确问话数=' + ok.length + ' @' + g.id);
        if (!g.reveal || g.reveal.length < 5) throw new Error('真相太短 ' + g.id);
        ['truth', 'rule', 'theirs'].forEach((k) => {
          if (!g.writes[k] || !g.writes[k].line) throw new Error('缺写法 ' + g.id + '/' + k);
        });
        ['kept', 'stripped', 'voided'].forEach((k) => {
          if (!g.after[k] || g.after[k].length < 2) throw new Error('缺后日谈 ' + g.id + '/' + k);
        });
        if (g.extra && g.extra.kind === 'refuse' && !g.after.refused) throw new Error('缺 refused 后日谈 ' + g.id);
        if (!g.peekSay || g.peekSay.length < 3) throw new Error('缺偷看反应 ' + g.id);
      });

      /* 第六条路：拿自己的东西抵 */
      const wp = G[5];
      if (!wp.extra2 || wp.extra2.kind !== 'selfpay') throw new Error('缺 selfpay 选项');
      if (!wp.after.paid || wp.after.paid.length < 3) throw new Error('缺 paid 后日谈');

      /* 数值设计的不变量：这个局必须无解 —— 否则就不是考验，是算术 */
      const L = global.Duty.LEDGER, OIL = global.Duty.OIL;
      if (!L || !OIL) throw new Error('缺 LEDGER/OIL');
      const full = G.length * L.truth.cost;
      if (full <= OIL) throw new Error('全员保住可行（' + full + ' <= ' + OIL + '），局不成立');
      if (L.theirs.cost !== 0) throw new Error('theirs 必须零成本，否则会卡死');
      if (L.refuse.cost <= L.rule.cost) throw new Error('不收这一笔必须比照规矩更贵');
      if (L.truth.cost <= L.rule.cost) throw new Error('照实必须比照规矩更贵');
      /* 至少存在一条"灯亮着还能救三个人"的路 */
      const best = 3 * L.truth.cost + 4 * L.theirs.cost;
      if (best > OIL) throw new Error('救三人都不可行：' + best);
      /* 改判的油差 */
      if (L.truth.cost - L.theirs.cost !== 2) throw new Error('改判油差算错');
      log.push('duty=7 oil=' + OIL + ' full=' + full);
    });

    /* ---- 勘验：五听得成，判词判得出，档案册记得住 ---- */
    run('Case', () => {
      const C = global.Case;
      if (!C || !C._data) throw new Error('no Case');
      const D = C._data;
      if (D.GE.length !== 5) throw new Error('ge=' + D.GE.length);
      if (D.PEOPLE.length !== 3) throw new Error('people=' + D.PEOPLE.length);
      if (D.FA.length !== 5) throw new Error('fa=' + D.FA.length);
      D.GE.forEach((g) => { if (!g.t || !g.n) throw new Error('格目不全 ' + g.id); });
      D.PEOPLE.forEach((p) => {
        D.FA.forEach((f) => {
          const l = p.hear[f.id];
          if (!l || !l.length) throw new Error('缺听 ' + p.id + '/' + f.id);
        });
        if (!p.song || p.song.length < 3) throw new Error('缺供 ' + p.id);
        if (!p.name || !p.meta) throw new Error('缺名 ' + p.id);
      });
      ['snow', 'half', 'sun', 'shen', 'hold'].forEach((k) => {
        const v = D.VERDICT[k];
        if (!v || !v.body || !v.body.length) throw new Error('判词缺 ' + k);
        if (!v.after || v.after.length < 3) throw new Error('后事不齐 ' + k);
      });
      /* 这个局的道理：五听指向孙七，尸格指向别处 —— 两边必须分得开 */
      const sun = D.PEOPLE[0], wang = D.PEOPLE[1];
      if (!/耳根先红|先红/.test(sun.hear.se.join(''))) throw new Error('孙七的色听不该是「直」');
      if (!/擦/.test(wang.hear.er.join(''))) throw new Error('王阿大的耳听漏了那只手');

      const bak = (global.State.sys || {}).ancient;
      global.State.sys = global.State.sys || {};
      global.State.sys.ancient = {};

      C.start({ from: 'debug' });
      if (document.querySelectorAll('#cs-ge .cs-ge').length !== 5) throw new Error('格目没渲染');
      if (document.querySelectorAll('#cs-people .cs-p').length !== 3) throw new Error('供没渲染');

      C.listen('sunqi', 'ci');
      if (C.candle !== D.CANDLE - 1) throw new Error('烛没烧');
      C.listen('sunqi', 'ci');
      if (C.candle !== D.CANDLE - 1) throw new Error('同层重复烧烛');
      C.takeGe('neck');
      if (C.pick !== 'neck') throw new Error('指据失败');
      C.land('wang');
      if (C.verdict !== 'snow') throw new Error('判词算错：' + C.verdict);
      if (!document.querySelector('#cs-ver.on .cs-res')) throw new Error('结果页没出');
      if (C.archiveHTML().indexOf('雪 冤') < 0) throw new Error('档案册没记');
      if (C.archiveHTML().indexOf('孫') < 0) throw new Error('档案册没抄判词');

      /* 指错据（用官府的伤）就不该算雪冤 */
      C.verdict = null; C.stage = 'read'; C.pick = 'wound';
      C.land('wang');
      if (C.verdict !== 'half') throw new Error('错据没降级：' + C.verdict);
      /* 一次不听，也得能判 */
      C.verdict = null; C.stage = 'read'; C.pick = 'water';
      C.order = []; C.heard = {}; C.candle = D.CANDLE;
      C.land('wang');
      if (C.verdict !== 'snow') throw new Error('不听就不给判：' + C.verdict);

      global.State.sys.ancient = bak;
      C.stage = 'read'; C.verdict = null; C.pick = null;
      C.candle = D.CANDLE; C.heard = {}; C.order = [];
      const sc = document.getElementById('screen-case');
      if (sc) sc.classList.remove('active');
      document.body.classList.remove('case-open', 'paper-view');
      log.push('ge=5 people=3 听=15 判=5');
    });

    run('Space', () => {      if (!global.Space) throw new Error('no Space');
      App.show('space');
      Space.init();
      Space.build();
      const n = document.querySelectorAll('.sp-relic').length;
      const figs = document.querySelectorAll('.sp-fig').length;
      if (n !== 35) throw new Error('物件=' + n);
      if (figs !== 6) throw new Error('纸人=' + figs);
      if (document.querySelectorAll('.sp-case').length !== 8) throw new Error('柜子数');
      Space.setView('hang', true);
      if (!document.querySelector('#sp-shift')) throw new Error('no shift');
      log.push('relics=35 figs=6 cases=8');
    });
    run('GMFace', () => {
      if (!global.GMFace) throw new Error('no GMFace');
      const E = global.Eggs;
      if (!E) throw new Error('no Eggs');
      const bu = E.unlocked, bf = E.fused;
      const S = { sys: {} };
      E.unlocked = {}; E.fused = {};
      if (GMFace.ready(S)) throw new Error('空档不该开门');
      E.unlocked = { 50: 1 };
      if (GMFace.ready(S)) throw new Error('缺融合不该开门');
      E.fused = { M26: 1 };
      if (GMFace.ready(S)) throw new Error('缺回响之后不该开门');
      E.fused = { M26: 1, M44: 1 };
      if (!GMFace.ready(S)) throw new Error('三样齐了该开门');
      if (GMFace.progress(S) !== 3) throw new Error('progress=' + GMFace.progress(S));
      E.unlocked = bu; E.fused = bf;
      ['gm-text', 'gm-panel', 'gm-choice', 'gm-btns', 'fn-door'].forEach((id) => {
        if (!document.getElementById(id)) throw new Error('missing #' + id);
      });
      log.push('gmface 3/3 ok');
    });
    /* ---- 联动 · 第四面：四维规则 + 投影 + 场景骨架 ---- */
    run('Cross', () => {
      const C = global.CoopCore;
      if (!C) throw new Error('no CoopCore');
      if (!global.CrossOut) throw new Error('no CrossOut');
      const s = C.newState();
      if (C.hiddenAxis(s.R) !== 3) throw new Error('初始叠影不是 w');
      if (C.passable(s.R, s.pos).length !== 0) throw new Error('起点不该有门');
      if (C.neighbors(s.pos).length !== 6) throw new Error('每格应有六个邻格');
      const evR = C.apply(s, { a: 'rot', plane: 'xw', dir: 1 });
      if (evR.indexOf('rot') < 0) throw new Error('翻转没生效');
      if (C.hiddenPair(s.R).join(',') !== 'x-,x+') throw new Error('XW 翻后叠影应为 不甘/愧疚');
      const ps = C.passable(s.R, s.pos).map(C.nameOf);
      if (ps.length !== 4 || ps.indexOf('愧疚') >= 0) throw new Error('可走棱：' + ps.join('/'));
      if (C.isSeam(s.R, 'w-', 'w+')) throw new Error('对顶格不该相邻');
      /* 错门：代价 注视 +1；满 5 校准回起点 */
      const g0 = s.gaze;
      const evW = C.apply(s, { a: 'door', cell: 'x+' });
      if (s.gaze !== g0 + 1 || evW.indexOf('gaze') < 0) throw new Error('错门没加注视');
      if (s.pos !== 'w-') throw new Error('错门不该换格');
      /* 正路：眠 → 为他好 → 醒 → 两边同时按住 */
      s.gaze = 4;
      const evC = C.apply(s, { a: 'door', cell: 'x+' });
      if (evC.indexOf('calibrate') < 0 || s.calibrations !== 1 || s.gaze !== 0) throw new Error('注视满 5 没校准');
      if (C.hiddenAxis(s.R) !== 3 || s.pos !== 'w-') throw new Error('校准没回起点');
      s.tutorial = false; s.moves = 5;
      C.apply(s, { a: 'rot', plane: 'xw', dir: 1 });
      C.apply(s, { a: 'door', cell: 'y-' });
      if (s.pos !== 'y-') throw new Error('第一步没走成');
      if (!C.isSeam(s.R, 'y-', 'w+')) throw new Error('醒 该能推开了');
      C.apply(s, { a: 'door', cell: 'w+' });
      if (s.phase !== 'seam') throw new Error('没到缝上');
      if (C.apply(s, { a: 'rot', plane: 'yw', dir: 1 }).length) throw new Error('缝上不该还能转');
      C.apply(s, { a: 'hold', role: 'out', on: true });
      const h1 = C.apply(s, { a: 'hold', role: 'in', on: true });
      if (h1.indexOf('holdstart') < 0 || !s.hold.since) throw new Error('两边按住没开始计时');
      C.apply(s, { a: 'hold', role: 'in', on: false });
      if (s.phase !== 'seam' || s.gaze !== 1) throw new Error('松手应失败并加注视');
      C.apply(s, { a: 'hold', role: 'in', on: true });
      if (!C.completeHold(s) || s.phase !== 'done') throw new Error('合缝没成');
      /* 投影数值是有限的 */
      const p = C.shadow(C.identity(), [1, 1, 1, 1], C.VIEW);
      if (!isFinite(p.x) || !isFinite(p.y)) throw new Error('投影 NaN');
      const rots = document.querySelectorAll('#screen-cross .xc-rot');
      if (!document.querySelector('#screen-cross') || !document.querySelector('#xc-svg')) throw new Error('缺屏骨架');
      if (rots.length !== 6) throw new Error('翻转按钮=' + rots.length);
      ['xc-hbtn', 'xc-wait', 'xc-hint', 'xc-log', 'xc-end'].forEach((id) => {
        if (!document.getElementById(id)) throw new Error('缺 #' + id);
      });
      log.push('cross=4d ok · 棱4 · 校准 · 合缝');
    });
    run('Duel', () => {
      if (!global.Duel) throw new Error('no Duel');
      for (let i = 0; i < 24; i++) {
        const q = Duel.pick();
        if (!q || !q.q || !q.opts.length) throw new Error('空题');
        if (q.opts.indexOf(q.ans) < 0) throw new Error('答案不在选项里：' + q.q);
        if (new Set(q.opts).size !== q.opts.length) throw new Error('选项重复');
      }
      log.push('duel pick ok');
    });
    /* 撕了纸人 / 陪到最后，他该有话说 */
    run('Ghost', () => {
      const S = global.State;
      const bk = JSON.parse(JSON.stringify(S.sys || {}));
      const pick = (sys) => {
        S.sys = Object.assign({}, bk, sys);
        const ch = typeof DLG.menu.choices === 'function' ? (DLG.menu.choices() || []) : [];
        const g = ch.filter((c) => /^ai_(hurt6|hurt|soft)$/.test(c.to || ''));
        g.forEach((c) => { if (!DLG[c.to]) throw new Error('dead ghost ' + c.to); });
        return g.map((c) => c.to);
      };
      const a = pick({ hurt: 2, torn: { zhou: 1 }, npcs: { zhou: 1 } });
      const b = pick({ hurt: 6, torn: { zhou: 1, xie: 1, wu: 1, lan: 1, cao: 1, man: 1 } });
      const c = pick({ hurt: 0, npcs: { zhou: 1, xie: 1, wu: 1, lan: 1, cao: 1, man: 1 } });
      S.sys = bk;
      if (!a.length || !b.length || !c.length) throw new Error('ghost 没挂上 ' + [a, b, c].join('|'));
      if (a[0] !== 'ai_hurt' || b[0] !== 'ai_hurt6' || c[0] !== 'ai_soft') throw new Error('优先级错');
      ['ai_hurt', 'ai_hurt6', 'ai_soft'].forEach((id) => {
        if (!DLG[id] || (DLG[id].lines || []).length < 6) throw new Error(id + ' 太短');
      });
      log.push('ghost=hurt/hurt6/soft');
    });
    /* 墙上的剪报：十二条，年份与编号都得对得上 */
    run('Clips', () => {
      if (!global.Clips || !global.CLIPS) throw new Error('no Clips');
      const C = global.CLIPS;
      if (C.length !== 12) throw new Error('条数=' + C.length);
      const nos = new Set(), years = new Set();
      C.forEach((c) => {
        ['no', 'date', 'page', 'head', 'body', 'edge', 'cut'].forEach((k) => {
          if (!c[k]) throw new Error('第' + c.no + '号缺 ' + k);
        });
        if (nos.has(c.no)) throw new Error('重复关联 ' + c.no);
        nos.add(c.no);
        years.add(c.date.slice(0, 4));
        if (!global.Memory.get(c.no)) throw new Error('关联到不存在的人 ' + c.no);
        if (c.head.length < 8 || c.head.length > 30) throw new Error('标题长度 ' + c.no);
        if (c.body.length < 50 || c.body.length > 130) throw new Error('正文长度 ' + c.no + '=' + c.body.length);
        if (c.edge.length < 10 || c.edge.length > 50) throw new Error('夹缝长度 ' + c.no + '=' + c.edge.length);
      });
      if (years.size !== C.length) throw new Error('年份重复，对局会出歧义');
      // 年份跨度要覆盖三个人生阶段
      const ys = C.map((c) => +c.date.slice(0, 4));
      if (Math.min.apply(null, ys) > 1990) throw new Error('最早的太晚');
      if (Math.max.apply(null, ys) < 2020) throw new Error('最新的太早');
      log.push('clips=12 span=' + Math.min.apply(null, ys) + '-' + Math.max.apply(null, ys));
    });
    run('ClipQ', () => {
      if (!global.Clips) throw new Error('no Clips');
      // openAll = true：不解锁存档，只验出题
      for (let i = 0; i < 40; i++) {
        const q = global.Clips.pick(true);
        if (!q) throw new Error('没出题');
        if (q.opts.indexOf(q.ans) < 0) throw new Error('答案不在选项里');
        if (new Set(q.opts).size !== q.opts.length) throw new Error('选项重复');
        if (q.opts.length !== 4) throw new Error('选项数=' + q.opts.length);
      }
      log.push('clipq ok');
    });
    run('ArSpace', () => {
      if (!global.Archive || !global.Archive.spaceHTML) throw new Error('no Archive.spaceHTML');
      const S = global.State;
      const bk = S.sys.sawSpace;
      S.sys.sawSpace = false;
      const off = global.Archive.spaceHTML();
      S.sys.sawSpace = true;
      const on = global.Archive.spaceHTML();
      S.sys.sawSpace = bk;
      if (off.indexOf('data-space-go') >= 0) throw new Error('没进过里间就给了入口');
      if ((on.match(/ar-spcase/g) || []).length !== 8) throw new Error('柜数');
      if (on.indexOf('第 36 只') < 0) throw new Error('缺第 36 只');
      if (on.indexOf('data-space-go') < 0) throw new Error('缺入口');
      log.push('ar cases=8');
    });


    run('Music', () => {
      if (!global.Music) throw new Error('no Music');
      const ids = ['mail', 'login', 'hall', 'void', 'counter', 'ch2', 'chase', 'deep', 'moyun', 'final',
        'paper', 'night', 'hands', 'verify', 'hollow', 'tide', 'street', 'duty'];
      const miss = ids.filter((id) => !global.Music.themes[id]);
      if (miss.length) throw new Error('missing theme ' + miss.join(','));
      const bad = [];
      ids.forEach((id) => {
        const d = global.Music.describe(id);
        if (!d) { bad.push(id + ':null'); return; }
        if (!(d.bpm >= 40 && d.bpm <= 140)) bad.push(id + ':bpm=' + d.bpm);
        if (!d.chords.length) bad.push(id + ':nochord');
        d.chords.forEach((c) => {
          if (c.length !== 3) bad.push(id + ':triad');
          c.forEach((f) => { if (!(f > 30 && f < 3000)) bad.push(id + ':freq=' + Math.round(f)); });
        });
        if (d.prog < 2) bad.push(id + ':prog');
        // 每首都要有主旋律、有屋子、有一句动机
        if (!d.mel || d.mel.length < 4) bad.push(id + ':nomel');
        if (!(d.room >= 0 && d.room <= 1)) bad.push(id + ':room');
        if (!d.motif || d.motif.length !== 3) bad.push(id + ':motif');
        // 每首都要指名三件真实存在的乐器，拨、主、垫
        ['ply', 'v', 'padv'].forEach((k) => {
          if (!d[k] || !global.Music.voices[d[k]]) bad.push(id + ':' + k + '=' + d[k]);
        });
        if (!(d.gliss >= 0 && d.gliss <= 1)) bad.push(id + ':gliss');
      });
      if (bad.length) throw new Error(bad.slice(0, 3).join(','));
      log.push('music=' + ids.length);
    });

    /* ---- 新关卡：能不能打通 ---- */
    run('Oil', () => {
      const CAP = global.Oil.CAP || [8, 5, 3];
      const seen = new Set();
      const q = [[8, 0, 0]];
      let ok = false, hops = 0;
      while (q.length && hops < 5000) {
        hops++;
        const cur = q.shift();
        const k = cur.join(',');
        if (seen.has(k)) continue;
        seen.add(k);
        if (cur[0] === 4 && cur[1] === 4) { ok = true; break; }
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            if (i === j) continue;
            const mv = Math.min(cur[i], CAP[j] - cur[j]);
            if (mv <= 0) continue;
            const nx = cur.slice();
            nx[i] -= mv; nx[j] += mv;
            if (!seen.has(nx.join(','))) q.push(nx);
          }
        }
      }
      if (!ok) throw new Error('8/5/3 分不出两个四');
      log.push('oil ok (' + seen.size + ' 种状态)');
    });

    run('Gates', () => {
      App.show('oil'); global.Oil.start();
      if (global.Oil.amt.join(',') !== '8,0,0') throw new Error('oil init');
      App.show('clock'); global.ClockG.start();
      if (!document.querySelector('#cl-hour')) throw new Error('no clock hand');
      App.show('scratch'); global.Scratch.start();
      const c = global.Scratch.code;
      if (!Array.isArray(c) || c.length !== 6) throw new Error('scratch code');
      if (c.some((d) => !(d >= 0 && d <= 9))) throw new Error('scratch digit');
      App.show('anomaly'); global.Anomaly.start();
      const bad = global.Anomaly.rows.filter((r) => r.bad);
      if (bad.length !== 7) throw new Error('anomaly=' + bad.length);
      if (bad.some((r) => !r.why)) throw new Error('no why');
      const idx = new Set(bad.map((r) => global.Anomaly.rows.indexOf(r)));
      if (idx.size !== 7) throw new Error('dup anomaly row');
      log.push('gates ok 刻痕=' + c.join(''));
    });

    /* ---- 自由走动 ---- */
    run('Roam', () => {
      if (!global.Roam || !global.Roam.places) throw new Error('no Roam');
      const ps = global.Roam.places;
      if (ps.length < 15) throw new Error('places=' + ps.length);
      const ids = ps.map((p) => p.id);
      if (new Set(ids).size !== ids.length) throw new Error('dup place');
      const cold = { sys: {}, ch2: 0, ch4: 0, ch5: 0 };
      const bad = ps.filter((p) => {
        try { return typeof p.ok(cold) !== 'boolean' || typeof p.go !== 'function'; }
        catch (e) { return true; }
      });
      if (bad.length) throw new Error('bad place ' + bad[0].id);
      // 冷状态下至少得有几处能去，否则一开始就寸步难行
      const openNow = ps.filter((p) => p.ok(cold)).length;
      if (openNow < 6) throw new Error('too few open: ' + openNow);
      log.push('roam=' + ids.length + ' open=' + openNow);
    });

    /* ---- 第四 / 五章 ---- */
    run('Layer', () => { App.show('layer'); Layer.start(); });    run('Root', () => { App.show('root'); Root.start(); });
    run('DevFS', () => {
      const need = ['/app/hall.js', '/app/render.css', '/app/memory.js', '/etc/mount.conf',
        '/log/build.log', '/log/access.log', '/var/records/1', '/var/records/14',
        '/var/records/22', '/var/records/35', '/var/records/36', '/var/records/37'];
      const miss = need.filter((p) => !global.Dev || !Dev.cmds || !p);
      if (!global.CLUES) throw new Error('no clues');
      const ids = Object.keys(global.CLUES);
      if (ids.length !== 4) throw new Error('clues=' + ids.length);
      if (miss.length) throw new Error(miss.join(','));
      log.push('clues=' + ids.length);
    });
    run('Endings', () => {
      const bad = ['overwrite', 'delete', 'logout', 'unbind', 'nameless'].filter((c) => {
        const t = global.rootEndText(c, { exposed: 6, soul: true });
        return !t || t.length < 200;
      });
      if (bad.length) throw new Error('short: ' + bad.join(','));
      log.push('endings ok');
    });

    setTimeout(() => {
      document.title = 'SELFTEST ' + log.concat(errs).join(' | ');
    }, 600);
  }

  /* ---------- 自动走一遍（仅调试 / 截图） ---------- */
  function autoRun(scene) {
    const click = (sel) => { const el = document.querySelector(sel); if (el) { el.click(); return true; } return false; };
    const when = (sel, fn, tries) => {
      let n = 0;
      const t = setInterval(() => {
        n++;
        if (click(sel)) { clearInterval(t); if (fn) setTimeout(fn, 120); }
        else if (n > 40) clearInterval(t);
      }, 300);
    };
    switch (scene) {
      case 'login':
        when('#lg-pass', () => {
          document.querySelector('#lg-pass').value = '00110110';
          click('#lg-btn');
        });
        break;
      case 'verify':
        when('.vf-sample[data-i="0"]', () => click('#vf-run'));
        break;
      case 'moyun':
        when('#my-solve', () => when('.my-cand'));
        break;
      case 'final':
        when('.fn-opt[data-c="fail"]');
        break;
      case 'code':
        when('#ce-run');
        break;
      case 'persp':
        when('.pp-node[data-id="player"]');
        break;
      case 'counter':
        when('#om-form');
        break;
      case 'archive':
        when('.ar-t[data-t="eggs"]');
        break;
      default: break;
    }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    App.show('mail');
    // 关键：邮件与下载页的所有点击都在 Mail.init 里绑定，必须先初始化
    Mail.init();

    // v11：真名 / 彩蛋 / 档案册 / 侧边坞
    if (global.TrueName) { TrueName.ensure(); TrueName.sync(); }
    if (global.Eggs) Eggs.boot();
    if (global.Quests) Quests.boot();
    if (global.Archive) Archive.boot();
    if (global.Roam) Roam.boot();
    if (global.Save) Save.boot();
    // 观察者：等存档读完再起手，否则它记的那几笔会盖掉上一局的
    if (global.Psy) global.Psy.boot();
    if (global.Notes) global.Notes.boot();
    if (global.Pause) global.Pause.init();
    if (global.Night) global.Night.init();

    // 开发者模式：F2 / ~ 打开；同时往真·控制台里打一行横幅（用 DevTools 的人会看见）
    if (global.Dev) Dev.boot();

    // 「离开」按两次 → 鬼打墙
    let leaveClicks = 0;
    // 连点纸钱三次 → 红绣鞋 / 收了纸扎的礼
    let joss = 0;
    document.addEventListener('click', (e) => {
      if (e.target.closest('#btn-leave')) {
        leaveClicks++;
        if (leaveClicks >= 2 && global.Eggs) global.Eggs.unlock(15);
      }
      if (e.target.closest('#om-joss')) {
        joss++;
        if (joss >= 3 && global.Eggs) { global.Eggs.unlock(2); global.Eggs.unlock(16); }
      }
    });

    // 调试入口：?scene=hall|counter|lock|win98|doll|pry|rhythm|form|end&name=xxx&job=xxx
    const qs = new URLSearchParams(location.search);
    const scene = qs.get('scene');
    // 截图/联调时跳过 CSS 过渡
    if (qs.get('fast') === '1') {
      const st = document.createElement('style');
      st.textContent = '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:.001s!important;animation-delay:0s!important}';
      document.head.appendChild(st);
    }
    if (qs.get('name')) State.playerName = qs.get('name');
    if (qs.get('job')) State.job = qs.get('job');
    if (qs.get('selftest') === '1') { selftest(); return; }
    /* 联动窗口：?cross=1 直接进 4D 校准台（由 Awake 那一头拉起） */
    if (qs.get('cross') === '1') {
      setTimeout(() => {
        if (global.CrossOut) global.CrossOut.open({ direct: true });
      }, 150);
      return;
    }
    /* 自动跑一遍（截图 / 回归用）：?scene=verify&auto=1 */
    if (qs.get('auto')) {
      setTimeout(() => autoRun(scene, document.body), 900);
    }
    if (scene) {
      setTimeout(() => {
        switch (scene) {
          case 'hall': App.show('hall'); Hall.init(); break;
          case 'contract': App.show('contract'); Contract.start(); break;
          case 'form':
            App.show('contract');
            $('#ct-room').classList.add('on');
            Contract.init(); Contract.resetForm();
            $('#form-wrap').classList.add('on');
            break;
          case 'dark': App.show('dark'); break;
          case 'doll': App.show('doll'); break;
          case 'counter':
            App.show('counter');
            State.hasUV = State.hasUV || qs.get('uv') === '1';
            if (qs.get('ch2')) State.ch2 = +qs.get('ch2');
            if (qs.get('key')) State.keyQ = qs.get('key');
            if (qs.get('soul') === '1') { State.soulDone = true; State.soulAnswered = true; }
            if (qs.get('proofs')) qs.get('proofs').split(',').forEach((p) => Lies.gain(p));
            if (qs.get('lie')) State.exposed = +qs.get('lie');
            if (State.ch2 >= 1) State.gavePaper = true;
            Counter.init();
            break;
          case 'stash': App.show('stash'); Press.refresh(); break;
          case 'soul': App.show('soul'); Soul.run(); break;
          case 'rhythm':
            App.show('rhythm');
            if (qs.get('play') === '1') Rhythm.start();
            break;
          case 'pry': App.show('pry'); Pry.start(); break;
          case 'lock':
            App.show('lock');
            State.hasUV = qs.get('uv') !== '0';
            Lock.start();
            if (qs.get('uv') === '1') setTimeout(() => Lock.toggleUV(), 300);
            break;
          case 'win98':
            App.show('win98');
            Win98.start();
            if (qs.get('pdf') === '1') setTimeout(() => Win98.openPDF(), 200);
            break;
          case 'print': App.show('print'); Print.start(); break;
          case 'ledger': App.show('ledger'); Ledger.start(); break;
          case 'film': App.show('film'); Film.start(); break;
          case 'scale': App.show('scale'); Scale.start(); break;
          case 'layer':
            App.show('layer');
            if (qs.get('ch4')) State.ch4 = +qs.get('ch4');
            if (qs.get('dev') === '1') State.devMode = true;
            Layer.start();
            break;
          case 'root':
            App.show('root');
            if (qs.get('name')) State.playerName = qs.get('name');
            if (qs.get('rec') === '1') State.recordFound = true;
            if (qs.get('clues')) qs.get('clues').split(',').forEach((c) => global.gainClue(c));
            Root.start();
            if (qs.get('rec') === '1') setTimeout(() => Root.openRecord(), 2600);
            break;
          case 'dev':
            App.show('counter');
            State.ch2 = 1;
            State.devMode = qs.get('ro') !== '1';
            Counter.init();
            setTimeout(() => global.Dev.show(), 200);
            break;
          case 'dlg':
            App.show('counter');
            State.ch2 = 1;
            Counter.init();
            Dlg.open(qs.get('id') || 'intro');
            break;
          case 'end':
            App.show('end');
            if (qs.get('key')) State.keyQ = qs.get('key');
            if (qs.get('wish')) State.wish = qs.get('wish');
            if (qs.get('lie')) State.exposed = +qs.get('lie');
            if (qs.get('soul') === '1') State.soulAnswered = true;
            End.show();
            break;

          /* ---- v11 ---- */
          case 'login': App.show('login'); Login.start(); break;
          case 'verify':
            App.show('verify');
            if (qs.get('name')) State.playerName = qs.get('name');
            global.Ver.start();
            break;
          case 'moyun':
            App.show('moyun');
            if (qs.get('linf') === '1') State.sys.linf = true;
            global.Moyun.start('counter');
            break;
          case 'final':
            App.show('final');
            if (qs.get('c')) State.finalChoice = qs.get('c');
            global.Final.start(qs.get('c'));
            break;
          case 'gmface':
            State.sys = State.sys || {};
            if (qs.get('force') === '1' && global.Eggs) {
              for (let i = 1; i <= 60; i++) global.Eggs.unlock(i, true);
              global.Eggs.checkFusions();
            }
            App.show('gmface');
            global.GMFace.start(qs.get('force') === '1');
            break;
          case 'persp':
            App.show('counter');
            State.ch2 = 1;
            if (qs.get('dev') === '1') State.sys.linf = true;
            Counter.init();
            setTimeout(() => global.Persp.show(), 300);
            break;
          case 'archive':
            App.show('counter');
            State.ch2 = 1;
            if (qs.get('egg')) qs.get('egg').split(',').forEach((i) => global.Eggs.unlock(+i, true));
            Counter.init();
            setTimeout(() => {
              global.Archive.show();
              if (qs.get('tab')) { global.Archive.tab = qs.get('tab'); global.Archive.render(); }
            }, 300);
            break;
          // 调试：柜台角落那本册子
          case 'manual':
            App.show('counter');
            State.ch2 = 1;
            Counter.init();
            setTimeout(() => global.Counter.openManual(), 400);
            break;
          case 'code':
            App.show('counter');
            State.ch2 = 1;
            State.sys.linf = true;
            Counter.init();
            setTimeout(() => global.CodeEd.show(), 300);
            break;
          // 调试：从店内点侧边坞「卷」，验证 Moyun.show 的来处记忆
          case 'dock':            App.show('counter');
            State.ch2 = 1;
            Counter.init();
            setTimeout(() => {
              const b = document.querySelector('#dock-moyun');
              if (b) b.click();
            }, 400);
            break;

          /* ---- 新关卡 / 自由走动 ---- */
          case 'case': global.Case.start({ from: 'debug' }); break;
          case 'oil': App.show('oil'); State.ch2 = 1; global.Oil.start(); break;
          case 'clock': App.show('clock'); State.ch2 = 1; global.ClockG.start(); break;
          case 'scratch': App.show('scratch'); State.ch2 = 1; global.Scratch.start(); break;
          case 'anomaly':
            App.show('anomaly');
            if (qs.get('name')) State.playerName = qs.get('name');
            global.Anomaly.start();
            break;
          case 'roam':
            App.show('counter');
            State.ch2 = 1;
            if (qs.get('ch5') === '1') { State.ch5 = 1; State.recordFound = true; }
            Counter.init();
            setTimeout(() => global.Roam.open(), 420);
            break;
          default:
            // 不存在的路径 → 404
            if (global.Eggs) global.Eggs.unlock(24);
            Toast.show('404：这一页不存在。它也不存在。', 3000);
            break;
        }
      }, 60);
    } else if (global.Save && qs.get('fresh') !== '1' && global.Save.read()
      && (global.Save.read().ch >= 1 || global.Save.read().scr)) {
      /* 上次没走完：柜台留着一张票。
         票上有屏名，就回那一屏 —— 下载到一半关掉，不用再看一遍进度条。 */
      const sv = global.Save.read();
      global.Save.prompt(sv).then((go) => {
        if (go === true) {
          /* 落屏失败也得把黑幕收了，再退回柜台 —— 不能留一块点不动的板子 */
          Promise.resolve(global.Save.enter(sv)).catch(() => {
            if (global.Fade) global.Fade.off(0);
            if (global.App) global.App.show('counter');
            if (global.Counter) global.Counter.init();
          });
          return;
        }
        /* 'new' 才是撕票（票里已经问过两遍）。其余情况票留着。 */
        if (go === 'new') global.Save.clear();
        if (global.Chapter && !global.Chapter.off()) global.Chapter.show('ch0');
      });
    } else if (global.Chapter && !global.Chapter.off()) {
      // 正常启动：先给一张序章的票，票撕了才放进邮件
      global.Chapter.show('ch0');
    }

    // 首次交互时启动音频上下文
    const startAudio = () => {
      Snd.init();
      document.removeEventListener('pointerdown', startAudio);
      document.removeEventListener('keydown', startAudio);
    };
    document.addEventListener('pointerdown', startAudio);
    document.addEventListener('keydown', startAudio);

    // 全局静音键
    document.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        /* 正在写字：这个 m 是文本里的 m，不是静音 */
        if (global.G.typing(e.target)) return;
        /* 锁屏的密码里有 m，静音往后排 */
        if (global.App && global.App.current === 'lock') return;
        global.Snd.muted = !global.Snd.muted;
        global.Snd.setMute(global.Snd.muted);
        global.G.Toast.show(global.Snd.muted ? '静音' : '恢复声音');
      }
    });

    // 阻止空格滚动（但别挡住打字：空格在文本框里是空格）
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !global.G.typing(e.target)) e.preventDefault();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
