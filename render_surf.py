"""Render the author's accepted SURF Markdown inside the research website."""
import subprocess,json

def surf_project_page(p):
    compiled=json.loads(subprocess.check_output([node_path,str(ROOT/'compile_surf.mjs')],cwd=ROOT,text=True))
    sections=compiled['sections']
    toc='<aside class="toc surf-toc" aria-label="Page contents"><div class="eyebrow">On this page</div>'+''.join('<a href="#'+item['id']+'">'+e(item['label'])+'</a>' for item in sections)+'</aside>'
    actions='<a class="button primary" href="'+e(p['paper'])+'">Paper</a><a class="button" href="'+e(p['code'])+'">Code</a><a class="button" href="../../assets/surf/SURF-poster.pdf">Poster PDF</a><a class="text-action" href="#citation">Cite</a>'
    hero='<header class="surf-hero"><a class="route-back" href="../../index.html#papers">Publications &amp; projects</a><p class="meta"><span class="venue">'+e(p['venue'])+'</span></p><h1>'+e(p['title'])+'</h1><p class="authors">'+authorshtml(p)+'</p><p class="surf-affiliation">University of Rochester</p><div class="actions">'+actions+'</div></header>'
    body='<main id="main" class="wrap surf-page">'+hero+'<div class="project-layout">'+toc+'<article class="article surf-copy" data-surf-article>'+''.join(x['html'] for x in sections)+'</article></div></main>'
    page=head('SURF | Liuyuan Jiang','How scalarization geometry guides uniform Pareto-front coverage, with reinforcement learning and LLM alignment applications.',2,'papers/surf/')
    page=page.replace('</head>','<link rel="stylesheet" href="../../assets/surf/surf.css"></head>')
    page+=body+footer(2,updated='December 3, 2026')
    return page.replace('</body>','<script type="module" src="../../assets/surf/surf.js"></script></body>')
