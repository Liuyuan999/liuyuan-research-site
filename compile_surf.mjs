import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Marked, Renderer} from './vendor/marked/marked.esm.js';
import katex from './vendor/katex/dist/katex.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
const source=fs.readFileSync(path.join(root,'content/surf/page.md'),'utf8');
function figureDimensions(file){
 const bytes=fs.readFileSync(file);
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
 const box=bytes.toString('utf8').match(/viewBox=["']\s*[-.\d]+[ ,]+[-.\d]+[ ,]+([.\d]+)[ ,]+([.\d]+)\s*["']/);
 return box?{width:Math.round(+box[1]),height:Math.round(+box[2])}:null;
}

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const ids=['tldr','interactive','weight-dial','algorithm','applications','citation'];
const labels=['TL;DR','Why coverage is uneven','The weight dial','SURF Algorithm','RL & LLM finetuning','Citation & following work'];
const aliases={tldr:['takeaway'],interactive:['moo'],algorithm:['technical'],applications:['evidence','results']};
const illustrations=[
 {fragment:'interactive',linkLabel:'the coverage demonstration',snapshot:'interactive-illustration-preview.png',widget:fs.readFileSync(path.join(root,'content/surf/coverage.html'),'utf8')},
 {fragment:'weight-dial',linkLabel:'the linked weight, speed, and CDF demonstration',snapshot:'weight-dial-preview.png',template:'dial-template'},
 {fragment:'preference-demo',linkLabel:'the preference-to-weight demonstration',snapshot:'preference-preview.png',template:'preference-template'},
 {fragment:'refinement-demo',linkLabel:'the SURF refinement demonstration',snapshot:'refinement-preview.png',template:'refinement-template'}
];
const templates=fs.readFileSync(path.join(root,'content/surf/widgets.html'),'utf8');
for(const item of illustrations){
 if(item.template){const match=templates.match(new RegExp('<template id="'+item.template+'">([\\s\\S]*?)</template>'));if(!match)throw new Error('Missing widget: '+item.template);item.widget=match[1];}
}
// The author's Markdown remains the content source. The page supplies the shared
// site header and replaces static demo snapshots with their working counterparts.
let text=source.slice(source.indexOf('<a id="tldr"></a>'));
if(!text.startsWith('<a id="tldr"></a>'))throw new Error('Missing SURF entry anchor');
text=text.replace(/<a id="([^"]+)"><\/a>\s*/g,(_,id)=>id==='motivation'?'<span id="motivation" class="section-anchor" aria-hidden="true"></span><span id="idea" class="section-anchor" aria-hidden="true"></span>\n\n':'');
text=text.replace(/^\[Example\]\(#interactive\).*\n/m,'');
for(const item of illustrations){
 const link=`[Open ${item.linkLabel}](https://liuyuan999.github.io/liuyuan-research-site/papers/surf/#${item.fragment})`;
 if(!text.includes(link))throw new Error('Missing demonstration link: '+item.fragment);
 const fallback=`<noscript><style>.surf-live{display:none!important}</style><img src="../../assets/surf/${item.snapshot}" alt="Static illustration of the ${item.fragment} demonstration"></noscript>`;
 text=text.replace(link,`<div class="surf-live">${item.widget}</div>\n\n${fallback}`);
 // The following caption describes the static snapshot, including its round.
 // The live figure starts at its own initial control values.
 const imagePattern=new RegExp('!\\[[^\\]]*\\]\\(\\.\\./\\.\\./dist/assets/surf/'+item.snapshot.replaceAll('.','\\.')+'\\)\\s*\\n\\*[^\\n]*\\*\\n');
 if(!imagePattern.test(text))throw new Error('Missing demo snapshot: '+item.snapshot);
 text=text.replace(imagePattern,'');
}
text=text.replaceAll('../../dist/assets/surf/','../../assets/surf/');
text=text.replace(/https:\/\/arxiv\.org\/html\/2605\.20619v2\/(?:figures\/)?([^\s)]+\.(?:png|svg))/g,'../../assets/surf/$1');
const math=[];
const token=(tex,display)=>{const key=`SURFMATHPLACEHOLDER${math.length}END`;math.push({key,html:katex.renderToString(tex.trim(),{displayMode:display,throwOnError:true,strict:'error',trust:false,output:'htmlAndMathml'})});return display?`<div class="math-block surf-equation" data-equation-label="Equation">${key}<p class="math-scroll-hint" hidden>Scroll horizontally to read the full equation.</p></div>`:key;};
text=text.replace(/\$\$([\s\S]*?)\$\$/g,(_,tex)=>token(tex,true));
text=text.replace(/(?<!\\)\$(?!\$)(.+?)(?<!\\)\$(?!\$)/g,(_,tex)=>token(tex,false));
let sectionIndex=0;const renderer=new Renderer();
renderer.heading=function({tokens,depth}){const content=this.parser.parseInline(tokens);if(depth===2){const id=ids[sectionIndex++];if(!id)throw new Error('Unexpected SURF section');return `<h2 id="${id}">${content}</h2>\n`;}return `<h${depth}>${content}</h${depth}>\n`;};
renderer.image=function({href,text,title}){const local=href.startsWith('../../assets/surf/');if(!local)throw new Error('Unexpected figure URL: '+href);const file=path.join(root,'dist',href.replace('../../',''));if(!fs.existsSync(file))throw new Error('Missing SURF figure: '+file);const size=figureDimensions(file);return `<a class="surf-figure-link" href="${esc(href)}" target="_blank" rel="noopener" aria-label="Open figure at full resolution: ${esc(text)}"><img src="${esc(href)}" alt="${esc(text)}"${size?` width="${size.width}" height="${size.height}"`:""} loading="lazy" decoding="async"${title?' title="'+esc(title)+'"':''}></a>`;};
renderer.table=function({header,rows}){
 const rl=header[0].text==='Metric';
 const label=rl?'Reported Deep Sea Treasure results':'Reported LLM alignment results';
 const caption=rl?'Deep Sea Treasure · 16 policies per method':'Reddit summarization · KL-regularized objectives';
 const head=header.map((c,i)=>`<th scope="col"${rl&&i===2?' class="surf-result-column"':''}>${this.parser.parseInline(c.tokens)}</th>`).join('');
 const body=rows.map(row=>`<tr${row[0].text==='SURF'?' class="featured-result"':''}>`+row.map((c,i)=>`<${i?'td':'th scope="row"'}${rl&&i===2?' class="surf-result-column"':''}>${this.parser.parseInline(c.tokens)}</${i?'td':'th'}>`).join('')+'</tr>').join('');
 return `<div class="table-scroll" role="region" tabindex="0" aria-label="${label}"><table class="research-table"><caption>${caption}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div><p class="table-hint" hidden>Scroll horizontally to read the full table.</p>`;
};
renderer.code=function({text,lang}){if(lang==='bibtex')return `<button class="button" type="button" data-copy="bibtex">Copy BibTeX</button><p class="status" role="status"></p><pre id="bibtex"><code>${esc(text)}</code></pre>`;return `<pre><code>${esc(text)}</code></pre>`;};
const markdown=new Marked({gfm:true,renderer});let body=markdown.parse(text);if(sectionIndex!==ids.length)throw new Error('SURF requires '+ids.length+' main sections');
for(const {key,html} of math)body=body.replaceAll(key,html);
const chunks=body.split(/(?=<h2 id=")/).filter(s=>s.trim());
const sections=chunks.map((html,i)=>{const id=ids[i];if(!html.startsWith(`<h2 id="${id}">`))throw new Error('Section boundary mismatch');const legacy=(aliases[id]||[]).map(alias=>`<span id="${alias}" class="section-anchor" aria-hidden="true"></span>`).join('');return {id,label:labels[i],html:`<section class="surf-section" aria-labelledby="${id}">${legacy}${html}</section>`};});
if(body.includes('SURFMATHPLACEHOLDER'))throw new Error('Unrendered math');
process.stdout.write(JSON.stringify({sections,mathExpressions:math.length}));
