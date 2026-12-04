/* =====================================================================
   STUDENT AREA · app (login, dashboard, lesson player, tools)
   Routes: #/  ·  #/lesson/3.2  ·  #/tools  ·  #/tools/co2
   ===================================================================== */
(function () {
  var C = window.BF_CONFIG || {}, CO = window.COURSE, API = window.BF_API;
  var app = document.getElementById('app');
  var S = { user: null, enr: null, progress: {}, holds: [], unmount: null, email: '' };

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function core() { var a = []; CO.days.forEach(function (d) { d.lessons.forEach(function (l) { a.push(l); }); }); return a; }
  function all() { return core().concat(CO.bonus.lessons); }
  function find(id) { return all().filter(function (l) { return l.id === id; })[0]; }
  function dayOf(id) { return id[0] === 'B' ? 'bonus' : +id.split('.')[0]; }
  function isDone(id) { return !!S.progress[id]; }
  function dayDone(n) { var d = CO.days[n - 1]; return d.lessons.every(function (l) { return isDone(l.id); }); }
  function dayFinishedAt(n) {
    return CO.days[n - 1].lessons.reduce(function (m, l) { var t = S.progress[l.id] ? new Date(S.progress[l.id]) : null; return t && (!m || t > m) ? t : m; }, null);
  }
  function demoAll() { return API.mode === 'demo' && lsGet('bf_demo_unlock', false); }
  function dayState(n) {
    if (n === 1 || !C.DRIP || demoAll()) return { open: true };
    if (!dayDone(n - 1)) return { open: false, why: 'Finish Day ' + (n - 1) + ' first' };
    var f = dayFinishedAt(n - 1), now = new Date();
    if (f && f.toDateString() === now.toDateString()) return { open: false, why: 'Opens tomorrow' };
    return { open: true };
  }
  function bonusOpen() { return demoAll() || (S.enr && S.enr.source === 'beginner_course') || dayDone(7); }
  function lessonOpen(id) { var d = dayOf(id); return d === 'bonus' ? bonusOpen() : dayState(d).open; }
  function pct() { var c = core(), n = c.filter(function (l) { return isDone(l.id); }).length; return Math.round(n / c.length * 100); }
  function nextLesson() { return core().filter(function (l) { return !isDone(l.id); })[0] || (bonusOpen() ? CO.bonus.lessons.filter(function (l) { return !isDone(l.id); })[0] : null); }
  function kindLabel(k) { return { learn: 'Learn', practise: 'Practise', reflect: 'Reflect', bonus: 'Bonus' }[k] || ''; }
  var TOOLNAME = { pacer: 'Breathe-up', stopwatch: 'Breath-hold stopwatch', co2: 'CO₂ table', o2: 'O₂ table' };
  var ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V9h5.5z"/></svg>',
    audio: '<svg viewBox="0 0 24 24"><path d="M12 3v10.6A4 4 0 1 0 14 17V7h4V3z"/></svg>'
  };
  function toolCtx() {
    return {
      holds: function () { return S.holds; },
      addHold: function (h) { return API.addHold(h).then(function (r) { S.holds.push(r); return r; }).catch(function () { S.holds.push(h); }); }
    };
  }
  function cleanup() { if (S.unmount) { try { S.unmount(); } catch (e) {} S.unmount = null; } document.body.classList.remove('tl-noscroll'); }

  /* ---------- shell ---------- */
  function shell(inner, active) {
    var demo = API.mode === 'demo';
    return (demo ? '<div class="demo-bar">Demo mode: accounts are not connected yet, progress is saved in this browser only. ' +
      '<label><input type="checkbox" id="demoUnlock"' + (lsGet('bf_demo_unlock', false) ? ' checked' : '') + '> Unlock all days</label></div>' : '') +
      '<header class="top"><a class="brand" href="#/" aria-label="My course"><img src="../logo-mark.png" alt="" width="38" height="38"><span class="word"><small>BARCELONA</small><b>FREEDIVERS</b></span></a>' +
      '<nav><a href="#/"' + (active === 'home' ? ' class="on"' : '') + '>My course</a><a href="#/tools"' + (active === 'tools' ? ' class="on"' : '') + '>Tools</a></nav>' +
      '<div class="acct"><span class="who">' + esc(S.user.email) + '</span><button id="signOut">Sign out</button></div></header>' +
      '<main>' + inner + '</main>' +
      '<footer class="foot">Questions? <a href="mailto:' + esc(C.SUPPORT_EMAIL) + '">' + esc(C.SUPPORT_EMAIL) + '</a> · Dry training only: never practise breath-holds in or near water without a trained buddy.</footer>';
  }
  function wireShell() {
    var so = document.getElementById('signOut');
    if (so) so.onclick = function () { API.signOut().then(function () { S.user = null; location.hash = '#/'; render(); }); };
    var du = document.getElementById('demoUnlock');
    if (du) du.onchange = function () { lsSet('bf_demo_unlock', du.checked); render(); };
  }

  /* ---------- login ---------- */
  function viewLogin(step, msg) {
    cleanup();
    var demo = API.mode === 'demo';
    app.innerHTML = '<div class="login"><div class="login-art"><span class="brand white"><img src="../logo-mark-white.png" alt="" width="44" height="44"><span class="word"><small>BARCELONA</small><b>FREEDIVERS</b></span></span>' +
      '<div><h1>7-Day Breath-Hold Course</h1><p>Your student area. 20 minutes a day, from home.</p></div></div>' +
      '<div class="login-box">' +
      (step === 'code'
        ? '<h2>Check your email</h2><p>We sent a 6-digit code to <b>' + esc(S.email) + '</b>. You can also tap the link in that email.</p>' +
          '<form id="codeForm"><label for="code">Code</label><input id="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required placeholder="123456">' +
          '<button class="btn">Sign in</button></form><button class="link" id="back">Use another email</button>'
        : '<h2>Sign in</h2><p>Use the email you bought the course with. We\'ll send you a code, no password needed.</p>' +
          '<form id="emailForm"><label for="email">Email</label><input id="email" type="email" autocomplete="email" required placeholder="you@example.com">' +
          '<button class="btn">Send me a code</button></form>' +
          '<p class="small">No course yet? <a href="' + esc(C.SALES_PAGE) + '">Get the 7-Day Breath-Hold Course</a></p>') +
      (msg ? '<p class="msg" role="alert">' + esc(msg) + '</p>' : '') +
      (demo ? '<p class="small demo-note">Demo mode: any email and any 6 digits work.</p>' : '') +
      '</div></div>';
    var ef = document.getElementById('emailForm');
    if (ef) ef.onsubmit = function (e) {
      e.preventDefault(); S.email = document.getElementById('email').value.trim().toLowerCase();
      var b = ef.querySelector('button'); b.disabled = true; b.textContent = 'Sending…';
      API.sendCode(S.email).then(function () { viewLogin('code'); })
        .catch(function (err) { viewLogin('email', err.message || 'Could not send the code. Try again.'); });
    };
    var cf = document.getElementById('codeForm');
    if (cf) cf.onsubmit = function (e) {
      e.preventDefault(); var b = cf.querySelector('button'); b.disabled = true; b.textContent = 'Checking…';
      API.verifyCode(S.email, document.getElementById('code').value.trim()).then(function (u) { S.user = u; boot(); })
        .catch(function () { viewLogin('code', 'That code did not work. Check the latest email, or send a new one.'); });
    };
    var bk = document.getElementById('back'); if (bk) bk.onclick = function () { viewLogin('email'); };
  }

  function viewNoAccess() {
    cleanup();
    app.innerHTML = '<div class="login"><div class="login-art"><span class="brand white"><img src="../logo-mark-white.png" alt="" width="44" height="44"><span class="word"><small>BARCELONA</small><b>FREEDIVERS</b></span></span>' +
      '<div><h1>Almost there</h1><p>Your account is ready, but there is no course on it yet.</p></div></div>' +
      '<div class="login-box"><h2>No course on ' + esc(S.user.email) + '</h2>' +
      '<p>If you just paid, wait a minute and refresh. If you paid with a different email, sign in with that one.</p>' +
      '<a class="btn" href="' + esc(C.SALES_PAGE) + '">Get the course</a>' +
      '<button class="link" id="other">Use another email</button>' +
      '<p class="small">Booked the Beginner course in Barcelona? Your access is added when your place is confirmed. Write to <a href="mailto:' + esc(C.SUPPORT_EMAIL) + '">' + esc(C.SUPPORT_EMAIL) + '</a> if it is missing.</p></div></div>';
    document.getElementById('other').onclick = function () { API.signOut().then(function () { S.user = null; viewLogin('email'); }); };
  }

  /* ---------- dashboard ---------- */
  function viewHome() {
    cleanup();
    var nx = nextLesson(), p = pct();
    var cont = nx ? (lessonOpen(nx.id)
      ? '<a class="cont" href="#/lesson/' + nx.id + '"><span class="cont-k">' + (p ? 'Continue' : 'Start here') + '</span><b>' + (nx.id[0] === 'B' ? 'Bonus' : 'Day ' + dayOf(nx.id)) + ' · ' + esc(nx.title) + '</b><span class="cont-m">' + kindLabel(nx.kind) + ' · ' + nx.min + ' min</span><i>' + ICON.play + '</i></a>'
      : '<div class="cont wait"><span class="cont-k">Next</span><b>Day ' + dayOf(nx.id) + ' · ' + esc(nx.title) + '</b><span class="cont-m">' + esc(dayState(dayOf(nx.id)).why) + '. Rest is part of the training.</span></div>')
      : '<div class="cont wait"><span class="cont-k">Course complete</span><b>You finished all 7 days.</b><span class="cont-m">Keep going with your 4-week plan and the tools.</span></div>';

    var days = CO.days.map(function (d) {
      var s = dayState(d.n), done = d.lessons.filter(function (l) { return isDone(l.id); }).length, full = done === d.lessons.length;
      return '<li class="day' + (s.open ? '' : ' locked') + (full ? ' full' : '') + '">' +
        '<div class="day-n"><span>Day</span><b>' + d.n + '</b></div>' +
        '<div class="day-b"><h3>' + esc(d.title) + '</h3><p>' + esc(d.goal) + '</p>' +
        '<div class="day-ls">' + d.lessons.map(function (l) {
          return s.open ? '<a href="#/lesson/' + l.id + '" class="' + (isDone(l.id) ? 'ok' : '') + '">' + (isDone(l.id) ? ICON.check : ICON.play) + '<span>' + esc(l.title) + '</span><em>' + l.min + ' min</em></a>'
            : '<span class="lk">' + ICON.lock + '<span>' + esc(l.title) + '</span><em>' + l.min + ' min</em></span>';
        }).join('') + '</div></div>' +
        '<div class="day-s">' + (full ? '<span class="pill ok">Done</span>' : s.open ? '<span class="pill">' + done + '/' + d.lessons.length + '</span>' : '<span class="pill lk">' + esc(s.why) + '</span>') + '</div></li>';
    }).join('');

    var bo = bonusOpen();
    var bonus = '<li class="day bonus' + (bo ? '' : ' locked') + '"><div class="day-n"><span>Bonus</span><b>+</b></div><div class="day-b"><h3>' + esc(CO.bonus.title) + '</h3><p>' + esc(CO.bonus.note) + '</p>' +
      '<div class="day-ls">' + CO.bonus.lessons.map(function (l) {
        return bo ? '<a href="#/lesson/' + l.id + '" class="' + (isDone(l.id) ? 'ok' : '') + '">' + (isDone(l.id) ? ICON.check : ICON.play) + '<span>' + esc(l.title) + '</span><em>' + l.min + ' min</em></a>'
          : '<span class="lk">' + ICON.lock + '<span>' + esc(l.title) + '</span><em>' + l.min + ' min</em></span>';
      }).join('') + '</div></div><div class="day-s">' + (bo ? '' : '<span class="pill lk">After Day 7</span>') + '</div></li>';

    var bcn = (S.enr && S.enr.source === 'beginner_course')
      ? '<div class="bcn"><h3>See you in Barcelona</h3><p>This course is your preparation for the Beginner course. Do Day 1 to 7 before you arrive, and you\'ll be a step ahead in the pool.</p></div>'
      : dayDone(7)
        ? '<div class="bcn"><h3>Your €50 Barcelona code</h3><p class="code">' + esc((S.enr && S.enr.discount_code) || 'Sent by email') + '</p><p>Use it on the Beginner course, AIDA 3, AIDA 4 or the Instructor course. Valid for 6 months.</p><a class="btn light" href="' + esc(C.BOOK_PAGE) + '">Book your course</a></div>'
        : '<div class="bcn"><h3>€50 off in Barcelona</h3><p>Finish Day 7 and your code appears here: €50 off your freediving course in the Mediterranean, valid for 6 months.</p></div>';

    var tools = BFTools.list.map(function (t) { return '<a class="tcard t-' + t.id + '" href="#/tools/' + t.id + '"><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span></a>'; }).join('');

    app.innerHTML = shell(
      '<section class="hello"><div class="hello-t"><h1>' + (p ? 'Welcome back' : 'Welcome to your course') + '</h1>' +
      '<div class="prog"><div class="bar"><i style="width:' + p + '%"></i></div><span>' + p + '% complete</span></div></div>' + cont + '</section>' +
      (p ? '' : '<section class="intro"><p>' + esc(CO.welcome.text) + '</p><p class="med">If you are pregnant or have a heart, lung, blood pressure or seizure condition, check with your doctor before starting.</p></section>') +
      '<section class="grid2"><div><h2>Your 7 days</h2><ol class="days">' + days + bonus + '</ol></div>' +
      '<aside><h2>Practice tools</h2><div class="tcards">' + tools + '</div>' + bcn + '</aside></section>', 'home');
    wireShell();
  }

  /* ---------- lesson ---------- */
  function playlist(cur) {
    function item(l) {
      var open = lessonOpen(l.id), c = l.id === cur ? ' now' : '';
      return open ? '<a class="pl-i' + c + (isDone(l.id) ? ' ok' : '') + '" href="#/lesson/' + l.id + '"><i>' + (isDone(l.id) ? ICON.check : ICON.play) + '</i><span>' + esc(l.title) + '<em>' + kindLabel(l.kind) + ' · ' + l.min + ' min' + (l.tool ? ' · tool' : '') + (l.files ? ' · PDF' : '') + '</em></span></a>'
        : '<span class="pl-i lk' + c + '"><i>' + ICON.lock + '</i><span>' + esc(l.title) + '<em>' + l.min + ' min</em></span></span>';
    }
    var cd = dayOf(cur);
    return CO.days.map(function (d) {
      return '<details class="pl-d"' + (d.n === cd ? ' open' : '') + '><summary>Day ' + d.n + ' · ' + esc(d.title) + (dayDone(d.n) ? ' <b>✓</b>' : '') + '</summary>' + d.lessons.map(item).join('') + '</details>';
    }).join('') + '<details class="pl-d"' + (cd === 'bonus' ? ' open' : '') + '><summary>Bonus · ' + esc(CO.bonus.title) + '</summary>' + CO.bonus.lessons.map(item).join('') + '</details>';
  }
  function viewLesson(id) {
    cleanup();
    var l = find(id); if (!l) { location.hash = '#/'; return; }
    var open = lessonOpen(id), list = all(), i = list.indexOf(l), nx = list[i + 1], pv = list[i - 1];
    var label = l.id[0] === 'B' ? 'Bonus' : 'Day ' + dayOf(id) + ' · Video ' + l.id;
    var body;
    if (!open) {
      var why = dayOf(id) === 'bonus' ? 'Unlocks when you finish Day 7.' : dayState(dayOf(id)).why + '.';
      body = '<div class="video locked"><div>' + ICON.lock + '<b>' + esc(why) + '</b><span>One day at a time works best: your body adapts between sessions.</span></div></div>';
    } else {
      body = '<div class="video" id="video"><div class="vph"><span>' + label + '</span><b>' + esc(l.title) + '</b><em>Video coming soon · ' + l.min + ' min</em></div></div>';
    }
    var files = (open && l.files) ? '<div class="files"><h3>Downloads</h3>' + l.files.map(function (f) {
      var au = /\.mp3$/i.test(f.path);
      return '<a class="file" data-path="' + esc(f.path) + '" target="_blank" rel="noopener">' + (au ? ICON.audio : ICON.file) + '<span>' + esc(f.name) + '<em>' + (au ? 'Audio · MP3' : 'PDF') + '</em></span><b data-st>…</b></a>';
    }).join('') + '</div>' : '';
    var pts = l.points ? '<ul class="pts">' + l.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '';
    var tool = (open && l.tool) ? '<section class="ltool"><h2>Practise with the ' + esc(TOOLNAME[l.tool]) + '</h2><div id="toolHost"></div></section>' : '';
    var done = isDone(id);

    app.innerHTML = shell('<div class="lesson"><div class="l-main">' + body +
      '<div class="l-head"><div><span class="l-k">' + label + ' · ' + kindLabel(l.kind) + ' · ' + l.min + ' min · ' + esc(l.who) + '</span><h1>' + esc(l.title) + '</h1></div>' +
      (open ? '<button class="btn' + (done ? ' done' : '') + '" id="doneBtn">' + (done ? ICON.check + ' Done' : 'Mark as done') + '</button>' : '') + '</div>' +
      '<div class="l-info">' + pts + files + '</div>' + tool +
      '<div class="l-nav">' + (pv ? '<a href="#/lesson/' + pv.id + '">← ' + esc(pv.title) + '</a>' : '<span></span>') + (nx ? '<a class="nx" href="#/lesson/' + nx.id + '">' + esc(nx.title) + ' →</a>' : '') + '</div>' +
      '</div><aside class="pl"><div class="pl-h"><b>Course content</b><span>' + pct() + '% complete</span></div>' + playlist(id) + '</aside></div>', 'home');
    wireShell();
    window.scrollTo(0, 0);

    if (open) {
      API.videoEmbed(l).then(function (url) {
        if (!url) return;
        var v = document.getElementById('video');
        if (v) v.innerHTML = '<iframe src="' + esc(url) + '" title="' + esc(l.title) + '" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen loading="lazy"></iframe>';
      }).catch(function () {
        var v = document.getElementById('video');
        if (v) v.querySelector('em').textContent = 'The video could not load. Refresh the page or sign in again.';
      });
      app.querySelectorAll('.file').forEach(function (a) {
        API.fileUrl(a.dataset.path).then(function (u) {
          if (u) { a.href = u; a.querySelector('[data-st]').textContent = 'Open'; }
          else { a.classList.add('soon'); a.querySelector('[data-st]').textContent = 'Coming soon'; }
        }).catch(function () { a.classList.add('soon'); a.querySelector('[data-st]').textContent = 'Unavailable'; });
      });
      var db = document.getElementById('doneBtn');
      db.onclick = function () {
        db.disabled = true;
        API.setComplete(id, !isDone(id)).then(function (p) {
          S.progress = p;
          if (isDone(id) && nx && lessonOpen(nx.id)) location.hash = '#/lesson/' + nx.id; else viewLesson(id);
        }).catch(function () { db.disabled = false; });
      };
      if (l.tool) S.unmount = BFTools.mount(document.getElementById('toolHost'), l.tool, toolCtx());
    }
  }

  /* ---------- tools ---------- */
  function viewTools(id) {
    cleanup();
    if (id && TOOLNAME[id]) {
      app.innerHTML = shell('<div class="tpage"><a class="back" href="#/tools">← All tools</a><div id="toolHost"></div></div>', 'tools');
      wireShell();
      S.unmount = BFTools.mount(document.getElementById('toolHost'), id, toolCtx());
      return;
    }
    app.innerHTML = shell('<section class="tools-h"><h1>Practice tools</h1><p>Use them during the course and after it, with your 4-week plan. Always lying down or sitting back, never in water.</p></section>' +
      '<div class="tcards big">' + BFTools.list.map(function (t) { return '<a class="tcard t-' + t.id + '" href="#/tools/' + t.id + '"><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span></a>'; }).join('') + '</div>', 'tools');
    wireShell();
  }

  /* ---------- router ---------- */
  function render() {
    if (!S.user) return viewLogin('email');
    if (!S.enr) return viewNoAccess();
    var h = location.hash.replace(/^#\/?/, '').split('/');
    if (h[0] === 'lesson' && h[1]) return viewLesson(decodeURIComponent(h[1]));
    if (h[0] === 'tools') return viewTools(h[1]);
    viewHome();
  }
  function boot() {
    app.innerHTML = '<div class="loading">Loading your course…</div>';
    Promise.all([API.getEnrollment(), API.getProgress(), API.getHolds()]).then(function (r) {
      S.enr = r[0]; S.progress = r[1] || {}; S.holds = r[2] || []; render();
    }).catch(function () {
      app.innerHTML = '<div class="loading">Could not load your course. Check your connection and <a href="">try again</a>.</div>';
    });
  }
  window.addEventListener('hashchange', function () { if (S.user && S.enr) render(); });
  API.init().then(function (u) { S.user = u; if (u) boot(); else viewLogin('email'); })
    .catch(function (e) { viewLogin('email', e.message); });
})();
