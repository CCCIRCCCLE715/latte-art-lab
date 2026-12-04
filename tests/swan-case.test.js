import test from 'node:test';
import assert from 'node:assert/strict';
import {swanCase,SWAN_POUR_DURATION,SWAN_CASE_DURATION} from '../swan-case.js';
import {LEVELS,LevelProgress} from '../levels.js';
test('swan pours continuously inside the cup using only available settings',()=>{
 for(const t of [3,5,5.9,6.4,6.55,7.85,8.40,8.90])assert.ok(Math.hypot(...swanCase(t).point.map((v,i)=>v-swanCase(t-1e-6).point[i]))<.00001);
 for(let t=0;t<SWAN_POUR_DURATION;t+=1/60){const s=swanCase(t);assert.ok(Math.hypot(s.point[0]-.5,s.point[1]-.5)<.475);assert.ok([.12,.32,.75].includes(s.flow));assert.ok([0,.5,1].includes(s.height));assert.deepEqual(Object.keys(s).sort(),['flow','height','point','stage']);}
});
test('swan lifts to cut the wing, uses a low flow neck, and stops pouring before rotating',()=>{
 assert.equal(swanCase(5.4).height,1);assert.equal(swanCase(7.1).flow,.12);
 assert.equal(swanCase(8.6).height,1);
 for(let t=SWAN_POUR_DURATION;t<SWAN_CASE_DURATION;t+=.05){assert.equal(swanCase(t).flow,0);assert.ok(swanCase(t).rotation<=Math.PI);}
 assert.equal(swanCase(SWAN_CASE_DURATION),null);
 assert.equal(LEVELS[2].id,'swan');assert.ok(LEVELS[2].tutorial.includes('689bc3d0000000001d0093f8'));
 assert.equal(new LevelProgress().select(2),false);
});

test('wing gathers at the inner root before a separate narrow body contour and head pull',()=>{
 const root=swanCase(5.9).point;
 assert.ok(Math.hypot(root[0]-.5,root[1]-.5)<.07);
 for(let t=5.9;t<6.4;t+=.05){assert.equal(swanCase(t).height,1);assert.equal(swanCase(t).flow,.12);}
 assert.deepEqual(swanCase(7.85).point,swanCase(8.39).point);
 assert.equal(swanCase(8.39).height,0);assert.equal(swanCase(8.39).flow,.12);
 assert.equal(swanCase(8.41).height,1);assert.equal(swanCase(8.41).flow,.12);
 assert.ok(swanCase(8.89).point[0]-swanCase(8.41).point[0]>.10);
});
