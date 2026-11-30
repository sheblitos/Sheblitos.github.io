/* Freediving Brain app: catalogue + brand data.
   Every price and description here is taken from the main site
   (packages.html, training.html, expeditions.html, about.html, faq.html).
   Update prices in ONE place: this file. */
window.FB = {
  brand: {
    name: 'Freediving Brain',
    tagline: 'Master your Mind. Depth will Follow.',
    city: 'Barcelona, Spain',
    whatsapp: '34603083325',
    whatsappPretty: '+34 603 083 325',
    email: 'shebl@freedivingbrain.com',
    inbox: 'hello@freedivingbrain.com', // FormSubmit target used by the main site
    instagram: 'https://www.instagram.com/freediving_brain/',
    site: 'https://freedivingbrain.com'
  },

  courses: [
    {
      id: 'aida-1', kind: 'course', level: 'Entry', name: 'AIDA 1', title: 'Introduction to Freediving',
      price: 145, duration: '1 day', format: 'Pool only', img: '../course-1.webp',
      prereq: 'No experience needed. Basic comfort in water.', maxGroup: 6, needsCert: null,
      blurb: 'Your first guided breath-hold and the dive reflex, in the pool.',
      highlights: ['1 full day, theory and pool', 'Indoor pool, Barcelona', 'Small group, personal attention', 'All equipment provided', 'AIDA 1 certificate included'],
      learn: ['The Mammalian Dive Response', 'Breathwork and pre-dive relaxation protocol', 'Safe static apnea in the pool', 'Buddy system and safety fundamentals', 'Why the mind is the limit, and how to change that']
    },
    {
      id: 'aida-2', kind: 'course', level: 'Foundational', name: 'AIDA 2', title: 'Freediver',
      price: 360, duration: '2.5 days', format: 'Pool + Mediterranean', img: '../course-2.webp',
      prereq: 'No prior certification needed.', maxGroup: 6, needsCert: null,
      blurb: 'Your first real open-water dives to ~20m, calm and in control.',
      highlights: ['2.5 days, pool and open water', 'Maximum 6 students', 'Mediterranean open-water dives', 'AIDA 2 certificate, 20m depth'],
      learn: ['Static and dynamic apnea pool disciplines', 'Constant weight freediving to 20m', 'Equalization technique and freefall', 'Rescue breathing and buddy procedures', 'The mental game at depth, first contact']
    },
    {
      id: 'aida-3', kind: 'course', level: 'Advanced', name: 'AIDA 3', title: 'Advanced Freediver',
      price: 430, duration: '3 days', format: 'Pool + Mediterranean', img: '../course-3.webp',
      prereq: 'AIDA 2 (or equivalent) required.', maxGroup: 4, needsCert: 'AIDA 2',
      blurb: 'Freefall to ~30m and the mental game that quietly unlocks depth.',
      highlights: ['3 intensive days', 'Maximum 4 students', '20–30m depth, first freefall', 'AIDA 3 certificate'],
      learn: ['CO₂ & O₂ tables · static 2:45 & dynamic 55m', 'Constant weight to 20–30m with freefall', 'Mouthfill equalization introduction', 'Complete Freediving Brain mental protocol', 'Nervous-system regulation at depth']
    },
    {
      id: 'aida-4', kind: 'course', level: 'Performance', name: 'AIDA 4', title: 'Master Freediver',
      price: 575, duration: '4 days', format: 'Pool + Mediterranean', img: '../course-4.webp',
      prereq: 'AIDA 3 and a valid EFR certification required.', maxGroup: 3, needsCert: 'AIDA 3 + EFR',
      blurb: 'Deep freediving to ~40m, advanced rescue, and self-directed training.',
      highlights: ['4 days, intensive personal coaching', 'Maximum 3 students', '38m depth · 3:30 static · 75m dynamic', 'AIDA 4 certificate'],
      learn: ['Full mouthfill equalization mastery', 'FRC dives and lung packing techniques', 'Deep rescue and emergency protocols', 'Decompression and narcosis awareness', 'Personalised depth and performance coaching']
    },
    {
      id: 'instructor', kind: 'course', level: 'Professional', name: 'AIDA Instructor', title: 'Instructor Course',
      price: 1440, duration: '10–21 days', format: 'Pool + Mediterranean', img: '../course-5.webp',
      prereq: 'By application. Arrive meeting the standards: STA 4–5 min, CWT/FIM 40–50m. Mandatory pre-course assessment.',
      maxGroup: 3, needsCert: 'AIDA 4', application: true,
      blurb: 'Become a certified AIDA instructor. Max 3 candidates, mentored end to end by Shebl.',
      highlights: ['10–21 days, flexible, assessment-based', 'Maximum 3 candidates', 'AIDA Instructor certification', 'Taught personally by an AIDA Instructor Trainer'],
      learn: ['Teaching AIDA 1–3', 'Standards & safety mastery', 'Supervised teaching practice', 'The Freediving Brain mental methodology']
    }
  ],

  bundles: [
    { id: 'first-breath', kind: 'bundle', name: 'First Breath', title: 'AIDA 1 + AIDA 2', price: 445, was: 505, img: '../c2s-pool.webp',
      blurb: 'From zero to your first real open-water dives. The perfect way in for complete beginners.', needsCert: null,
      highlights: ['AIDA 1, pool fundamentals', 'AIDA 2, open water to ~20m', 'All theory, app & materials', 'Both AIDA certification cards'] },
    { id: 'depth-path', kind: 'bundle', name: 'Depth Path', title: 'AIDA 2 + AIDA 3', price: 710, was: 790, popular: true, img: '../c2s-sea.webp',
      blurb: 'From your first dives to true freefall, and the mental game that quietly unlocks depth.', needsCert: null,
      highlights: ['AIDA 2, open water to ~20m', 'AIDA 3, freefall to ~30m', 'Freediving Brain mental protocol', 'Both AIDA certification cards'] },
    { id: 'full-pathway', kind: 'bundle', name: 'Full Pathway', title: 'AIDA 1 → AIDA 4', price: 1310, was: 1510, img: '../hero-surface.webp',
      blurb: 'The complete journey, beginner to advanced freediver. Best overall value, one cohort.', needsCert: null,
      highlights: ['AIDA 1, 2, 3 & 4', 'Pool + open water to ~40m', 'Full mental performance method', 'Priority cohort placement'] }
  ],

  training: [
    { id: 'sea', kind: 'training', name: 'Open water', title: 'Mediterranean Sessions', length: '~2h', img: '../c2s-sea.webp',
      blurb: 'Buoy, line, and open sea. Depth repetitions, technique refinement, and the mental work of being in the real environment.',
      focus: ['Equalization and descent timing', 'Freefall and line technique', 'Finning efficiency', 'Turn technique and recovery', 'Mental routines and relaxation'],
      options: [ { id: 'single', label: 'Single session', sessions: 1, price: 72 },
                 { id: 'pack3', label: 'Pack · 3 sessions', sessions: 3, price: 198, save: 18 },
                 { id: 'pack6', label: 'Pack · 6 sessions', sessions: 6, price: 360, save: 72 } ] },
    { id: 'pool', kind: 'training', name: 'Pool', title: 'Pool Training', length: '~1.5h', img: '../pool-coaching-session.webp',
      blurb: 'Static breath holds and dynamic sessions in Barcelona’s indoor pool. Static, dynamic, or a mix depending on your goals.',
      focus: ['Relaxation and pre-dive routine', 'Static and dynamic technique', 'CO₂ awareness without hyperventilation', 'Efficient movement and pacing', 'Surface protocol and active buddying'],
      options: [ { id: 'single', label: 'Single session', sessions: 1, price: 48 },
                 { id: 'pack3', label: 'Pack · 3 sessions', sessions: 3, price: 129, save: 15 },
                 { id: 'pack6', label: 'Pack · 6 sessions', sessions: 6, price: 240, save: 48 } ] }
  ],

  trips: [
    { id: 'dahab', name: 'Dahab', where: 'Red Sea · Egypt', img: '../card-dahab.webp',
      quote: 'The Blue Hole. The Desert. The Beginning.',
      blurb: 'A laid-back Sinai town: the Red Sea at 24°C year-round, and the Blue Hole dropping past 90m just offshore.',
      stops: [['The Lighthouse', 'The warm-up: easy shore access for every level and a reef shelf full of life.'],
              ['The Blue Hole & The Bells', 'Huge coral walls and the iconic Bells arch at 25–28m.'],
              ['Ras Mohamed', 'A full day at the Shark Observatory, the Yolanda wreck and screensaver coral walls.'],
              ['Saint Catherine & Mount Moses', 'A night hike to sunrise at the summit, and the monastery below.']] },
    { id: 'indonesia', name: 'Indonesia', where: 'Bali to Flores', img: '../card-bali.webp',
      quote: 'A journey across the Indonesian archipelago.',
      blurb: 'Ubud temples, world-class freediving, and a 4-day liveaboard where manta encounters may be possible, ending at Komodo.',
      stops: [['Ubud', 'Temples, rice terraces, morning markets and good food.'],
              ['Amed', 'Freediving with Ocean Prana Bali, ten minutes from the USAT Liberty wreck.'],
              ['Gili Air', 'Car-free island diving with Pacific Freedive Academy. Turtles on every dive.'],
              ['The liveaboard', 'Four days aboard through the richest water of the trip.'],
              ['Komodo & Labuan Bajo', 'Padar at sunrise, Pink Beach, and Komodo dragons on Rinca.']] },
    { id: 'sri-lanka', name: 'Sri Lanka', where: 'Whale watching · Mirissa', img: '../card-srilanka.webp',
      quote: 'The itinerary has a shape. The road has room.',
      blurb: 'Whale watching off Mirissa, south-coast surf, leopards in Yala and tea country at Ella. A private driver handles everything.',
      stops: [['Mirissa & the south coast', 'Freediving, a whale-watching boat and a surf lesson.'],
              ['Yala', 'Dawn safari in an open jeep: leopards, elephants and sloth bears.'],
              ['Ella', 'Nine Arch Bridge, waterfall hikes and the slow blue train.'],
              ['Nuwara Eliya', 'Tea estates at altitude.'],
              ['Sigiriya', 'The rock fortress climbed at first light.']] }
  ],

  tripIncludes: ['Guided freediving, Shebl in the water on every dive', 'All dive equipment: wetsuits, fins, masks, weights, lines', 'Accommodation coordination at every stop', 'A small group, led by Shebl & Rimi'],

  team: [
    { name: 'Shebl', role: 'Founder & Head Instructor Trainer', img: '../about-hero.webp',
      bio: 'An AIDA Instructor Trainer, the highest teaching level in AIDA. Shebl teaches every level, from beginner courses to the Instructor Course, and has certified more than 160 freedivers. He is also an AIDA Freediving Judge. Five years in Dahab before bringing Freediving Brain to Barcelona.' },
    { name: 'Rimi', role: 'Assistant Instructor, AIDA Judge & Trip Organiser',
      bio: 'An Architect and Product Design Lead by profession, Rimi is the first and deepest Iraqi female freediver. She has lived in six countries, explored more than 45, and is the architect behind every Freediving Brain trip.' }
  ],

  faq: [
    ['Getting started', [
      ['Do I need experience to start?', 'None at all. The only requirement for AIDA 1 is basic comfort in water. AIDA 1 is designed for complete beginners and runs for one full day of theory and pool sessions. All equipment is provided.'],
      ['I can barely hold my breath for 30 seconds. Can I still do this?', 'Yes, and that’s exactly where most students start. The urge to breathe is triggered by CO₂ build-up, not lack of oxygen. By the end of the first pool session most students hold well over two minutes. You don’t need lung capacity, you need the right method.'],
      ['Is freediving safe?', 'Freediving is safe when practised with proper training, a qualified buddy and the right protocols, all covered from AIDA 1. Every session is supervised by an AIDA Instructor Trainer. We never dive alone, and we teach you to never dive alone either.']]],
    ['Courses', [
      ['What is an AIDA freediving course?', 'An internationally recognised certification covering breath-hold technique, safety, equalisation and the mental game. Freediving Brain offers AIDA 1 to AIDA 4 and the Instructor Course, taught across Barcelona’s indoor pool and the Mediterranean.'],
      ['Are AIDA certifications internationally recognised?', 'Yes. They are accepted at dive sites, liveaboards and schools worldwide, issued through AIDA International, and they do not expire.'],
      ['I already have an AIDA certification from another school. Can I continue here?', 'Absolutely. Your certification transfers directly: hold AIDA 2 and you can start AIDA 3. Certified freedivers can also book pool and open-water training sessions.']]],
    ['Booking', [
      ['How does booking in the app work?', 'Pick a course, bundle or training session, choose your preferred dates and send the request. Shebl confirms the date, your place and payment details by email or WhatsApp, usually within 24–48 hours. No payment is taken in the app.'],
      ['Is equipment included?', 'Yes. All equipment is included in every course price.'],
      ['When are the course dates?', 'Course dates are released throughout the year. Tell us your preferred dates when you book and we’ll match you with the next available group, or arrange a suitable training period.']]],
    ['The method', [
      ['What is the Freediving Brain methodology?', 'It applies the Mammalian Dive Response alongside structured breathwork and nervous-system regulation. Depth and breath-hold time are byproducts of mental calm, not willpower. It is a technical, science-based system, and it runs through every level from AIDA 1.']]]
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
