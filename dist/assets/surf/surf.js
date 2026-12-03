// Share the page revision with numerical modules so returning visitors get matching settings.
const revision=new URL(import.meta.url).search;
const [{optimum,objectives,speed,phi,inversePhi,totalLength,interpolateGrid},
 {optimum:refineOptimum,objectives:refineObjectives,phi:refinePhi,inversePhi:refineInversePhi,initialDecision:refineInitialDecision,runSURF}]=await Promise.all([
 import('./surf-math.mjs'+revision),import('./surf-refinement-math.mjs'+revision)
]);
// The scalar Appendix F.1 example and the symmetric vector example use separate models.
const SVG_NS='http://www.w3.org/2000/svg';
const blue='#2456b0',teal='#087e83',gold='#cf8524',ink='#183451',grid='#e3eaf1',muted='#607186';
function el(tag,attrs={},label){const e=document.createElementNS(SVG_NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(attrs['font-size'])e.style.fontSize=attrs['font-size']+'px';if(label!==undefined)e.textContent=label;return e;}
function add(root,tag,attrs,label){const e=el(tag,attrs,label);root.append(e);return e;}
function line(root,x1,y1,x2,y2,color=grid,dash){return add(root,'line',{x1,y1,x2,y2,stroke:color,...(dash?{'stroke-dasharray':dash}:{})});}
function plot(root,{W=440,H=260,xmax=1,ymax=1,xlabel='w',ylabel='',xticks=[0,.5,1],yticks=[0,.5,1],square=false}={}){
 const narrow=window.matchMedia('(max-width: 620px)').matches;
 const left=narrow?64:55,right=22,top=30,bottom=narrow?54:47,tickFont=narrow?18:14,labelFont=narrow?19:15;
 if(square){W=narrow?360:W;H=top+(W-left-right)*ymax/xmax+bottom;}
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
 const M=4000,xs=Array.from({length:M+1},(_,i)=>i/M),arc=[0],evaluation=x=>[(1-x)**2,x*x];
 for(let i=1;i<=M;i++){const a=evaluation(xs[i-1]),b=evaluation(xs[i]);arc.push(arc[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
 const total=arc[M],at=x=>{const i=Math.min(M-1,Math.floor(x*M));return arc[i]+(x*M-i)*(arc[i+1]-arc[i]);};
 const inverse=q=>{let lo=0,hi=M;const target=q*total;while(hi-lo>1){const mid=(lo+hi)>>1;if(arc[mid]<target)lo=mid;else hi=mid;}return (lo+(target-arc[lo])/(arc[hi]-arc[lo]))/M;};
 const update=()=>{
  const p=+gear.value,N=+segments.value,r=Math.sqrt(p),uniform=Array.from({length:N+1},(_,n)=>{const w=n/N;return r*w/(1+(r-1)*w);}),targets=Array.from({length:N+1},(_,n)=>inverse(n/N));
  const root=lab.querySelector('[data-coverage-plot]'),axes=plot(root,{square:true,xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1],xlabel:'First evaluation objective',ylabel:'Second evaluation objective'});
  path(root,xs.filter((_,i)=>i%20===0).map(evaluation),axes,'#adb7ca',3);
  for(const [points,color,radius,attr] of [[targets,teal,6,'data-coverage-target'],[uniform,blue,4,'data-coverage-current']])for(const x of points){const z=evaluation(x);add(root,'circle',{cx:axes.x(z[0]),cy:axes.y(z[1]),r:radius,fill:color,stroke:'white','stroke-width':1.3,[attr]:''});}
  const gaps=uniform.slice(1).map((x,i)=>at(x)-at(uniform[i])),mean=gaps.reduce((a,b)=>a+b,0)/N,cv=Math.sqrt(gaps.reduce((a,b)=>a+(b-mean)**2,0)/N)/mean;
  lab.querySelector('[data-gear-count]').textContent=p;lab.querySelector('[data-count]').textContent=N;
  lab.querySelector('[data-metric]').textContent=`${N+1} solutions on the same front · arc-gap CV: ${cv.toFixed(2)} for equal weights; approximately 0 for equal arc length.`;
 };
 gear.addEventListener('input',update);segments.addEventListener('input',update);window.addEventListener('resize',update);update();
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
 const lab=document.querySelector('.preference-lab'),slider=lab.querySelector('#preference-position');
 const update=()=>{
  const q=+slider.value,w=refineInversePhi(q),u=refineOptimum(w),point=refineObjectives(u),percent=(100*q).toFixed(1)+'%';
  const put=(selector,value)=>lab.querySelector(selector).textContent=value;
  put('[data-preference-value]',percent);put('[data-preference-q]',percent);put('[data-preference-w]',fmt(w));put('[data-preference-u]',`(${fmt(u[0])}, ${fmt(u[1])})`);
  const root=lab.querySelector('[data-preference-cdf]'),axes=plot(root,{square:true,xlabel:'w',ylabel:'Φ(w)',xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1]});
  path(root,Array.from({length:301},(_,i)=>[i/300,refinePhi(i/300)]),axes,blue,3);
  line(root,axes.x(0),axes.y(q),axes.x(w),axes.y(q),gold,'5 4');
  line(root,axes.x(w),axes.y(q),axes.x(w),axes.y(0),gold,'5 4');
  if(w>.015)add(root,'path',{d:`M${axes.x(w)-9} ${axes.y(q)-4}L${axes.x(w)} ${axes.y(q)}L${axes.x(w)-9} ${axes.y(q)+4}`,fill:'none',stroke:gold,'stroke-width':2});
  if(q>.015)add(root,'path',{d:`M${axes.x(w)-4} ${axes.y(0)-9}L${axes.x(w)} ${axes.y(0)}L${axes.x(w)+4} ${axes.y(0)-9}`,fill:'none',stroke:gold,'stroke-width':2});
  add(root,'circle',{cx:axes.x(w),cy:axes.y(q),r:6,fill:gold,stroke:'white','stroke-width':1.5,'data-preference-cdf-point':''});
  const front=lab.querySelector('[data-preference-front]'),fp=plot(front,{square:true,xlabel:'h₁(𝐮)',ylabel:'h₂(𝐮)',xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1]});
  path(front,Array.from({length:301},(_,i)=>refineObjectives(refineOptimum(i/300))),fp,'#bccad8',3);
  path(front,Array.from({length:201},(_,i)=>refineObjectives(refineOptimum(w*i/200))),fp,teal,4);
  add(front,'circle',{cx:fp.x(point[0]),cy:fp.y(point[1]),r:7,fill:gold,stroke:'white','stroke-width':2,'data-preference-front-point':''});
  put('[data-preference-observation]',`To reach ${percent} of the front, use wₙ = ${fmt(w)}. This gives objective values (${fmt(point[0])}, ${fmt(point[1])}). The requested front fraction and the scalarization weight generally differ.`);
  lab.dataset.preference=q;lab.dataset.weight=w;lab.dataset.frontFraction=refinePhi(w);
  for(const button of lab.querySelectorAll('[data-preference-target]'))button.setAttribute('aria-pressed',String(Math.abs(+button.dataset.preferenceTarget-q)<.0005));
 };
 slider.addEventListener('input',update);window.addEventListener('resize',update);
 for(const button of lab.querySelectorAll('[data-preference-target]'))button.addEventListener('click',()=>{slider.value=button.dataset.preferenceTarget;update();});
 update();
}
{
 const lab=document.querySelector('.refinement-lab'),segments=lab.querySelector('#refine-segments'),inner=lab.querySelector('#refine-inner'),round=lab.querySelector('#refine-round');
 const maxRound=+round.max;
 const cached=new Map(),floors=new Map();let history,timer;
 const getHistory=()=>{const N=+segments.value,K=inner.value==='exact'?Infinity:+inner.value,key=`${N}/${K}`;if(!cached.has(key))cached.set(key,runSURF(N,K,maxRound));if(!floors.has(N))floors.set(N,runSURF(N,Infinity,120).at(-1).cdfError);history=cached.get(key);};
 const update=()=>{
  const t=+round.value,N=+segments.value,h=history[t],floor=floors.get(N),put=(selector,value)=>lab.querySelector(selector).textContent=value;
  put('[data-refine-round]',t);put('[data-refine-cdf-value]',sci(h.cdfError));put('[data-refine-inner-value]',sci(h.innerError));put('[data-refine-floor]',sci(floor));
  const front=lab.querySelector('[data-refine-front]'),fp=plot(front,{square:true,xticks:[0,.25,.5,.75,1],yticks:[0,.25,.5,.75,1],xlabel:'h₁(𝐮)',ylabel:'h₂(𝐮)'});
  path(front,Array.from({length:301},(_,i)=>refineObjectives(refineOptimum(i/300))),fp,'#b9c8d7',3);path(front,h.points,fp,'#9bb4da',1.5,'4 4');
  const initial=refineObjectives(refineInitialDecision),start=add(front,'circle',{cx:fp.x(initial[0]),cy:fp.y(initial[1]),r:6,fill:'white',stroke:'#8a97a4','stroke-width':2,'data-initial-checkpoint':''});add(start,'title',{},'Initial checkpoint: u = (0, 1), objective values (0.8, 0.8)');
  for(let n=0;n<=N;n++){
   const target=refineObjectives(refineOptimum(refineInversePhi(n/N))),exact=refineObjectives(refineOptimum(h.weights[n])),current=h.points[n],r=N>24?3.5:5;
   const targetDot=add(front,'circle',{cx:fp.x(target[0]),cy:fp.y(target[1]),r:r+1.5,fill:'white',stroke:teal,'stroke-width':1.5,'data-reference-target':''});add(targetDot,'title',{},`Target front fraction ${(100*n/N).toFixed(1)}%`);
   const cx=fp.x(exact[0]),cy=fp.y(exact[1]);add(front,'path',{d:`M${cx-r-2} ${cy}H${cx+r+2}M${cx} ${cy-r-2}V${cy+r+2}`,stroke:gold,'stroke-width':1.8,'data-weight-optimum':''});
   const dot=add(front,'circle',{cx:fp.x(current[0]),cy:fp.y(current[1]),r,fill:blue,stroke:'white','stroke-width':1,'data-current-solution':''});add(dot,'title',{},`Slot ${n}: w = ${h.weights[n].toFixed(3)}, objective values (${current[0].toFixed(3)}, ${current[1].toFixed(3)})`);
  }
  const root=lab.querySelector('[data-refine-cdf]'),p=plot(root,{H:280,ylabel:'Φₜ(w), Φ(w)'});
  path(root,Array.from({length:301},(_,i)=>[i/300,refinePhi(i/300)]),p,teal,3);path(root,Array.from({length:301},(_,i)=>[i/300,interpolateGrid(h.cdf,i/300)]),p,blue,2,'6 4');
  h.weights.forEach(w=>add(root,'circle',{cx:p.x(w),cy:p.y(interpolateGrid(h.cdf,w)),r:3.5,fill:blue,stroke:'white','stroke-width':1}));
  const errorRoot=lab.querySelector('[data-refine-error]'),ep=plot(errorRoot,{H:280,xmax:maxRound,ymax:.5,xticks:[0,5,10,15,20],yticks:[0,.1,.2,.3,.4,.5],xlabel:'Outer round t',ylabel:'CDF error'});
  line(errorRoot,ep.x(0),ep.y(floor),ep.x(maxRound),ep.y(floor),'#8a97a4','4 5');path(errorRoot,history.slice(0,t+1).map(z=>[z.t,z.cdfError]),ep,blue,3).setAttribute('data-cdf-error-trace','');add(errorRoot,'circle',{cx:ep.x(t),cy:ep.y(h.cdfError),r:5,fill:gold,'data-cdf-error-current':''});
  const innerRoot=lab.querySelector('[data-refine-inner-error]'),ip=plot(innerRoot,{H:280,xmax:maxRound,ymax:.5,xticks:[0,5,10,15,20],yticks:[0,.1,.2,.3,.4,.5],xlabel:'Outer round t',ylabel:'Inner error'});
  path(innerRoot,history.slice(0,t+1).map(z=>[z.t,z.innerError]),ip,teal,3).setAttribute('data-inner-error-trace','');add(innerRoot,'circle',{cx:ip.x(t),cy:ip.y(h.innerError),r:5,fill:gold,'data-inner-error-current':''});
  put('[data-refine-observation]',`Round ${t}: ${N+1} slots use ${inner.value==='exact'?'exact scalarized solutions':inner.value+' gradient '+(+inner.value===1?'step':'steps')+' per slot'}. Increase N to improve the geometric resolution; advance rounds to refine the current estimate.`);
  lab.dataset.round=t;lab.dataset.cdfError=h.cdfError;lab.dataset.innerError=h.innerError;lab.dataset.floor=floor;
 };
 const stop=()=>{if(timer)clearInterval(timer);timer=undefined;const b=lab.querySelector('[data-refine-play]');b.textContent='Play rounds';b.setAttribute('aria-pressed','false');};
 const next=()=>{if(+round.value>=maxRound){stop();return;}round.value=+round.value+1;update();if(+round.value>=maxRound)stop();};
 window.addEventListener('resize',update); round.addEventListener('input',()=>{stop();update();});
 for(const e of [segments,inner])e.addEventListener('change',()=>{stop();round.value=0;getHistory();update();});
 lab.querySelector('[data-refine-next]').addEventListener('click',()=>{stop();next();});lab.querySelector('[data-refine-reset]').addEventListener('click',()=>{stop();round.value=0;update();});
 lab.querySelector('[data-refine-play]').addEventListener('click',()=>{if(timer)stop();else{if(+round.value===maxRound)round.value=0;timer=setInterval(next,280);const b=lab.querySelector('[data-refine-play]');b.textContent='Pause';b.setAttribute('aria-pressed','true');}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});getHistory();update();
}
