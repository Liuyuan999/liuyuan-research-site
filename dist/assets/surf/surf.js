import {optimum,objectives,speed,phi,inversePhi,totalLength,interpolateGrid,runSURF} from './surf-math.mjs';
// Linked figures. Numerical model is defined in surf-tutorial-math.mjs.
const SVG_NS='http://www.w3.org/2000/svg';
const blue='#2456b0',teal='#087e83',gold='#cf8524',ink='#183451',grid='#e3eaf1',muted='#607186';
function el(tag,attrs={},label){const e=document.createElementNS(SVG_NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(label!==undefined)e.textContent=label;return e;}
function add(root,tag,attrs,label){const e=el(tag,attrs,label);root.append(e);return e;}
function line(root,x1,y1,x2,y2,color=grid,dash){return add(root,'line',{x1,y1,x2,y2,stroke:color,...(dash?{'stroke-dasharray':dash}:{})});}
function plot(root,{W=440,H=260,xmax=1,ymax=1,xlabel='w',ylabel='',xticks=[0,.5,1],yticks=[0,.5,1],log=false}={}){
 const narrow=window.matchMedia('(max-width: 620px)').matches; if(narrow&&W>440){W=440;H=215;} root.setAttribute('viewBox',`0 0 ${W} ${H}`); root.replaceChildren();const left=narrow?64:55,right=22,top=30,bottom=narrow?54:47; const tickFont=narrow?18:14,labelFont=narrow?19:15;
 const x=v=>left+(W-left-right)*v/xmax,y=v=>H-bottom-(H-bottom-top)*(log?(Math.log10(Math.max(1e-6,v))+6)/6:v/ymax);
 for(const tick of yticks){line(root,left,y(tick),W-right,y(tick));add(root,'text',{x:left-9,y:y(tick)+4,'text-anchor':'end',fill:muted,'font-size':tickFont},log?'10'+({'1':'⁰','0.01':'⁻²','0.0001':'⁻⁴','0.000001':'⁻⁶'}[String(tick)]||''):String(tick));}
 for(const tick of xticks){line(root,x(tick),H-bottom,x(tick),H-bottom+5,muted);add(root,'text',{x:x(tick),y:H-bottom+23,'text-anchor':'middle',fill:muted,'font-size':tickFont},String(tick));}
 line(root,left,top,left,H-bottom,ink);line(root,left,H-bottom,W-right,H-bottom,ink);
 add(root,'text',{x:W-right,y:H-7,'text-anchor':'end',fill:ink,'font-size':labelFont},xlabel);
 add(root,'text',{x:left,y:18,fill:ink,'font-size':labelFont},ylabel);return {x,y,left,right,top,bottom,W,H};
}
function path(root,pts,p,color=blue,width=3,dash){return add(root,'path',{d:pts.map((a,i)=>(i?'L':'M')+p.x(a[0]).toFixed(2)+','+p.y(a[1]).toFixed(2)).join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-linejoin':'round',...(dash?{'stroke-dasharray':dash}:{})});}
const curve=Array.from({length:241},(_,i)=>objectives(i/240));
const fmt=v=>v.toFixed(3),sci=v=>v<1e-12?'0':v.toExponential(2);
{
 const lab=document.querySelector('.dial-lab'),slider=lab.querySelector('#dial-weight');
 const update=()=>{
  const w=+slider.value,xv=optimum(w),point=objectives(xv),fraction=phi(w),velocity=speed(w),length=fraction*totalLength;
  const put=(selector,value)=>lab.querySelector(selector).textContent=value;
  put('#dial-value',fmt(w));put('[data-dial-w]',fmt(w));put('[data-dial-x]',fmt(xv));put('[data-dial-point]',`(${fmt(point[0])}, ${fmt(point[1])})`);put('[data-dial-speed-value]',fmt(velocity));put('[data-dial-length]',fmt(length));put('[data-dial-fraction]',`${(100*fraction).toFixed(1)}%`);
  const theta=Math.PI*(1-w),nx=70+43*Math.cos(theta),ny=78-43*Math.sin(theta),ax=70+52*Math.cos(theta),ay=78-52*Math.sin(theta);
  lab.querySelector('[data-gauge-needle]').setAttribute('d',`M70 78 L${nx} ${ny}`);lab.querySelector('[data-gauge-arc]').setAttribute('d',w===0?'M18 78':`M18 78 A52 52 0 ${w>1?1:0} 1 ${ax} ${ay}`);
  const front=lab.querySelector('[data-dial-front]'),fp=plot(front,{W:700,H:280,xmax:1.5,ymax:.5,xticks:[0,.5,1,1.5],yticks:[0,.25,.5],xlabel:'h₁⁹(x)',ylabel:'h₂(x)'});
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
 const lab=document.querySelector('.refinement-lab'),segments=lab.querySelector('#refine-segments'),inner=lab.querySelector('#refine-inner'),round=lab.querySelector('#refine-round');
 const cached=new Map(),floors=new Map();let history,timer;
 const getHistory=()=>{const N=+segments.value,K=inner.value==='exact'?Infinity:+inner.value,key=`${N}/${K}`;if(!cached.has(key))cached.set(key,runSURF(N,K,60));if(!floors.has(N))floors.set(N,runSURF(N,Infinity,120).at(-1).cdfError);history=cached.get(key);};
 const update=()=>{
  const t=+round.value,N=+segments.value,h=history[t],floor=floors.get(N),put=(selector,value)=>lab.querySelector(selector).textContent=value;
  put('[data-refine-round]',t);put('[data-refine-cdf-value]',sci(h.cdfError));put('[data-refine-inner-value]',sci(h.innerError));put('[data-refine-floor]',sci(floor));
  const root=lab.querySelector('[data-refine-cdf]'),p=plot(root,{H:280,ylabel:'Front fraction'});
  path(root,Array.from({length:301},(_,i)=>[i/300,phi(i/300)]),p,teal,3);path(root,Array.from({length:301},(_,i)=>[i/300,interpolateGrid(h.cdf,i/300)]),p,blue,2,'6 4');
  h.weights.forEach(w=>add(root,'circle',{cx:p.x(w),cy:p.y(interpolateGrid(h.cdf,w)),r:3.5,fill:blue,stroke:'white','stroke-width':1}));
  const errorRoot=lab.querySelector('[data-refine-error]'),ep=plot(errorRoot,{H:280,xmax:60,xticks:[0,20,40,60],log:true,yticks:[1,.01,.0001,.000001],xlabel:'Outer round t',ylabel:'CDF error · log scale'});
  line(errorRoot,ep.x(0),ep.y(floor),ep.x(60),ep.y(floor),'#8a97a4','4 5');path(errorRoot,history.slice(0,t+1).map(z=>[z.t,z.cdfError]),ep,blue,3);add(errorRoot,'circle',{cx:ep.x(t),cy:ep.y(h.cdfError),r:5,fill:gold});
  put('[data-refine-observation]',`Round ${t}: ${N+1} slots use ${inner.value==='exact'?'exact scalarized solutions':inner.value+' gradient '+(+inner.value===1?'step':'steps')+' per slot'}. Increase N to improve the geometric resolution; advance rounds to refine the current estimate.`);
  lab.dataset.round=t;lab.dataset.cdfError=h.cdfError;lab.dataset.innerError=h.innerError;lab.dataset.floor=floor;
 };
 const stop=()=>{if(timer)clearInterval(timer);timer=undefined;const b=lab.querySelector('[data-refine-play]');b.textContent='Play rounds';b.setAttribute('aria-pressed','false');};
 const next=()=>{if(+round.value>=60){stop();return;}round.value=+round.value+1;update();if(+round.value>=60)stop();};
 window.addEventListener('resize',update); round.addEventListener('input',()=>{stop();update();});
 for(const e of [segments,inner])e.addEventListener('change',()=>{stop();round.value=0;getHistory();update();});
 lab.querySelector('[data-refine-next]').addEventListener('click',()=>{stop();next();});lab.querySelector('[data-refine-reset]').addEventListener('click',()=>{stop();round.value=0;update();});
 lab.querySelector('[data-refine-play]').addEventListener('click',()=>{if(timer)stop();else{if(+round.value===60)round.value=0;timer=setInterval(next,280);const b=lab.querySelector('[data-refine-play]');b.textContent='Pause';b.setAttribute('aria-pressed','true');}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});getHistory();update();
}
