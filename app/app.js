/* Freediving Brain booking app — vanilla JS, no build step.
   Bookings and enquiries are emailed to the school through FormSubmit
   (the same endpoint the main site uses), kept on the device under "My trips",
   and queued for automatic retry when the phone is offline. */
(function () {
  'use strict';
  var D = window.FB, B = D.brand;
  var view = document.getElementById('view');
  var ENDPOINT = 'https://formsubmit.co/ajax/' + B.inbox;
  var STORE = 'fb.bookings.v1', DRAFT = 'fb.draft.v1', PROFILE = 'fb.profile.v1';

  /* ───────────── helpers ───────────── */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function eur(n) { return '€' + Number(n).toLocaleString('en-GB'); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function load(key, fb, store) { try { var v = (store || localStorage).getItem(key); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function save(key, val, store) { try { (store || localStorage).setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable: app still works for this session */ } }
  function wa(text) { return 'https://wa.me/' + B.whatsapp + '?text=' + encodeURIComponent(text); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function niceDate(s) { return s ? parseISO(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function makeRef() { var d = new Date(); var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = ''; for (var i = 0; i < 4; i++) r += a[Math.floor(Math.random() * a.length)]; return 'FB-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + r; }
  var ICON = {
    wa: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>',
    chev: '<span class="chev">›</span>'
  };

  /* ───────────── catalogue lookups ───────────── */
  function find(kind, id) {
    var list = kind === 'course' ? D.courses : kind === 'bundle' ? D.bundles : kind === 'training' ? D.training : kind === 'trip' ? D.trips : [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  var CERT_RANK = { 'No certification yet': 0, 'AIDA 1': 1, 'SSI Level 1': 1, 'CMAS ★': 1, 'PADI Freediver': 2, 'AIDA 2': 2, 'SSI Level 2': 2, 'CMAS ★★': 2, 'AIDA 3': 3, 'SSI Level 3': 3, 'CMAS ★★★': 3, 'PADI Advanced/Master': 3, 'AIDA 4': 4, 'AIDA Instructor': 5, 'Other recognised certification': 2 };
  function certNeeded(item) { return item.needsCert === 'AIDA 2' ? 2 : item.needsCert === 'AIDA 3 + EFR' ? 3 : item.needsCert === 'AIDA 4' ? 4 : 0; }

  /* ───────────── bookings store + sending ───────────── */
  function bookings() { return load(STORE, []); }
  function setBookings(list) { save(STORE, list); updateDot(); }
  function upsert(b) { var l = bookings(), i = l.findIndex(function (x) { return x.ref === b.ref; }); if (i >= 0) l[i] = b; else l.unshift(b); setBookings(l); }
  function updateDot() { $('#bkDot').hidden = !bookings().some(function (b) { return b.status === 'queued'; }); }

  function send(b) {
    var f = b.fields, body = new URLSearchParams();
    Object.keys(f).forEach(function (k) { body.append(k, f[k]); });
    body.append('_subject', b.subject);
    body.append('_template', 'table');
    body.append('_captcha', 'false');
    if (f.Email) {
      body.append('_replyto', f.Email);
      body.append('_autoresponse', b.cancelled ? 'We received your cancellation request for ' + b.ref + '. Shebl will confirm shortly. — Freediving Brain'
        : b.kind === 'enquiry' ? 'Thanks for reaching out to Freediving Brain! We have your message (' + b.ref + ') and will reply within 48 hours. — Shebl'
        : 'Thanks for booking with Freediving Brain! Your request ' + b.ref + ' is in. Shebl will confirm your date, place and payment details within 24–48 hours. Questions? WhatsApp ' + B.whatsappPretty + '.');
    }
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && String(j.success) !== 'false'; }); })
      .catch(function () { return false; });
  }
  function submit(b) {
    b.status = 'sending'; upsert(b);
    return send(b).then(function (ok) {
      b.status = ok ? (b.cancelled ? 'cancel' : 'sent') : 'queued';
      if (ok) b.sentAt = new Date().toISOString();
      upsert(b); return ok;
    });
  }
  var flushing = false;
  function flushQueue() {
    if (flushing || !navigator.onLine) return;
    var q = bookings().filter(function (b) { return b.status === 'queued' || b.status === 'sending'; });
    if (!q.length) return;
    flushing = true;
    q.reduce(function (p, b) { return p.then(function () { return submit(b); }); }, Promise.resolve())
      .then(function () { flushing = false; var left = bookings().filter(function (b) { return b.status === 'queued'; }).length; if (!left) toast('Queued requests sent ✓'); if (route().name === 'bookings') render(); });
  }
  window.addEventListener('online', flushQueue);

  /* ───────────── calendar file ───────────── */
  function ics(b) {
    if (!b.date) return null;
    var d = parseISO(b.date), e = new Date(d); e.setDate(e.getDate() + Math.max(1, Math.ceil(b.days || 1)));
    var f = function (x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()); };
    var txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Freediving Brain//App//EN', 'BEGIN:VEVENT',
      'UID:' + b.ref + '@freedivingbrain.com', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART;VALUE=DATE:' + f(d), 'DTEND;VALUE=DATE:' + f(e), 'STATUS:TENTATIVE',
      'SUMMARY:' + b.title + ' · Freediving Brain (pending confirmation)',
      'LOCATION:Barcelona, Spain',
      'DESCRIPTION:Booking ' + b.ref + '. Preferred date, to be confirmed by Shebl. WhatsApp ' + B.whatsappPretty,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var url = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' }));
    var a = document.createElement('a'); a.href = url; a.download = b.ref + '.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* ───────────── router ───────────── */
  function route() {
    var h = location.hash.replace(/^#\/?/, '') || 'home';
    var parts = h.split('?')[0].split('/'), q = {};
    (h.split('?')[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); } });
    return { name: parts[0], a: parts[1], b: parts[2], q: q };
  }
  var TAB_OF = { home: 'home', explore: 'explore', course: 'explore', bundle: 'explore', training: 'explore', trip: 'explore', teams: 'explore', book: 'book', done: 'book', bookings: 'bookings', more: 'more', faq: 'more', about: 'more', contact: 'more', enquire: 'more' };
  var ROOTS = { home: 1, explore: 1, book: 1, bookings: 1, more: 1 };

  function render() {
    var r = route(), fn = VIEWS[r.name] || VIEWS.home;
    var out = fn(r);
    view.innerHTML = out.html || out;
    view.classList.remove('view-enter'); void view.offsetWidth; view.classList.add('view-enter');
    if (out.mount) out.mount();
    var tab = TAB_OF[r.name] || 'home';
    $$('.tabbar a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-tab') === tab); if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var isRoot = ROOTS[r.name] && !(r.name === 'book' && r.a);
    $('#backBtn').hidden = !!isRoot;
    document.title = (out.title ? out.title + ' · ' : '') + 'Freediving Brain';
  }
  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  function parentOf(r) {
    if (r.name === 'course') return '#/explore?tab=courses';
    if (r.name === 'bundle') return '#/explore?tab=bundles';
    if (r.name === 'training') return '#/explore?tab=training';
    if (r.name === 'trip') return '#/explore?tab=trips';
    if (r.name === 'book') return '#/book';
    if (r.name === 'done') return '#/bookings';
    if (r.name === 'enquire') return r.a === 'trip' && r.b ? '#/trip/' + r.b : r.a === 'teams' ? '#/explore?tab=teams' : '#/contact';
    return '#/more';
  }
  $('#backBtn').addEventListener('click', function () { location.hash = parentOf(route()); });

  /* ───────────── shared fragments ───────────── */
  function courseCard(c, kind) {
    kind = kind || c.kind;
    var href = kind === 'training' ? '#/training/' + c.id : '#/' + kind + '/' + c.id;
    var price = kind === 'training' ? 'from ' + eur(c.options[0].price) : eur(c.price) + (c.was ? '<s>' + eur(c.was) + '</s>' : '');
    var tag = kind === 'course' ? c.level : kind === 'bundle' ? (c.popular ? 'Most popular' : 'Combine & save') : c.length + ' session';
    return '<a class="card" href="' + href + '"><div class="media"><img src="' + c.img + '" alt="" loading="lazy"></div><div class="card-pad">' +
      '<span class="eyebrow">' + esc(tag) + '</span><h3>' + esc(c.name) + (c.title ? ' · ' + esc(c.title) : '') + '</h3><p>' + esc(c.blurb) + '</p>' +
      '<div class="card-foot"><span class="price">' + price + '</span><span class="chip teal">' + esc(kind === 'training' ? c.name : (c.duration || 'Bundle')) + '</span></div></div></a>';
  }
  function tripCard(t) {
    return '<a class="card" href="#/trip/' + t.id + '"><div class="media"><img src="' + t.img + '" alt="" loading="lazy"></div><div class="card-pad"><span class="eyebrow">' + esc(t.where) + '</span><h3>' + esc(t.name) + '</h3><p>' + esc(t.blurb) + '</p></div></a>';
  }
  function contactButtons(text) {
    return '<div class="btn-row"><a class="btn btn-wa" href="' + wa(text || 'Hi Freediving Brain! ') + '" target="_blank" rel="noopener">' + ICON.wa + ' WhatsApp</a><a class="btn btn-ghost" href="mailto:' + B.email + '">Email Shebl</a></div>';
  }

  /* ───────────── views ───────────── */
  var VIEWS = {};

  VIEWS.home = function () {
    var upcoming = bookings().filter(function (b) { return b.status !== 'cancel' && b.date && parseISO(b.date) >= new Date(new Date().toDateString()); })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
    var html =
      '<section class="hero"><img class="bg" src="../hero-surface.webp" alt=""><div>' +
        '<span class="eyebrow">AIDA freediving school · Barcelona</span>' +
        '<h1>Master your Mind.<br><em>Depth will Follow.</em></h1>' +
        '<p>AIDA courses, pool training and Mediterranean open-water sessions, with a mind-first approach to calm, focus and depth.</p>' +
      '</div></section>' +
      '<div class="quick">' +
        '<a href="#/book/course/aida-1"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Try freediving<small>AIDA 1 · 1 day · €145</small></a>' +
        '<a href="#/explore?tab=training"><svg viewBox="0 0 24 24"><path d="M2 16c2 0 2-1.5 4-1.5S8 16 10 16s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 20c2 0 2-1.5 4-1.5S8 20 10 20s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M12 3v9M9 9l3 3 3-3"/></svg>Train<small>Pool & open water</small></a>' +
        '<a href="#/explore?tab=trips"><svg viewBox="0 0 24 24"><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><circle cx="12" cy="12" r="9"/></svg>Trips<small>Dahab · Indonesia · Sri Lanka</small></a>' +
        '<a href="' + wa('Hi Freediving Brain! I have a question: ') + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.8A8 8 0 1 1 21 12z"/></svg>Ask Shebl<small>WhatsApp, replies fast</small></a>' +
      '</div>' +
      (upcoming ? '<section class="section"><div class="section-head"><h2>Your next dive</h2><a href="#/bookings">All bookings ›</a></div>' + bookingCard(upcoming) + '</section>' : '') +
      '<section class="section"><span class="eyebrow">Never held your breath underwater? Perfect.</span><h2>From the city. To the sea.</h2>' +
      '<div class="steps">' +
        '<div class="step"><img src="../c2s-dry.webp" alt="" loading="lazy"><div><h3>1 · Dry masterclass</h3><p>Breathing, equalisation and your first breath-hold, on land.</p></div></div>' +
        '<div class="step"><img src="../c2s-pool.webp" alt="" loading="lazy"><div><h3>2 · Pool freedive</h3><p>Shallow, calm, fully guided, until one breath feels natural.</p></div></div>' +
        '<div class="step"><img src="../c2s-sea.webp" alt="" loading="lazy"><div><h3>3 · Into the deep</h3><p>The Mediterranean: a buoy, a line, everything you trained.</p></div></div>' +
      '</div></section>' +
      '<section class="section"><div class="section-head"><h2>AIDA courses</h2><a href="#/explore?tab=courses">See all ›</a></div><div class="rail">' + D.courses.map(function (c) { return courseCard(c); }).join('') + '</div></section>' +
      '<section class="section"><div class="section-head"><h2>Combine & save</h2><a href="#/explore?tab=bundles">Bundles ›</a></div><div class="rail">' + D.bundles.map(function (c) { return courseCard(c); }).join('') + '</div></section>' +
      '<section class="section"><span class="eyebrow">More than a breath-hold</span><h2>What it does for the rest of your life</h2><div class="why">' +
        [['Calm', 'A real reset for daily stress.'], ['Focus', 'A steady mind under pressure.'], ['Confidence', 'Comfort and safety in the water.'], ['Fitness', 'Breath, mobility, lung capacity.'], ['The ocean, unlocked', 'Snorkel, spearfish, scuba, surf better.'], ['Belonging', 'You leave with a community.']]
          .map(function (w) { return '<div><b>' + w[0] + '</b><span>' + w[1] + '</span></div>'; }).join('') +
      '</div></section>' +
      '<section class="section"><div class="section-head"><h2>Trips</h2><a href="#/explore?tab=trips">All trips ›</a></div><div class="rail">' + D.trips.map(tripCard).join('') + '</div></section>' +
      '<section class="section card card-pad"><span class="eyebrow">Our story</span><h2>Met in the water. Built a school.</h2><p>Shebl, an AIDA Instructor Trainer with 160+ freedivers certified, and Rimi, Assistant Instructor and trip organiser, started in Dahab and brought Freediving Brain to Barcelona.</p><a class="btn btn-ghost" href="#/about">Meet Shebl & Rimi</a></section>' +
      '<p class="footer-note">AIDA Certified School · ' + esc(B.city) + '</p>';
    return { html: html, mount: bindBookingActions };
  };

  VIEWS.explore = function (r) {
    var tabs = [['courses', 'Courses'], ['bundles', 'Bundles'], ['training', 'Training'], ['trips', 'Trips'], ['teams', 'Teams']];
    var cur = r.q.tab || 'courses', body = '';
    if (cur === 'courses') body = '<p>Five steps, each a full AIDA certification. All theory, materials, equipment and certification cards included. English instruction.</p><div class="list">' + D.courses.map(function (c) { return courseCard(c); }).join('') + '</div>';
    if (cur === 'bundles') body = '<p>Commit to the journey, not just the next level, and pay less than booking each course on its own.</p><div class="list">' + D.bundles.map(function (c) { return courseCard(c); }).join('') + '</div>';
    if (cur === 'training') body = '<div class="note">For certified freedivers: AIDA, SSI, CMAS or equivalent. On-demand booking, confirmed within 24 hours.</div><div class="list" style="margin-top:12px">' + D.training.map(function (c) { return courseCard(c, 'training'); }).join('') + '</div>';
    if (cur === 'trips') body = '<p>Three winter trips, led personally by Shebl & Rimi. Dates go to the enquiry list first. No certification needed.</p><div class="list">' + D.trips.map(tripCard).join('') + '</div>';
    if (cur === 'teams') body = VIEWS.teams().html;
    return {
      title: 'Explore',
      html: '<h1>Explore</h1><div class="segment" role="tablist">' + tabs.map(function (t) { return '<button role="tab" aria-selected="' + (t[0] === cur) + '" class="' + (t[0] === cur ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + body,
      mount: function () { $$('.segment button').forEach(function (b) { b.onclick = function () { history.replaceState(null, '', '#/explore?tab=' + b.getAttribute('data-tab')); render(); }; }); }
    };
  };

  function detail(item, kind) {
    var facts = kind === 'course' ? [[item.duration, 'Duration'], [item.format.replace('Mediterranean', 'Sea'), 'Where'], ['Max ' + item.maxGroup, 'Group']]
      : [[item.title, 'Includes'], ['Save ' + eur(item.was - item.price), 'vs. single'], ['All', 'Cards included']];
    return {
      title: item.name,
      html: '<div class="detail-hero"><img src="' + item.img + '" alt=""></div>' +
        '<span class="eyebrow">' + esc(kind === 'course' ? item.level + ' · AIDA certification' : 'Bundle · Combine & save') + '</span>' +
        '<h1>' + esc(item.name) + '</h1><p style="font-size:1.08rem">' + esc(item.title) + '. ' + esc(item.blurb) + '</p>' +
        '<div class="facts">' + facts.map(function (f) { return '<div><b>' + esc(f[0]) + '</b><span>' + f[1] + '</span></div>'; }).join('') + '</div>' +
        (item.prereq ? '<div class="note' + (item.needsCert ? ' warn' : '') + '"><b>Requirements:</b> ' + esc(item.prereq) + '</div>' : '') +
        '<section class="section"><h2>At a glance</h2><ul class="ticks">' + item.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul></section>' +
        (item.learn ? '<section class="section"><h2>What you’ll learn</h2><ul class="ticks">' + item.learn.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul></section>' : '') +
        '<section class="section"><h2>Where</h2><p>Pool sessions in Barcelona’s indoor pool; open-water dives in the Mediterranean off Barcelona’s coast, wherever the level requires depth. Exact meeting points are sent with your confirmation.</p></section>' +
        '<div class="sticky-cta"><span class="price">' + eur(item.price) + (item.was ? '<s>' + eur(item.was) + '</s>' : '') + '<small>per person · equipment included</small></span><a class="btn btn-primary" href="#/book/' + kind + '/' + item.id + '">' + (item.application ? 'Apply' : 'Book') + '</a></div>'
    };
  }
  VIEWS.course = function (r) { var c = find('course', r.a); return c ? detail(c, 'course') : VIEWS.explore({ q: {} }); };
  VIEWS.bundle = function (r) { var c = find('bundle', r.a); return c ? detail(c, 'bundle') : VIEWS.explore({ q: { tab: 'bundles' } }); };

  VIEWS.training = function (r) {
    var t = find('training', r.a); if (!t) return VIEWS.explore({ q: { tab: 'training' } });
    return {
      title: t.title,
      html: '<div class="detail-hero"><img src="' + t.img + '" alt=""></div><span class="eyebrow">Training · ' + esc(t.length) + '</span><h1>' + esc(t.title) + '</h1><p>' + esc(t.blurb) + '</p>' +
        '<div class="note"><b>Certification required:</b> AIDA, SSI, CMAS or equivalent. Shebl confirms availability within 24 hours.</div>' +
        '<section class="section"><h2>Prices</h2><div class="choice">' + t.options.map(function (o) {
          return '<a class="opt" href="#/book/training/' + t.id + '?opt=' + o.id + '" style="text-decoration:none;color:inherit"><span class="grow"><b>' + esc(o.label) + '</b><small>' + (o.sessions > 1 ? eur(Math.round(o.price / o.sessions)) + ' per session · save ' + eur(o.save) + ' · valid indefinitely' : t.length + ' · ' + (t.id === 'sea' ? 'buoy + line, safety lanyard included' : 'static or dynamic, your choice')) + '</small></span><span class="p">' + eur(o.price) + '</span></a>';
        }).join('') + '</div></section>' +
        '<section class="section"><h2>Training focus</h2><ul class="ticks">' + t.focus.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul></section>' +
        '<div class="note warn"><b>Safety:</b> breath-hold work in water is never practised alone. Every session uses active buddy supervision. ' + (t.id === 'sea' ? 'Depth targets adapt to sea conditions and your level.' : '') + '</div>' +
        '<div class="sticky-cta"><span class="price">from ' + eur(t.options[0].price) + '<small>per session</small></span><a class="btn btn-primary" href="#/book/training/' + t.id + '">Book</a></div>'
    };
  };

  VIEWS.trip = function (r) {
    var t = find('trip', r.a); if (!t) return VIEWS.explore({ q: { tab: 'trips' } });
    return {
      title: t.name,
      html: '<div class="detail-hero"><img src="' + t.img + '" alt=""></div><span class="eyebrow">Expedition · ' + esc(t.where) + '</span><h1>' + esc(t.name) + '</h1><p style="font-size:1.08rem"><i>“' + esc(t.quote) + '”</i></p><p>' + esc(t.blurb) + '</p>' +
        '<div class="chips"><span class="chip teal">Winter trip</span><span class="chip">Any water level</span><span class="chip">Small group</span></div>' +
        '<section class="section"><h2>The journey</h2>' + t.stops.map(function (s, i) { return '<div class="stop"><i>' + pad(i + 1) + '</i><div><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p></div></div>'; }).join('') + '</section>' +
        '<section class="section"><h2>Every trip includes</h2><ul class="ticks">' + D.tripIncludes.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul></section>' +
        '<div class="note">Dates are announced soon. Register your interest to hear first. No payment, no commitment.</div>' +
        '<div class="sticky-cta"><span class="price">' + esc(t.name) + '<small>Dates announced soon</small></span><a class="btn btn-primary" href="#/enquire/trip/' + t.id + '">Register interest</a></div>'
    };
  };

  VIEWS.teams = function () {
    return {
      title: 'Team building',
      html: '<div class="card"><div class="media"><img src="../tb-corporate-team.webp" alt="" loading="lazy"></div><div class="card-pad"><span class="eyebrow">Team days · Retreats</span><h2>Trust you can’t build in a meeting room</h2>' +
        '<p>Breathwork on land, buddy work in the pool, an optional guided sea session, then a debrief your team can use on Monday.</p>' +
        '<ul class="ticks"><li>Team Building Day, 1 day in Barcelona</li><li>Custom retreats, Barcelona or abroad</li><li>Better communication and stronger trust</li><li>Nervous-system regulation and psychological safety</li></ul>' +
        '<a class="btn btn-primary btn-block" href="#/enquire/teams">Plan your team experience</a></div></div>'
    };
  };

  /* ───────────── booking wizard ───────────── */
  var W = null; // wizard state
  function freshW(kind, id, opt) {
    var prof = load(PROFILE, {});
    return { kind: kind, id: id, opt: opt || 'single', people: 1, date: '', flex: 'flex', slot: '', month: null, step: 0,
      d: { first: prof.first || '', last: prof.last || '', email: prof.email || '', phone: prof.phone || '', age: prof.age || '', cert: prof.cert || '', prereq: false, source: '', notes: '' },
      h: {}, ec: { name: prof.ecName || '', phone: prof.ecPhone || '' }, hConfirm: false, consent: false };
  }
  function bookItem() { return find(W.kind, W.id); }
  function bookTitle() { var it = bookItem(); if (W.kind === 'training') { var o = it.options.filter(function (x) { return x.id === W.opt; })[0]; return it.title + ' · ' + o.label; } return it.name + (it.title ? ' · ' + it.title : ''); }
  function unitPrice() { var it = bookItem(); if (W.kind === 'training') return it.options.filter(function (x) { return x.id === W.opt; })[0].price; return it.price; }
  function steps() { return W.kind === 'training' ? ['Option', 'Date', 'You', 'Health', 'Review'] : ['Dates', 'You', 'Health', 'Review']; }
  function maxPeople() { var it = bookItem(); return W.kind === 'course' ? it.maxGroup : W.kind === 'bundle' ? 4 : 4; }
  function saveDraft() { save(DRAFT, W, sessionStorage); }

  VIEWS.book = function (r) {
    if (!r.a) return pickView();
    if (!find(r.a, r.b)) return pickView();
    var draft = load(DRAFT, null, sessionStorage);
    if (W && W.kind === 'training' && r.a === 'training') W.id = r.b; // switching pool <-> sea inside the wizard
    else if (!W || W.kind !== r.a || W.id !== r.b) W = (draft && draft.kind === r.a && draft.id === r.b) ? draft : freshW(r.a, r.b, r.q.opt);
    if (r.q.opt && W.step === 0) { W.opt = r.q.opt; history.replaceState(null, '', '#/book/' + r.a + '/' + r.b); }
    return wizardView();
  };

  function pickView() {
    function row(item, kind, sub) {
      return '<a class="card row-card" href="#/book/' + kind + '/' + item.id + '"><div class="media"><img src="' + item.img + '" alt="" loading="lazy"></div><div class="card-pad"><h3>' + esc(item.name) + '</h3><p class="muted" style="font-size:.88rem">' + esc(sub) + '</p><div class="card-foot"><span class="price" style="font-size:1.05rem">' + (kind === 'training' ? 'from ' + eur(item.options[0].price) : eur(item.price)) + '</span><span class="chip teal">' + (item.application ? 'Apply' : 'Book') + ' ›</span></div></div></a>';
    }
    return {
      title: 'Book',
      html: '<h1>Book</h1><p>Choose what you’d like to do. You’ll pick dates next. No payment now: Shebl confirms your place within 24–48 hours.</p>' +
        '<section class="section"><span class="eyebrow">AIDA courses</span><div class="list">' + D.courses.map(function (c) { return row(c, 'course', c.title + ' · ' + c.duration + ' · ' + c.format); }).join('') + '</div></section>' +
        '<section class="section"><span class="eyebrow">Bundles · combine & save</span><div class="list">' + D.bundles.map(function (c) { return row(c, 'bundle', c.title + ' · save ' + eur(c.was - c.price)); }).join('') + '</div></section>' +
        '<section class="section"><span class="eyebrow">Training · certified freedivers</span><div class="list">' + D.training.map(function (c) { return row(c, 'training', c.title + ' · ' + c.length); }).join('') + '</div></section>' +
        '<section class="section"><span class="eyebrow">Trips & teams</span><div class="list">' +
          '<a class="card card-pad" href="#/explore?tab=trips"><h3>Freediving trips ›</h3><p class="muted">Dahab, Indonesia, Sri Lanka. Register interest.</p></a>' +
          '<a class="card card-pad" href="#/enquire/teams"><h3>Team building ›</h3><p class="muted">Team days and custom retreats.</p></a></div></section>'
    };
  }

  function wizardView() {
    var st = steps(), name = st[W.step], it = bookItem();
    var head = '<div class="step-label">Step ' + (W.step + 1) + ' of ' + st.length + ' · ' + name + '</div><div class="progress">' + st.map(function (s, i) { return '<i class="' + (i <= W.step ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<h2 style="margin-bottom:4px">' + esc(bookTitle()) + '</h2><p class="muted" style="margin-bottom:18px">' + eur(unitPrice()) + (W.kind === 'training' ? '' : ' per person') + (it.application ? ' · by application' : '') + '</p>';
    var body = { Option: stepOption, Date: stepDate, Dates: stepDate, You: stepYou, Health: stepHealth, Review: stepReview }[name]();
    var last = W.step === st.length - 1;
    var nav = '<div class="wizard-nav">' + (W.step > 0 ? '<button class="btn btn-ghost" id="wPrev">Back</button>' : '<a class="btn btn-ghost" href="#/book">Change</a>') +
      '<button class="btn btn-primary" id="wNext">' + (last ? (it.application ? 'Send application' : 'Send booking request') : 'Continue') + '</button></div>';
    return {
      title: 'Book ' + it.name,
      html: head + '<form id="wForm" novalidate>' + body.html + '<input class="hp" type="text" name="bot" tabindex="-1" autocomplete="off" aria-hidden="true">' + nav + '</form>',
      mount: function () {
        if (body.mount) body.mount();
        var f = $('#wForm');
        f.addEventListener('submit', function (e) { e.preventDefault(); });
        if ($('#wPrev')) $('#wPrev').onclick = function () { collect(); W.step--; saveDraft(); render(); window.scrollTo(0, 0); };
        $('#wNext').onclick = function () {
          collect();
          var errs = validate(name);
          $$('.err', f).forEach(function (n) { n.remove(); }); $$('.bad', f).forEach(function (n) { n.classList.remove('bad'); });
          if (errs.length) {
            errs.forEach(function (e) { var el = $('[data-k="' + e[0] + '"]', f); if (el) { el.classList.add('bad'); var m = document.createElement('span'); m.className = 'err'; m.textContent = e[1]; (el.closest('.field') || el.parentNode).appendChild(m); } else toast(e[1]); });
            var first = $('.bad', f) || $('.err', f); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
          saveDraft();
          if (last) { if ($('.hp', f).value) return; finish(); }
          else { W.step++; saveDraft(); render(); window.scrollTo(0, 0); }
        };
      }
    };
  }

  function collect() {
    $$('input[data-k],select[data-k],textarea[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k'), v = el.type === 'checkbox' ? el.checked : el.value;
      if (k.indexOf('d.') === 0) W.d[k.slice(2)] = v; else if (k.indexOf('ec.') === 0) W.ec[k.slice(3)] = v; else if (k in W) W[k] = v;
    });
  }

  function stepOption() {
    var it = bookItem();
    return {
      html: '<h3>Where would you like to train?</h3><div class="choice" style="margin-bottom:18px">' + D.training.map(function (t) {
          return '<button type="button" class="opt ' + (W.id === t.id ? 'on' : '') + '" data-where="' + t.id + '"><span class="radio"></span><span class="grow"><b>' + esc(t.title) + '</b><small>' + esc(t.length) + ' · from ' + eur(t.options[0].price) + '</small></span></button>';
        }).join('') + '</div>' +
        '<h3>How many sessions?</h3><div class="choice">' + it.options.map(function (o) {
          return '<button type="button" class="opt ' + (W.opt === o.id ? 'on' : '') + '" data-opt="' + o.id + '"><span class="radio"></span><span class="grow"><b>' + esc(o.label) + '</b><small>' + (o.save ? eur(Math.round(o.price / o.sessions)) + ' per session · save ' + eur(o.save) : 'Pay as you go') + '</small></span><span class="p">' + eur(o.price) + '</span></button>';
        }).join('') + '</div>' +
        (W.opt !== 'single' ? '<p class="muted" style="margin-top:12px;font-size:.9rem">Pack sessions are valid indefinitely: pick the date of your first session next, and book the rest one at a time.</p>' : ''),
      mount: function () {
        $$('[data-where]').forEach(function (b) { b.onclick = function () { W.id = b.getAttribute('data-where'); saveDraft(); history.replaceState(null, '', '#/book/training/' + W.id); render(); }; });
        $$('[data-opt]').forEach(function (b) { b.onclick = function () { W.opt = b.getAttribute('data-opt'); saveDraft(); render(); }; });
      }
    };
  }

  function stepDate() {
    var training = W.kind === 'training';
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var min = new Date(today); min.setDate(min.getDate() + (training ? 1 : 2));
    var max = new Date(today); max.setMonth(max.getMonth() + 12);
    var m = W.month ? parseISO(W.month) : (W.date ? parseISO(W.date) : new Date(min));
    m.setDate(1);
    var first = (m.getDay() + 6) % 7, dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    var cells = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(function (d) { return '<span class="dow">' + d + '</span>'; }).join('');
    for (var i = 0; i < first; i++) cells += '<span></span>';
    for (var d = 1; d <= dim; d++) {
      var day = new Date(m.getFullYear(), m.getMonth(), d), s = iso(day), dis = day < min || day > max, we = day.getDay() === 0 || day.getDay() === 6;
      cells += '<button type="button" data-day="' + s + '"' + (dis ? ' disabled' : '') + ' class="' + (s === W.date ? 'sel ' : '') + (we ? 'we ' : '') + (+day === +today ? 'today' : '') + '" aria-label="' + niceDate(s) + '">' + d + '</button>';
    }
    var prevOk = new Date(m.getFullYear(), m.getMonth(), 0) >= min, nextOk = new Date(m.getFullYear(), m.getMonth() + 1, 1) <= max;
    var cal = '<div class="cal"><div class="cal-head"><button type="button" class="icon-btn" id="mPrev" aria-label="Previous month"' + (prevOk ? '' : ' disabled') + '><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b>' + m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</b><button type="button" class="icon-btn" id="mNext" aria-label="Next month"' + (nextOk ? '' : ' disabled') + '><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="cal-grid" data-k="date">' + cells + '</div></div>';
    var extra;
    if (training) {
      var slots = [['morning', 'Morning', '8:00–11:00'], ['midday', 'Midday', '11:00–14:00'], ['afternoon', 'Afternoon', '14:00–18:00'], ['evening', 'Evening', '18:00–21:00']];
      extra = '<h3 style="margin-top:18px">Preferred time</h3><div class="slots" data-k="slot">' + slots.map(function (s) { return '<button type="button" data-slot="' + s[0] + '" class="' + (W.slot === s[0] ? 'on' : '') + '">' + s[1] + '<small>' + s[2] + '</small></button>'; }).join('') + '</div>' +
        '<p class="muted" style="font-size:.88rem;margin-top:10px">Open-water sessions depend on sea conditions; Shebl will confirm the exact time or suggest the closest alternative.</p>';
    } else {
      var flex = [['exact', 'Start on this date'], ['flex', 'Flexible by a few days'], ['month', 'Any dates that month'], ['next', 'Just send me the next available dates']];
      extra = '<h3 style="margin-top:18px">How flexible are you?</h3><div class="choice">' + flex.map(function (f) { return '<button type="button" class="opt ' + (W.flex === f[0] ? 'on' : '') + '" data-flex="' + f[0] + '"><span class="radio"></span><span class="grow"><b>' + f[1] + '</b></span></button>'; }).join('') + '</div>' +
        '<h3 style="margin-top:18px">How many people?</h3><div class="stepper"><button type="button" id="pMinus" aria-label="Fewer people">−</button><output id="pOut">' + W.people + '</output><button type="button" id="pPlus" aria-label="More people">+</button></div>' +
        '<p class="muted" style="font-size:.88rem;margin-top:8px">Max ' + maxPeople() + ' per booking' + (W.kind === 'course' ? ' (group size limit for ' + esc(bookItem().name) + ')' : '') + '. Booking with friends? Add them here and list their names in the next step.</p>';
    }
    return {
      html: '<h3>' + (training ? (W.opt === 'single' ? 'Pick your session date' : 'Pick your first session date') : 'Preferred start date') + '</h3>' + cal +
        (W.date ? '<p style="margin-top:10px"><b>' + niceDate(W.date) + '</b></p>' : '') + extra,
      mount: function () {
        $$('[data-day]').forEach(function (b) { b.onclick = function () { W.date = b.getAttribute('data-day'); W.month = W.date; saveDraft(); render(); }; });
        $('#mPrev').onclick = function () { W.month = iso(new Date(m.getFullYear(), m.getMonth() - 1, 1)); render(); };
        $('#mNext').onclick = function () { W.month = iso(new Date(m.getFullYear(), m.getMonth() + 1, 1)); render(); };
        $$('[data-slot]').forEach(function (b) { b.onclick = function () { W.slot = b.getAttribute('data-slot'); saveDraft(); render(); }; });
        $$('[data-flex]').forEach(function (b) { b.onclick = function () { W.flex = b.getAttribute('data-flex'); saveDraft(); render(); }; });
        if ($('#pMinus')) {
          $('#pMinus').onclick = function () { W.people = Math.max(1, W.people - 1); $('#pOut').textContent = W.people; saveDraft(); };
          $('#pPlus').onclick = function () { W.people = Math.min(maxPeople(), W.people + 1); $('#pOut').textContent = W.people; saveDraft(); };
        }
      }
    };
  }

  function field(k, label, type, val, attrs) {
    return '<label class="field"><span>' + label + '</span><input class="input" data-k="' + k + '" type="' + type + '" value="' + esc(val) + '" ' + (attrs || '') + '></label>';
  }
  function stepYou() {
    var it = bookItem(), need = W.kind === 'training' ? 1 : certNeeded(it);
    var certOpts = '<option value="">Select…</option>' + D.certs.map(function (c) { return '<option' + (W.d.cert === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
    return {
      html: '<div class="grid2">' + field('d.first', 'First name', 'text', W.d.first, 'autocomplete="given-name"') + field('d.last', 'Last name', 'text', W.d.last, 'autocomplete="family-name"') + '</div>' +
        field('d.email', 'Email', 'email', W.d.email, 'autocomplete="email" inputmode="email"') +
        field('d.phone', 'Phone / WhatsApp', 'tel', W.d.phone, 'autocomplete="tel" inputmode="tel" placeholder="+34 …"') +
        '<div class="grid2">' + field('d.age', 'Age', 'number', W.d.age, 'inputmode="numeric" min="8" max="99"') +
        '<label class="field"><span>Current certification</span><select class="input" data-k="d.cert">' + certOpts + '</select></label></div>' +
        (need ? '<div class="note warn" style="margin-bottom:14px"><b>Requirement:</b> ' + esc(W.kind === 'training' ? 'a freediving certification (AIDA, SSI, CMAS or equivalent).' : it.prereq) + '</div>' +
          (W.kind !== 'training' ? '<label class="check"><input type="checkbox" data-k="d.prereq"' + (W.d.prereq ? ' checked' : '') + '><span>I meet these requirements and will bring proof (certification card' + (it.needsCert === 'AIDA 3 + EFR' ? ' and valid EFR' : '') + ').</span></label>' : '') : '') +
        (W.people > 1 ? '<label class="field"><span>Names of the other ' + (W.people - 1) + ' ' + (W.people > 2 ? 'people' : 'person') + '</span><input class="input" data-k="d.others" type="text" value="' + esc(W.d.others || '') + '" placeholder="Name, name…"></label>' : '') +
        '<label class="field"><span>How did you hear about us? <em>(optional)</em></span><select class="input" data-k="d.source">' + ['', 'Instagram', 'Google', 'Friend or family', 'A previous course', 'Other'].map(function (s) { return '<option value="' + s + '"' + (W.d.source === s ? ' selected' : '') + '>' + (s || 'Select…') + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>' + (it.application ? 'Tell us about your freediving (PBs, experience, goals)' : 'Anything we should know? <em>(optional)</em>') + '</span><textarea class="input" data-k="d.notes" placeholder="' + (it.application ? 'e.g. STA 4:30, CWT 42m, teaching experience…' : 'Goals, questions, dietary needs for trips…') + '">' + esc(W.d.notes) + '</textarea></label>'
    };
  }

  function stepHealth() {
    var anyYes = D.health.some(function (q, i) { return W.h[i] === 'yes'; });
    return {
      html: '<p>A quick health self-check. Freediving is safe for most people, but a few conditions need a doctor’s OK first. You’ll sign the official AIDA medical statement at the start of your ' + (W.kind === 'training' ? 'first session' : 'course') + '.</p>' +
        '<p class="muted" style="font-size:.9rem">Do any of these apply to you now or recently?</p>' +
        '<div data-k="health">' + D.health.map(function (q, i) {
          return '<div class="yn"><span>' + esc(q) + '</span><div class="tog" role="group" aria-label="' + esc(q) + '"><button type="button" data-h="' + i + '" data-v="no" class="' + (W.h[i] === 'no' ? 'on' : '') + '">No</button><button type="button" data-h="' + i + '" data-v="yes" class="yes ' + (W.h[i] === 'yes' ? 'on' : '') + '">Yes</button></div></div>';
        }).join('') + '</div>' +
        (anyYes ? '<div class="note warn" style="margin-top:14px">Thanks for being honest. You can still book: we’ll send you the AIDA medical form, and a doctor will need to sign it before you enter the water.</div>' : '') +
        '<button type="button" class="btn btn-ghost btn-block" id="allNo" style="margin-top:14px">None of these apply to me</button>' +
        '<h3 style="margin-top:22px">Emergency contact</h3><div class="grid2">' + field('ec.name', 'Name', 'text', W.ec.name, 'autocomplete="off"') + field('ec.phone', 'Phone', 'tel', W.ec.phone, 'inputmode="tel"') + '</div>' +
        '<label class="check"><input type="checkbox" data-k="hConfirm"' + (W.hConfirm ? ' checked' : '') + '><span>My answers are true to the best of my knowledge.</span></label>',
      mount: function () {
        $$('[data-h]').forEach(function (b) { b.onclick = function () { collect(); W.h[b.getAttribute('data-h')] = b.getAttribute('data-v'); saveDraft(); var y = window.scrollY; render(); window.scrollTo(0, y); }; });
        $('#allNo').onclick = function () { collect(); D.health.forEach(function (q, i) { W.h[i] = 'no'; }); saveDraft(); var y = window.scrollY; render(); window.scrollTo(0, y); };
      }
    };
  }

  function stepReview() {
    var it = bookItem(), total = W.kind === 'training' ? unitPrice() : unitPrice() * W.people;
    var flexTxt = { exact: 'Exact date', flex: 'Flexible by a few days', month: 'Any dates that month', next: 'Send me the next dates' }[W.flex];
    var rows = [['What', bookTitle()], [W.kind === 'training' ? 'Date' : 'Preferred start', W.date ? niceDate(W.date) : 'Next available'],
      W.kind === 'training' ? ['Time', cap(W.slot)] : ['Flexibility', flexTxt],
      W.kind !== 'training' ? ['People', W.people] : null,
      ['Name', W.d.first + ' ' + W.d.last], ['Email', W.d.email], ['Phone', W.d.phone], ['Certification', W.d.cert],
      ['Health', D.health.some(function (q, i) { return W.h[i] === 'yes'; }) ? 'Doctor sign-off needed' : 'All clear']].filter(Boolean);
    return {
      html: '<dl class="summary">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') +
        '<div class="total"><dt>Estimated total</dt><dd>' + eur(total) + '</dd></div></dl>' +
        '<div class="note" style="margin-top:14px"><b>No payment now.</b> This is a booking request. Shebl will confirm your ' + (W.kind === 'training' ? 'session' : 'dates and place') + ', plus payment details, by email or WhatsApp within 24–48 hours. All equipment is included.</div>' +
        '<label class="check" style="margin-top:8px"><input type="checkbox" data-k="consent"' + (W.consent ? ' checked' : '') + '><span>I agree that Freediving Brain may use these details to handle my ' + (it.application ? 'application' : 'booking') + ' and contact me about it.</span></label>'
    };
  }
  function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : ''; }

  function validate(name) {
    var e = [], it = bookItem();
    if (name === 'Date' || name === 'Dates') {
      if (!W.date && !(W.kind !== 'training' && W.flex === 'next')) e.push(['date', 'Pick a date on the calendar.']);
      if (W.kind === 'training' && !W.slot) e.push(['slot', 'Choose a preferred time.']);
    }
    if (name === 'You') {
      if (!W.d.first.trim()) e.push(['d.first', 'Required']);
      if (!W.d.last.trim()) e.push(['d.last', 'Required']);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(W.d.email.trim())) e.push(['d.email', 'Enter a valid email.']);
      if ((W.d.phone || '').replace(/\D/g, '').length < 8) e.push(['d.phone', 'Enter a phone number with country code.']);
      var age = parseInt(W.d.age, 10); if (!(age >= 8 && age <= 99)) e.push(['d.age', 'Enter your age.']);
      if (!W.d.cert) e.push(['d.cert', 'Select your certification.']);
      var need = W.kind === 'training' ? 1 : certNeeded(it), have = CERT_RANK[W.d.cert] || 0;
      if (W.d.cert && need && have < need) e.push(['d.cert', W.kind === 'training' ? 'Training sessions are for certified freedivers. Start with AIDA 1 or the First Breath bundle.' : 'This level requires ' + it.needsCert + '. Pick an earlier level or a bundle.']);
      if (W.kind !== 'training' && certNeeded(it) && !W.d.prereq) e.push(['d.prereq', 'Please confirm you meet the requirements.']);
      if (it.application && W.d.notes.trim().length < 20) e.push(['d.notes', 'Tell us a little about your freediving so Shebl can assess your application.']);
      if (W.people > 1 && !(W.d.others || '').trim()) e.push(['d.others', 'Add the other names.']);
    }
    if (name === 'Health') {
      if (D.health.some(function (q, i) { return !W.h[i]; })) e.push(['health', 'Answer every question (Yes or No).']);
      if (!W.ec.name.trim()) e.push(['ec.name', 'Required']);
      if ((W.ec.phone || '').replace(/\D/g, '').length < 6) e.push(['ec.phone', 'Required']);
      if (!W.hConfirm) e.push(['hConfirm', 'Please confirm your answers.']);
    }
    if (name === 'Review' && !W.consent) e.push(['consent', 'Please tick to agree so we can process your request.']);
    return e;
  }

  function finish() {
    var it = bookItem(), ref = makeRef(), total = W.kind === 'training' ? unitPrice() : unitPrice() * W.people;
    var yes = D.health.filter(function (q, i) { return W.h[i] === 'yes'; });
    var fields = {
      'Booking ref': ref, 'Type': it.application ? 'Instructor application' : (W.kind === 'training' ? 'Training' : W.kind === 'bundle' ? 'Bundle' : 'Course'),
      'Booking': bookTitle(), 'Preferred date': W.date ? niceDate(W.date) : 'Next available',
      'Time / flexibility': W.kind === 'training' ? cap(W.slot) : ({ exact: 'Exact date', flex: 'Flexible by a few days', month: 'Any dates that month', next: 'Send next available dates' }[W.flex]),
      'People': W.kind === 'training' ? 1 : W.people, 'Other participants': W.d.others || '-', 'Estimated total': eur(total),
      'Name': W.d.first + ' ' + W.d.last, 'Email': W.d.email, 'Phone / WhatsApp': W.d.phone, 'Age': W.d.age, 'Certification': W.d.cert,
      'Prerequisites confirmed': certNeeded(it) ? (W.d.prereq ? 'Yes' : 'No') : 'n/a',
      'Health flags': yes.length ? 'YES to: ' + yes.join('; ') + ' (doctor sign-off needed)' : 'None',
      'Emergency contact': W.ec.name + ' · ' + W.ec.phone, 'Heard about us': W.d.source || '-', 'Notes': W.d.notes || '-', 'Sent from': 'Freediving Brain app'
    };
    save(PROFILE, { first: W.d.first, last: W.d.last, email: W.d.email, phone: W.d.phone, age: W.d.age, cert: W.d.cert, ecName: W.ec.name, ecPhone: W.ec.phone });
    var days = W.kind === 'course' ? parseFloat(it.duration) || 1 : W.kind === 'bundle' ? (it.id === 'first-breath' ? 3.5 : it.id === 'depth-path' ? 5.5 : 10.5) : 1;
    var b = { ref: ref, kind: W.kind, id: W.id, title: bookTitle(), date: W.date, slot: W.slot, people: W.people, total: total, days: days, createdAt: new Date().toISOString(), fields: fields,
      subject: (it.application ? 'Instructor application' : 'New booking') + ' ' + ref + ' · ' + bookTitle() + ' · ' + W.d.first + ' ' + W.d.last };
    $('#wNext').disabled = true; $('#wNext').textContent = 'Sending…';
    submit(b).then(function () {
      try { sessionStorage.removeItem(DRAFT); } catch (e) { /* ignore */ }
      W = null; location.hash = '#/done/' + ref;
    });
  }

  VIEWS.done = function (r) {
    var b = bookings().filter(function (x) { return x.ref === r.a; })[0];
    if (!b) return VIEWS.bookings();
    var queued = b.status === 'queued';
    return {
      title: 'Request sent',
      html: '<div class="done"><div class="tick"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
        '<h1>' + (queued ? 'Saved, sending soon' : 'Request sent') + '</h1>' +
        '<p>' + (queued ? 'You seem to be offline. Your request is saved on this phone and will send automatically when you’re back online. To be safe, you can also send it on WhatsApp now.' : 'Thanks ' + esc(b.fields.Name.split(' ')[0]) + '! Shebl will confirm your ' + (b.kind === 'training' ? 'session' : 'dates and place') + ' within 24–48 hours. A copy is on its way to your inbox.') + '</p>' +
        '<div class="ref-big">' + esc(b.ref) + '</div></div>' +
        '<div class="list">' +
          '<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + wa(waText(b)) + '">' + ICON.wa + ' Send on WhatsApp too</a>' +
          (b.date ? '<button class="btn btn-ghost btn-block" id="addCal">Add to calendar (pending)</button>' : '') +
          '<a class="btn btn-primary btn-block" href="#/bookings">View my bookings</a></div>' +
        '<section class="section card card-pad"><h3>Before you come</h3><ul class="ticks"><li>Bring swimwear, a towel and your certification card if you have one</li><li>Avoid a heavy meal 2–3 hours before the water</li><li>No alcohol the night before; sleep well</li><li>We provide all freediving equipment</li></ul></section>',
      mount: function () { if ($('#addCal')) $('#addCal').onclick = function () { ics(b); }; }
    };
  };
  function waText(b) { return 'Hi Shebl! I just requested ' + b.title + (b.date ? ' for ' + niceDate(b.date) : '') + '. Ref ' + b.ref + '. Name: ' + (b.fields.Name || '') + '.'; }

  /* ───────────── my bookings ───────────── */
  function bookingCard(b) {
    var st = { sent: ['sent', 'Request sent'], sending: ['queued', 'Sending…'], queued: ['queued', 'Waiting for connection'], cancel: ['cancel', 'Cancellation requested'] }[b.status] || ['sent', b.status];
    if (b.kind === 'enquiry' && b.status === 'sent') st = ['sent', 'Enquiry sent'];
    return '<div class="card bk" data-ref="' + esc(b.ref) + '"><div class="bk-top"><div><h3>' + esc(b.title) + '</h3><div class="bk-ref">' + esc(b.ref) + '</div></div><span class="status ' + st[0] + '">' + st[1] + '</span></div>' +
      '<div class="chips">' + (b.date ? '<span class="chip">' + niceDate(b.date) + (b.slot ? ' · ' + cap(b.slot) : '') + '</span>' : '') + (b.people > 1 ? '<span class="chip">' + b.people + ' people</span>' : '') + (b.total ? '<span class="chip">' + eur(b.total) + '</span>' : '') + '</div>' +
      '<div class="bk-actions"><a href="' + wa(waText(b)) + '" target="_blank" rel="noopener">WhatsApp</a>' +
        (b.date && b.status !== 'cancel' ? '<button data-act="cal">Calendar</button>' : '') +
        (b.status === 'queued' ? '<button data-act="retry">Retry now</button>' : '') +
        (b.kind !== 'enquiry' && b.status === 'sent' ? '<button data-act="cancel">Request cancellation</button>' : '') +
        '<button data-act="del" aria-label="Remove from this phone">Remove</button></div></div>';
  }
  function bindBookingActions() {
    $$('.bk [data-act]').forEach(function (btn) {
      btn.onclick = function () {
        var ref = btn.closest('.bk').getAttribute('data-ref'), b = bookings().filter(function (x) { return x.ref === ref; })[0]; if (!b) return;
        var act = btn.getAttribute('data-act');
        if (act === 'cal') ics(b);
        if (act === 'retry') { btn.textContent = 'Sending…'; submit(b).then(function (ok) { toast(ok ? 'Sent ✓' : 'Still offline. We’ll keep trying.'); render(); }); }
        if (act === 'cancel' && confirm('Send a cancellation request for ' + b.title + '? Shebl will confirm by email or WhatsApp.')) {
          var c = { ref: b.ref, kind: b.kind, title: b.title, date: b.date, slot: b.slot, people: b.people, total: b.total, days: b.days, createdAt: b.createdAt, cancelled: true,
            fields: { 'Booking ref': b.ref, 'Request': 'CANCELLATION', 'Booking': b.title, 'Preferred date': b.date ? niceDate(b.date) : '-', 'Name': b.fields.Name, 'Email': b.fields.Email, 'Phone / WhatsApp': b.fields['Phone / WhatsApp'], 'Sent from': 'Freediving Brain app' },
            subject: 'Cancellation request ' + b.ref + ' · ' + b.title + ' · ' + b.fields.Name };
          submit(c).then(function (ok) { toast(ok ? 'Cancellation request sent' : 'Saved. Will send when online.'); render(); });
        }
        if (act === 'del' && confirm('Remove ' + b.ref + ' from this phone? This does not cancel it with the school.')) { setBookings(bookings().filter(function (x) { return x.ref !== ref; })); render(); }
      };
    });
  }
  VIEWS.bookings = function () {
    var list = bookings();
    if (!list.length) return { title: 'My trips', html: '<h1>My bookings</h1><div class="empty"><img src="icons/icon-192.png" alt=""><h2>No bookings yet</h2><p>Your course, training and trip requests will appear here.</p><a class="btn btn-primary" href="#/book">Book your first dive</a></div>' };
    var today = iso(new Date());
    var up = list.filter(function (b) { return !b.date || b.date >= today; }), past = list.filter(function (b) { return b.date && b.date < today; });
    return {
      title: 'My trips',
      html: '<h1>My bookings</h1><p class="muted">Saved on this phone. Shebl confirms every request by email or WhatsApp.</p>' +
        '<div class="list">' + up.map(bookingCard).join('') + '</div>' +
        (past.length ? '<section class="section"><h2>Past</h2><div class="list">' + past.map(bookingCard).join('') + '</div></section>' : ''),
      mount: bindBookingActions
    };
  };

  /* ───────────── enquiries (trips, teams, contact) ───────────── */
  VIEWS.enquire = function (r) {
    var type = r.a, trip = type === 'trip' ? find('trip', r.b) : null, prof = load(PROFILE, {});
    var cfg = {
      trip: { title: 'Register interest' + (trip ? ': ' + trip.name : ''), intro: 'Expedition dates go to the enquiry list first. Small groups fill quickly. No payment to enquire.',
        extra: '<label class="field"><span>Destination</span><select class="input" name="Destination">' + D.trips.map(function (t) { return '<option' + (trip && trip.id === t.id ? ' selected' : '') + '>' + esc(t.name + ' (' + t.where + ')') + '</option>'; }).join('') + '<option>Open to suggestions</option></select></label>' +
          '<label class="field"><span>Current level</span><select class="input" name="Level">' + D.certs.map(function (c) { return '<option' + (prof.cert === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>Travellers</span><input class="input" type="number" name="Travellers" value="1" min="1" max="12" inputmode="numeric"></label>' },
      teams: { title: 'Plan your team experience', intro: 'One-day team experiences and multi-day retreats. Tell us about your team and we’ll design the format.',
        extra: '<label class="field"><span>Company</span><input class="input" name="Company" required></label>' +
          '<div class="grid2"><label class="field"><span>Team size</span><input class="input" type="number" name="Team size" min="2" inputmode="numeric" required></label>' +
          '<label class="field"><span>Format</span><select class="input" name="Format"><option>Team Building Day (Barcelona)</option><option>Custom retreat</option><option>Not sure yet</option></select></label></div>' +
          '<label class="field"><span>Preferred dates <em>(optional)</em></span><input class="input" name="Preferred dates" placeholder="e.g. late March, a Friday"></label>' },
      contact: { title: 'Ask a question', intro: 'There’s no such thing as a stupid question before your first dive.', extra: '' }
    }[type] || null;
    if (!cfg) return VIEWS.more();
    return {
      title: cfg.title,
      html: '<h1>' + esc(cfg.title) + '</h1><p>' + esc(cfg.intro) + '</p><form id="eqForm" novalidate>' +
        '<div class="grid2"><label class="field"><span>Name</span><input class="input" name="Name" autocomplete="name" value="' + esc(((prof.first || '') + ' ' + (prof.last || '')).trim()) + '" required></label>' +
        '<label class="field"><span>Phone <em>(optional)</em></span><input class="input" name="Phone / WhatsApp" type="tel" inputmode="tel" value="' + esc(prof.phone || '') + '"></label></div>' +
        '<label class="field"><span>Email</span><input class="input" name="Email" type="email" autocomplete="email" inputmode="email" value="' + esc(prof.email || '') + '" required></label>' +
        cfg.extra +
        '<label class="field"><span>' + (type === 'contact' ? 'Your question' : 'Anything else: goals, timing, questions') + '</span><textarea class="input" name="Message"' + (type === 'contact' ? ' required' : '') + '></textarea></label>' +
        '<input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<button class="btn btn-primary btn-block" type="submit">Send</button></form>' +
        '<p class="muted" style="text-align:center;margin-top:16px">Prefer to chat?</p>' + contactButtons('Hi Freediving Brain! ' + (trip ? 'I’m interested in the ' + trip.name + ' trip.' : '')),
      mount: function () {
        $('#eqForm').onsubmit = function (e) {
          e.preventDefault(); var f = e.target; if (f._honey.value) return;
          var bad = $$('[required]', f).filter(function (i) { return !i.value.trim() || (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim())); });
          $$('.bad', f).forEach(function (n) { n.classList.remove('bad'); }); bad.forEach(function (i) { i.classList.add('bad'); });
          if (bad.length) { bad[0].focus(); toast('Please fill in the highlighted fields'); return; }
          var fields = { 'Type': cfg.title }; $$('input:not(.hp),select,textarea', f).forEach(function (i) { fields[i.name] = i.value; });
          fields['Sent from'] = 'Freediving Brain app';
          var ref = makeRef(); fields['Ref'] = ref;
          var b = { ref: ref, kind: 'enquiry', title: cfg.title, createdAt: new Date().toISOString(), fields: fields, subject: cfg.title + ' ' + ref + ' · ' + fields.Name };
          $('button[type=submit]', f).disabled = true; $('button[type=submit]', f).textContent = 'Sending…';
          submit(b).then(function (ok) { toast(ok ? 'Sent! We’ll be in touch within 48 hours.' : 'Saved. Will send when you’re online.'); location.hash = '#/bookings'; });
        };
      }
    };
  };

  /* ───────────── more / info ───────────── */
  VIEWS.more = function () {
    var m = function (href, icon, t, s, ext) { return '<a href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><svg viewBox="0 0 24 24">' + icon + '</svg><span>' + t + (s ? '<small>' + s + '</small>' : '') + '</span>' + ICON.chev + '</a>'; };
    return {
      title: 'More',
      html: '<h1>More</h1>' +
        '<div class="menu">' +
          m('#/about', '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 14.5a5 5 0 0 1 6.5 4.5"/>', 'Our story', 'Meet Shebl & Rimi') +
          m('#/faq', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01"/>', 'FAQ', 'Experience, safety, prices') +
          m('#/contact', '<path d="M4 5h16v12H8l-4 3z"/>', 'Contact', 'WhatsApp, email, Instagram') +
          m('#/explore?tab=teams', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>', 'Team building', 'Team days & retreats') +
        '</div>' +
        '<section class="section"><div class="menu">' +
          m('../index.html', '<path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/><circle cx="12" cy="12" r="9"/>', 'Full website', 'Blog, guides & learning') +
          m('../learn/', '<path d="M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM18 19v2"/>', 'Learn', 'Equalisation, safety, breath-hold') +
          m(B.instagram, '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>', 'Instagram', '@freediving_brain', true) +
          '<button id="shareApp"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg><span>Share the app<small>Send to a dive buddy</small></span>' + ICON.chev + '</button>' +
        '</div></section>' +
        '<section class="section"><div class="menu"><button id="resetProfile"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg><span>Clear my saved details<small>Name, email and phone used to prefill forms</small></span></button></div></section>' +
        '<p class="footer-note">© ' + new Date().getFullYear() + ' Freediving Brain · ' + esc(B.city) + ' · AIDA Certified School</p>',
      mount: function () {
        $('#shareApp').onclick = function () {
          var data = { title: 'Freediving Brain', text: 'Freediving courses & training in Barcelona', url: location.href.split('#')[0] };
          if (navigator.share) navigator.share(data).catch(function () {});
          else if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { toast('Link copied'); });
        };
        $('#resetProfile').onclick = function () { if (confirm('Clear your saved details from this phone?')) { try { localStorage.removeItem(PROFILE); } catch (e) { /* ignore */ } toast('Details cleared'); } };
      }
    };
  };

  VIEWS.about = function () {
    return {
      title: 'Our story',
      html: '<div class="detail-hero"><img src="../about-hero.webp" alt="Shebl and Rimi"></div><span class="eyebrow">Our story</span><h1>Met in the water. Built a school.</h1>' +
        '<p>It started in Dahab, on the Red Sea. We met in the water, fell in love, and built a freediving school. Now based in Barcelona, teaching, and running freediving trips.</p>' +
        '<div class="list">' + D.team.map(function (p) { return '<div class="card person"><div class="av">' + p.name[0] + '</div><div><h3>' + esc(p.name) + '</h3><span class="eyebrow" style="font-size:.7rem">' + esc(p.role) + '</span><p style="margin:0;font-size:.95rem">' + esc(p.bio) + '</p></div></div>'; }).join('') + '</div>' +
        '<section class="section"><h2>The method</h2><p>Freediving Brain applies the Mammalian Dive Response alongside structured breathwork and nervous-system regulation. Depth and breath-hold time are byproducts of mental calm, not willpower. It’s technical and science-based, and it runs through every level from AIDA 1.</p>' +
        '<a class="btn btn-ghost" href="../blog/mammalian-dive-response/">Read about the dive reflex</a></section>' +
        '<section class="section"><h2>Our global playgrounds</h2><ul class="ticks"><li>Egypt & Dahab: Shebl’s home water</li><li>Indonesia & Bali: drop-offs, wrecks, Komodo</li><li>Sri Lanka: depth, surf, elephants inland</li><li>The Canary Islands: deep volcanic water</li></ul></section>' +
        '<a class="btn btn-primary btn-block" href="#/book">Book with us</a>'
    };
  };

  VIEWS.faq = function () {
    return {
      title: 'FAQ',
      html: '<h1>Questions</h1><p>Everything you need to know before you dive in.</p>' +
        D.faq.map(function (g) { return '<section class="section"><span class="eyebrow">' + esc(g[0]) + '</span>' + g[1].map(function (q) { return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</section>'; }).join('') +
        '<div class="card card-pad"><h3>Still have a question?</h3><p>Reach out directly, no waiting.</p>' + contactButtons() + '</div>'
    };
  };

  VIEWS.contact = function () {
    return {
      title: 'Contact',
      html: '<h1>Contact</h1><p>Questions about courses, dates or trips? Shebl answers personally.</p>' +
        '<div class="menu">' +
          '<a href="' + wa('Hi Freediving Brain! ') + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.8A8 8 0 1 1 21 12z"/></svg><span>WhatsApp<small>' + B.whatsappPretty + '</small></span>' + ICON.chev + '</a>' +
          '<a href="tel:+' + B.whatsapp + '"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg><span>Call<small>' + B.whatsappPretty + '</small></span>' + ICON.chev + '</a>' +
          '<a href="mailto:' + B.email + '"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><span>Email<small>' + B.email + '</small></span>' + ICON.chev + '</a>' +
          '<a href="' + B.instagram + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg><span>Instagram<small>@freediving_brain</small></span>' + ICON.chev + '</a>' +
        '</div>' +
        '<section class="section"><a class="btn btn-primary btn-block" href="#/enquire/contact">Send a question in the app</a></section>' +
        '<section class="section card card-pad"><h3>Where we dive</h3><p style="margin:0">Pool sessions in Barcelona’s indoor pool; open water in the Mediterranean off Barcelona. Meeting points are sent with your confirmation.</p></section>'
    };
  };

  /* ───────────── install prompt + service worker ───────────── */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  $('#installBtn').onclick = function () { if (!deferred) return; deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; $('#installBtn').hidden = true; }); };
  window.addEventListener('appinstalled', function () { $('#installBtn').hidden = true; toast('Installed. Find Freediving Brain on your home screen.'); });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* app works without it */ }); });
  }

  render();
  updateDot();
  flushQueue();
})();
