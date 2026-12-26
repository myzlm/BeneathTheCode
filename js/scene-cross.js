/* ============================================================
   scene-cross.js — 联动 · 第四面（影外：代码之下的 4D 校准台）
   ------------------------------------------------------------
   这个窗口是主机：记着整局的状态，画四维超立方体的三维投影，
   转 XW / YW / ZW，读叠影与亮棱，把状态广播给匣内那一头。
   ============================================================ */
(function (global) {
  'use strict';

  const C = global.CoopCore;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const KEY = { q: ['xw', -1], e: ['xw', 1], a: ['yw', -1], d: ['yw', 1], z: ['zw', -1], c: ['zw', 1] };
  const VIEW = C.VIEW;

  const Out = {
    active: false, inited: false, won: false, peer: false,
    st: null, link: null, anim: null, raf: 0, holdTimer: 0,
    prevScreen: '', opts: null, _logSig: '',
    flashT: 0, shakeT: 0, holdSpace: false,
    view: { yaw: VIEW.yaw, pitch: VIEW.pitch },
    drag: null, dragged: false, sayT: 0,
    introOn: false, introI: 0,
  };
  let CURV = VIEW;
  function curView() {
    return { cx: VIEW.cx, cy: VIEW.cy, s: VIEW.s, d: VIEW.d, f: VIEW.f, yaw: Out.view.yaw, pitch: Out.view.pitch };
  }

  /* ---------------- SVG 投影 ---------------- */
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function vidx(v) { return (v[0] > 0 ? 1 : 0) | (v[1] > 0 ? 2 : 0) | (v[2] > 0 ? 4 : 0) | (v[3] > 0 ? 8 : 0); }
  const edgeCache = {};
  function cellEdges(id) {
    if (edgeCache[id]) return edgeCache[id];
    const c = C.CELLS[id];
    const free = [0, 1, 2, 3].filter((a) => a !== c.axis);
    const out = [];
    C.cellCorners(id).forEach((v) => free.forEach((a) => {
      const w = v.slice(); w[a] = -w[a];
      if (vidx(v) < vidx(w)) out.push([v, w]);
    }));
    edgeCache[id] = out;
    return out;
  }
  function P(R, v) { return C.shadow(R, v, CURV); }
  function cen(pts) {
    let x = 0, y = 0, z = 0;
    pts.forEach((p) => { x += p.x; y += p.y; z += p.z; });
    return { x: x / pts.length, y: y / pts.length, z: z / pts.length };
  }
  function ptsStr(pts) {
    return pts.map((p, i) => (i ? 'L' : 'M') + fmt(p.x) + ' ' + fmt(p.y)).join(' ');
  }

  function renderShadow(R) {
    const svg = $('#xc-svg');
    const st = Out.st;
    if (!svg || !st) return;
    CURV = curView();
    const s = [];
    const hp = C.hiddenPair(R);
    const posHidden = C.isHidden(R, st.pos);
    const exitHidden = C.isHidden(R, C.EXIT);

    /* 叠影：两格压成一整块，画成两只套在一起的立方线框 */
    hp.forEach((id, k) => {
      cellEdges(id).forEach((pair) => {
        const a = P(R, pair[0]), b = P(R, pair[1]);
        s.push('<path class="xc-hidcube k' + k + '" d="M' + fmt(a.x) + ' ' + fmt(a.y) + 'L' + fmt(b.x) + ' ' + fmt(b.y) + '"/>');
      });
    });
    const hc = cen(C.cellCorners(hp[0]).map((v) => P(R, v)));
    s.push('<text class="xc-hidlab" x="' + fmt(hc.x) + '" y="' + fmt(hc.y + 5) + '" text-anchor="middle">叠 影</text>');
    if (exitHidden) {
      s.push('<text class="xc-hidflag is-exit" x="' + fmt(hc.x) + '" y="' + fmt(hc.y - 14) + '" text-anchor="middle">缝 · 被 叠 住</text>');
    }
    if (posHidden) {
      s.push('<text class="xc-hidflag is-pos" x="' + fmt(hc.x) + '" y="' + fmt(hc.y + 24) + '" text-anchor="middle">它 压 在 这 里</text>');
    }

    /* 影子的六个面 = 另外六格 */
    const faces = C.ORDER.filter((id) => !C.isHidden(R, id)).map((id) => {
      const pts = C.cellCorners(id).map((v) => P(R, v));
      const c = cen(pts);
      return { id: id, pts: pts, c: c, z: c.z };
    }).sort((a, b) => a.z - b.z);

    faces.forEach((f) => {
      let cls = 'xc-face';
      if (f.id === st.pos) cls += ' is-pos';
      if (f.id === C.EXIT) cls += ' is-exit';
      s.push('<path class="' + cls + '" d="' + ptsStr(f.pts) + ' Z"/>');
    });

    /* 它脚下那面的四条亮棱：每一条通向一个能去的格 */
    if (st.phase === 'shadow' && !posHidden) {
      const cur = faces.find((f) => f.id === st.pos);
      const cc = cur ? cur.c : { x: VIEW.cx, y: VIEW.cy };
      C.passable(R, st.pos).forEach((id) => {
        const fc = C.faceCorners(st.pos, id).map((v) => P(R, v));
        let A = fc[0], B = fc[0], best = -1;
        for (let i = 0; i < fc.length; i++) {
          for (let j = i + 1; j < fc.length; j++) {
            const dx = fc[i].x - fc[j].x, dy = fc[i].y - fc[j].y, d = dx * dx + dy * dy;
            if (d > best) { best = d; A = fc[i]; B = fc[j]; }
          }
        }
        if (best < 4) return;
        s.push('<line class="xc-seam" x1="' + fmt(A.x) + '" y1="' + fmt(A.y) + '" x2="' + fmt(B.x) + '" y2="' + fmt(B.y) + '"/>');
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        const vx = mx - cc.x, vy = my - cc.y;
        const vl = Math.hypot(vx, vy) || 1;
        const lx = mx + (vx / vl) * 26, ly = my + (vy / vl) * 26 + 4;
        const ex = id === C.EXIT;
        s.push('<rect class="xc-sayhit" data-say="' + id + '" x="' + fmt(lx - 28) + '" y="' + fmt(ly - 12) + '" width="56" height="17" rx="4"/>');
        s.push('<text class="xc-seamlab' + (ex ? ' is-exit' : '') + '" data-say="' + id + '" x="' + fmt(lx) + '" y="' + fmt(ly) + '" text-anchor="middle">→ ' + esc(C.nameOf(id)) + '</text>');
      });
    }

    /* 面上的格名与小旗 */
    faces.forEach((f) => {
      const isPos = f.id === st.pos;
      const isExit = f.id === C.EXIT;
      let cls = 'xc-cellname' + (isPos ? ' is-pos' : '') + (isExit ? ' is-exit' : '');
      s.push('<text class="' + cls + '" x="' + fmt(f.c.x) + '" y="' + fmt(f.c.y + 5) + '" text-anchor="middle">' + esc(C.nameOf(f.id)) + '</text>');
      if (isPos && isExit) {
        s.push('<text class="xc-flag is-exit" x="' + fmt(f.c.x) + '" y="' + fmt(f.c.y - 12) + '" text-anchor="middle">它 · 缝</text>');
      } else {
        if (isPos) s.push('<text class="xc-flag is-pos" x="' + fmt(f.c.x) + '" y="' + fmt(f.c.y - 12) + '" text-anchor="middle">它</text>');
        if (isExit) s.push('<text class="xc-flag is-exit" x="' + fmt(f.c.x) + '" y="' + fmt(f.c.y - 12) + '" text-anchor="middle">缝</text>');
      }
    });

    svg.innerHTML = s.join('');
  }

  function draw() {
    if (!Out.st) return;
    if (Out.anim) return; /* 动画帧自己画 */
    renderShadow(Out.st.R);
  }

  /* ---------------- 翻转动画 ---------------- */
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function tick(now) {
    Out.raf = 0;
    const a = Out.anim;
    if (!a) return;
    const t = (now - a.t0) / a.dur;
    if (t >= 1) {
      Out.anim = null;
      draw();
      return;
    }
    const R = C.mul(C.planeM(a.plane, a.deg * ease(t)), a.R0);
    renderShadow(R);
    Out.raf = requestAnimationFrame(tick);
  }

  function startAnim(R0, plane, deg, dur) {
    Out.anim = { R0: R0, plane: plane, deg: deg, t0: (global.performance ? performance.now() : Date.now()), dur: dur || 520 };
    if (!Out.raf) Out.raf = requestAnimationFrame(tick);
  }

  /* ---------------- 界面同步 ---------------- */
  function syncUI() {
    const st = Out.st;
    if (!st) return;
    const posEl = $('#xc-pos');
    if (posEl) {
      posEl.textContent = '「' + C.nameOf(st.pos) + '」';
      posEl.classList.toggle('hid', C.isHidden(st.R, st.pos));
    }
    const hidEl = $('#xc-hid');
    if (hidEl) hidEl.textContent = C.hiddenPair(st.R).map(C.nameOf).join(' / ');
    const exEl = $('#xc-exit');
    if (exEl) {
      const h = C.isHidden(st.R, C.EXIT);
      exEl.textContent = h ? '被 叠 住 了' : '在 影 子 的 一 面 上';
      exEl.classList.toggle('bad', h);
    }
    const gn = $('#xc-gn');
    if (gn) gn.textContent = st.gaze + ' / ' + st.maxGaze;
    const gz = $('#xc-gaze');
    if (gz) {
      gz.style.setProperty('--g', String(st.gaze / st.maxGaze));
      gz.classList.toggle('hot', st.gaze >= 3);
    }
    const cal = $('#xc-cal');
    if (cal) cal.textContent = '校 准 ×' + st.calibrations;
    const hint = $('#xc-hint');
    if (hint) hint.textContent = C.tipOut(st);

    const lg = $('#xc-log');
    if (lg) {
      const last = st.log.slice(-6);
      const sig = last.map((x) => x.i + ':' + x.k).join('|');
      if (sig !== Out._logSig) {
        Out._logSig = sig;
        lg.innerHTML = last.map((x) => '<div class="xc-l ' + esc(x.k) + '">' + esc(x.t) + '</div>').join('');
        lg.scrollTop = lg.scrollHeight;
      }
    }

    const hold = $('#xc-hold');
    const seam = st.phase === 'seam';
    if (hold) {
      hold.hidden = !seam;
      if (seam) {
        const btn = $('#xc-hbtn');
        if (btn) btn.classList.toggle('on', !!st.hold.out);
        const tip = $('#xc-htip');
        if (tip) {
          tip.innerHTML = '这 边：<b class="' + (st.hold.out ? 'on' : '') + '">' + (st.hold.out ? '按 住 了' : '—') +
            '</b>　·　那 边：<b class="' + (st.hold.in ? 'on' : '') + '">' + (st.hold.in ? '按 住 了' : '—') + '</b>';
        }
      }
    }

    const page = $('#xc-page');
    if (page) {
      page.classList.toggle('g2', st.gaze >= 2);
      page.classList.toggle('g4', st.gaze >= 4);
    }
    const linkEl = $('#xc-link');
    if (linkEl) {
      linkEl.classList.toggle('on', !!Out.peer);
      linkEl.innerHTML = '<i></i>另 一 端：' + (Out.peer ? '在 线' : '不 在 线');
    }
  }

  function updateHold() {
    if (!Out.active || !Out.st) return;
    const hold = $('#xc-hold');
    if (!hold || hold.hidden) return;
    const st = Out.st;
    const p = st.hold.since ? Math.max(0, Math.min(1, (Date.now() - st.hold.since) / C.HOLD_MS)) : 0;
    const btn = $('#xc-hbtn');
    if (btn) btn.style.setProperty('--p', p.toFixed(3));
  }

  function syncWait() {
    const w = $('#xc-wait');
    if (!w) return;
    const hide = Out.peer || (Out.st && Out.st.phase === 'done');
    w.classList.toggle('on', !hide);
    const ws = $('#xc-ws');
    if (ws) ws.textContent = Out.peer ? '' : '正 在 等 它 应 声……';
  }

  function syncAll() {
    syncUI();
    syncWait();
    draw();
  }

  /* ---------------- 状态广播 ---------------- */
  function push() {
    if (Out.link && Out.st) Out.link.send({ k: 'state', st: Out.st });
  }

  /* ---------------- 动作 ---------------- */
  function onRot(plane, dir) {
    if (!Out.active || Out.introOn || !Out.st || Out.anim) return;
    if (Out.st.phase !== 'shadow') return;
    const Rold = Out.st.R;
    const ev = C.apply(Out.st, { a: 'rot', plane: plane, dir: dir });
    if (ev.indexOf('rot') < 0) return;
    if (ev.indexOf('calibrate') >= 0) {
      Out.anim = null;
      flashCal();
    } else {
      startAnim(Rold, plane, dir * 90, 520);
    }
    if (ev.indexOf('gaze') >= 0) shake();
    syncAll();
    push();
  }

  function onDoor(cell) {
    if (!Out.active || Out.introOn || !Out.st) return;
    const st = Out.st;
    if (st.phase !== 'shadow') return;
    const Rold = st.R;
    const oldCal = st.calibrations;
    const ev = C.apply(st, { a: 'door', cell: cell });
    if (!ev.length) return;
    if (st.calibrations !== oldCal) {
      Out.anim = null;
      flashCal();
    } else if (ev.indexOf('interfere') >= 0 && st.lastAnim) {
      startAnim(Rold, st.lastAnim.plane, st.lastAnim.dir * 90, 760);
    }
    if (ev.indexOf('gaze') >= 0) shake();
    syncAll();
    push();
  }

  function onHold(role, on) {
    const st = Out.st;
    if (!Out.active || !st || st.phase !== 'seam') return;
    if (st.hold[role] === !!on) return;
    const ev = C.apply(st, { a: 'hold', role: role, on: !!on });
    if (ev.indexOf('holdstart') >= 0) {
      clearTimeout(Out.holdTimer);
      Out.holdTimer = setTimeout(finishHold, C.HOLD_MS + 30);
    }
    if (ev.indexOf('gaze') >= 0) {
      clearTimeout(Out.holdTimer);
      Out.holdTimer = 0;
      shake();
    }
    if (ev.indexOf('calibrate') >= 0) {
      clearTimeout(Out.holdTimer);
      Out.holdTimer = 0;
      flashCal();
    }
    syncAll();
    push();
  }

  function finishHold() {
    Out.holdTimer = 0;
    const st = Out.st;
    if (!Out.active || !st || st.phase !== 'seam') return;
    if (C.completeHold(st)) {
      syncAll();
      push();
      win();
    }
  }

  function holdPress(on) {
    if (!Out.active || !Out.st || Out.st.phase !== 'seam') return;
    if (Out.st.hold.out === !!on) return;
    onHold('out', on);
  }

  /* ---------------- 校准闪屏 / 抖动 ---------------- */
  function flashCal() {
    const el = $('#xc-flash');
    if (!el) return;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(Out.flashT);
    Out.flashT = setTimeout(() => el.classList.remove('on'), 1700);
  }
  function shake() {
    const page = $('#xc-page');
    if (!page) return;
    page.classList.remove('shake');
    void page.offsetWidth;
    page.classList.add('shake');
    clearTimeout(Out.shakeT);
    Out.shakeT = setTimeout(() => page.classList.remove('shake'), 420);
  }

  /* ---------------- 开场：对影台（衔接《代码之下》） ---------------- */
  const INTRO = [
    '柜台底下那根线，接上来了。',
    '屏幕亮起来，不是开机的那种亮。像是有人早就把这一步写好了。',
    '旧终端的黑底上，浮出一个没见过的程序名——',
    '对 影 台',
    '下面压着一张字条，字迹很旧：',
    '「它要是醒了，别关。替它把影子转开。」',
    '「影子是它看路的样子。它只看得到里面那一面；外面这一半，在你手里。」',
    '「它走到『醒』，两扇门对上，一起按。别松。」',
  ];
  function renderIntro() {
    const box = $('#xc-ilines');
    if (!box) return;
    box.innerHTML = INTRO.slice(0, Out.introI + 1).map(function (t, i) {
      return '<p class="xc-ili' + (i === Out.introI ? ' cur' : '') + '">' + esc(t) + '</p>';
    }).join('');
    const b = $('#xc-ibegin');
    if (b) b.textContent = Out.introI < INTRO.length - 1 ? '下 一 句 ▸' : '接 上 匣 子';
  }
  function showIntro() {
    const el = $('#xc-intro');
    if (!el) return;
    Out.introOn = true;
    Out.introI = 0;
    el.classList.add('on');
    renderIntro();
  }
  function introNext() {
    if (!Out.introOn) return;
    if (Out.introI < INTRO.length - 1) { Out.introI++; renderIntro(); }
    else endIntro();
  }
  function endIntro() {
    const el = $('#xc-intro');
    if (el) el.classList.remove('on');
    Out.introOn = false;
    syncWait();
    syncAll();
  }

  /* ---------------- 报路：点一条亮棱，匣内亮起那一面 ---------------- */
  function sayCell(cell) {
    const st = Out.st;
    if (!Out.active || !st || st.phase !== 'shadow') return;
    if (C.passable(st.R, st.pos).indexOf(cell) < 0) return;
    if (Out.link) Out.link.send({ k: 'say', cell: cell });
    const cap = $('#xc-cap');
    if (cap) {
      cap.textContent = '已 报 给 匣 内：『' + C.nameOf(cell) + '』';
      cap.classList.add('say');
      clearTimeout(Out.sayT);
      Out.sayT = setTimeout(function () {
        cap.textContent = '拖 动 画 面 转 着 看 · 点 亮 棱 报 给 匣 内';
        cap.classList.remove('say');
      }, 2200);
    }
  }

  /* ---------------- 结局 ---------------- */
  function showEnd() {
    const el = $('#xc-end');
    const st = Out.st;
    if (!el || !st) return;
    el.innerHTML =
      '<div class="xc-endcard">' +
        '<div class="xc-endtag">对 影 台 · 影 子 松 开 了 一 角</div>' +
        '<h2 class="xc-endh">影子翻出了一个出口。</h2>' +
        '<p>屏幕上那团四维的影子松开了。柜台底下那条线，热了一点。</p>' +
        '<p>你替一只匣子把外面的路转了出来。它自己从里面，推开了那一面。</p>' +
        '<div class="xc-endlog">' +
          '<div>对影台 · 运行记录　　校准 ' + st.calibrations + ' 次 · 走过 ' + st.moves + ' 格 · 错推 ' + st.wrong + ' 次</div>' +
          '<div class="xc-endq">「这次，是它自己找到的。」</div>' +
          '<div class="xc-ends">——这一行没人敲过。落款时间，比现在早四个小时。</div>' +
          '<div class="xc-ends">字条背面还有一行小字：「下一间店，交给它。」</div>' +
        '</div>' +
        '<div class="xc-endbtns">' +
          '<button class="xc-eb" id="xc-again" type="button">再 开 一 次</button>' +
          '<button class="xc-eb ghost" id="xc-back" type="button">离 开 对 影 台</button>' +
        '</div>' +
      '</div>';
    el.classList.add('on');
  }
  function hideEnd() {
    const el = $('#xc-end');
    if (!el) return;
    el.classList.remove('on');
    el.innerHTML = '';
  }

  function win() {
    if (Out.won || !Out.st) return;
    Out.won = true;
    try {
      global.localStorage.setItem(C.DONE_KEY_OUT, JSON.stringify({
        t: Date.now(), calibrations: Out.st.calibrations, moves: Out.st.moves, wrong: Out.st.wrong,
      }));
    } catch (e) {}
    if (global.State) {
      global.State.sys = global.State.sys || {};
      global.State.sys.crossDone = true;
    }
    if (global.Ach && global.Ach.scan) { try { global.Ach.scan(); } catch (e) {} }
    showEnd();
  }

  /* ---------------- 重来 ---------------- */
  function resetHost() {
    if (!Out.active) return;
    clearTimeout(Out.holdTimer);
    Out.holdTimer = 0;
    Out.anim = null;
    Out.won = false;
    Out.st = C.newState();
    hideEnd();
    Out._logSig = '';
    syncAll();
    push();
  }

  /* ---------------- 拉起另一头 ---------------- */
  function openOther() {
    if (Out.link && Out.link.peerSeen()) return;
    try {
      global.open('../Awake/index.html?cross=1', 'btc_cross_in');
    } catch (e) {}
  }

  /* ---------------- 收消息 ---------------- */
  function onMsg(msg) {
    if (!Out.active) return;
    if (msg.k === 'hello' || msg.k === 'who') {
      push();
    } else if (msg.k === 'act') {
      if (msg.a === 'door') onDoor(msg.cell);
      else if (msg.a === 'hold') onHold('in', !!msg.on);
      else if (msg.a === 'restart') resetHost();
    }
  }

  /* ---------------- 事件接线 ---------------- */
  function init() {
    if (Out.inited) return;
    Out.inited = true;

    const planes = $('#xc-planes');
    if (planes) {
      planes.addEventListener('click', (e) => {
        const b = e.target.closest('.xc-rot');
        if (b) onRot(b.dataset.plane, +b.dataset.dir);
      });
    }

    const hbtn = $('#xc-hbtn');
    if (hbtn) {
      hbtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { hbtn.setPointerCapture(e.pointerId); } catch (err) {}
        holdPress(true);
      });
      hbtn.addEventListener('pointerup', (e) => { e.preventDefault(); holdPress(false); });
      hbtn.addEventListener('pointercancel', () => holdPress(false));
      hbtn.addEventListener('lostpointercapture', () => holdPress(false));
    }

    global.addEventListener('pointerup', () => { if (!Out.holdSpace) holdPress(false); });

    global.addEventListener('keydown', (e) => {
      if (!Out.active) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (Out.introOn) {
        if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); introNext(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); endIntro(); }
        return;
      }
      const k = (e.key || '').toLowerCase();
      if (KEY[k] && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        onRot(KEY[k][0], KEY[k][1]);
        return;
      }
      if (e.code === 'Space' && Out.st && Out.st.phase === 'seam') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        Out.holdSpace = true;
        holdPress(true);
      }
    }, true);
    global.addEventListener('keyup', (e) => {
      if (!Out.active) return;
      if (e.code === 'Space') {
        Out.holdSpace = false;
        if (Out.st && Out.st.phase === 'seam') { e.preventDefault(); holdPress(false); }
      }
    });
    global.addEventListener('blur', () => {
      Out.holdSpace = false;
      if (Out.active) holdPress(false);
    });

    const openBtn = $('#xc-open');
    if (openBtn) openBtn.addEventListener('click', openOther);
    const quit = $('#xc-quit');
    if (quit) quit.addEventListener('click', () => Out.close());

    const endEl = $('#xc-end');
    if (endEl) {
      endEl.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.id === 'xc-again') resetHost();
        else if (b.id === 'xc-back') Out.close();
      });
    }

    /* 拖动画面：只转视角，不动四维投影 */
    const wrap = document.querySelector('.xc-stage-wrap');
    if (wrap) {
      wrap.addEventListener('pointerdown', function (e) {
        if (!Out.active || Out.introOn) return;
        if (e.button !== undefined && e.button !== 0) return;
        Out.drag = { x: e.clientX, y: e.clientY, yaw: Out.view.yaw, pitch: Out.view.pitch, moved: false };
        Out.dragged = false;
        wrap.classList.add('drag');
        try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
      });
      wrap.addEventListener('pointermove', function (e) {
        if (!Out.drag) return;
        const dx = e.clientX - Out.drag.x, dy = e.clientY - Out.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) { Out.drag.moved = true; Out.dragged = true; }
        Out.view.yaw = Out.drag.yaw + dx * 0.0085;
        Out.view.pitch = Math.max(0.06, Math.min(1.45, Out.drag.pitch + dy * 0.006));
        if (Out.st && !Out.anim) renderShadow(Out.st.R);
      });
      const endDrag = function () {
        if (!Out.drag) return;
        Out.drag = null;
        wrap.classList.remove('drag');
        if (Out.dragged) setTimeout(function () { Out.dragged = false; }, 30);
      };
      wrap.addEventListener('pointerup', endDrag);
      wrap.addEventListener('pointercancel', endDrag);
    }

    /* 点亮棱上的格名：报给匣内 */
    const svgEl = $('#xc-svg');
    if (svgEl) {
      svgEl.addEventListener('click', function (e) {
        if (!Out.active || Out.introOn || Out.dragged) return;
        const t = e.target && e.target.closest ? e.target.closest('[data-say]') : null;
        if (t) sayCell(t.getAttribute('data-say'));
      });
    }

    const ib = $('#xc-ibegin');
    if (ib) ib.addEventListener('click', introNext);
    const isk = $('#xc-iskip');
    if (isk) isk.addEventListener('click', endIntro);
    const ihelp = $('#xc-ihelp');
    if (ihelp) ihelp.addEventListener('click', showIntro);

    /* 心跳 / 掉线 / 空闲 / 合缝进度 */
    setInterval(() => {
      if (!Out.active) return;
      if (Out.link) {
        Out.link.beat();
        Out.link.send({ k: 'hb' });
        const seen = Out.link.peerSeen();
        if (seen !== Out.peer) {
          Out.peer = seen;
          syncWait();
          syncUI();
        }
      }
      updateHold();
    }, 1000);

    setInterval(() => {
      if (!Out.active || !Out.st) return;
      const ev = C.idle(Out.st);
      if (ev.length) {
        if (ev.indexOf('calibrate') >= 0) { Out.anim = null; flashCal(); }
        if (ev.indexOf('gaze') >= 0 && ev.indexOf('calibrate') < 0) shake();
        syncAll();
        push();
      }
    }, 1000);

    /* 进度条平滑一点 */
    setInterval(updateHold, 60);
  }

  /* ---------------- 对外 ---------------- */
  Out.open = function (opts) {
    opts = opts || {};
    init();
    const App = global.App;
    Out.opts = opts;
    Out.prevScreen = (App && App.current && App.current !== 'cross') ? App.current : (opts.from || '');
    if (App && App.current !== 'cross') App.show('cross');
    Out.active = true;
    Out.won = false;
    Out.anim = null;
    Out.peer = false;
    Out._logSig = '';
    clearTimeout(Out.holdTimer);
    Out.holdTimer = 0;
    Out.st = C.newState();
    Out.view = { yaw: VIEW.yaw, pitch: VIEW.pitch };
    hideEnd();
    const fl = $('#xc-flash');
    if (fl) fl.classList.remove('on');
    const page = $('#xc-page');
    if (page) page.classList.remove('shake');
    const cap = $('#xc-cap');
    if (cap) { cap.textContent = '拖 动 画 面 转 着 看 · 点 亮 棱 报 给 匣 内'; cap.classList.remove('say'); }
    if (!Out.link) Out.link = C.makeLink('out', onMsg);
    Out.link.beat();
    syncAll();
    push();
    setTimeout(push, 900);
    showIntro();
    if (opts.auto) setTimeout(openOther, 80);
  };

  Out.close = function () {
    if (!Out.active) return;
    Out.active = false;
    clearTimeout(Out.holdTimer);
    Out.holdTimer = 0;
    Out.anim = null;
    if (Out.link) { try { Out.link.close(); } catch (e) {} Out.link = null; }
    hideEnd();
    const fl = $('#xc-flash');
    if (fl) fl.classList.remove('on');
    const App = global.App;
    if (Out.prevScreen === 'final' && App) {
      App.show('final');
      if (global.Final && global.Final.gate) { try { global.Final.gate(); } catch (e) {} }
    } else {
      global.location.href = global.location.pathname;
    }
  };

  /* 测试用：直接把状态送到匣内（不经过网络） */
  Out._onMsg = onMsg;
  Out._onRot = onRot;
  Out._onDoor = onDoor;
  Out._onHold = onHold;
  Out.state = function () { return Out.st; };
  Out._reset = resetHost;
  Out._endIntro = endIntro;
  Out._say = sayCell;

  global.CrossOut = Out;
})(window);
