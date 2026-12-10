"""Render the author's accepted SURF Markdown inside the research website."""
import subprocess,json,hashlib

def surf_project_page(p):
    compiled=json.loads(subprocess.check_output([node_path,str(ROOT/'compile_surf.mjs')],cwd=ROOT,text=True))
    sections=compiled['sections']
    css_revision=hashlib.sha256((D/'assets/surf/surf.css').read_bytes()).hexdigest()[:12]
    js_revision=hashlib.sha256(b''.join((D/'assets/surf'/name).read_bytes() for name in ('surf.js','surf-math.mjs','surf-refinement-math.mjs','quadratic-baselines.json'))).hexdigest()[:12]
    toc='<aside class="toc surf-toc" aria-label="Page contents"><div class="eyebrow">On this page</div>'+''.join('<a href="#'+item['id']+'">'+e(item['label'])+'</a>' for item in sections)+'</aside>'
    actions='<a class="button primary" href="'+e(p['paper'])+'">Paper</a><a class="button" href="'+e(p['code'])+'">Code</a><a class="button" href="#talk">Talk</a><a class="button" href="../../assets/surf/talk/SURF-talk-slides.pdf">Slides PDF</a><a class="button" href="../../assets/surf/SURF-poster.pdf">Poster PDF</a><a class="text-action" href="#citation">Cite</a>'
    hero='<header class="surf-hero"><a class="route-back" href="../../index.html#papers">Publications &amp; projects</a><p class="meta"><span class="venue">'+e(p['venue'])+'</span></p><h1>'+e(p['title'])+'</h1><p class="authors">'+authorshtml(p)+'</p><p class="surf-affiliation">University of Rochester</p><div class="actions">'+actions+'</div></header>'
    body='<main id="main" class="wrap surf-page">'+hero+'<div class="project-layout">'+toc+'<article class="article surf-copy" data-surf-article>'+''.join(x['html'] for x in sections)+'</article></div></main>'
    page=head('SURF | Liuyuan Jiang','How scalarization geometry guides uniform Pareto-front coverage, with reinforcement learning and LLM alignment applications.',2,'papers/surf/')
    page=page.replace('</head>','<link rel="stylesheet" href="../../assets/surf/surf.css?v='+css_revision+'"></head>')
    page+=body+footer(2,updated='December 10, 2026')
    if p.get('talk'):
        talk=p['talk']
        schema={'@context':'https://schema.org','@type':'VideoObject','name':p['title']+' — research talk','description':'Liuyuan Jiang presents SURF at DynaFront, NeurIPS 2026.','thumbnailUrl':ORIGIN+'/'+talk['thumbnail'],'contentUrl':talk['video'],'uploadDate':talk['published'],'duration':talk['duration']}
        page=page.replace('</head>','<script type="application/ld+json">'+json.dumps(schema).replace('<','\\u003c')+'</script></head>')
    return page.replace('</body>','<script type="module" src="../../assets/surf/surf.js?v='+js_revision+'"></script></body>')
