import test from 'node:test';
import assert from 'node:assert/strict';
import {angleDelta,cupPoint,rotateMask} from '../cup-rotation.js';
test('rotated pointer still maps onto the visible milk contact point',()=>{
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const x=100+30*Math.cos(angle),y=100+30*Math.sin(angle);
    const point=cupPoint(x,y,100,100,100,angle);
    assert.ok(Math.abs(point[0]-.8)<1e-10);assert.ok(Math.abs(point[1]-.5)<1e-10);
  }
});
test('rim drag crosses the angle seam without a full-turn jump',()=>{
  assert.ok(Math.abs(angleDelta(Math.PI-.02,-Math.PI+.02)-.04)<1e-10);
});
test('scoring follows the displayed clockwise cup orientation',()=>{
  const mask=new Uint8Array(25);mask[2]=1;
  assert.equal(rotateMask(mask,5,Math.PI/2)[14],1);
  assert.equal(rotateMask(mask,5,Math.PI)[22],1);
  assert.deepEqual(rotateMask(mask,5,Math.PI*2),mask);
});
