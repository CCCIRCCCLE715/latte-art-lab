import test from 'node:test';
import assert from 'node:assert/strict';
import {swanCase,SWAN_POUR_DURATION,SWAN_CASE_DURATION} from '../swan-case.js';
import {LEVELS,LevelProgress} from '../levels.js';
test('swan pours continuously inside the cup using only available settings',()=>{
 for(const t of [2.5,4.5,5.4,5.9,7.35,7.90,8.40])assert.ok(Math.hypot(...swanCase(t).point.map((v,i)=>v-swanCase(t-1e-6).point[i]))<.00001);
 for(let t=0;t<SWAN_POUR_DURATION;t+=1/60){const s=swanCase(t);assert.ok(Math.hypot(s.point[0]-.5,s.point[1]-.5)<.475);assert.ok([.12,.32,.75].includes(s.flow));assert.ok([0,.5,1].includes(s.height));assert.deepEqual(Object.keys(s).sort(),['flow','height','point','stage']);}
});
test('swan lifts to cut the wing, uses a low flow neck, and stops pouring before rotating',()=>{
 assert.equal(swanCase(4.9).height,1);assert.equal(swanCase(6.6).flow,.12);
 assert.equal(swanCase(8.1).height,1);
 for(let t=SWAN_POUR_DURATION;t<SWAN_CASE_DURATION;t+=.05){assert.equal(swanCase(t).flow,0);assert.ok(swanCase(t).rotation<=Math.PI);}
 assert.equal(swanCase(SWAN_CASE_DURATION),null);
 assert.equal(LEVELS[2].id,'swan');assert.ok(LEVELS[2].tutorial.includes('689bc3d0000000001d0093f8'));
 assert.equal(new LevelProgress().select(2),false);
});

test('wing gathers at the inner root before a separate narrow body contour and head pull',()=>{
 const root=swanCase(5.4).point;
 assert.ok(Math.hypot(root[0]-.5,root[1]-.5)<.08);
 for(let t=5.4;t<5.9;t+=.05){assert.equal(swanCase(t).height,1);assert.equal(swanCase(t).flow,.12);}
 assert.deepEqual(swanCase(7.35).point,swanCase(7.89).point);
 assert.equal(swanCase(7.89).height,0);assert.equal(swanCase(7.89).flow,.12);
 assert.equal(swanCase(7.91).height,1);assert.equal(swanCase(7.91).flow,.12);
 assert.ok(swanCase(8.39).point[0]-swanCase(7.91).point[0]>.10);
});

test('neck moves at steady speed without a pooling pause at the bend',()=>{
 const steps=290,distances=[];
 for(let i=1;i<steps;i++){
  const a=swanCase(5.9+(i-1)*1.45/steps).point,b=swanCase(5.9+i*1.45/steps).point;
  distances.push(Math.hypot(b[0]-a[0],b[1]-a[1]));
 }
 assert.ok(Math.min(...distances)>0);
 assert.ok(Math.max(...distances)/Math.min(...distances)<1.05);
});
