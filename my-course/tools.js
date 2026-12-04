/* =====================================================================
   BREATHING TOOLS · pacer, breath-hold stopwatch, CO₂ and O₂ tables
   BFTools.mount(element, 'pacer'|'stopwatch'|'co2'|'o2', ctx) → unmount()
   ctx: { holds: () => [...], addHold: h => Promise }
   ===================================================================== */
(function () {
  var T = window.COURSE.tables;

  /* ---------- helpers ---------- */
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function fmtT(ms) { var s = ms / 1000; return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2) + '.' + Math.floor((ms % 1000) / 100); }
  function $(root, sel) { return root.querySelector(sel); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function round5(s) { return Math.max(5, Math.round(s / 5) * 5); }

  var actx = null;
  function beep(freq, dur, vol) {
    if (!lsGet('bf_sound', true)) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = 'sine'; o.frequency.value = freq || 660;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.25));
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + (dur || 0.25) + 0.05);
    } catch (e) {}
  }
  function say(text) {
    if (!lsGet('bf_voice', true) || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.rate = 0.9; u.lang = 'en-GB'; speechSynthesis.speak(u); } catch (e) {}
  }
  var lock = null;
  function keepAwake(on) {
    try {
      if (on && navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; }).catch(function () {});
      if (!on && lock) { lock.release(); lock = null; }
    } catch (e) {}
  }

  function best(holds) { return holds.filter(function (h) { return h.kind === 'static'; }).reduce(function (m, h) { return Math.max(m, h.seconds); }, 0); }
  function baseline(holds) {
    var s = holds.filter(function (h) { return h.kind === 'static'; });
    var b = s.filter(function (h) { return h.meta && h.meta.tag === 'baseline'; })[0] || s[0];
    return b ? b.seconds : 0;
  }
  function levelFor(sec) { return !sec ? 0 : sec < 90 ? 1 : sec <= 150 ? 2 : 3; }

  /* ---------- shared chrome: safety gate + sound/voice/focus ---------- */
  var SAFETY = '<div class="tl-safety"><b>Before you start</b><ul>' +
    '<li>Lie down or sit back. Never standing, never in water or the bath, never driving.</li>' +
    '<li>Breathe calmly. No fast, deep breathing.</li>' +
    '<li>Dizzy or tingling? Stop and do your recovery breaths.</li></ul>' +
    '<button class="tl-btn" data-ok>I\'m lying down or sitting back</button></div>';

  function chrome(title, sub) {
    return '<div class="tl-head"><div><h3>' + title + '</h3><p>' + sub + '</p></div>' +
      '<div class="tl-opts">' +
      '<button class="tl-ic" data-snd aria-pressed="true" title="Sounds">Sound</button>' +
      '<button class="tl-ic" data-voice aria-pressed="true" title="Spoken cues">Voice</button>' +
      '<button class="tl-ic" data-focus title="Dark full screen for practice in bed">Dark screen</button>' +
      '</div></div>';
  }
  function wireChrome(root, onReady) {
    function sync() {
      $(root, '[data-snd]').setAttribute('aria-pressed', String(lsGet('bf_sound', true)));
      $(root, '[data-voice]').setAttribute('aria-pressed', String(lsGet('bf_voice', true)));
    }
    sync();
    $(root, '[data-snd]').onclick = function () { lsSet('bf_sound', !lsGet('bf_sound', true)); sync(); };
    $(root, '[data-voice]').onclick = function () { lsSet('bf_voice', !lsGet('bf_voice', true)); sync(); };
    $(root, '[data-focus]').onclick = function () {
      var on = root.classList.toggle('focus');
      $(root, '[data-focus]').textContent = on ? 'Exit dark screen' : 'Dark screen';
      document.body.classList.toggle('tl-noscroll', on);
    };
    var gate = $(root, '.tl-gate');
    if (lsGet('bf_safety_ok', false)) { gate.hidden = true; onReady(); }
    else {
      gate.innerHTML = SAFETY;
      $(gate, '[data-ok]').onclick = function () { lsSet('bf_safety_ok', true); gate.hidden = true; onReady(); };
    }
  }

  /* =====================================================================
     1 · BREATHE-UP PACER
     ===================================================================== */
  var PRESETS = [
    { id: 'course', name: 'Course breathe-up', note: '2 min belly breathing, 2 min 4·8, then the final breath',
      phases: [{ min: 2, inh: 4, exh: 6, label: 'Belly breathing' }, { min: 2, inh: 4, exh: 8, label: 'Long exhale' }], final: true },
    { id: '46', name: 'Calm 4 · 6', phases: [{ inh: 4, exh: 6, label: 'Calm breathing' }] },
    { id: '48', name: 'Long exhale 4 · 8', phases: [{ inh: 4, exh: 8, label: 'Long exhale' }] },
    { id: '510', name: 'Deep calm 5 · 10', phases: [{ inh: 5, exh: 10, label: 'Deep calm' }] }
  ];
  function pacer(root) {
    var st = { preset: 'course', min: 4, inh: 4, exh: 8, running: false };
    root.innerHTML = chrome('Breathe-up', 'Follow the circle. Breathe through the nose, out through soft lips.') +
      '<div class="tl-gate"></div>' +
      '<div class="tl-body pc">' +
      '<div class="pc-stage"><div class="pc-ring"><div class="pc-ball"></div></div>' +
      '<div class="pc-txt"><b data-cue>Ready</b><span data-count></span></div></div>' +
      '<div class="tl-side">' +
      '<div class="tl-field"><span>Pattern</span><div class="tl-chips" data-presets></div><small data-pnote></small></div>' +
      '<div class="tl-field" data-custom><span>In / out (seconds)</span><div class="tl-step">' +
      '<button data-d="inh:-1">−</button><b data-inh></b><button data-d="inh:1">+</button><i>·</i>' +
      '<button data-d="exh:-1">−</button><b data-exh></b><button data-d="exh:1">+</button></div>' +
      '<small>Out is never shorter than in. Slow and calm, never forced.</small></div>' +
      '<div class="tl-field" data-dur><span>Length</span><div class="tl-chips">' +
      [2, 4, 6, 0].map(function (m) { return '<button data-min="' + m + '">' + (m ? m + ' min' : 'No limit') + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="tl-row"><button class="tl-btn" data-go>Start</button><span class="tl-clock" data-left></span></div>' +
      '</div></div>';

    $(root, '[data-presets]').innerHTML = PRESETS.map(function (p) { return '<button data-p="' + p.id + '">' + p.name + '</button>'; }).join('');
    var ball = $(root, '.pc-ball'), cue = $(root, '[data-cue]'), cnt = $(root, '[data-count]'), left = $(root, '[data-left]');
    var timers = [], tick = null, endAt = 0;

    function render() {
      var p = PRESETS.filter(function (x) { return x.id === st.preset; })[0];
      root.querySelectorAll('[data-p]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === st.preset)); });
      root.querySelectorAll('[data-min]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.min === st.min)); });
      $(root, '[data-pnote]').textContent = p && p.note ? p.note : '';
      $(root, '[data-custom]').hidden = st.preset === 'course';
      $(root, '[data-dur]').hidden = st.preset === 'course';
      $(root, '[data-inh]').textContent = st.inh; $(root, '[data-exh]').textContent = st.exh;
      $(root, '[data-go]').textContent = st.running ? 'Stop' : 'Start';
    }
    root.querySelectorAll('[data-p]').forEach(function (b) {
      b.onclick = function () {
        if (st.running) return; st.preset = b.dataset.p;
        var p = PRESETS.filter(function (x) { return x.id === st.preset; })[0];
        if (p.id !== 'course') { st.inh = p.phases[0].inh; st.exh = p.phases[0].exh; }
        render();
      };
    });
    root.querySelectorAll('[data-min]').forEach(function (b) { b.onclick = function () { if (!st.running) { st.min = +b.dataset.min; render(); } }; });
    root.querySelectorAll('[data-d]').forEach(function (b) {
      b.onclick = function () {
        if (st.running) return;
        var k = b.dataset.d.split(':'), v = st[k[0]] + (+k[1]);
        if (k[0] === 'inh') st.inh = Math.min(8, Math.max(3, v));
        else st.exh = Math.min(16, Math.max(3, v));
        if (st.exh < st.inh) st.exh = st.inh;
        st.preset = 'custom'; render();
      };
    });

    function plan() {
      var p = PRESETS.filter(function (x) { return x.id === st.preset; })[0];
      if (p && p.id === 'course') return { phases: p.phases, final: true };
      return { phases: [{ min: st.min || 0, inh: st.inh, exh: st.exh, label: 'Calm breathing' }], final: false };
    }
    function clear() { timers.forEach(clearTimeout); timers = []; clearInterval(tick); }
    function stop(msg) {
      clear(); st.running = false; keepAwake(false);
      ball.style.transition = 'transform 1.2s ease'; ball.style.transform = 'scale(.45)';
      cue.textContent = msg || 'Ready'; cnt.textContent = ''; left.textContent = ''; render();
    }
    function breathe(inh, exh, label) {
      var t0 = Date.now();
      ball.style.transition = 'transform ' + inh + 's ease-in-out'; ball.style.transform = 'scale(1)';
      cue.textContent = 'Breathe in'; beep(520, .18, .12);
      timers.push(setTimeout(function () {
        ball.style.transition = 'transform ' + exh + 's ease-in-out'; ball.style.transform = 'scale(.45)';
        cue.textContent = 'Breathe out'; beep(392, .18, .12);
      }, inh * 1000));
      cnt.dataset.t0 = t0; cnt.dataset.inh = inh; cnt.dataset.exh = exh; cnt.dataset.label = label;
    }
    function run() {
      var pl = plan(), i = 0, total = 0;
      pl.phases.forEach(function (p) { total += (p.min || 0) * 60; });
      st.running = true; render(); keepAwake(true);
      endAt = total ? Date.now() + total * 1000 : 0;
      say(pl.phases[0].label);
      function phase() {
        var p = pl.phases[i], cyc = (p.inh + p.exh) * 1000, phaseEnd = p.min ? Date.now() + p.min * 60000 : 0;
        function cycle() {
          if (!st.running) return;
          if (phaseEnd && Date.now() + cyc > phaseEnd + 1500) {
            i++;
            if (i < pl.phases.length) { say(pl.phases[i].label); phase(); }
            else if (pl.final) finalBreath();
            else stop('Well done');
            return;
          }
          breathe(p.inh, p.exh, p.label);
          timers.push(setTimeout(cycle, cyc));
        }
        cycle();
      }
      function finalBreath() {
        cue.textContent = 'Final breath: belly, ribs, chest';
        say('Final breath. Belly, ribs, chest.');
        ball.style.transition = 'transform 6s ease-in-out'; ball.style.transform = 'scale(1.08)';
        timers.push(setTimeout(function () { stop('Hold now. Soft face.'); beep(780, .5, .2); }, 7000));
      }
      tick = setInterval(function () {
        var t0 = +cnt.dataset.t0, inh = +cnt.dataset.inh, el = (Date.now() - t0) / 1000;
        cnt.textContent = el < inh ? Math.ceil(inh - el) : Math.max(1, Math.ceil(inh + (+cnt.dataset.exh) - el));
        left.textContent = endAt ? fmt((endAt - Date.now()) / 1000) + ' left' : fmt((Date.now() - startedAt) / 1000);
      }, 200);
      var startedAt = Date.now();
      phase();
    }
    $(root, '[data-go]').onclick = function () { if (st.running) stop(); else run(); };
    wireChrome(root, function () {});
    render();
    return function () { st.running = false; clear(); keepAwake(false); };
  }

  /* =====================================================================
     2 · BREATH-HOLD STOPWATCH
     ===================================================================== */
  var TAGS = [['easy', 'Easy hold'], ['baseline', 'Baseline (Day 1)'], ['anchor', 'Anchor practice'], ['best', 'Best attempt'], ['warmup', 'Warm-up']];
  function stopwatch(root, ctx) {
    var t0 = 0, raf = 0, marks = {}, running = false;
    root.innerHTML = chrome('Breath-hold stopwatch', 'Start when you take your last breath in. Tap when the urge and contractions arrive.') +
      '<div class="tl-gate"></div>' +
      '<div class="tl-body sw">' +
      '<div class="sw-main"><div class="sw-time" data-time>0:00.0</div>' +
      '<div class="sw-marks" data-marks></div>' +
      '<div class="tl-row center"><button class="tl-btn big" data-go>Start hold</button></div>' +
      '<div class="tl-row center" data-tapbar hidden><button class="tl-btn ghost" data-mark="urge">First urge</button><button class="tl-btn ghost" data-mark="contr">Contractions</button></div>' +
      '<div class="sw-after" data-after hidden>' +
      '<div class="rec"><b>Recovery breaths now</b><ol><li>Out a little</li><li>In fast and full</li><li>Hold 1–2 seconds</li><li>Repeat ×3</li></ol></div>' +
      '<label class="tl-field"><span>What was this hold?</span><select data-tag>' + TAGS.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('') + '</select></label>' +
      '<div class="tl-row"><button class="tl-btn" data-save>Save</button><button class="tl-btn ghost" data-discard>Discard</button></div></div>' +
      '</div>' +
      '<div class="tl-side"><div class="sw-stats" data-stats></div><div class="sw-hist"><b>Your holds</b><div data-hist></div></div></div>' +
      '</div>';
    var timeEl = $(root, '[data-time]'), last = 0;

    function stats() {
      var holds = ctx.holds(), s = holds.filter(function (h) { return h.kind === 'static'; });
      var b = baseline(holds), pb = best(holds), lv = levelFor(b);
      $(root, '[data-stats]').innerHTML =
        '<div><span>Baseline</span><b>' + (b ? fmt(b) : '–') + '</b></div>' +
        '<div><span>Best</span><b>' + (pb ? fmt(pb) : '–') + '</b></div>' +
        '<div><span>Your level</span><b>' + (lv ? 'Level ' + lv : '–') + '</b></div>' +
        (b && pb > b ? '<p class="up">+' + fmt(pb - b) + ' since your baseline</p>' : '');
      var max = Math.max.apply(null, s.map(function (h) { return h.seconds; }).concat([60]));
      var tagName = {}; TAGS.forEach(function (t) { tagName[t[0]] = t[1]; });
      $(root, '[data-hist]').innerHTML = s.length ? s.slice(-8).reverse().map(function (h) {
        var d = new Date(h.created_at);
        return '<div class="hb"><span>' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + '</span>' +
          '<i style="width:' + Math.max(6, h.seconds / max * 100) + '%"></i><b>' + fmt(h.seconds) + '</b>' +
          '<em>' + (tagName[(h.meta || {}).tag] || '') + '</em></div>';
      }).join('') : '<p class="muted">Your saved holds appear here.</p>';
    }
    function frame() {
      var ms = Date.now() - t0; timeEl.textContent = fmtT(ms);
      var s = Math.floor(ms / 1000);
      if (s && s % 30 === 0 && s !== last) { last = s; beep(600, .12, .1); }
      raf = requestAnimationFrame(frame);
    }
    function showMarks() {
      $(root, '[data-marks]').innerHTML = ['urge', 'contr'].filter(function (k) { return marks[k]; }).map(function (k) {
        return '<span>' + (k === 'urge' ? 'First urge ' : 'Contractions ') + fmt(marks[k] / 1000) + '</span>';
      }).join('');
    }
    $(root, '[data-go]').onclick = function () {
      if (!running) {
        running = true; marks = {}; showMarks(); t0 = Date.now(); last = 0;
        $(root, '[data-after]').hidden = true; $(root, '[data-tapbar]').hidden = false;
        $(root, '[data-go]').textContent = 'Stop'; root.classList.add('is-run');
        beep(780, .3, .15); keepAwake(true); frame();
      } else {
        running = false; cancelAnimationFrame(raf); keepAwake(false); root.classList.remove('is-run');
        var ms = Date.now() - t0; timeEl.textContent = fmtT(ms); root.dataset.ms = ms;
        $(root, '[data-go]').textContent = 'Start hold'; $(root, '[data-tapbar]').hidden = true;
        $(root, '[data-after]').hidden = false;
        var hasBase = ctx.holds().some(function (h) { return h.kind === 'static'; });
        $(root, '[data-tag]').value = hasBase ? 'easy' : 'baseline';
        say('Recovery breaths');
      }
    };
    root.querySelectorAll('[data-mark]').forEach(function (b) {
      b.onclick = function () { if (running && !marks[b.dataset.mark]) { marks[b.dataset.mark] = Date.now() - t0; showMarks(); beep(440, .1, .1); } };
    });
    $(root, '[data-save]').onclick = function () {
      var sec = Math.round(+root.dataset.ms / 1000);
      if (sec < 3) { $(root, '[data-after]').hidden = true; return; }
      var meta = { tag: $(root, '[data-tag]').value };
      if (marks.urge) meta.urge = Math.round(marks.urge / 1000);
      if (marks.contr) meta.contractions = Math.round(marks.contr / 1000);
      ctx.addHold({ kind: 'static', seconds: sec, meta: meta }).then(function () { $(root, '[data-after]').hidden = true; stats(); });
    };
    $(root, '[data-discard]').onclick = function () { $(root, '[data-after]').hidden = true; timeEl.textContent = '0:00.0'; marks = {}; showMarks(); };
    wireChrome(root, function () {});
    stats();
    return function () { cancelAnimationFrame(raf); keepAwake(false); };
  }

  /* =====================================================================
     3 · CO₂ AND O₂ TABLES
     ===================================================================== */
  function buildTable(kind, level, holds) {
    var pb = best(holds), rows = [];
    if (kind === 'co2') {
      if (level === 'custom') {
        var h = round5(pb * 0.5);
        [120, 105, 90, 75, 60, 45, 30, 15].forEach(function (r) { rows.push({ rest: r, hold: h }); });
      } else T.co2[level].rests.forEach(function (r) { rows.push({ rest: r, hold: T.co2[level].hold }); });
    } else {
      var list = level === 'custom' ? [0.4, 0.48, 0.56, 0.64, 0.72, 0.8].map(function (p) { return round5(pb * p); }) : T.o2[level];
      list.forEach(function (h) { rows.push({ rest: T.o2.rest, hold: h }); });
    }
    return rows;
  }
  function table(root, ctx, kind) {
    var holds = ctx.holds(), pb = best(holds), lv = levelFor(baseline(holds)) || 1;
    var st = { level: lv, rows: [], i: 0, phase: 'idle', endAt: 0, left: 0, paused: false, done: [], contrRound: 0, spoken: {} };
    var name = kind === 'co2' ? 'CO₂ table' : 'O₂ table';
    var sub = kind === 'co2' ? 'Same hold every round, less rest every round. Uncomfortable at the end, never dizzy.'
      : 'Rest stays 2:00, the hold grows every round. Never above 80% of your best.';
    root.innerHTML = chrome(name, sub) + '<div class="tl-gate"></div>' +
      '<div class="tl-body tb">' +
      '<div class="tb-main"><div class="tb-dial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" class="trk"/><circle cx="100" cy="100" r="88" class="arc" data-arc/></svg>' +
      '<div class="tb-read"><span data-phase>Ready</span><b data-left>0:00</b><em data-round></em></div></div>' +
      '<div class="tl-row center" data-ctl><button class="tl-btn big" data-go>Start table</button></div>' +
      '<div class="tl-row center" data-runctl hidden><button class="tl-btn ghost" data-pause>Pause</button><button class="tl-btn ghost" data-contr>Contractions</button><button class="tl-btn ghost" data-early>I stopped early</button><button class="tl-btn ghost" data-end>End</button></div>' +
      '<div class="tb-done" data-done hidden></div></div>' +
      '<div class="tl-side">' +
      '<div class="tl-field"><span>Level</span><div class="tl-chips" data-levels>' +
      [1, 2, 3].map(function (l) { return '<button data-l="' + l + '">Level ' + l + '</button>'; }).join('') +
      '<button data-l="custom"' + (pb ? '' : ' disabled title="Save a hold with the stopwatch first"') + '>From my best' + (pb ? ' (' + fmt(pb) + ')' : '') + '</button></div>' +
      '<small>' + (baseline(holds) ? 'Suggested from your baseline: Level ' + lv + '.' : 'Do your baseline hold (Day 1) to get your level. Under 1:30 → 1 · 1:30–2:30 → 2 · over 2:30 → 3.') + '</small></div>' +
      '<div class="tb-table"><table><thead><tr><th>Round</th><th>Rest</th><th>Hold</th><th></th></tr></thead><tbody data-rows></tbody></table></div>' +
      '<p class="tl-total" data-total></p></div></div>';

    var arc = $(root, '[data-arc]'), C = 2 * Math.PI * 88, tick = null;
    arc.style.strokeDasharray = C;

    function setRows() {
      st.rows = buildTable(kind, st.level, ctx.holds());
      var tot = st.rows.reduce(function (a, r) { return a + r.rest + r.hold; }, 0);
      $(root, '[data-total]').textContent = st.rows.length + ' rounds · about ' + Math.round(tot / 60) + ' min';
      drawRows();
      root.querySelectorAll('[data-l]').forEach(function (b) { b.setAttribute('aria-pressed', String(String(st.level) === b.dataset.l)); });
    }
    function drawRows() {
      $(root, '[data-rows]').innerHTML = st.rows.map(function (r, i) {
        var cls = st.phase !== 'idle' && i === st.i ? 'now' : st.done[i] ? 'ok' : '';
        var mark = st.done[i] === 'full' ? '✓' : st.done[i] === 'early' ? 'early' : '';
        return '<tr class="' + cls + '"><td>' + (i + 1) + '</td><td>' + fmt(r.rest) + '</td><td>' + fmt(r.hold) + '</td><td>' + mark + '</td></tr>';
      }).join('');
    }
    function show() {
      var dur = st.phase === 'rest' ? st.rows[st.i].rest : st.phase === 'hold' ? st.rows[st.i].hold : 1;
      var left = st.phase === 'idle' ? 0 : st.paused ? st.left : Math.max(0, (st.endAt - Date.now()) / 1000);
      $(root, '[data-left]').textContent = st.phase === 'idle' ? fmt(st.rows.length ? st.rows[0].rest : 0) : fmt(Math.ceil(left));
      arc.style.strokeDashoffset = st.phase === 'idle' ? 0 : C * (1 - left / dur);
      root.dataset.phase = st.phase;
      $(root, '[data-phase]').textContent = st.phase === 'rest' ? (st.i === 0 ? 'Breathe-up' : 'Rest · breathe calmly') : st.phase === 'hold' ? 'Hold' : 'Ready';
      $(root, '[data-round]').textContent = st.phase === 'idle' ? '' : 'Round ' + (st.i + 1) + ' of ' + st.rows.length;
      return left;
    }
    function startPhase(ph) {
      st.phase = ph; st.spoken = {};
      st.endAt = Date.now() + (ph === 'rest' ? st.rows[st.i].rest : st.rows[st.i].hold) * 1000;
      if (ph === 'hold') { beep(780, .45, .2); say('Hold. Soft face.'); }
      else if (st.i > 0) { beep(392, .2, .2); setTimeout(function () { beep(392, .2, .2); }, 260); say('Breathe. Recovery breaths.'); }
      else say('Breathe-up. Calm, slow breathing.');
      drawRows();
    }
    function loop() {
      if (st.paused || st.phase === 'idle') return;
      var left = show();
      if (st.phase === 'rest') {
        if (left <= 10 && !st.spoken.ready) { st.spoken.ready = 1; say('Ten seconds. Get ready.'); }
        if (left <= 5 && !st.spoken.final) { st.spoken.final = 1; say('Final breath in.'); }
        [3, 2, 1].forEach(function (n) { if (left <= n && !st.spoken['b' + n]) { st.spoken['b' + n] = 1; beep(600, .1, .15); } });
      } else if (st.phase === 'hold') {
        var dur = st.rows[st.i].hold;
        if (dur >= 40 && left <= dur / 2 && !st.spoken.half) { st.spoken.half = 1; say('Halfway. Stay soft.'); }
      }
      if (left <= 0) {
        if (st.phase === 'rest') startPhase('hold');
        else { st.done[st.i] = 'full'; next(); }
      }
    }
    function next() {
      st.i++;
      if (st.i >= st.rows.length) return finish();
      startPhase('rest');
    }
    function finish() {
      clearInterval(tick); keepAwake(false);
      var full = st.done.filter(function (d) { return d === 'full'; }).length;
      var holdSum = st.rows.reduce(function (a, r, i) { return a + (st.done[i] ? r.hold : 0); }, 0);
      st.phase = 'idle'; show(); drawRows();
      $(root, '[data-runctl]').hidden = true; $(root, '[data-ctl]').hidden = false;
      $(root, '[data-go]').textContent = 'Start again';
      beep(523, .2, .2); setTimeout(function () { beep(659, .2, .2); }, 220); setTimeout(function () { beep(784, .35, .2); }, 440);
      say('Table finished. Recovery breaths, then rest.');
      var d = $(root, '[data-done]'); d.hidden = false;
      d.innerHTML = '<b>' + (full ? 'Well done.' : 'Table stopped.') + '</b> ' + full + ' of ' + st.rows.length + ' rounds completed' +
        (st.contrRound ? ', contractions started in round ' + st.contrRound : '') + '.' +
        '<span>' + (full === st.rows.length && kind === 'co2' ? 'Felt easy? Try the next level next time.' : 'Write it in your journal.') + '</span>';
      if (full) ctx.addHold({ kind: kind, seconds: holdSum, meta: { level: st.level, rounds: st.rows.length, completed: full, contractionsRound: st.contrRound || null } });
    }
    $(root, '[data-go]').onclick = function () {
      setRows(); st.i = 0; st.done = []; st.contrRound = 0; st.paused = false;
      $(root, '[data-done]').hidden = true;
      $(root, '[data-ctl]').hidden = true; $(root, '[data-runctl]').hidden = false;
      $(root, '[data-pause]').textContent = 'Pause';
      keepAwake(true); startPhase('rest');
      clearInterval(tick); tick = setInterval(loop, 200); loop();
    };
    $(root, '[data-pause]').onclick = function () {
      if (!st.paused) { st.left = Math.max(0, (st.endAt - Date.now()) / 1000); st.paused = true; this.textContent = 'Resume'; say('Paused'); }
      else { st.endAt = Date.now() + st.left * 1000; st.paused = false; this.textContent = 'Pause'; }
    };
    $(root, '[data-contr]').onclick = function () {
      if (st.phase === 'hold' && !st.contrRound) { st.contrRound = st.i + 1; beep(440, .1, .1); this.textContent = 'Round ' + st.contrRound + ' ✓'; }
    };
    $(root, '[data-early]').onclick = function () {
      if (st.phase !== 'hold') return;
      st.done[st.i] = 'early'; next();
    };
    $(root, '[data-end]').onclick = function () { if (st.phase !== 'idle') finish(); };
    root.querySelectorAll('[data-l]').forEach(function (b) {
      b.onclick = function () { if (st.phase !== 'idle' || b.disabled) return; st.level = b.dataset.l === 'custom' ? 'custom' : +b.dataset.l; setRows(); };
    });
    wireChrome(root, function () {});
    setRows(); show();
    return function () { clearInterval(tick); keepAwake(false); };
  }

  window.BFTools = {
    list: [
      { id: 'pacer', name: 'Breathe-up', desc: 'A guided circle for slow, calm breathing before your holds.' },
      { id: 'stopwatch', name: 'Breath-hold stopwatch', desc: 'Time your holds, mark the urge and contractions, track your best.' },
      { id: 'co2', name: 'CO₂ table', desc: 'Get used to the urge to breathe. Rest gets shorter each round.' },
      { id: 'o2', name: 'O₂ table', desc: 'Longer holds with full rest. Rest stays 2:00.' }
    ],
    mount: function (el, kind, ctx) {
      el.className = 'bf-tool tl-' + kind;
      document.body.classList.remove('tl-noscroll');
      if (kind === 'pacer') return pacer(el, ctx);
      if (kind === 'stopwatch') return stopwatch(el, ctx);
      return table(el, ctx, kind);
    }
  };
})();
