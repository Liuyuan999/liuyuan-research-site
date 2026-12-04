"""Add readable SVG annotations over the unchanged original LLM plot raster."""
from pathlib import Path
import base64
import html

ROOT = Path(__file__).resolve().parents[2]
original = ROOT / 'dist/assets/surf/llm-quality-faithfulness-front.png'
encoded = base64.b64encode(original.read_bytes()).decode('ascii')
# Pixel coordinates refer to the original 1088 × 864 figure. These patches
# remove neutral text only; the chroma mask retains the colored plotted marks.
patches = [(160,65,98,90),(343,420,72,25),
           (467,590,82,26),(235,264,75,25),(242,454,75,25),
           (690,680,220,57),
           (1006,687,82,30)]
colors = {'soup':'#e87b2d','uniform':'#579ed4','surf':'#2eb67d','shared':'#334155'}
# (method, label, marker position, label position, text anchor)
labels = [
 ('soup','w=0.0, 0.2, 0.4, 0.6, 0.8 (Souping)',(174,119),(345,128),'start'),
 ('shared','w=0.0 (Uniform, SURF)',(174,145),(345,200),'start'),
 ('surf','w=0.2',(228,287),(203,309),'end'),
 ('surf','w=0.4',(234,478),(203,510),'end'),
 ('surf','w=0.6',(463,618),(438,650),'end'),
 ('surf','w=0.8',(790,712),(758,674),'middle'),
 ('uniform','w=0.2',(341,445),(365,425),'start'),
 ('uniform','w=0.4',(474,617),(507,581),'start'),
 ('uniform','w=0.6',(688,715),(655,755),'middle'),
 ('uniform','w=0.8',(827,739),(858,762),'start'),
 ('shared','w=1.0 (all methods)',(1001,715),(1023,660),'end'),
]
parts = [f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1088" height="864" viewBox="0 0 1088 864" role="img" aria-labelledby="title desc">
<title id="title">Quality–faithfulness trade-offs in raw reward minimization coordinates</title>
<desc id="desc">The original experimental points and curves, with separated weight callouts. Orange is Souping, blue is LS Uniform, and green is SURF. Both objectives are minimized.</desc>
<defs>
<image id="original" width="1088" height="864" xlink:href="data:image/png;base64,{encoded}"/>
<filter id="colored-marks" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
<feColorMatrix in="SourceGraphic" result="rg" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  100 -100 0 0 0"/>
<feColorMatrix in="SourceGraphic" result="gb" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 100 -100 0 0"/>
<feColorMatrix in="SourceGraphic" result="br" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -100 0 100 0 0"/>
<feComposite in="rg" in2="gb" operator="arithmetic" k2="1" k3="1" result="rg-gb"/>
<feComposite in="rg-gb" in2="br" operator="arithmetic" k2="1" k3="1" result="color-mask"/>
<feColorMatrix in="SourceGraphic" result="bright" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  10 10 10 0 -12"/>
<feComposite in="color-mask" in2="bright" operator="in" result="bright-color-mask"/>
<feComposite in="SourceGraphic" in2="bright-color-mask" operator="in"/>
</filter>
''']
for i,(x,y,w,h) in enumerate(patches):
 parts.append(f'<clipPath id="label-{i}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath>')
parts.append('</defs><rect width="1088" height="864" fill="white"/><use xlink:href="#original"/>')
for i,(x,y,w,h) in enumerate(patches):
 parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="white"/><g clip-path="url(#label-{i})"><use xlink:href="#original" filter="url(#colored-marks)"/></g>')
parts.append('''<rect x="125" y="8" width="930" height="47" fill="white"/>
<text x="584" y="46" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" fill="#111827">PF – Raw Reward Minimization</text>
<rect x="771" y="66" width="264" height="104" rx="3" fill="white" stroke="#d6d6d6" stroke-width="2"/>''')
for y,name,method in [(88,'Souping','soup'),(119,'LS Uniform','uniform'),(150,'SURF','surf')]:
 c=colors[method]
 parts.append(f'<path d="M782 {y}h38" stroke="{c}" stroke-width="2.5"/><circle cx="801" cy="{y}" r="5" fill="{c}"/><text x="830" y="{y+6}" font-family="Arial, sans-serif" font-size="19" fill="#111827">{name}</text>')
for method,text,(px,py),(tx,ty),anchor in labels:
 c={'soup':'#9b4817','uniform':'#23699b','surf':'#087e4a','shared':'#334155'}[method];width=len(text)*8.5+12
 left=tx-6 if anchor=='start' else (tx-width+6 if anchor=='end' else tx-width/2)
 lx=left-3 if px<left else (left+width+3 if px>left+width else tx)
 ly=ty-5
 parts.append(f'<path d="M{px} {py} L{lx} {ly}" fill="none" stroke="{c}" stroke-width="1.1" opacity="0.8"/><rect x="{left}" y="{ty-18}" width="{width}" height="25" rx="3" fill="white" fill-opacity="0.96"/><text x="{tx}" y="{ty}" text-anchor="{anchor}" font-family="Arial, sans-serif" font-size="16" font-weight="500" fill="{c}">{html.escape(text)}</text>')
parts.append('<path d="M1042.5 687V717" stroke="#1b1b1b" stroke-width="2"/>')
parts.append('</svg>')
output=ROOT/'dist/assets/surf/llm-quality-faithfulness-front.svg'
output.write_text('\n'.join(parts))
print(output)
