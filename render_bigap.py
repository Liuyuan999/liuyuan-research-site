from hashlib import sha256
from string import Template


def bigap_project_page(paper):
    pdf = e(paper['pdf'])
    sections = [
        ('takeaway', 'TL;DR'), ('eda', 'EDA motivation'), ('idea', 'Formulation and method'),
        ('algorithm', 'Algorithm and theory'), ('experiments', 'Experiments and results'), ('citation', 'Cite this work'),
    ]
    toc = '<aside class="toc" aria-label="Page contents"><div class="eyebrow">On this page</div>'
    toc += ''.join(f'<a href="#{anchor}">{label}</a>' for anchor, label in sections) + '</aside>'
    template = Template((ROOT / 'content/bigap.html').read_text())
    body = template.substitute(
        title=e(paper['title']), authors=authorshtml(paper), forum=e(paper['paper']), pdf=pdf, code=e(paper['code']),
        venue=e(paper['venue']), toc=toc, bibtex=e(bib(paper)), credit=contribution_note(paper),
        overview=original_paper_figure(paper, 0), results=original_paper_figure(paper, 1),
        formulation=extra_math('bigap-formulation', 'Optimistic bilevel objective'),
        penalty=extra_math('bigap-penalty', 'Value-gap penalty'),
        smoothing=extra_math('bigap-smoothing', 'Randomized smoothing'),
        local_penalty=extra_math('bigap-local-penalty', 'Penalty near the corridor switch'),
        oracle=extra_math('bigap-oracle', 'Two-solve gradient at a randomized query'),
        update=extra_math('bigap-update', 'Projected outer update'),
        mapping=extra_math('bigap-mapping', 'Projected-gradient mapping'),
        corridors=extra_math('bigap-corridors', 'Exact cut lengths'),
        boundary_score=extra_math('bigap-boundary-score', 'Signed boundary score'),
        sizing_cost=extra_math('bigap-sizing-cost', 'Lower-level cost · Equation 51a'),
        eda_math=extra_math('bigap-eda', 'Reference mismatch and cut budget'),
    )
    page = head('BiGAP | Liuyuan Jiang', paper['description'], 2, 'papers/bigap/')
    css_revision = sha256((D / 'assets/bigap/bigap.css').read_bytes()).hexdigest()[:12]
    sizing_revision = sha256((D / 'assets/bigap/bigap-sizing.mjs').read_bytes()).hexdigest()[:12]
    smoothing_revision = sha256((D / 'assets/bigap/bigap-smoothing.mjs').read_bytes()).hexdigest()[:12]
    page = page.replace('</head>', f'<link rel="stylesheet" href="../../assets/bigap/bigap.css?v={css_revision}"></head>')
    updated = date.fromisoformat(SITE['page_updated']['papers/bigap/']).strftime('%B %-d, %Y')
    scripts = (
        '<script src="../../assets/bigap/bigap.js" defer></script>'
        '<script type="module" src="../../assets/bigap/bigap-boundary.mjs"></script>'
        f'<script type="module" src="../../assets/bigap/bigap-sizing.mjs?v={sizing_revision}"></script>'
        f'<script type="module" src="../../assets/bigap/bigap-smoothing.mjs?v={smoothing_revision}"></script>'
    )
    return page + body + scripts + footer(2, updated=updated)
