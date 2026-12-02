import test from 'node:test';
import assert from 'node:assert/strict';
import {PourPressure} from '../pressure-input.js';

test('mouse and unsupported touch use full flow',()=>{
  const p=new PourPressure();
  assert.equal(p.pointer({pointerType:'mouse',pressure:.5}),1);
  assert.equal(p.pointer({pointerType:'touch',pressure:.5}),1);
  assert.equal(p.pointer({pointerType:'touch',pressure:0}),1);
  assert.equal(p.force({force:.5}),null);
  assert.equal(p.force({force:0}),null);
});
test('touch pressure follows 0–1 after hardware pressure is observed',()=>{
  const p=new PourPressure();
  for(const value of [.2,.8,.5,1,0])assert.equal(p.pointer({pointerType:'touch',pressure:value}),value);
});
test('pen pressure is direct and bounded',()=>{
  const p=new PourPressure();
  for(const value of [0,.2,.5,1])assert.equal(p.pointer({pointerType:'pen',pressure:value}),value);
  assert.equal(p.pointer({pointerType:'pen',pressure:2}),1);
});
test('Safari force tracks pressure including zero once detected',()=>{
  const p=new PourPressure();
  for(const value of [.3,.5,1,0])assert.equal(p.force({force:value}),value);
});
