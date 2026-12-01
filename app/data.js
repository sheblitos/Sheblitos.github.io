/* Barcelona Freedivers app: catalogue + brand data.
   Every price and description here is taken from the main site
   (courses/*, training.html, trips.html, team-building/, about.html, faq.html,
   breath-hold-course/). Update prices in ONE place: this file. */
window.FB = {
  brand: {
    name: 'Barcelona Freedivers',
    tagline: 'Calm first, depth follows.',
    city: 'Barcelona, Spain',
    whatsapp: '34603083325',
    whatsappPretty: '+34 603 083 325',
    email: 'hello@freedivingbrain.com',
    inbox: 'hello@freedivingbrain.com', // FormSubmit target used by the main site's booking form
    instagram: 'https://www.instagram.com/barcelona.freedivers/',
    site: 'https://barcelonafreedivers.com'
  },

  courses: [
    {
      id: 'beginner', kind: 'course', level: 'Beginner', name: 'Beginner', title: 'AIDA 1 + AIDA 2',
      price: 420, duration: '2.5 days', days: 2.5, format: 'Pool + sea', img: '../students-buoy-2.webp',
      prereq: 'No experience needed. Comfortable in the water.', needsCert: null, maxGroup: 6,
      blurb: 'Your first freediving course. From your first calm breath-hold in the pool to guided dives in the Mediterranean, with two AIDA certificates.',
      perk: 'Includes the online 7-Day Breath-Hold Course (worth €59), unlocked when your place is confirmed.',
      highlights: ['AIDA 1 + AIDA 2: two certificates', '2.5 days, pool first, then the sea', 'Guided open-water dives around 20 m', 'Small groups, all equipment included', 'Online prep included (worth €59)'],
      learn: ['Breathing and relaxation before every dive', 'Longer, calmer breath-holds in the pool', 'Equalisation: clear your ears comfortably as you go down', 'Finning and technique that save oxygen', 'Safety, rescue and the buddy system', 'Calm, guided open-water dives around 20 m'],
      plan: [['Day 1 · AIDA 1 in the pool', 'Breathing, relaxation and your first calm breath-holds. You feel the dive reflex and learn how freedivers keep each other safe.'],
             ['AIDA 2 · pool and theory', 'Equalisation, efficient finning, rescue and buddy skills, practised calmly in the pool.'],
             ['AIDA 2 · the Mediterranean', 'Guided open-water dives, building calmly towards around 20 m at your own pace.']]
    },
    {
      id: 'aida-3', kind: 'course', level: 'Intermediate', name: 'AIDA 3', title: 'Advanced Freediver',
      price: 460, duration: '3 days', days: 3, format: 'Pool + sea', img: '../commx-15.webp',
      prereq: 'AIDA 2 (or the Beginner course) or a recognised equivalent.', needsCert: 'AIDA 2', maxGroup: 4,
      blurb: 'Where freediving starts to feel different. Freefall, refined equalisation, and how relaxation and attention change as dives get deeper, to ~30 m.',
      highlights: ['3 days, pool + sea', 'Depth to ~30 m', 'Small groups, all equipment included', 'AIDA 3 certification'],
      learn: ['Freefall and depth technique', 'Advanced equalisation', 'Pool performance development', 'Rescue and safety refinement', 'Mental performance protocol']
    },
    {
      id: 'aida-4', kind: 'course', level: 'Advanced · Master', name: 'AIDA 4', title: 'Master Freediver',
      price: 575, duration: '4 days', days: 4, format: 'Pool + sea', img: '../c2s-sea.webp',
      prereq: 'AIDA 3 and a current first aid certificate.', needsCert: 'AIDA 3 + first aid', maxGroup: 3,
      blurb: 'The Master Freediver level. Advanced rescue, deeper technique to ~40 m, and how to coach your own progression intelligently.',
      highlights: ['4 days, pool + sea', 'Depth to ~40 m', 'Small groups, all equipment included', 'AIDA 4 certification'],
      learn: ['Advanced depth development', 'Advanced rescue and safety', 'Equalisation and deep-dive strategy', 'Self-coaching and training planning', 'Pool and open-water performance']
    },
    {
      id: 'instructor', kind: 'course', level: 'Instructor', name: 'AIDA Instructor', title: 'Instructor Course',
      price: 1500, duration: '10–21 days', days: 10, format: 'Pool + sea', img: '../instructor-students.webp',
      prereq: 'The AIDA instructor prerequisites. Places by application.', needsCert: 'AIDA 4', application: true, maxGroup: 3,
      blurb: 'From doing to teaching. A small-cohort instructor pathway, max 3 candidates, mentored by AIDA Instructor Trainer Shebl.',
      highlights: ['10–21 day mentored programme', 'Max 3 candidates', 'Supervised teaching practice', 'AIDA Instructor certification'],
      learn: ['Teaching AIDA 1–3 skills and theory', 'AIDA standards and course structure', 'Safety leadership and problem solving', 'Feedback and instructor development', 'Mentoring with AIDA Instructor Trainer Shebl']
    }
  ],

  online: {
    name: '7-Day Breath-Hold Course', price: 29, was: 59, url: '../breath-hold-course/', img: '../course-1.webp',
    blurb: 'Online, from home, 20 minutes a day. Breathing, relaxation, calm breath-holds and dry equalisation. Finish Day 7 and get €50 off your course in Barcelona (valid 6 months).',
    freeWith: 'Free with the Beginner course'
  },

  training: [
    { id: 'pool', kind: 'training', name: 'Pool', title: 'Pool training', length: '~1.5 h', img: '../tr-pool.webp',
      blurb: 'Static and dynamic in Barcelona’s indoor pool. A controlled environment with full focus on technique and breath.',
      focus: ['Barcelona indoor pool', 'Static or dynamic, your choice', 'All certified levels welcome', 'Guided by Shebl'],
      options: [{ id: 'single', label: 'Single session', sessions: 1, price: 48 }] },
    { id: 'sea', kind: 'training', name: 'Open water', title: 'Mediterranean sessions', length: '~2 h', img: '../tr-openwater.webp',
      blurb: 'Buoy, line and open sea: depth repetitions, technique and the mental work of the real environment.',
      focus: ['Mediterranean, buoy + line', 'All certified levels welcome', 'Safety lanyard included', 'Shebl in the water with you'],
      options: [{ id: 'single', label: 'Single session', sessions: 1, price: 72 }] }
  ],

  trips: [
    { id: 'dahab', name: 'Dahab', where: 'Red Sea · Egypt', img: '../dhj-hero.webp',
      blurb: 'The Blue Hole, Ras Mohammed and the Sinai desert. 7 days of freediving in the Red Sea.',
      stops: [['The Lighthouse', 'The warm-up: easy shore access for every level and a reef shelf full of life.'],
              ['The Blue Hole & The Bells', 'Huge coral walls and the iconic Bells arch.'],
              ['Ras Mohammed', 'A full day at one of the best dive sites in the world.'],
              ['Saint Catherine & Mount Moses', 'A night hike to sunrise at the summit.']] },
    { id: 'indonesia', name: 'Indonesia', where: 'Bali to Labuan Bajo', img: '../blj-hero.webp',
      blurb: 'Ubud, Amed, Gili Air and a 4-day liveaboard to Komodo.',
      stops: [['Ubud', 'Temples, rice terraces and morning markets.'],
              ['Amed', 'Freediving on the quiet northeast coast, near the USAT Liberty wreck.'],
              ['Gili Air', 'A car-free island. Turtles on every dive.'],
              ['The liveaboard', 'Four days aboard through the richest water of the trip.'],
              ['Komodo & Labuan Bajo', 'Padar at sunrise, Pink Beach and Komodo dragons.']] },
    { id: 'sri-lanka', name: 'Sri Lanka', where: 'Mirissa · south coast', img: '../slj-hero.webp',
      blurb: 'Mirissa, south-coast surf, Yala, Ella and Sigiriya, with a private driver.',
      stops: [['Mirissa & the south coast', 'Freediving, whale watching and a surf lesson.'],
              ['Yala', 'A dawn safari: leopards and elephants.'],
              ['Ella', 'Nine Arch Bridge, waterfall hikes and the hill-country train.'],
              ['Sigiriya', 'The rock fortress, climbed at first light.']] }
  ],

  tripIncludes: ['Guided freediving with Shebl', 'All dive equipment', 'Accommodation coordination', 'A small group of ocean lovers'],

  team: [
    { name: 'Shebl', role: 'Founder · AIDA Instructor Trainer & Judge', img: '../shebl.webp',
      bio: 'An AIDA Instructor Trainer, the highest teaching level in AIDA. Shebl teaches every level, from beginner to instructor, and has certified more than 160 freedivers. Freediving since 2021 and teaching since 2022, he spent five years in Dahab before bringing Barcelona Freedivers to Barcelona.' },
    { name: 'Rimi', role: 'Assistant Instructor · AIDA Judge · Trips', img: '../rimi.webp',
      bio: 'An Architect and Product Design Lead by profession, Rimi is the first and deepest Iraqi female freediver. She has lived in six countries, explored more than 45, and is the architect behind every Barcelona Freedivers trip.' }
  ],

  faq: [
    ['Getting started', [
      ['Do I need experience to start?', 'None at all. The Beginner course (AIDA 1 + AIDA 2) is designed for complete beginners: you only need basic comfort in water. All equipment is provided, in small groups with personal attention.'],
      ['I can barely hold my breath for 30 seconds. Can I still do this?', 'Yes, and that’s exactly where most students start. The urge to breathe is triggered by CO₂, not lack of oxygen, and your mind can learn to work with it. By the end of the first pool session most students hold well over two minutes.'],
      ['Is freediving safe?', 'Yes, when it’s taught properly. Every session is supervised by an AIDA Instructor Trainer, in small groups, with strict buddy and safety rules from day one. We teach you to never dive alone.']]],
    ['Courses', [
      ['How long does each course take?', 'Beginner (AIDA 1 + AIDA 2): 2.5 days. AIDA 3: 3 days. AIDA 4: 4 days. Instructor: 10 to 21 days. All include equipment and AIDA certification on completion.'],
      ['How deep do you dive?', 'The Beginner course works towards around 20 m, AIDA 3 around 30 m and AIDA 4 around 40 m. Depth is always a consequence of calm, never the goal itself.'],
      ['Can I book AIDA 1 or AIDA 2 on its own?', 'No. AIDA 1 and AIDA 2 are always taught together as the Beginner course, so you learn in the right order: pool first, then the sea.'],
      ['I have a certificate from another school. Can I continue here?', 'Yes. AIDA certificates are recognised worldwide and do not expire, so you start from your next level. Certified freedivers can also join training sessions.']]],
    ['Prices & booking', [
      ['How much do courses cost?', 'Beginner (AIDA 1 + AIDA 2) €420 · AIDA 3 €460 · AIDA 4 €575 · Instructor €1,500. All equipment is included. Training: pool €48, open water €72 per session.'],
      ['How does booking in the app work?', 'Choose what you’d like to do and your preferred dates, then send the request. We reply within 48 hours to confirm dates, your place and payment details. No payment is taken in the app.'],
      ['I did the online breath-hold course. Do I get a discount?', 'Yes. Finish all 7 days and you get a €50 code for your course, valid for 6 months. Add it in the booking form.'],
      ['When are the course dates?', 'Courses run throughout the year in Barcelona. Tell us your preferred dates and we’ll confirm the next available ones.']]],
    ['Our method', [
      ['What is the Barcelona Freedivers method?', 'It uses the mammalian dive response, the body’s built-in reaction to immersion, together with structured breathing and nervous-system regulation. Depth and breath-hold time are by-products of calm, not willpower.']]]
  ],

  // Standard freediving health self-check. The official AIDA medical statement is signed at the course.
  health: [
    'Heart condition, heart surgery or chest pain',
    'Asthma, lung disease or a collapsed lung',
    'Epilepsy, seizures, fainting or blackouts',
    'Ear or sinus problems, or ear surgery',
    'High blood pressure or diabetes',
    'Surgery or serious illness in the last 12 months',
    'Pregnant, or might be pregnant',
    'Taking prescription medication (other than birth control)'
  ],

  certs: ['No certification yet', 'AIDA 1', 'AIDA 2', 'AIDA 3', 'AIDA 4', 'AIDA Instructor', 'SSI Level 1', 'SSI Level 2', 'SSI Level 3', 'CMAS ★', 'CMAS ★★', 'CMAS ★★★', 'PADI Freediver', 'PADI Advanced/Master', 'Other recognised certification']
};
