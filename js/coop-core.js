/* ============================================================
   coop-core.js — 《代码之下》×《代码之下：觉醒》联动关卡「第四面」
   ------------------------------------------------------------
   同一只四维超立方体，两个窗口各看一半：
     影外（代码之下）：看见三维投影，能转 XW / YW / ZW 三个平面；
     匣内（觉醒）：在一个格子里，六面各是一扇门，写着门后的格名。

   8 个格（四维超立方体的 8 个立方格）：
     x- 不甘  x+ 愧疚  y- 为他好  y+ 悔  z- 舍不得  z+ 念  w- 眠  w+ 醒（缝）
   沿世界 w 投影：被世界 w 抽走的那条物轴上的两格，叠成一整块影（叠影，封死）；
   其余六格是影子的六个面。两格相邻（轴不同）且叠影轴不是它们之一时，
   它们的公共面投影成影子的一条棱 —— 那就是能推开的「缝」。
   所以：它在影子的面上走，一次只能跨到共棱的邻面；叠影里的两格进不去也出不来。
   ============================================================ */
(function (global) {
  'use strict';

  const AX = ['x', 'y', 'z', 'w'];
  const CELLS = {
    'x-': { name: '不甘', axis: 0, sign: -1 },
    'x+': { name: '愧疚', axis: 0, sign: 1 },
    'y-': { name: '为他好', axis: 1, sign: -1 },
    'y+': { name: '悔', axis: 1, sign: 1 },
    'z-': { name: '舍不得', axis: 2, sign: -1 },
    'z+': { name: '念', axis: 2, sign: 1 },
    'w-': { name: '眠', axis: 3, sign: -1 },
    'w+': { name: '醒', axis: 3, sign: 1 },
  };
  const ORDER = ['x-', 'x+', 'y-', 'y+', 'z-', 'z+', 'w-', 'w+'];
  const BY_NAME = {};
  ORDER.forEach((id) => { BY_NAME[CELLS[id].name] = id; });

  const START = 'w-';
  const EXIT = 'w+';
  const MAX_GAZE = 5;
  const HOLD_MS = 2600;
  const IDLE_MS = 22000;

  /* ---------------- 4×4 矩阵（行主序） ---------------- */
  function identity() {
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  function mul(a, b) {
    const o = new Array(16);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[r * 4 + k] * b[k * 4 + c];
        o[r * 4 + c] = s;
      }
    }
    return o;
  }
  function planeAxis(plane) {
    return plane === 'xw' ? 0 : plane === 'yw' ? 1 : plane === 'zw' ? 2 : -1;
  }
  /* 在 plane 平面里转 deg 度（世界坐标）。w 是第 4 维。 */
  function planeM(plane, deg) {
    const m = identity();
    const a = planeAxis(plane);
    if (a < 0) return m;
    const th = deg * Math.PI / 180;
    const c = Math.cos(th), s = Math.sin(th);
    m[a * 4 + a] = c; m[a * 4 + 3] = -s;
    m[3 * 4 + a] = s; m[3 * 4 + 3] = c;
    return m;
  }
  function snap(R) {
    return R.map((v) => (Math.abs(v) < 1e-6 ? 0 : Math.round(v)));
  }
  /* 一次合法翻转：90 度，落在带符号置换上 */
  function rot(R, plane, dir) {
    return snap(mul(planeM(plane, dir * 90), R));
  }
  /* 世界 w 是从哪条物轴来的（0..3，3 = w 本身） */
  function hiddenAxis(R) {
    let best = 0, bv = 0;
    for (let c = 0; c < 4; c++) {
      const v = Math.abs(R[12 + c]);
      if (v > bv) { bv = v; best = c; }
    }
    return best;
  }
  function hiddenName(R) { return AX[hiddenAxis(R)]; }

  /* ---------------- 格与格之间 ---------------- */
  function nameOf(id) { return CELLS[id] ? CELLS[id].name : '？'; }
  function idOfName(n) { return BY_NAME[n] || null; }
  function axisOf(id) { return CELLS[id].axis; }
  function isNeighbor(a, b) {
    return a !== b && !!CELLS[a] && !!CELLS[b] && CELLS[a].axis !== CELLS[b].axis;
  }
  /* 能推开的门：相邻，且叠影轴不是这两格中任何一格 */
  function isSeam(R, a, b) {
    const m = hiddenAxis(R);
    return isNeighbor(a, b) && CELLS[a].axis !== m && CELLS[b].axis !== m;
  }
  function neighbors(id) {
    return ORDER.filter((x) => isNeighbor(id, x));
  }
  function passable(R, id) {
    return neighbors(id).filter((x) => isSeam(R, id, x));
  }
  function hiddenPair(R) {
    const a = hiddenAxis(R);
    return ORDER.filter((x) => CELLS[x].axis === a);
  }
  function isHidden(R, id) {
    return !!CELLS[id] && CELLS[id].axis === hiddenAxis(R);
  }

  /* ---------------- 状态的规则（看起来的规则） ---------------- */
  function emptyStats() {
    return { calibrations: 0, moves: 0, wrong: 0, holds: 0, idle: 0 };
  }
  function newState() {
    return {
      v: 1,
      sid: Math.random().toString(36).slice(2, 8),
      phase: 'shadow',            // shadow | seam | done
      pos: START,
      R: identity(),
      gaze: 0,
      maxGaze: MAX_GAZE,
      calibrations: 0,
      moves: 0,
      wrong: 0,
      holds: 0,
      firstRot: false,
      tutorial: true,
      hold: { out: false, in: false, since: 0 },
      log: [],
      logId: 0,
      lastAct: Date.now(),
      doneAt: 0,
    };
  }
  function addLog(st, text, kind) {
    st.log.push({ i: ++st.logId, t: text, k: kind || 'sys' });
    if (st.log.length > 40) st.log.shift();
    return st.log[st.log.length - 1];
  }
  function killHold(st) { st.hold = { out: false, in: false, since: 0 }; }

  function calibrate(st, ev) {
    st.calibrations++;
    st.gaze = 0;
    st.pos = START;
    st.R = identity();
    st.phase = 'shadow';
    st.moves = 0;
    st.firstRot = false;
    st.tutorial = true;
    st.doneAt = 0;
    killHold(st);
    st.lastAct = Date.now();
    addLog(st, '校 准。回 到 起 点。', 'bad');
    ev.push('calibrate');
  }
  function bump(st, ev, kind) {
    st.gaze++;
    ev.push('gaze');
    if (st.gaze >= st.maxGaze) calibrate(st, ev);
  }

  /* 把一次动作写进状态。act:
       { a:'rot', plane:'xw'|'yw'|'zw', dir: ±1 }
       { a:'door', cell:'x+' ... }
       { a:'hold', role:'out'|'in', on: bool } */
  function apply(st, act) {
    const ev = [];
    if (!st || !act || st.phase === 'done') return ev;
    const now = Date.now();

    if (act.a === 'rot') {
      if (st.phase !== 'shadow') return ev;
      if (st.hold.out || st.hold.in || st.hold.since) return ev;
      if (planeAxis(act.plane) < 0) return ev;
      const dir = act.dir < 0 ? -1 : 1;
      st.R = rot(st.R, act.plane, dir);
      st.lastAct = now;
      ev.push('rot');
      if (!st.firstRot) {
        st.firstRot = true;
        addLog(st, '影 子 翻 了 一 格。', 'sys');
      }
      if (hiddenAxis(st.R) === axisOf(st.pos)) {
        addLog(st, '叠 影 压 住 了「' + nameOf(st.pos) + '」。', 'warn');
        bump(st, ev);
      }
      return ev;
    }

    if (act.a === 'door') {
      if (st.phase !== 'shadow') return ev;
      const dest = act.cell;
      if (!CELLS[dest] || !isNeighbor(st.pos, dest)) return ev;
      st.lastAct = now;
      if (isSeam(st.R, st.pos, dest)) {
        st.pos = dest;
        st.moves++;
        ev.push('move');
        addLog(st, '它 推 开 了「' + nameOf(dest) + '」那 一 面。', 'sys');
        if (dest === EXIT) {
          st.phase = 'seam';
          killHold(st);
          ev.push('seam');
          addLog(st, '它 站 在 缝 上 了。', 'sys');
          return ev;
        }
        /* 第一拍：走过一步之后，系统自己拧一下投影 */
        if (st.tutorial && st.moves === 1) {
          st.tutorial = false;
          const planes = ['xw', 'yw', 'zw'];
          const plane = planes[Math.floor(Math.random() * 3)];
          const dir = Math.random() < 0.5 ? -1 : 1;
          st.R = rot(st.R, plane, dir);
          st.lastAnim = { plane: plane, dir: dir };
          ev.push('interfere');
          addLog(st, '系 统 拧 了 一 下 投 影。', 'warn');
          if (hiddenAxis(st.R) === axisOf(st.pos)) {
            addLog(st, '「' + nameOf(st.pos) + '」被 压 进 叠 影 里 了。', 'warn');
          }
        }
        return ev;
      }
      st.wrong++;
      addLog(st, '「' + nameOf(dest) + '」那 面 没 开。', 'warn');
      bump(st, ev, 'wrong');
      return ev;
    }

    if (act.a === 'hold') {
      if (st.phase !== 'seam') return ev;
      const role = act.role === 'in' ? 'in' : 'out';
      const on = !!act.on;
      if (st.hold[role] === on) return ev;
      st.lastAct = now;
      st.hold[role] = on;
      if (st.hold.out && st.hold.in) {
        if (!st.hold.since) {
          st.hold.since = now;
          ev.push('holdstart');
        }
      } else if (st.hold.since) {
        st.hold.since = 0;
        addLog(st, '有 一 边 先 松 手 了。', 'warn');
        bump(st, ev, 'break');
      }
      return ev;
    }
    return ev;
  }

  /* 两边都按住够久了 → 缝开 */
  function completeHold(st) {
    if (!st || st.phase !== 'seam') return false;
    if (!(st.hold.out && st.hold.in && st.hold.since)) return false;
    st.phase = 'done';
    st.doneAt = Date.now();
    st.holds++;
    killHold(st);
    addLog(st, '缝 开 了。', 'good');
    return true;
  }

  /* 沉默太久，它就开始看这边了 */
  function idle(st) {
    const ev = [];
    if (!st || st.phase === 'done' || st.hold.since) return ev;
    if (Date.now() - st.lastAct < IDLE_MS) return ev;
    const lines = [
      '没 有 动 静。它 在 看。',
      '两 台 终 端 同 时 在 线。记 录 在 案。',
      '把 它 关 掉。',
      '你 们 在 说 什 么？',
    ];
    addLog(st, lines[Math.floor(Math.random() * lines.length)], 'watch');
    st.lastAct = Date.now();
    bump(st, ev, 'idle');
    return ev;
  }

  /* ---------------- 现在该做什么（两边各自的提示） ---------------- */
  function stepOf(st) {
    if (!st) return 0;
    if (st.phase === 'done') return 4;
    if (st.phase === 'seam') return 3;
    if (isHidden(st.R, st.pos) || isHidden(st.R, EXIT)) return 1;
    return 2;
  }
  function tipOut(st) {
    if (!st) return '';
    if (st.phase === 'done') return '缝 开 了。';
    if (st.phase === 'seam') return '它 到「醒」了。这 边 按 住「对 齐」，那 边 按 住「推 开」，一 起 别 松。';
    if (stepOf(st) === 1) {
      if (isHidden(st.R, st.pos)) return '「' + nameOf(st.pos) + '」被 叠 影 压 住 了。翻 一 格（或 拖 动 看），把 它 放 出 来。';
      return '「醒」被 叠 影 压 住 了。翻 一 格，把 叠 影 换 到 别 的 轴 上。';
    }
    const ps = passable(st.R, st.pos);
    return '点 一 条 亮 棱（→ 格 名）报 给 匣 内；等 它 推 门：' + ps.map(nameOf).join(' / ') + '。';
  }
  function tipIn(st) {
    if (!st) return '等 影 外 那 台 对 影 台。';
    if (st.phase === 'done') return '缝 开 了。';
    if (st.phase === 'seam') return '到「醒」了。按 住「推 开」，等 那 边 一 起。';
    if (stepOf(st) === 1) {
      if (isHidden(st.R, st.pos)) return '叠 影 压 着 这 一 格，六 面 都 推 不 开。等 影 外 转 一 格。';
      return '「醒」被 叠 影 压 着。等 影 外 转 一 格，再 走。';
    }
    return '等 影 外 报 格 名（它 点 亮 棱，这 边 会 亮 起 那 扇 门），照 着 推。';
  }
  function hint(st) { return tipOut(st); }

  /* ---------------- 投影：4D → 3D → 2D ---------------- */
  const CORNERS = [];
  for (let i = 0; i < 16; i++) {
    CORNERS.push([
      (i & 1) ? 1 : -1,
      (i & 2) ? 1 : -1,
      (i & 4) ? 1 : -1,
      (i & 8) ? 1 : -1,
    ]);
  }
  function cellCorners(id) {
    const c = CELLS[id];
    return CORNERS.filter((v) => v[c.axis] === c.sign);
  }
  function faceCorners(a, b) {
    const A = CELLS[a], B = CELLS[b];
    if (!A || !B || A.axis === B.axis) return [];
    const free = [0, 1, 2, 3].filter((x) => x !== A.axis && x !== B.axis);
    const out = [];
    for (let mask = 0; mask < 4; mask++) {
      const v = [0, 0, 0, 0];
      v[A.axis] = A.sign;
      v[B.axis] = B.sign;
      v[free[0]] = (mask & 1) ? 1 : -1;
      v[free[1]] = (mask & 2) ? 1 : -1;
      out.push(v);
    }
    return out;
  }
  const VIEW = { cx: 300, cy: 300, s: 92, d: 2.7, f: 2.3, yaw: -0.52, pitch: 0.44 };
  /* 4D 点 v → 世界 → 沿 w 透视成 3D → 转视角 → 2D */
  function shadow(R, v, view) {
    const X = R[0] * v[0] + R[1] * v[1] + R[2] * v[2] + R[3] * v[3];
    const Y = R[4] * v[0] + R[5] * v[1] + R[6] * v[2] + R[7] * v[3];
    const Z = R[8] * v[0] + R[9] * v[1] + R[10] * v[2] + R[11] * v[3];
    const W = R[12] * v[0] + R[13] * v[1] + R[14] * v[2] + R[15] * v[3];
    const k = view.f / (view.d - W);
    const x = X * k, y = Y * k, z = Z * k;
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
    const cx = Math.cos(view.pitch), sx = Math.sin(view.pitch);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cx - z1 * sx;
    return {
      x: view.cx + x1 * view.s,
      y: view.cy - y2 * view.s,
      z: z1,
    };
  }

  /* ---------------- 两个窗口之间的线 ----------------
     BroadcastChannel 为主，localStorage 兜底；心跳也写 localStorage，
     这样任一边都能判断对面还在不在。 */
  const CH_NAME = 'btc_coop_v1';
  const BUS_KEY = 'btc_coop_v1_bus';
  const HB_KEY = function (role) { return 'btc_coop_v1_hb_' + role; };
  const DONE_KEY_IN = 'awake_cross_v1';
  const DONE_KEY_OUT = 'btc_cross_done_v1';

  function makeLink(role, onMsg) {
    let bc = null;
    try { bc = new BroadcastChannel(CH_NAME); } catch (e) { bc = null; }
    const seen = {};
    let seq = 0;

    function rx(msg, via) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.from === role) return;
      const tag = (msg.from || '?') + ':' + msg.seq + ':' + msg.k;
      if (seen[tag]) return;
      if (msg.seq) seen[tag] = 1;
      onMsg(msg, via);
    }
    if (bc) {
      try { bc.onmessage = function (e) { rx(e.data, 'bc'); }; } catch (e) {}
    }
    try {
      global.addEventListener('storage', function (e) {
        if (e.key !== BUS_KEY || !e.newValue) return;
        try { rx(JSON.parse(e.newValue), 'ls'); } catch (err) {}
      });
    } catch (e) {}

    function send(msg) {
      const out = {};
      for (const k in msg) out[k] = msg[k];
      out.from = role;
      out.seq = ++seq;
      out.t = Date.now();
      if (bc) { try { bc.postMessage(out); } catch (e) {} }
      try {
        if (global.localStorage) global.localStorage.setItem(BUS_KEY, JSON.stringify(out));
      } catch (e) {}
    }
    function beat() {
      try {
        if (global.localStorage) global.localStorage.setItem(HB_KEY(role), String(Date.now()));
      } catch (e) {}
    }
    function peerSeen(ms) {
      try {
        const v = +(global.localStorage ? global.localStorage.getItem(HB_KEY(role === 'out' ? 'in' : 'out')) : 0);
        return !!v && (Date.now() - v) < (ms || 3500);
      } catch (e) { return false; }
    }
    function close() {
      try { if (bc) bc.close(); } catch (e) {}
    }
    return { send: send, beat: beat, peerSeen: peerSeen, close: close };
  }

  global.CoopCore = {
    AX: AX, CELLS: CELLS, ORDER: ORDER, START: START, EXIT: EXIT,
    MAX_GAZE: MAX_GAZE, HOLD_MS: HOLD_MS, IDLE_MS: IDLE_MS,
    nameOf: nameOf, idOfName: idOfName, axisOf: axisOf,
    identity: identity, mul: mul, planeM: planeM, rot: rot,
    hiddenAxis: hiddenAxis, hiddenName: hiddenName,
    isNeighbor: isNeighbor, isSeam: isSeam, neighbors: neighbors,
    passable: passable, hiddenPair: hiddenPair, isHidden: isHidden,
    newState: newState, apply: apply, completeHold: completeHold, idle: idle, hint: hint,
    stepOf: stepOf, tipOut: tipOut, tipIn: tipIn,
    CORNERS: CORNERS, cellCorners: cellCorners, faceCorners: faceCorners,
    VIEW: VIEW, shadow: shadow,
    makeLink: makeLink, CH_NAME: CH_NAME,
    DONE_KEY_IN: DONE_KEY_IN, DONE_KEY_OUT: DONE_KEY_OUT,
  };
})(typeof window !== 'undefined' ? window : globalThis);
