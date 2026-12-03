import test from 'node:test';
import assert from 'node:assert/strict';
import {wheatCase,WHEAT_CASE_DURATION} from '../wheat-case.js';
test('wheat input keeps contact continuous across stage boundaries and stays inside the cup',()=>{
 for(const t of [2,5,5.25])assert.ok(Math.hypot(...wheatCase(t).point.map((v,i)=>v-wheatCase(t-1e-6).point[i]))<.00001);
 for(let t=0;t<WHEAT_CASE_DURATION;t+=1/60){const s=wheatCase(t);assert.ok(Math.hypot(s.point[0]-.5,s.point[1]-.5)<.49);assert.ok([.32,.75].includes(s.flow));assert.ok([.5,1].includes(s.height));}
 assert.equal(wheatCase(WHEAT_CASE_DURATION),null);
});
test('wheat changes from forward base to retreat leaves, then stops rocking for the cut',()=>{
 assert.ok(wheatCase(1).point[1]>wheatCase(0).point[1]);
 assert.ok(wheatCase(4).point[1]<wheatCase(2).point[1]);
 assert.equal(wheatCase(5.25).height,1);assert.equal(wheatCase(6).point[0],.5);
});
