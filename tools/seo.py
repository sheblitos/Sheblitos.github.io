#!/usr/bin/env python3
"""Final SEO pass over every page. Run last:
  python3 tools/build_home.py && python3 tools/build_pages.py && python3 tools/rebrand.py && python3 tools/seo.py
Idempotent: the managed block between <!-- BF:SEO --> markers is rebuilt each run.
- Google Analytics on every page
- Open Graph + Twitter tags (og:image = the page's own banner photo)
- shorter titles where Google would cut them, descriptions <= 160 characters
- descriptive alt text on banner and card photos
- noindex on the 404 page
- structured data linked to one brand entity (Barcelona Freedivers, #organization) and one author (#person)
- sitemap.xml, robots.txt (AI crawlers allowed) and llms.txt rebuilt
"""
import glob, html, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
DOMAIN = re.search(r"URL = '([^']+)'", open('tools/kit.py').read()).group(1)
GA = ('<script async src="https://www.googletagmanager.com/gtag/js?id=G-VR5PT4F97R"></script>'
      "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-VR5PT4F97R');</script>")
TITLES = {
    'about.html': 'About Barcelona Freedivers | Freediving School in Barcelona',
    'team-building/index.html': 'Freediving Team Building Barcelona | Barcelona Freedivers',
    'courses/aida-instructor/index.html': 'AIDA Freediving Instructor Course Barcelona | €1,700',
    'book/index.html': 'Book a Freediving Course in Barcelona | Barcelona Freedivers',
    'learn/aida1-vs-aida2/index.html': 'AIDA 1 + AIDA 2 Beginner Freediving Course Explained',
    'learn/freediving-barcelona/index.html': 'Freediving in Barcelona: Your First Course Guide',
    'learn/freediving-weekend-barcelona/index.html': 'Freediving Weekend in Barcelona | Barcelona Freedivers',
    'learn/how-to-hold-your-breath-longer/index.html': 'How to Hold Your Breath Longer: The CO₂ Method',
    'learn/mammalian-dive-response/index.html': 'The Mammalian Dive Response, Explained',
    'learn/scuba-vs-freediving/index.html': 'Scuba vs Freediving: What Changes Underwater',
    'learn/why-freedive/index.html': 'Why Freedive? More Than a Breath-Hold',
    'about/shebl/index.html': 'Shebl, AIDA Instructor Trainer | Barcelona Freedivers',
    'freediving-trips/dahab/index.html': 'Dahab Freediving Trip | Red Sea · Barcelona Freedivers',
    'freediving-trips/bali/index.html': 'Indonesia Freediving Trip | Bali to Komodo',
    'freediving-trips/sri-lanka/index.html': 'Sri Lanka Freediving Trip | Mirissa to Sigiriya',
    'trips.html': 'Freediving Trips: Dahab, Indonesia & Sri Lanka',
    'about.html': 'About Shebl & Rimi | Barcelona Freedivers',
    'learn/breath-hold-training/index.html': 'Breath-Hold Training for Freediving | CO₂ & Safety',
    'learn/equalization-problems/index.html': 'Freediving Equalization Problems: Why Ears Stop',
    'learn/frenzel-equalization/index.html': 'Frenzel Equalization: Technique & Common Mistakes',
    'learn/mouthfill-equalization/index.html': 'Mouthfill Equalization for Deeper Freediving',
    'learn/shallow-water-blackout/index.html': 'Shallow Water Blackout: Risk & Prevention',
    'learn/freediving-safety/index.html': 'Freediving Safety: Buddying, Blackout & LMC',
}
def clean(s): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
def esc(s): return html.escape(s, quote=True)
def shorten(d, n=158):
    if len(d) <= 160: return d
    cut = d[:n]; k = max(cut.rfind('. '), cut.rfind('! '), cut.rfind('? '))
    return cut[:k + 1] if k > 90 else cut[:cut.rfind(' ')].rstrip(',;:·—-') + '.'

ORG, PERSON = DOMAIN + '/#organization', DOMAIN + '/about/shebl#person'
ORG_TYPES = {'Organization', 'EducationalOrganization', 'SportsActivityLocation', 'LocalBusiness', 'SportsOrganization'}
CRUMBS = {'/courses': 'Courses', '/trips': 'Trips', '/learn': 'Learn', '/about': 'About', '/training': 'Training',
          '/team-building': 'Teams', '/faq': 'FAQ', '/': 'Home'}
def types(x):
    v = x.get('@type', []); return set(v if isinstance(v, list) else [v])
def link_entities(x, top=False):
    """Point every mention of the school / of Shebl at the same @id so Google sees one brand entity."""
    if isinstance(x, list): return [link_entities(i) for i in x]
    if not isinstance(x, dict): return x
    if '@graph' in x: return {**x, '@graph': [link_entities(i, top=True) for i in x['@graph']]}
    if x.get('name') == 'Barcelona Freedivers' and types(x) & ORG_TYPES and not top and x.get('@id') in (None, ORG):
        return {'@type': 'Organization', '@id': ORG, 'name': 'Barcelona Freedivers', 'url': DOMAIN + '/'}
    if x.get('name') == 'Abdelrahman Shebl' and 'Person' in types(x):
        x = {'@id': PERSON, **x}
        if 'worksFor' in x: x['worksFor'] = {'@type': 'Organization', '@id': ORG, 'name': 'Barcelona Freedivers', 'url': DOMAIN + '/'}
        if not x.get('sameAs'): x.pop('sameAs', None)
    if 'BreadcrumbList' in types(x):
        for li in x.get('itemListElement', []):
            path = li.get('item', '').replace(DOMAIN, '') or '/'
            if path in CRUMBS: li['name'] = CRUMBS[path]
    return {k: (link_entities(v) if k not in ('@context',) else v) for k, v in x.items()}
def fix_ld(t, canon, img):
    def one(m):
        try: d = json.loads(m.group(1))
        except ValueError: return m.group(0)
        d = link_entities(d, top=True)
        if 'Article' in types(d) or 'BlogPosting' in types(d):
            d.setdefault('mainEntityOfPage', canon); d.setdefault('image', img); d.setdefault('inLanguage', 'en')
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>'
    return re.sub(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', one, t, flags=re.S)


# ---- one URL per page: folders always end in "/" (the server 301s /courses to /courses/) ----
DIRS = {os.path.dirname(f) for f in glob.glob('**/index.html', recursive=True) if not f.startswith('tools/') and os.path.dirname(f)}
def slash(path):
    m = re.match(r'(/[^?#"\s]*?)(/?)([?#][^"\s]*)?$', path)
    if not m: return path
    base, _, rest = m.groups()
    return base + '/' + (rest or '') if base.strip('/') in DIRS else path
def slash_urls(t):
    # absolute site URLs anywhere (canonical, og:url, structured data, sitemap)
    t = re.sub(re.escape(DOMAIN) + r'(/[^"\'<>\s?#)]*)', lambda m: DOMAIN + slash(m.group(1)), t)
    # internal links
    return re.sub(r'href="(/[^"]*)"', lambda m: 'href="' + slash(m.group(1)) + '"', t)

changed = 0
for f in sorted(glob.glob('**/*.html', recursive=True)):
    if f.startswith('tools/'): continue
    t = o = open(f, encoding='utf-8').read()
    if 'http-equiv="refresh"' in t[:3000]: continue
    t = re.sub(r'<!-- BF:SEO -->.*?<!-- /BF:SEO -->\n?', '', t, flags=re.S)
    # title / description
    if f in TITLES:
        t = re.sub(r'<title>.*?</title>', f'<title>{esc(TITLES[f])}</title>', t, count=1, flags=re.S)
    title = clean((re.search(r'<title>(.*?)</title>', t, re.S) or [0, ''])[1])
    m = re.search(r'<meta name="description" content="([^"]*)"', t)
    desc = html.unescape(m.group(1)) if m else ''
    if desc and len(desc) > 160:
        desc = shorten(desc); t = t.replace(m.group(0), f'<meta name="description" content="{esc(desc)}"')
    # drop old social tags; the managed block rewrites them consistently
    t = re.sub(r'\s*<meta (?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>', '', t)
    canon = (re.search(r'<link rel="canonical" href="([^"]*)"', t) or [0, ''])[1]
    body = t[t.find('<body'):]
    # alt text: banner photos take the H1, card photos take the card title
    h1 = clean((re.search(r'<h1[^>]*>(.*?)</h1>', body, re.S) or [0, ''])[1])
    def fill(seg, alt):
        return re.sub(r'(<img\b[^>]*?) alt=""', lambda mm: f'{mm.group(1)} alt="{esc(alt)}"', seg, count=1)
    t = re.sub(r'<picture class="bf-hero-img">.*?</picture>', lambda mm: fill(mm.group(0), h1 + ', Barcelona Freedivers'), t, flags=re.S)
    t = re.sub(r'<a class="bf-card" href="[^"]*">.*?</a>', lambda mm: fill(mm.group(0), clean((re.search(r'<b>(.*?)</b>', mm.group(0), re.S) or [0, ''])[1])), t, flags=re.S)
    t = re.sub(r'<div class="bf-session">.*?</h3>', lambda mm: fill(mm.group(0), clean(re.search(r'<h3>(.*?)</h3>', mm.group(0)).group(1))), t, flags=re.S)
    t = re.sub(r'<picture class="bf-photo-main">.*?</picture>', lambda mm: fill(mm.group(0), 'Freediving course in Barcelona: ' + h1), t, flags=re.S)
    t = re.sub(r'<figure class="reveal">\s*<picture>.*?</picture>', lambda mm: fill(mm.group(0), h1), t, flags=re.S)
    # page's own image for social previews
    body = t[t.find('<body'):]
    im = re.search(r'<picture class="bf-hero-img">.*?<img src="([^"]+)"', body, re.S) or \
         re.search(r'<div class="hero-media">.*?<img src="([^"]+)"', body, re.S) or \
         re.search(r'<div class="bf-wrap bf-narrow bf-article-fig">.*?<img src="([^"]+)"', body, re.S) or \
         re.search(r'<div class="bf-photo-stack[^"]*">.*?<img src="([^"]+)"', body, re.S)
    img = DOMAIN + (im.group(1) if im and im.group(1).startswith('/') else '/og-image.jpg')
    ogtype = 'article' if f.startswith('learn/') and f != 'learn/index.html' else 'website'
    block = [GA] if 'G-VR5PT4F97R' not in t else []
    block += [f'<meta property="og:type" content="{ogtype}">', '<meta property="og:site_name" content="Barcelona Freedivers">',
              f'<meta property="og:title" content="{esc(title)}">', f'<meta property="og:description" content="{esc(desc)}">',
              f'<meta property="og:image" content="{esc(img)}">'] + ([f'<meta property="og:url" content="{esc(canon)}">'] if canon else []) + [
              '<meta name="twitter:card" content="summary_large_image">', f'<meta name="twitter:title" content="{esc(title)}">',
              f'<meta name="twitter:description" content="{esc(desc)}">', f'<meta name="twitter:image" content="{esc(img)}">']
    if f == '404.html':
        block.append('<meta name="robots" content="noindex">')
    t = t.replace('</head>', '<!-- BF:SEO -->\n' + '\n'.join(block) + '\n<!-- /BF:SEO -->\n</head>', 1)
    t = fix_ld(t, canon, img)
    t = slash_urls(t)
    if t != o:
        open(f, 'w', encoding='utf-8').write(t); changed += 1
print(changed, 'pages updated')

# ---- sitemap lastmod, robots.txt with AI crawlers ----
import datetime
today = datetime.date.today().isoformat()
sm = slash_urls(open('sitemap.xml', encoding='utf-8').read())
open('sitemap.xml', 'w', encoding='utf-8').write(re.sub(r'<lastmod>[^<]*</lastmod>', f'<lastmod>{today}</lastmod>', sm))
bots = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
        'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended']
open('robots.txt', 'w').write('# Barcelona Freedivers: search engines and AI assistants are welcome.\n'
                              + ''.join(f'User-agent: {b}\nAllow: /\n\n' for b in bots)
                              + 'User-agent: *\nAllow: /\n\n' + f'Sitemap: {DOMAIN}/sitemap.xml\n')
print('sitemap lastmod', today, '· robots.txt written')
for fn in ('llms.txt',):
    s = open(fn, encoding='utf-8').read(); open(fn, 'w', encoding='utf-8').write(slash_urls(s))
toml = open('netlify.toml', encoding='utf-8').read()
open('netlify.toml', 'w', encoding='utf-8').write(re.sub(r'(to = ")(/[^"]*)"', lambda m: m.group(1) + slash(m.group(2)) + '"', toml))
print('trailing slashes applied to', len(DIRS), 'folder pages')
