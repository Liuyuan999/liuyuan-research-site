// Share the page revision with numerical modules so returning visitors get matching settings.
const revision=new URL(import.meta.url).search;
const [{optimum,objectives,speed,phi,inversePhi,totalLength,interpolateGrid},
 {optimum:refineOptimum,objectives:refineObjectives,phi:refinePhi,inversePhi:refineInversePhi,runSURF}]=await Promise.all([
 import('./surf-math.mjs'+revision),import('./surf-refinement-math.mjs'+revision)
]);
// The scalar Appendix F.1 example and the symmetric vector example use separate models.
const SVG_NS='http://www.w3.org/2000/svg';
const blue='#2456b0',teal='#087e83',gold='#cf8524',purple='#8252aa',ink='#183451',grid='#e3eaf1',muted='#607186';
function el(tag,attrs={},label){const e=document.createElementNS(SVG_NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(attrs['font-size'])e.style.fontSize=attrs['font-size']+'px';if(label!==undefined)e.textContent=label;return e;}
function add(root,tag,attrs,label){const e=el(tag,attrs,label);root.append(e);return e;}
function line(root,x1,y1,x2,y2,color=grid,dash){return add(root,'line',{x1,y1,x2,y2,stroke:color,...(dash?{'stroke-dasharray':dash}:{})});}
function plot(root,{W=440,H=260,xmax=1,ymax=1,xlabel='w',ylabel='',xticks=[0,.5,1],yticks=[0,.5,1],square=false,compact=false}={}){
 const narrow=window.matchMedia('(max-width: 620px)').matches;
 const left=compact?50:narrow?64:55,right=22,top=30,bottom=compact?52:narrow?54:47,tickFont=compact?19:narrow?18:14,labelFont=compact?19:narrow?19:15;
 if(square){W=compact?320:narrow?360:W;H=top+(W-left-right)*ymax/xmax+bottom;}
 root.setAttribute('viewBox',`0 0 ${W} ${H}`);root.replaceChildren();
 const x=v=>left+(W-left-right)*v/xmax,y=v=>H-bottom-(H-bottom-top)*v/ymax;
 root.dataset.xUnitScale=(W-left-right)/xmax;root.dataset.yUnitScale=(H-bottom-top)/ymax;
 for(const tick of yticks){line(root,left,y(tick),W-right,y(tick));add(root,'text',{x:left-9,y:y(tick)+4,'text-anchor':'end',fill:muted,'font-size':tickFont},String(tick));}
 for(const tick of xticks){line(root,x(tick),H-bottom,x(tick),H-bottom+5,muted);add(root,'text',{x:x(tick),y:H-bottom+23,'text-anchor':'middle',fill:muted,'font-size':tickFont},String(tick));}
 line(root,left,top,left,H-bottom,ink);line(root,left,H-bottom,W-right,H-bottom,ink);
 add(root,'text',{x:W-right,y:H-7,'text-anchor':'end',fill:ink,'font-size':labelFont},xlabel);
 add(root,'text',{x:left,y:18,fill:ink,'font-size':labelFont},ylabel);return {x,y,left,right,top,bottom,W,H};
}
function path(root,pts,p,color=blue,width=3,dash){return add(root,'path',{d:pts.map((a,i)=>(i?'L':'M')+p.x(a[0]).toFixed(2)+','+p.y(a[1]).toFixed(2)).join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-linejoin':'round',...(dash?{'stroke-dasharray':dash}:{})});}
const curve=Array.from({length:241},(_,i)=>objectives(i/240));
const fmt=v=>v.toFixed(3),sci=v=>v<1e-12?'0':v.toExponential(2);
{
 const lab=document.querySelector('[data-surf-coverage]'),gear=lab.querySelector('[data-gear]'),segments=lab.querySelector('[data-segments]');
 const methods={uniform:{label:'Uniform Weight',color:blue,symbol:'●'},surf:{label:'SURF (ours)',color:teal,symbol:'○'},nsga3:{label:'NSGA-III',color:gold,symbol:'▲'},umod:{label:'UMOD',color:purple,symbol:'◆'},ols:{label:'OLS',color:'#be4f79',symbol:'+'}};
 const M=4000,xs=Array.from({length:M+1},(_,i)=>i/M),arc=[0],evaluation=x=>[(1-x)**2,x*x];
 for(let i=1;i<=M;i++){const a=evaluation(xs[i-1]),b=evaluation(xs[i]);arc.push(arc[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
 const total=arc[M],at=x=>{const i=Math.min(M-1,Math.floor(x*M));return arc[i]+(x*M-i)*(arc[i+1]-arc[i]);};
 const inverse=q=>{let lo=0,hi=M;const target=q*total;while(hi-lo>1){const mid=(lo+hi)>>1;if(arc[mid]<target)lo=mid;else hi=mid;}return (lo+(target-arc[lo])/(arc[hi]-arc[lo]))/M;};
 const initialize=async()=>{
  const response=await fetch(new URL('./quadratic-baselines.json'+revision,import.meta.url));if(!response.ok)throw new Error('Comparison data unavailable');const data=await response.json();
  const update=()=>{
   const p=+gear.value,N=+segments.value,r=Math.sqrt(p),record=data.cases.find(c=>c.p===p&&c.N===N);
   const points={uniform:Array.from({length:N+1},(_,n)=>{const w=n/N;return r*w/(1+(r-1)*w);}),surf:Array.from({length:N+1},(_,n)=>inverse(n/N)),...Object.fromEntries(Object.entries(record.methods).map(([key,value])=>[key,value.x]))};
   const chosen=[...lab.querySelectorAll('.coverage-methods input:checked')].map(e=>e.value),root=lab.querySelector('[data-coverage-plot]'),axes=plot(root,{square:true,xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1],xlabel:'First evaluation objective',ylabel:'Second evaluation objective'});
   path(root,xs.filter((_,i)=>i%20===0).map(evaluation),axes,'#adb7ca',3);
   for(const key of ['surf',...chosen.filter(k=>k!=='surf')].filter(k=>chosen.includes(k))){
    const method=methods[key];for(const x of points[key]){
     const z=evaluation(x),cx=axes.x(z[0]),cy=axes.y(z[1]),attrs={'data-coverage-method':key,stroke:method.color,'stroke-width':1.8};let dot;
     if(key==='nsga3')dot=add(root,'path',{...attrs,d:`M${cx} ${cy-5}L${cx+5} ${cy+4}L${cx-5} ${cy+4}Z`,fill:method.color});
     else if(key==='umod')dot=add(root,'path',{...attrs,d:`M${cx} ${cy-5}L${cx+5} ${cy}L${cx} ${cy+5}L${cx-5} ${cy}Z`,fill:method.color});
     else if(key==='ols')dot=add(root,'path',{...attrs,d:`M${cx-5} ${cy}H${cx+5}M${cx} ${cy-5}V${cy+5}`,fill:'none'});
     else dot=add(root,'circle',{...attrs,cx,cy,r:key==='surf'?6.5:4,fill:key==='surf'?'white':method.color});
     add(dot,'title',{},`${method.label}: (${z[0].toFixed(3)}, ${z[1].toFixed(3)})`);
    }
   }
   const results=lab.querySelector('[data-coverage-results]');results.replaceChildren();
   if(chosen.length){const header=document.createElement('div');header.className='coverage-result-row coverage-result-head';for(const label of ['Method','Arc-gap CV','Front span']){const cell=document.createElement('span');cell.textContent=label;header.append(cell);}results.append(header);}
   for(const key of chosen){const positions=points[key],gaps=positions.slice(1).map((x,i)=>at(x)-at(positions[i])),mean=gaps.reduce((a,b)=>a+b,0)/N,cv=Math.sqrt(gaps.reduce((a,b)=>a+(b-mean)**2,0)/N)/mean,span=(at(positions.at(-1))-at(positions[0]))/total;
    const row=document.createElement('div');row.className='coverage-result-row';row.dataset.coverageResult=key;row.dataset.cv=cv;row.dataset.span=span;
    for(const [i,value]of [methods[key].label,cv.toFixed(3),(100*span).toFixed(1)+'%'].entries()){const cell=document.createElement(i?'strong':'span');cell.textContent=value;if(!i)cell.style.color=methods[key].color;row.append(cell);}results.append(row);
   }
   lab.querySelector('[data-metric]').textContent=chosen.length?`${N+1} solutions per method · p = ${p}`:'No methods selected.';
   lab.dataset.p=p;lab.dataset.segments=N;lab.setAttribute('aria-busy','false');
  };
  gear.addEventListener('change',update);segments.addEventListener('change',update);lab.querySelectorAll('.coverage-methods input').forEach(e=>e.addEventListener('change',update));window.addEventListener('resize',update);update();
 };
 initialize().catch(()=>{lab.setAttribute('aria-busy','false');lab.querySelector('[data-metric]').textContent='The comparison data could not be loaded. Refresh to try again.';});
}

{
 const lab=document.querySelector('.dial-lab'),slider=lab.querySelector('#dial-weight');
 const update=()=>{
  const w=+slider.value,xv=optimum(w),point=objectives(xv),fraction=phi(w),velocity=speed(w),length=fraction*totalLength;
  const put=(selector,value)=>lab.querySelector(selector).textContent=value;
  put('#dial-value',fmt(w));put('[data-dial-w]',fmt(w));put('[data-dial-x]',fmt(xv));put('[data-dial-point]',`(${fmt(point[0])}, ${fmt(point[1])})`);put('[data-dial-speed-value]',fmt(velocity));put('[data-dial-length]',fmt(length));put('[data-dial-fraction]',`${(100*fraction).toFixed(1)}%`);
  const theta=Math.PI*(1-w),nx=70+43*Math.cos(theta),ny=78-43*Math.sin(theta),ax=70+52*Math.cos(theta),ay=78-52*Math.sin(theta);
  lab.querySelector('[data-gauge-needle]').setAttribute('d',`M70 78 L${nx} ${ny}`);lab.querySelector('[data-gauge-arc]').setAttribute('d',w===0?'M18 78':`M18 78 A52 52 0 ${w>1?1:0} 1 ${ax} ${ay}`);
  const front=lab.querySelector('[data-dial-front]'),fp=plot(front,{W:700,square:true,xmax:1.5,ymax:.5,xticks:[0,.5,1,1.5],yticks:[0,.25,.5],xlabel:'h₁⁹(x)',ylabel:'h₂(x)'});
  path(front,curve,fp,'#c7d4e0',4);path(front,Array.from({length:121},(_,i)=>objectives(xv*i/120)),fp,teal,5);
  add(front,'circle',{cx:fp.x(point[0]),cy:fp.y(point[1]),r:7,fill:gold,stroke:'white','stroke-width':2});
  const spRoot=lab.querySelector('[data-dial-speed]'),sp=plot(spRoot,{ymax:9.5,yticks:[0,3,6,9],ylabel:'v(w)'});
  path(spRoot,Array.from({length:241},(_,i)=>[i/240,speed(i/240)]),sp,blue);line(spRoot,sp.x(w),sp.y(0),sp.x(w),sp.y(velocity),gold,'4 4');add(spRoot,'circle',{cx:sp.x(w),cy:sp.y(velocity),r:6,fill:gold});
  const cdfRoot=lab.querySelector('[data-dial-cdf]'),cp=plot(cdfRoot,{ylabel:'Φ(w)'});
  path(cdfRoot,Array.from({length:241},(_,i)=>[i/240,phi(i/240)]),cp,teal);line(cdfRoot,cp.x(w),cp.y(0),cp.x(w),cp.y(fraction),gold,'4 4');line(cdfRoot,cp.x(0),cp.y(fraction),cp.x(w),cp.y(fraction),gold,'4 4');add(cdfRoot,'circle',{cx:cp.x(w),cy:cp.y(fraction),r:6,fill:gold});
  put('[data-dial-observation]',`At w = ${fmt(w)}, the solution has traversed ${(100*fraction).toFixed(1)}% of the front. Equal weight steps cover different distances along the curve.`);
  lab.dataset.currentWeight=w;lab.dataset.currentFraction=fraction;
 };
 window.addEventListener('resize',update); slider.addEventListener('input',update);lab.querySelector('[data-dial-step="weight"]').addEventListener('click',()=>{slider.value=+slider.value>=.999?0:Math.min(1,+slider.value+.1);update();});
 lab.querySelector('[data-dial-step="arc"]').addEventListener('click',()=>{const current=phi(+slider.value);slider.value=current>=.999?0:inversePhi(Math.min(1,current+.1));update();});
 lab.querySelector('[data-dial-reset]').addEventListener('click',()=>{slider.value=.25;update();});update();
}
{
 const lab=document.querySelector('.preference-lab'),slider=lab.querySelector('#preference-position'),segments=lab.querySelector('#preference-segments'),index=lab.querySelector('#preference-index');
 const update=()=>{
  const N=+segments.value,n=+slider.value,q=n/N,w=refineInversePhi(q),u=refineOptimum(w),point=refineObjectives(u),percent=(100*q).toFixed(1)+'%';
  index.value=n;const put=(selector,value)=>lab.querySelector(selector).textContent=value;
  put('[data-preference-value]',`${n}/${N} · ${percent}`);put('[data-preference-q]',`${n}/${N} · ${percent}`);put('[data-preference-w]',fmt(w));put('[data-preference-u]',`(${fmt(u[0])}, ${fmt(u[1])})`);
  const choose=i=>{slider.value=Math.max(0,Math.min(N,i));update();};
  const mark=(root,axes,i,xy)=>{
   const dot=add(root,'circle',{cx:axes.x(xy[0]),cy:axes.y(xy[1]),r:i===n?7:N>24?3:4,fill:i===n?gold:'#a7bdcb',stroke:'white','stroke-width':1.2,role:'button',tabindex:i===n?'0':'-1','aria-pressed':String(i===n),'aria-label':`Front position ${i} of ${N}, ${(100*i/N).toFixed(1)} percent`,'data-preference-grid-index':i});
   dot.style.cursor='pointer';dot.addEventListener('click',()=>choose(i));dot.addEventListener('keydown',e=>{const move={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(move!==undefined||e.key==='Home'||e.key==='End'){e.preventDefault();choose(e.key==='Home'?0:e.key==='End'?N:n+move);root.querySelector(`[data-preference-grid-index="${+slider.value}"]`).focus();}});
  };
  const root=lab.querySelector('[data-preference-cdf]'),axes=plot(root,{square:true,xlabel:'w',ylabel:'Φ(w)',xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1]});
  path(root,Array.from({length:301},(_,i)=>[i/300,refinePhi(i/300)]),axes,blue,3);
  line(root,axes.x(0),axes.y(q),axes.x(w),axes.y(q),gold,'5 4');line(root,axes.x(w),axes.y(q),axes.x(w),axes.y(0),gold,'5 4');
  if(w>.015)add(root,'path',{d:`M${axes.x(w)-9} ${axes.y(q)-4}L${axes.x(w)} ${axes.y(q)}L${axes.x(w)-9} ${axes.y(q)+4}`,fill:'none',stroke:gold,'stroke-width':2});
  if(q>.015)add(root,'path',{d:`M${axes.x(w)-4} ${axes.y(0)-9}L${axes.x(w)} ${axes.y(0)}L${axes.x(w)+4} ${axes.y(0)-9}`,fill:'none',stroke:gold,'stroke-width':2});
  for(let i=0;i<=N;i++)mark(root,axes,i,[refineInversePhi(i/N),i/N]);
  const front=lab.querySelector('[data-preference-front]'),fp=plot(front,{square:true,xlabel:'h₁(𝐮)',ylabel:'h₂(𝐮)',xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1]});
  path(front,Array.from({length:301},(_,i)=>refineObjectives(refineOptimum(i/300))),fp,'#bccad8',3);
  path(front,Array.from({length:201},(_,i)=>refineObjectives(refineOptimum(w*i/200))),fp,teal,4);
  for(let i=0;i<=N;i++)mark(front,fp,i,refineObjectives(refineOptimum(refineInversePhi(i/N))));
  put('[data-preference-observation]',`Position ${n}/${N} reaches ${percent} of the front using wₙ = ${fmt(w)}. The objective values are (${fmt(point[0])}, ${fmt(point[1])}).`);
  lab.dataset.preference=q;lab.dataset.weight=w;lab.dataset.frontFraction=refinePhi(w);lab.dataset.segments=N;lab.dataset.targetIndex=n;
 };
 slider.addEventListener('input',update);index.addEventListener('input',()=>{if(index.value==='')return;slider.value=Math.max(0,Math.min(+segments.value,Math.round(+index.value)));update();});
 segments.addEventListener('change',()=>{const fraction=+slider.value/+slider.max,N=Math.max(1,Math.min(100,Math.round(+segments.value)||12));segments.value=N;slider.max=N;index.max=N;slider.value=Math.round(fraction*N);update();});
 window.addEventListener('resize',update);update();
}
{
 const lab=document.querySelector('.refinement-lab'),segments=lab.querySelector('#refine-segments'),inner=lab.querySelector('#refine-inner'),round=lab.querySelector('#refine-round'),maxRound=+round.max;
 const cached=new Map();let history,timer;
 const getHistory=()=>{const N=+segments.value,K=inner.value==='exact'?Infinity:+inner.value,key=`${N}/${K}`;if(!cached.has(key))cached.set(key,runSURF(N,K,maxRound));history=cached.get(key);};
 const update=()=>{
  const t=+round.value,N=+segments.value,h=history[t],put=(selector,value)=>lab.querySelector(selector).textContent=value;
  const sum=h.cdfError+h.innerError;put('[data-refine-round]',t);put('[data-refine-cdf-value]',sci(h.cdfError));put('[data-refine-inner-value]',sci(h.innerError));put('[data-refine-sum-value]',sci(sum));
  const front=lab.querySelector('[data-refine-front]'),fp=plot(front,{compact:true,square:true,xticks:[0,.5,1],yticks:[0,.5,1],xlabel:'h₁(𝐮)',ylabel:'h₂(𝐮)'});
  path(front,Array.from({length:301},(_,i)=>refineObjectives(refineOptimum(i/300))),fp,'#b9c8d7',3);if(t>0)path(front,h.points,fp,'#9bb4da',1.5,'4 4');
  for(let n=0;n<=N;n++){
   const target=refineObjectives(refineOptimum(refineInversePhi(n/N))),current=h.points[n],r=N>24?3:4;
   add(front,'circle',{cx:fp.x(target[0]),cy:fp.y(target[1]),r:r+1.5,fill:'white',stroke:teal,'stroke-width':1.5,'data-reference-target':''});
   const dot=add(front,'circle',{cx:fp.x(current[0]),cy:fp.y(current[1]),r,fill:blue,stroke:'white','stroke-width':1,'data-current-solution':''});add(dot,'title',{},t===0?`All ${N+1} slots start at objective values (0.8, 0.8)`:`Slot ${n}: w = ${h.weights[n].toFixed(3)}, objective values (${current[0].toFixed(3)}, ${current[1].toFixed(3)})`);
  }
  const root=lab.querySelector('[data-refine-cdf]'),p=plot(root,{compact:true,square:true,xticks:[0,.5,1],yticks:[0,.5,1],ylabel:'Φₜ(w), Φ(w)'});
  path(root,Array.from({length:301},(_,i)=>[i/300,refinePhi(i/300)]),p,teal,3);path(root,Array.from({length:301},(_,i)=>[i/300,interpolateGrid(h.cdf,i/300)]),p,blue,2,'6 4');
  h.weights.forEach(w=>add(root,'circle',{cx:p.x(w),cy:p.y(interpolateGrid(h.cdf,w)),r:3,fill:blue,stroke:'white','stroke-width':1}));
  const errorRoot=lab.querySelector('[data-refine-errors]'),ep=plot(errorRoot,{W:320,H:330,compact:true,xmax:maxRound,ymax:1.5,xticks:[0,10,20],yticks:[0,.5,1,1.5],xlabel:'Round t',ylabel:'Error'});
  for(const [key,color]of [['cdf',blue],['inner',teal],['sum',purple]]){
   const value=z=>key==='cdf'?z.cdfError:key==='inner'?z.innerError:z.cdfError+z.innerError;
   path(errorRoot,history.slice(0,t+1).map(z=>[z.t,value(z)]),ep,color,key==='sum'?3.5:2.5).setAttribute('data-error-trace',key);
   add(errorRoot,'circle',{cx:ep.x(t),cy:ep.y(value(h)),r:4,fill:color,'data-error-current':key});
  }
  put('[data-refine-observation]',t===0?`Initialization: all ${N+1} slots share objective values (0.8, 0.8). No inner steps have been taken.`:`Round ${t}: ${N+1} slots use ${inner.value==='exact'?'exact scalarized solutions':inner.value+' gradient '+(+inner.value===1?'step':'steps')+' per round'}.`);
  lab.dataset.round=t;lab.dataset.cdfError=h.cdfError;lab.dataset.innerError=h.innerError;lab.dataset.sumError=sum;
 };
 const stop=()=>{if(timer)clearInterval(timer);timer=undefined;const b=lab.querySelector('[data-refine-play]');b.textContent='Play rounds';b.setAttribute('aria-pressed','false');};
 const next=()=>{if(+round.value>=maxRound){stop();return;}round.value=+round.value+1;update();if(+round.value>=maxRound)stop();};
 window.addEventListener('resize',update);round.addEventListener('input',()=>{stop();update();});
 for(const e of [segments,inner])e.addEventListener('change',()=>{stop();round.value=0;getHistory();update();});
 lab.querySelector('[data-refine-next]').addEventListener('click',()=>{stop();next();});lab.querySelector('[data-refine-reset]').addEventListener('click',()=>{stop();round.value=0;update();});
 lab.querySelector('[data-refine-play]').addEventListener('click',()=>{if(timer)stop();else{if(+round.value===maxRound)round.value=0;timer=setInterval(next,280);const b=lab.querySelector('[data-refine-play]');b.textContent='Pause';b.setAttribute('aria-pressed','true');}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});getHistory();update();
}

// Start the slide animation only while visible; keep playback under reader control.
for(const figure of document.querySelectorAll('[data-surf-animation]')){
 const image=figure.querySelector('[data-motion-image]'),button=figure.querySelector('[data-motion-toggle]');
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let wantsToPlay=!motion.matches,inView=false,playing=false;
 const sync=()=>{
  const next=wantsToPlay&&inView&&!document.hidden;
  if(next!==playing){image.src=next?image.dataset.motionSrc:image.dataset.stillSrc;playing=next;}
  button.textContent=playing?'Stop animation':'Play animation';button.setAttribute('aria-pressed',String(playing));figure.dataset.playing=String(playing);
 };
 button.hidden=false;button.addEventListener('click',()=>{wantsToPlay=!playing;sync();});
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();},{threshold:0.05}).observe(figure);
 motion.addEventListener('change',event=>{wantsToPlay=!event.matches;sync();});
 document.addEventListener('visibilitychange',sync);sync();
}
