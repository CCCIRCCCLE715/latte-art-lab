import test from 'node:test';
import assert from 'node:assert/strict';
import {wheatPour,WHEAT_POUR_DURATION,wheatFill} from '../wheat-pour.js';
test('wheat pour ends with a fast high central lift that narrows to the tip',()=>{
 const start=wheatPour(6.825),end=wheatPour(WHEAT_POUR_DURATION-.001);
 assert.ok(WHEAT_POUR_DURATION-6.825<.65);
 assert.equal(start.height,1);assert.equal(end.height,1);
 assert.ok(Math.abs(start.point[0]-.5)<.12);assert.ok(Math.abs(end.point[0]-.5)<.12);
 assert.ok(Math.abs(end.point[0]-start.point[0])>.12);
 assert.ok(end.point[1]>.85);assert.ok(end.cutTaper<.13);
 assert.ok(start.cutTaper>end.cutTaper);
 assert.equal(wheatPour(WHEAT_POUR_DURATION),null);
});

test('fuller wheat uses varied flow and a gently tilted, continuous path inside the cup',()=>{
 assert.notEqual(wheatPour(.5).flow,wheatPour(1).flow);
 for(const t of [2.6,6.5,6.825])assert.ok(Math.hypot(...wheatPour(t).point.map((v,i)=>v-wheatPour(t-1e-6).point[i]))<.0001);
 for(let t=0;t<WHEAT_POUR_DURATION;t+=1/60){const s=wheatPour(t);assert.ok(Math.hypot(s.point[0]-.5,s.point[1]-.5)<.47);assert.ok(s.flow>0&&s.flow<=1);}
});

test('liquid starts low and rises only with poured volume, stopping at the rim',()=>{
 assert.equal(wheatFill(0),0);assert.equal(wheatFill(24),.5);assert.equal(wheatFill(48),1);assert.equal(wheatFill(80),1);
 let previous=0;for(let used=0;used<=60;used+=.2){const fill=wheatFill(used);assert.ok(fill>=previous&&fill<=1);previous=fill;}
});

test('slowing the hand also slows surface transport and deposition instead of piling up more milk',()=>{
 for(const t of [0,.5,2,4,6])assert.ok(Math.abs(wheatPour(t).simulationRate-1/1.3)<1e-8);
 assert.equal(wheatPour(7).simulationRate,1);
});

test('left strokes reach farther while successive ribbons have different flow',()=>{
 const right=wheatPour(1.3/12),left=wheatPour(1.3/4);
 const flows=Array.from({length:6},(_,i)=>wheatPour((i+.25)*1.3/3).flow);
 assert.ok(Math.max(...flows)>Math.min(...flows)*1.6);
 const across=s=>(s.point[0]-.5)*Math.cos(.2)+(s.point[1]-.5)*Math.sin(.2);
 const center=wheatPour(1.3/6),axis=across(center);
 assert.ok(axis-across(left)>(across(right)-axis)*2);
});
