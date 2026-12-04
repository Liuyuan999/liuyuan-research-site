// An illustrative symmetric quadratic, using the paper's decision variable u.
// Both losses range from 0 to 1 along the exact Pareto front.
const {resolution, interpolateGrid, inverseGrid, pchip} = await import('./surf-math.mjs'+new URL(import.meta.url).search);
export {resolution};
export const optimum = w => [4*(1-w)/(4-3*w), (1-w)/(1+3*w)];
export const objectives = ([u1,u2]) => [(u1*u1+4*u2*u2)/5, (4*(1-u1)**2+(1-u2)**2)/5];
export function speed(w) {
  const [u1,u2] = optimum(w), d1 = -4/(4-3*w)**2, d2 = -4/(1+3*w)**2;
  return Math.hypot((2*u1*d1+8*u2*d2)/5, (-8*(1-u1)*d1-2*(1-u2)*d2)/5);
}
export const arc = (() => {
  const values = new Float64Array(resolution+1);
  for(let i=1;i<=resolution;i++) values[i] = values[i-1]+(speed((i-1)/resolution)+speed(i/resolution))/(2*resolution);
  return values;
})();
export const totalLength = arc[resolution];
export const trueCDF = Float64Array.from(arc, value => value/totalLength);
export const phi = w => interpolateGrid(trueCDF,w);
export const inversePhi = q => inverseGrid(trueCDF,q);
const cv = values => {
  const mean = values.reduce((a,b)=>a+b,0)/values.length;
  return Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length)/mean;
};
export const initialDecision = Object.freeze([0,1]);
export function runSURF(N=12,K=1,rounds=20,alpha=.5) {
  let cdf = Float64Array.from({length:resolution+1},(_,i)=>i/resolution);
  let states = Array.from({length:N+1},()=>[...initialDecision]);
  const history = [];
  // Frame zero is untrained. Each solved frame records the CDF used for its weights,
  // then reconstructs the map for the next frame.
  for(let t=0;t<=rounds;t++) {
    const weights = Array.from({length:N+1},(_,n)=>inverseGrid(cdf,n/N));
    if(t>0) states = states.map(([u1,u2],n)=>{
      const w = weights[n];
      if(K===Infinity) return optimum(w);
      // Gradient descent on w h_1 + (1-w) h_2, with step size 5/8.
      for(let k=0;k<K;k++) {
        u1 -= ((4-3*w)*u1-4*(1-w))/4;
        u2 -= ((1+3*w)*u2-(1-w))/4;
      }
      return [u1,u2];
    });
    const points = states.map(objectives);
    const lengths = points.slice(1).map((z,n)=>Math.hypot(z[0]-points[n][0],z[1]-points[n][1]));
    const cumulative = [0];
    lengths.forEach(d=>cumulative.push(cumulative.at(-1)+d));
    const total = cumulative.at(-1);
    const cdfError = Math.max(...cdf.map((value,i)=>Math.abs(value-trueCDF[i])));
    const innerError = Math.max(...states.map((u,n)=>{const exact=optimum(weights[n]);return Math.hypot(u[0]-exact[0],u[1]-exact[1]);}));
    history.push({t,weights,states:states.map(u=>[...u]),points,cdf:new Float64Array(cdf),cdfError,innerError,spacingCV:total>1e-14?cv(lengths):null});
    if(t>0 && total>1e-14) {
      const reconstructed = pchip(weights,cumulative.map(value=>value/total));
      cdf = Float64Array.from(cdf,(value,i)=>(1-alpha)*value+alpha*reconstructed(i/resolution));
      cdf[0]=0; cdf[resolution]=1;
    }
  }
  return history;
}
