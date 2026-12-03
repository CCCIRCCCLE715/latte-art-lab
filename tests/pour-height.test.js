import test from 'node:test';
import assert from 'node:assert/strict';
import {heightProfile} from '../pour-height.js';
test('low and middle select coherent foam and textured pouring respectively',()=>{
 assert.deepEqual(heightProfile(0),{height:0,cut:0,surface:1,texture:0});
 assert.deepEqual(heightProfile(.5),{height:.4,cut:0,surface:1,texture:1});
});
test('high always pulls without depositing a thin white line, including former 80-90 percent values',()=>{
 for(const height of [.75,.8,.85,.9,1])assert.deepEqual(heightProfile(height),{height:1,cut:1,surface:0,texture:0});
});
test('all height inputs resolve to exactly three modes with explicit boundaries',()=>{
 const modes=new Set();for(let i=0;i<=100;i++)modes.add(JSON.stringify(heightProfile(i/100)));
 assert.equal(modes.size,3);
 assert.equal(heightProfile(.249).height,0);
 assert.equal(heightProfile(.25).height,.4);
 assert.equal(heightProfile(.749).height,.4);
 assert.equal(heightProfile(.75).height,1);
});
test('cocoa stays independent and legacy high still only pulls',()=>{
 assert.deepEqual(heightProfile(1,'cocoa'),heightProfile(0));
 assert.equal(heightProfile(0,'fine').surface,0);
});
