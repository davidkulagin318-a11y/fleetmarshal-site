"""Builds the guide, comparison and tool pages of fleetmarshalapp.com.

Page bodies live in _build/pages/ as plain HTML with a small header comment:

    <!--
    slug: compare/samsara-alternative
    title: Samsara alternative for small fleets | Fleet Marshal
    description: One or two sentences for search results.
    type: compare            (guide | compare | trade | law | tool | hub)
    published: 2026-12-10
    modified: 2026-12-10     (optional)
    script: tools/idle-cost.js   (optional; a script file in the repo root tree)
    -->
    <h1>...</h1>
    ...

Run from the repo root:  python3 _build/build.py
It writes /<slug>/index.html for every body, the section index pages and
sitemap.xml. The hand-written pages (index.html, switch.html, signup.html and
the rest) are left alone.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / '_build' / 'pages'
SITE_URL = 'https://fleetmarshalapp.com'

CSP = ("default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; "
       "style-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'")

# Hand-written pages that stay in the sitemap: path -> lastmod
STATIC = {
    '/': None, '/switch.html': None, '/signup.html': None,
    '/terms.html': None, '/privacy.html': None, '/delete-account.html': None,
}

SECTIONS = {
    'compare': ('Compare', 'How Fleet Marshal compares'),
    'for': ('By trade', 'Fleet tracking by trade'),
    'guides': ('Guides', 'Guides for small fleets'),
    'laws': ('GPS tracking laws', 'GPS tracking laws by state'),
    'tools': ('Free tools', 'Free tools for small fleets'),
}

HEAD = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="{csp}">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="#26593b">
  <link rel="canonical" href="{url}">
  <meta property="og:title" content="{og_title}">
  <meta property="og:description" content="{description}">
  <meta property="og:image" content="https://fleetmarshalapp.com/og.png">
  <meta property="og:url" content="{url}">
  <meta property="og:type" content="{og_type}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/icon.png">
  <link rel="apple-touch-icon" href="/icon.png">
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/guide.css">
  <script src="/site.js"></script>
{script}{jsonld}</head>
<body>
  <header class="top">
    <a class="brand" href="/">Fleet Marshal</a>
    <nav>
      <a class="wide-only" href="/guides/">Guides</a>
      <a class="wide-only" href="/#pricing">Pricing</a>
      <a href="/app/">Sign in</a>
      <a class="pill" href="/signup.html">Get started</a>
    </nav>
  </header>

  <main class="guide">
    <p class="crumbs">{crumbs}</p>
"""

FOOT = """
{cta}  </main>

  <footer class="site">
    <div class="wrap">
      <img src="/logo.png" alt="Fleet Marshal" width="600" height="98">
      <p>Fleet Marshal is made by Ghost Systems LLC.</p>
      <nav aria-label="More">
        <a href="/compare/">Compare</a>
        <a href="/for/">By trade</a>
        <a href="/guides/">Guides</a>
        <a href="/laws/">Tracking laws</a>
        <a href="/tools/">Free tools</a>
        <a href="/switch.html">Contract date checker</a>
        <a href="/terms.html">Terms</a>
        <a href="/privacy.html">Privacy</a>
        <a href="mailto:support@fleetmarshalapp.com">support@fleetmarshalapp.com</a>
        <a href="sms:+15156018485">Text (515) 601-8485</a>
      </nav>
    </div>
  </footer>
</body>
</html>
"""

CTA = """    <section class="cta-band">
      <h2>$19.99 a truck a month. No contract.</h2>
      <p>The tracker is $24.99 and it's yours. 30-day money back.</p>
      <p class="row"><a class="button primary" href="/signup.html">Get started</a> <a class="button" href="/#how">See how it works</a></p>
    </section>
"""


def text(fragment: str) -> str:
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', fragment))).strip()


def parse(path: Path):
    raw = path.read_text()
    m = re.match(r'\s*<!--(.*?)-->', raw, re.S)
    assert m, f'{path.name}: missing header comment'
    meta = {}
    for line in m.group(1).strip().splitlines():
        if ':' in line:
            k, v = line.split(':', 1)
            meta[k.strip()] = v.strip()
    for need in ('slug', 'title', 'description', 'type', 'published'):
        assert meta.get(need), f'{path.name}: header needs {need}'
    body = raw[m.end():].strip() + '\n'
    assert re.search(r'<h1[^>]*>.*?</h1>', body, re.S), f'{path.name}: needs an <h1>'
    return meta, body


def faq_pairs(body: str):
    pairs = []
    for q, a in re.findall(r'<details>\s*<summary>(.*?)</summary>(.*?)</details>', body, re.S):
        pairs.append((text(q), text(a)))
    for q, a in re.findall(r'<h3[^>]*>(.*?)</h3>(.*?)(?=<h[23]|<details|<section|$)', body, re.S):
        if text(q).endswith('?'):
            ans = ' '.join(text(p) for p in re.findall(r'<p[^>]*>(.*?)</p>', a, re.S))
            if ans:
                pairs.append((text(q), ans))
    return pairs


def jsonld(meta, body, url, crumbs):
    h1 = text(re.search(r'<h1[^>]*>(.*?)</h1>', body, re.S).group(1))
    publisher = {'@type': 'Organization', 'name': 'Fleet Marshal', 'url': SITE_URL + '/',
                 'logo': {'@type': 'ImageObject', 'url': SITE_URL + '/icon.png'},
                 'parentOrganization': {'@type': 'Organization', 'name': 'Ghost Systems LLC'}}
    graph = [{'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': u} for i, (n, u) in enumerate(crumbs)]}]
    if meta['type'] == 'tool':
        graph.append({'@type': 'WebApplication', 'name': h1, 'description': meta['description'], 'url': url,
                      'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Any',
                      'isAccessibleForFree': True, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'},
                      'publisher': publisher})
    elif meta['type'] != 'hub':
        graph.append({'@type': 'Article', 'headline': h1, 'description': meta['description'], 'url': url,
                      'mainEntityOfPage': url, 'image': SITE_URL + '/og.png',
                      'datePublished': meta['published'], 'dateModified': meta.get('modified', meta['published']),
                      'inLanguage': 'en',
                      'author': {'@type': 'Person', 'name': 'David Kulagin', 'jobTitle': 'Founder, Fleet Marshal'},
                      'publisher': publisher})
    pairs = faq_pairs(body)
    if pairs:
        graph.append({'@type': 'FAQPage', 'url': url, 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in pairs]})
    data = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, indent=1)
    return '  <script type="application/ld+json">\n' + data.replace('</', '<\\/') + '\n  </script>\n'


def render(meta, body):
    slug = meta['slug'].strip('/')
    url = f'{SITE_URL}/{slug}/'
    section = slug.split('/')[0]
    crumbs = [('Fleet Marshal', SITE_URL + '/')]
    if '/' in slug and section in SECTIONS:
        crumbs.append((SECTIONS[section][0], f'{SITE_URL}/{section}/'))
    h1 = text(re.search(r'<h1[^>]*>(.*?)</h1>', body, re.S).group(1))
    crumbs.append((h1, url))
    crumb_html = ' <span aria-hidden="true">›</span> '.join(
        f'<a href="{u.replace(SITE_URL, "") or "/"}">{html.escape(n)}</a>' for n, u in crumbs[:-1])
    script = f'  <script src="/{meta["script"].lstrip("/")}" defer></script>\n' if meta.get('script') else ''
    head = HEAD.format(csp=CSP, title=html.escape(meta['title'], quote=True),
                       og_title=html.escape(meta['title'].split(' | ')[0], quote=True),
                       description=html.escape(meta['description'], quote=True), url=url,
                       og_type='website' if meta['type'] in ('tool', 'hub') else 'article',
                       script=script, jsonld=jsonld(meta, body, url, crumbs), crumbs=crumb_html)
    assert 'style="' not in body, f'{slug}: no inline styles (the page policy blocks them); use guide.css classes'
    assert '<script' not in body, f'{slug}: no script tags in the body; name a script file in the header'
    indented = ''.join(('    ' + line) if line.strip() else line for line in body.splitlines(True))
    cta = '' if meta.get('cta', 'yes') == 'no' else CTA
    return slug, head + indented + FOOT.format(cta=cta)


def hub_body(section, pages):
    label, heading = SECTIONS[section]
    items = '\n'.join(
        f'  <li><a href="/{m["slug"].strip("/")}/">{html.escape(text(re.search(r"<h1[^>]*>(.*?)</h1>", b, re.S).group(1)))}</a></li>'
        for m, b in sorted(pages, key=lambda p: p[0]['slug']))
    return f'<h1>{heading}</h1>\n<ul class="hub">\n{items}\n</ul>\n'


def main():
    built = []
    bodies = [parse(p) for p in sorted(PAGES.glob('**/*.html'))]
    by_section = {}
    for meta, body in bodies:
        by_section.setdefault(meta['slug'].strip('/').split('/')[0], []).append((meta, body))
    have = {m['slug'].strip('/') for m, _ in bodies}
    for section, pages in by_section.items():
        if section in SECTIONS and section not in have:
            newest = max(m.get('modified', m['published']) for m, _ in pages)
            bodies.append(({'slug': section, 'title': f'{SECTIONS[section][1]} | Fleet Marshal',
                            'description': f'{SECTIONS[section][1]}: plain answers for trades businesses with a few trucks.',
                            'type': 'hub', 'published': newest}, hub_body(section, pages)))
    for meta, body in bodies:
        slug, page = render(meta, body)
        out = ROOT / slug / 'index.html'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page)
        built.append((f'/{slug}/', meta.get('modified', meta['published'])))
        print('wrote', f'{slug}/index.html')

    old = (ROOT / 'sitemap.xml').read_text() if (ROOT / 'sitemap.xml').exists() else ''
    lastmods = dict(re.findall(r'<loc>https://fleetmarshalapp\.com(/[^<]*)</loc><lastmod>([^<]+)</lastmod>', old))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for path in STATIC:
        lines.append(f'  <url><loc>{SITE_URL}{path}</loc><lastmod>{lastmods.get(path, "2026-12-07")}</lastmod></url>')
    for path, mod in sorted(built):
        lines.append(f'  <url><loc>{SITE_URL}{path}</loc><lastmod>{mod}</lastmod></url>')
    lines.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(lines) + '\n')
    print('wrote sitemap.xml with', len(STATIC) + len(built), 'urls')


if __name__ == '__main__':
    main()
