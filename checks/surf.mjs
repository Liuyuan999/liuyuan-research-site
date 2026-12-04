import assert from 'node:assert/strict';
import fs from 'node:fs';
import {optimum,objectives,speed,trueCDF,phi,inversePhi,pchip,resolution,totalLength} from '../dist/assets/surf/surf-math.mjs';
import * as refined from '../dist/assets/surf/surf-refinement-math.mjs';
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
// Verify the equal-scale vector example independently of the scalar illustration.
let vectorDerivativeError=0, vectorInverseError=0;
assert.deepEqual(refined.objectives(refined.optimum(0)),[1,0]);
assert.deepEqual(refined.objectives(refined.optimum(1)),[0,1]);
for(let i=0;i<=100;i++) {
 const w=i/100,u=refined.optimum(w),point=refined.objectives(u);
 assert.ok(point.every(value=>value>=0&&value<=1));
 // The exact minimizer must have zero gradient of the weighted loss.
 assert.ok(Math.abs((4-3*w)*u[0]-4*(1-w))<1e-14);
 assert.ok(Math.abs((1+3*w)*u[1]-(1-w))<1e-14);
 vectorInverseError=Math.max(vectorInverseError,Math.abs(refined.phi(refined.inversePhi(w))-w));
 assert.ok(Math.abs(refined.phi(w)+refined.phi(1-w)-1)<1e-12);
 if(i>0&&i<100) {
  const eps=1e-6,a=refined.objectives(refined.optimum(w-eps)),b=refined.objectives(refined.optimum(w+eps));
  const numerical=Math.hypot(b[0]-a[0],b[1]-a[1])/(2*eps);
  vectorDerivativeError=Math.max(vectorDerivativeError,Math.abs(numerical-refined.speed(w))/refined.speed(w));
 }
}
assert.ok(vectorDerivativeError<1e-7);assert.ok(vectorInverseError<1e-12);
assert.ok(Math.abs(refined.inversePhi(.25)-.102913)<1e-6);
const floors=[];
for(const N of [6,12,24,48]) {
 const history=refined.runSURF(N,8,60),tail=history.at(-1),exact=refined.runSURF(N,Infinity,120).at(-1);
 assert.equal(tail.weights.length,N+1);assert.equal(tail.states.length,N+1);
 assert.ok(tail.cdfError<history[0].cdfError/10);assert.ok(tail.innerError<1e-8);
 for(const h of history) {
  assert.equal(h.cdf[0],0);assert.equal(h.cdf.at(-1),1);
  for(let i=1;i<h.cdf.length;i++)assert.ok(h.cdf[i]>h.cdf[i-1]);
  assert.ok(h.states.every(u=>u.length===2&&u.every(value=>value>=0&&value<=1)));
 }
 floors.push({N,error:exact.cdfError});
}
for(let i=1;i<floors.length;i++)assert.ok(floors[i].error<floors[i-1].error);
const oneStep=refined.runSURF(12,1,16).at(-1),eightSteps=refined.runSURF(12,8,16).at(-1);
assert.ok(eightSteps.innerError<oneStep.innerError);
assert.ok(eightSteps.cdfError<oneStep.cdfError);
const exactSixteen=refined.runSURF(12,Infinity,16).at(-1);
assert.ok(Math.abs(eightSteps.weights[3]-exactSixteen.weights[3])<1e-5);
// The published default exposes a poor first solve and improvement over 20 updates.
const defaults=refined.runSURF(),first=defaults[0],lastDefault=defaults.at(-1);
assert.equal(defaults.length,21);assert.equal(lastDefault.t,20);
assert.deepEqual(refined.objectives(refined.initialDecision),[.8,.8]);
assert.ok(first.states.every(u=>u[0]===0&&u[1]===1));assert.ok(first.points.every(z=>z[0]===.8&&z[1]===.8));
assert.equal(first.spacingCV,null);assert.ok(first.innerError>1.1);assert.ok(lastDefault.innerError<first.innerError/100);
assert.ok(lastDefault.cdfError<first.cdfError/25);
assert.ok(Math.abs(lastDefault.weights[3]-refined.inversePhi(.25))<.002);
const exactInitialized=refined.runSURF(12,Infinity,20);
assert.ok(exactInitialized[0].innerError>1.1);
assert.ok(exactInitialized.slice(1).every(h=>h.innerError===0));
assert.deepEqual([...defaults[0].cdf],[...defaults[1].cdf]);
assert.ok(defaults.every(h=>h.cdfError+h.innerError<=1.5));
// Compare the demonstration's numerical reference against a much finer integration.
const fineResolution=131072;let integral=0,referenceMaxDifference=0;const fine=[];
for(let i=0;i<=fineResolution;i++){if(i)integral+=(speed((i-1)/fineResolution)+speed(i/fineResolution))/(2*fineResolution);if(i%(fineResolution/resolution)===0)fine.push(integral);}
for(let i=0;i<=resolution;i++)referenceMaxDifference=Math.max(referenceMaxDifference,Math.abs(fine[i]/integral-trueCDF[i]));
assert.ok(referenceMaxDifference<2e-6);
let vectorReferenceMaxDifference=0,vectorIntegral=0;const vectorFine=[];
for(let i=0;i<=fineResolution;i++){if(i)vectorIntegral+=(refined.speed((i-1)/fineResolution)+refined.speed(i/fineResolution))/(2*fineResolution);if(i%(fineResolution/resolution)===0)vectorFine.push(vectorIntegral);}
for(let i=0;i<=resolution;i++)vectorReferenceMaxDifference=Math.max(vectorReferenceMaxDifference,Math.abs(vectorFine[i]/vectorIntegral-refined.trueCDF[i]));
assert.ok(vectorReferenceMaxDifference<2e-6);
const report={result:'passed',derivativeRelativeError,inverseError,referenceMaxDifference,vectorDerivativeError,vectorInverseError,vectorReferenceMaxDifference,observedLateRoundErrors:floors};
console.log(JSON.stringify(report,null,2));

// Check the recorded comparison independently of its rendering and generation runner.
const baselines=JSON.parse(fs.readFileSync(new URL('../dist/assets/surf/quadratic-baselines.json',import.meta.url),'utf8'));
assert.equal(baselines.cases.length,9);
for(const {p,N,methods} of baselines.cases){
 assert.deepEqual(Object.keys(methods).sort(),['nsga3','ols','umod']);
 for(const [key,run] of Object.entries(methods)){
  assert.equal(run.x.length,N+1);assert.equal(run.points.length,N+1);assert.equal(run.returned_count,N+1);
  run.x.forEach((x,i)=>{assert.ok(x>=0&&x<=1&&(i===0||x>=run.x[i-1]));assert.ok(Math.abs(run.points[i][0]-(1-x)**2)<1e-12);assert.ok(Math.abs(run.points[i][1]-x*x)<1e-12);assert.ok(Math.abs(run.raw_objectives[i][0]-Math.sqrt(p)/2*(x-1)**2)<1e-12);});
  if(key==='ols'){assert.equal(run.scalarization_solves,N+1);assert.ok(run.selected_optimistic_priorities.every(v=>v>0));run.weights.forEach((w,i)=>assert.ok(Math.abs(run.x[i]-Math.sqrt(p)*w/(1+(Math.sqrt(p)-1)*w))<1e-12));}
  else assert.equal(run.vector_evaluations,481*(N+1));
 }
 assert.equal(methods.umod.pf_model_updates,4);
}
console.log('Recorded quadratic comparison: nine settings and 27 baseline runs verified.');
