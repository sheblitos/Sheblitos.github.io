/* =====================================================================
   STUDENT AREA · data layer
   One interface, two implementations:
   - Demo: no server, everything in this browser (localStorage).
   - Supabase: real accounts (email code / magic link), enrollments,
     progress and hold history in the database, signed video + file links.
   ===================================================================== */
(function () {
  var C = window.BF_CONFIG || {};
  var live = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);

  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------------- DEMO ---------------- */
  var Demo = {
    mode: 'demo',
    init: function () { return Promise.resolve(lsGet('bf_demo_session', null)); },
    sendCode: function () { return Promise.resolve(true); },
    verifyCode: function (email) {
      var s = { email: email };
      lsSet('bf_demo_session', s);
      return Promise.resolve(s);
    },
    signOut: function () { lsSet('bf_demo_session', null); return Promise.resolve(); },
    getEnrollment: function () {
      return Promise.resolve({ product: 'breath-hold-7', source: lsGet('bf_demo_source', 'online'), discount_code: 'BCN50-DEMO' });
    },
    getProgress: function () { return Promise.resolve(lsGet('bf_progress', {})); },
    setComplete: function (id, done) {
      var p = lsGet('bf_progress', {});
      if (done) p[id] = new Date().toISOString(); else delete p[id];
      lsSet('bf_progress', p);
      return Promise.resolve(p);
    },
    getHolds: function () { return Promise.resolve(lsGet('bf_holds', [])); },
    addHold: function (h) {
      var list = lsGet('bf_holds', []);
      h.created_at = new Date().toISOString();
      list.push(h); lsSet('bf_holds', list.slice(-300));
      return Promise.resolve(h);
    },
    videoEmbed: function (lesson) {
      var v = lesson.video || '';
      return Promise.resolve(/^https?:\/\//.test(v) ? v : null);
    },
    fileUrl: function () { return Promise.resolve(null); }
  };

  /* ---------------- SUPABASE ---------------- */
  var sb = null, session = null;
  function loadClient() {
    if (sb) return Promise.resolve(sb);
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
      s.onload = function () {
        sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
        ok(sb);
      };
      s.onerror = function () { fail(new Error('Could not load the login service. Check your connection.')); };
      document.head.appendChild(s);
    });
  }
  function must(r) { if (r.error) throw r.error; return r.data; }
  function uid() { return session && session.user && session.user.id; }

  var Live = {
    mode: 'live',
    init: function () {
      return loadClient().then(function () { return sb.auth.getSession(); }).then(function (r) {
        session = r.data.session;
        sb.auth.onAuthStateChange(function (_e, s) { session = s; });
        return session ? { email: session.user.email } : null;
      });
    },
    sendCode: function (email) {
      return loadClient().then(function () {
        return sb.auth.signInWithOtp({ email: email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
      }).then(must);
    },
    verifyCode: function (email, code) {
      return sb.auth.verifyOtp({ email: email, token: code, type: 'email' }).then(must).then(function (d) {
        session = d.session; return { email: d.user.email };
      });
    },
    signOut: function () { return sb.auth.signOut(); },
    getEnrollment: function () {
      return sb.from('enrollments').select('product,source,discount_code,created_at')
        .eq('product', window.COURSE.id).maybeSingle().then(must);
    },
    getProgress: function () {
      return sb.from('progress').select('lesson_id,completed_at').then(must).then(function (rows) {
        var p = {}; rows.forEach(function (r) { p[r.lesson_id] = r.completed_at; }); return p;
      });
    },
    setComplete: function (id, done) {
      var q = done
        ? sb.from('progress').upsert({ user_id: uid(), lesson_id: id, completed_at: new Date().toISOString() })
        : sb.from('progress').delete().eq('user_id', uid()).eq('lesson_id', id);
      return q.then(must).then(function () { return Live.getProgress(); });
    },
    getHolds: function () {
      return sb.from('holds').select('kind,seconds,meta,created_at').order('created_at').limit(300).then(must);
    },
    addHold: function (h) {
      return sb.from('holds').insert({ user_id: uid(), kind: h.kind, seconds: h.seconds, meta: h.meta || {} }).then(must)
        .then(function () { h.created_at = new Date().toISOString(); return h; });
    },
    videoEmbed: function (lesson) {
      var v = lesson.video || '';
      if (/^https?:\/\//.test(v)) return Promise.resolve(v);
      if (!/^bunny:/.test(v)) return Promise.resolve(null);
      return sb.functions.invoke('lesson-media', { body: { lesson: lesson.id, video: v.slice(6) } })
        .then(must).then(function (d) { return d.url; });
    },
    fileUrl: function (path) {
      return sb.storage.from(C.FILES_BUCKET || 'course-files').createSignedUrl(path, 3600).then(must)
        .then(function (d) { return d.signedUrl; });
    }
  };

  window.BF_API = live ? Live : Demo;
})();
