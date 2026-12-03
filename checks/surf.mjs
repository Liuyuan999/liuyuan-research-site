import assert from 'node:assert/strict';
import {optimum,objectives,speed,trueCDF,phi,inversePhi,pchip,runSURF,resolution,totalLength} from '../dist/assets/surf/surf-math.mjs';
let derivativeRelativeError=0,inverseError=0;
for(let i=1;i<100;i++){
 const w=i/100,eps=1e-6,a=objectives(optimum(w-eps)),b=objectives(optimum(w+eps)),numerical=Math.hypot(b[0]-a[0],b[1]-a[1])/(2*eps);
 derivativeRelativeError=Math.max(derivativeRelativeError,Math.abs(numerical-speed(w))/speed(w));inverseError=Math.max(inverseError,Math.abs(phi(inversePhi(w))-w));
}
assert.ok(derivativeRelativeError<1e-7);assert.ok(inverseError<1e-12);
assert.equal(phi(0),0);assert.equal(phi(1),1);assert.ok(totalLength>1.5&&totalLength<2);
for(let i=1;i<=resolution;i++)assert.ok(trueCDF[i]>trueCDF[i-1]);
const c=pchip([0,.05,.4,.7,1],[0,.02,.6,.65,1]);let last=-1;
for(let i=0;i<=10000;i++){let v=c(i/10000);assert.ok(v>=last-1e-14&&v>=-1e-14&&v<=1+1e-14);last=v;}
const floors=[];
for(const N of [6,12,24,48]){
 const history=runSURF(N,8,60),tail=history.at(-1),exact=runSURF(N,Infinity,120).at(-1);
 assert.equal(tail.weights.length,N+1);assert.equal(tail.states.length,N+1);assert.ok(tail.cdfError<history[0].cdfError/10);assert.ok(tail.innerError<1e-8);
 for(const h of history){assert.equal(h.cdf[0],0);assert.equal(h.cdf.at(-1),1);for(let i=1;i<h.cdf.length;i++)assert.ok(h.cdf[i]>h.cdf[i-1]);}
 floors.push({N,error:exact.cdfError});
}
for(let i=1;i<floors.length;i++)assert.ok(floors[i].error<floors[i-1].error);
// Compare the demonstration's numerical reference against a much finer integration.
const fineResolution=131072;let integral=0,referenceMaxDifference=0;const fine=[];
for(let i=0;i<=fineResolution;i++){if(i)integral+=(speed((i-1)/fineResolution)+speed(i/fineResolution))/(2*fineResolution);if(i%(fineResolution/resolution)===0)fine.push(integral);}
for(let i=0;i<=resolution;i++)referenceMaxDifference=Math.max(referenceMaxDifference,Math.abs(fine[i]/integral-trueCDF[i]));
assert.ok(referenceMaxDifference<2e-6);
const report={result:'passed',derivativeRelativeError,inverseError,referenceMaxDifference,observedLateRoundErrors:floors};
console.log(JSON.stringify(report,null,2));
