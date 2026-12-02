import test from 'node:test';
import assert from 'node:assert/strict';
import {LevelProgress,LEVELS} from '../levels.js';

test('70 percent unlocks the next level; 69.9 does not',()=>{
  const p=new LevelProgress();
  assert.equal(p.select(1),false);
  assert.equal(p.record(69.9),false);assert.equal(p.next(),false);
  assert.equal(p.record(70),true);assert.equal(p.unlocked,1);
  assert.equal(p.next(),true);assert.equal(p.current,1);
  assert.equal(p.select(2),false);
  p.record(85);assert.equal(p.next(),true);
  p.record(100);assert.equal(p.next(),false);assert.equal(p.current,LEVELS.length-1);
});
test('best scores and unlocks survive reload without skipping a locked level',()=>{
  const p=new LevelProgress();p.record(82);p.record(22);p.next();
  const restored=new LevelProgress(p.snapshot());
  assert.deepEqual(restored.snapshot(),{best:[82,0,0],current:1});
  assert.equal(new LevelProgress({best:[0,100,100],current:2}).current,0);
  assert.deepEqual(new LevelProgress({best:['100',NaN,Infinity],current:99}).snapshot(),{best:[0,0,0],current:0});
});
