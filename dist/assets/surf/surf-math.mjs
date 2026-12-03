// Appendix F.1 quadratics, evaluated in the paper's raw objective coordinates.
export const resolution=2048;
export const optimum=w=>3*w/(1+2*w);
export const objectives=x=>[1.5*(x-1)**2,.5*x*x];
export const speed=w=>{const x=optimum(w);return Math.hypot(3*(x-1),x)*3/(1+2*w)**2;};
export function interpolateGrid(values,w){const r=Math.max(0,Math.min(1,w))*(values.length-1),i=Math.min(values.length-2,Math.floor(r));return values[i]+(r-i)*(values[i+1]-values[i]);}
export function inverseGrid(values,q){if(q<=0)return 0;if(q>=1)return 1;let a=0,b=values.length-1;while(b-a>1){const m=(a+b)>>1;if(values[m]<q)a=m;else b=m;}return (a+(q-values[a])/(values[b]-values[a]))/(values.length-1);}
export const arc=(()=>{const a=new Float64Array(resolution+1);for(let i=1;i<=resolution;i++)a[i]=a[i-1]+(speed((i-1)/resolution)+speed(i/resolution))/(2*resolution);return a;})();
export const totalLength=arc[resolution];
export const trueCDF=Float64Array.from(arc,x=>x/totalLength);
export const phi=w=>interpolateGrid(trueCDF,w);
export const inversePhi=q=>inverseGrid(trueCDF,q);
export function pchip(xs,ys){
 const n=xs.length,h=xs.slice(1).map((x,i)=>x-xs[i]),delta=h.map((x,i)=>(ys[i+1]-ys[i])/x),d=new Array(n);
 const edge=(h0,h1,a,b)=>{let v=((2*h0+h1)*a-h0*b)/(h0+h1);if(v*a<=0)v=0;else if(a*b<=0&&Math.abs(v)>3*Math.abs(a))v=3*a;return v;};
 d[0]=edge(h[0],h[1],delta[0],delta[1]);d[n-1]=edge(h[n-2],h[n-3],delta[n-2],delta[n-3]);
 for(let i=1;i<n-1;i++){if(delta[i-1]*delta[i]<=0)d[i]=0;else {const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];d[i]=(a+b)/(a/delta[i-1]+b/delta[i]);}}
 return w=>{if(w<=xs[0])return ys[0];if(w>=xs[n-1])return ys[n-1];let a=0,b=n-1;while(b-a>1){let m=(a+b)>>1;if(xs[m]<=w)a=m;else b=m;}const t=(w-xs[a])/h[a];return (2*t**3-3*t*t+1)*ys[a]+(t**3-2*t*t+t)*h[a]*d[a]+(-2*t**3+3*t*t)*ys[a+1]+(t**3-t*t)*h[a]*d[a+1];};
}
