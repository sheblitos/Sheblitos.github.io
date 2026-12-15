#!/usr/bin/env python3
"""Step 5: new homepage (short, facts first, beginners in Barcelona, one CTA).
Writes index.html; run tools/rebrand.py afterwards for the shared header/footer."""
import json, os
from PIL import Image
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = 'https://barcelonafreedivers.com'

import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import pic

COURSES = [
    ('Beginner', 'AIDA 1 + AIDA 2', '2.5 days · pool + sea · no experience needed', '€420', '/courses/beginners', 'beginners'),
    ('Intermediate', 'AIDA 3', '3 days · pool + sea · to ~30 m', '€500', '/courses/aida-3', 'aida-3'),
    ('Advanced · Master', 'AIDA 4', '4 days · pool + sea · to ~40 m', '€650', '/courses/aida-4', 'aida-4'),
    ('Instructor', 'AIDA Instructor', '10–21 days · max 3 candidates', '€1,700', '/courses/aida-instructor', 'instructor'),
]
FAQ = [
    ('What is Barcelona Freedivers?', 'Barcelona Freedivers is a freediving school in Barcelona, Spain. We teach AIDA courses from complete beginner to instructor, run training sessions for certified freedivers, winter freediving trips and team days. The school was founded by Abdelrahman Shebl, AIDA Instructor Trainer and Judge, and was previously called Freediving Brain.'),
    ('How much is a freediving course in Barcelona?', 'At Barcelona Freedivers the Beginner course (AIDA 1 + AIDA 2, 2.5 days) costs €420. AIDA 3 is €500, AIDA 4 is €650 and the AIDA Instructor course is €1,700. Everything is included: equipment, pool and sea sessions, insurance and the AIDA certificate, with no extra fees.'),
    ('Do I need any experience?', 'No. The Beginner course is made for complete beginners. You only need to be comfortable in the water.'),
    ('Is freediving safe?', 'Yes, when it is taught properly. Every session is led by an AIDA Instructor Trainer, in small groups, with strict buddy and safety rules from day one.'),
    ('Where do the courses take place?', 'In Barcelona: pool sessions first, then open-water dives in the Mediterranean.'),
    ('Are there any extra costs?', 'No. The price includes everything: all equipment, pool and sea sessions, insurance, course materials and your AIDA certificate. You only bring a swimsuit and a towel.'),
]

ladder = ''.join(
    f'<a class="bf-level" href="{href}"><span class="bf-level-n">{i}</span><span class="bf-level-name">{name}</span>'
    f'<span class="bf-level-aida">{aida}</span><span class="bf-level-meta">{meta}</span><span class="bf-level-price">{price}</span>'
    f'<span class="bf-level-link">Course details →</span></a>'
    for i, (name, aida, meta, price, href, _) in enumerate(COURSES, 1))
faq_html = ''.join(f'<details class="bf-faq-item"><summary>{q}</summary><p>{a}</p></details>' for q, a in FAQ)

ORG = URL + '/#organization'
ld = [
    {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": URL + "/#website", "url": URL + "/", "name": "Barcelona Freedivers",
         "alternateName": ["BarcelonaFreedivers", "Barcelona Freedivers school"], "inLanguage": "en", "publisher": {"@id": ORG}},
        {"@type": ["SportsActivityLocation", "EducationalOrganization"], "@id": ORG, "name": "Barcelona Freedivers",
         "alternateName": ["Freediving Brain", "BarcelonaFreedivers"],
         "description": "Barcelona Freedivers is a freediving school in Barcelona, Spain, teaching AIDA courses from beginner to instructor in the pool and the Mediterranean, plus training for certified freedivers, winter freediving trips and team days.",
         "url": URL + "/", "logo": {"@type": "ImageObject", "url": URL + "/logo-full.png"}, "image": URL + "/og-image.jpg",
         "telephone": "+34603083325", "email": "hello@barcelonafreedivers.com", "priceRange": "€€",
         "address": {"@type": "PostalAddress", "addressLocality": "Barcelona", "addressRegion": "Catalonia", "addressCountry": "ES"},
         "areaServed": [{"@type": "City", "name": "Barcelona"}, {"@type": "AdministrativeArea", "name": "Catalonia"}],
         "sport": "Freediving",
         "knowsAbout": ["Freediving", "Apnea", "AIDA freediving courses", "Breath-hold training", "Equalization", "Freediving safety"],
         "founder": {"@id": URL + "/about/shebl#person"},
         "sameAs": ["https://www.instagram.com/freediving_brain/"],
         "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Freediving courses in Barcelona", "itemListElement": [
             {"@type": "Offer", "price": p.replace('€', '').replace(',', ''), "priceCurrency": "EUR", "url": URL + h,
              "itemOffered": {"@type": "Course", "name": f"{n} freediving course ({a})", "description": d,
                              "provider": {"@id": ORG}}}
             for n, a, d, p, h, _ in COURSES]}},
        {"@type": "Person", "@id": URL + "/about/shebl#person", "name": "Abdelrahman Shebl", "alternateName": "Shebl",
         "jobTitle": "AIDA Instructor Trainer & Judge", "url": URL + "/about/shebl", "worksFor": {"@id": ORG}},
    ]},
    {"@context": "https://schema.org", "@type": "FAQPage",
     "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]},
]

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-VR5PT4F97R"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag('js',new Date());gtag('config','G-VR5PT4F97R');</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="google-site-verification" content="pM-Q4COXMF1RaXnDa1TjGoto4Wmm2b0T_fFWu_de0FQ" />
<title>Barcelona Freedivers | Freediving School &amp; AIDA Courses in Barcelona</title>
<meta name="description" content="Barcelona Freedivers is a freediving school in Barcelona: AIDA courses from beginner to instructor, in the pool and the sea. Beginner course (AIDA 1 + 2) €420.">
<link rel="canonical" href="{URL}/">
<meta property="og:type" content="website">
<meta property="og:url" content="{URL}/">
<meta property="og:title" content="Barcelona Freedivers | Freediving School &amp; AIDA Courses in Barcelona">
<meta property="og:description" content="AIDA freediving courses from beginner to instructor, in the pool and the Mediterranean. Small groups, everything included.">
<meta property="og:image" content="{URL}/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="image" type="image/avif" href="/commx-21-m.avif" media="(max-width:760px)"><link rel="preload" as="image" type="image/avif" href="/commx-21.avif" media="(min-width:761px)">
<link rel="stylesheet" href="/type-system.css?v=5">
{''.join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + '</script>' for x in ld)}
</head>
<body class="bf-home">

<!-- HERO -->
<section class="bf-hero photo-hero">
  {pic('commx-21', 'Two freedivers descending together along the line', 'bf-hero-img', 'center 40%', eager=True)}
  <div class="bf-hero-inner">
    <p class="bf-eyebrow">Barcelona Freedivers · AIDA freediving school</p>
    <h1>Learn to freedive<br><em>in Barcelona.</em></h1>
    <p class="bf-hero-lead">Calm, small-group AIDA courses in the pool and the Mediterranean. No experience needed.</p>
    <div class="bf-actions"><a href="/book?for=beginners" class="bf-btn">Book now</a><a href="/courses" class="bf-btn bf-btn-ghost">See all courses</a></div>
  </div>
</section>

<!-- BEGINNER COURSE -->
<section class="bf-sec">
  <div class="bf-wrap bf-split">
    <div>
      <p class="bf-eyebrow">Start here</p>
      <h2>Your first freediving experience</h2>
      <p class="bf-lead">AIDA 1 and AIDA 2 in one course: pool first, then the sea. You leave with two AIDA certificates and the calm to keep going.</p>
      <ol class="bf-steps">
        <li><b>Day 1 · Pool</b><span>Breathing, relaxation and your first calm breath-holds.</span></li>
        <li><b>Technique &amp; safety</b><span>Equalisation, finning, rescue and buddy skills.</span></li>
        <li><b>The Mediterranean</b><span>Guided open-water dives, building towards around 20 m.</span></li>
      </ol>
      <p class="bf-price-line"><strong>€420</strong> · 2.5 days · everything included, no extra fees</p>
      <div class="bf-actions"><a href="/book?for=beginners" class="bf-btn">Book now</a><a href="/courses/beginners" class="bf-link">Course details →</a></div>
    </div>
    <div class="bf-photo-stack">
      {pic('students-buoy-openwater', 'Students smiling at the buoy in open water', 'bf-photo-main', 'center 40%')}
      {pic('c2s-pool', 'Two divers practising in the pool', 'bf-photo-sub')}
    </div>
  </div>
</section>

<!-- LEVELS -->
<section class="bf-sec bf-sec-alt">
  <div class="bf-wrap">
    <p class="bf-eyebrow">Courses</p>
    <h2>From beginner to instructor</h2>
    <p class="bf-lead">Four AIDA levels, taught with the same calm, mind-first method.</p>
    <div class="bf-levels bf-swipe">{ladder}</div>
  </div>
</section>

<!-- MORE -->
<section class="bf-sec">
  <div class="bf-wrap">
    <p class="bf-eyebrow">More with us</p>
    <h2>Keep diving after your course</h2>
    <div class="bf-cards bf-swipe">
      <a class="bf-card" href="/training">{pic('tr-pool', 'Pool training session', 'bf-card-img')}<span class="bf-card-body"><b>Training</b><span>Pool and open-water sessions for certified freedivers.</span><em>From €48 per session</em></span></a>
      <a class="bf-card" href="/trips">{pic('dhj-hero', 'Dahab coastline from above', 'bf-card-img', 'center 50%')}<span class="bf-card-body"><b>Winter trips</b><span>Dahab, Sri Lanka and Indonesia, led by Shebl &amp; Rimi.</span><em>Dates announced soon</em></span></a>
      <a class="bf-card" href="/team-building">{pic('tb-corporate-team', 'A team smiling together in the water', 'bf-card-img', 'center 45%')}<span class="bf-card-body"><b>Teams</b><span>Team days and retreats for companies.</span><em>Price on request</em></span></a>
    </div>
  </div>
</section>

<!-- INSTRUCTORS -->
<section class="bf-sec bf-sec-alt">
  <div class="bf-wrap">
    <p class="bf-eyebrow">Your instructors</p>
    <h2>Taught by Shebl &amp; Rimi</h2>
    <div class="bf-people bf-swipe">
      <a class="bf-person" href="/about/shebl">{pic('shebl', 'Shebl', 'bf-person-img')}<span><b>Shebl</b><em>AIDA Instructor Trainer &amp; Judge · Founder</em><span>Freediving since 2021 and teaching since 2022. He teaches every level, from beginner to instructor, and has certified more than 160 freedivers.</span></span></a>
      <a class="bf-person" href="/about">{pic('rimi', 'Rimi', 'bf-person-img', 'center 25%')}<span><b>Rimi</b><em>Assistant Instructor &amp; AIDA Judge</em><span>The first and deepest Iraqi female freediver, and the architect behind every Barcelona Freedivers trip.</span></span></a>
    </div>
    <p class="bf-more"><a href="/about" class="bf-link">Our story →</a></p>
  </div>
</section>

<!-- FAQ -->
<section class="bf-sec">
  <div class="bf-wrap bf-narrow">
    <p class="bf-eyebrow">Good to know</p>
    <h2>Questions before you start</h2>
    <div class="bf-faq">{faq_html}</div>
    <p class="bf-more"><a href="/faq" class="bf-link">All questions →</a> &nbsp; <a href="/learn/freediving-barcelona" class="bf-link">Guide: freediving in Barcelona →</a></p>
  </div>
</section>

<!-- BF:BOOK -->
<section class="bf-book" id="book">
  <div class="bf-book-inner">
    <p class="bf-book-eyebrow">Ready to start?</p>
    <h2>Book your first freediving course</h2>
    <p>Tell us when you would like to come. We confirm dates within 48 hours.</p>
    <a href="/book?for=beginners" class="bf-btn">Book now</a>
    <p class="bf-book-alt">Prefer to talk first? <a href="https://wa.me/34603083325" target="_blank" rel="noopener">Message us on WhatsApp</a></p>
  </div>
</section>
<!-- /BF:BOOK -->

</body>
</html>
'''
open('index.html', 'w', encoding='utf-8').write(page)
print('index.html written', len(page))
