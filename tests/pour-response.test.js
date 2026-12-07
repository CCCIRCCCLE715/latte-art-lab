import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceReturn,surfaceTransportFlow} from '../pour-response.js';
const evolve=(value,speed,seconds,hz)=>{for(let i=0;i<seconds*hz;i++)value=advanceReturn(value,speed,1/hz);return value;};
test('holding rebuilds return flow while a traveling stroke disrupts it quickly',()=>{
 const held=evolve(0,0,3,60);
 assert.ok(held>.9);
 const moving=evolve(held,.5,.3,60);
 assert.ok(moving<.05);
 assert.ok(evolve(moving,0,3,60)>.9);
});
test('small hand movements retain more return flow than a fast sweep',()=>{
 assert.ok(evolve(0,.04,3,60)>.8);
 assert.ok(evolve(0,.3,1,60)<.05);
});
test('response is time based rather than frame-count based',()=>{
 for(const speed of [0,.04,.5])assert.ok(Math.abs(evolve(.4,speed,1,30)-evolve(.4,speed,1,120))<1e-10);
});

test('a short tap ends before the extra shoulder return starts',()=>{
 assert.ok(evolve(0,0,.15,60)<.25);
 assert.ok(evolve(0,0,1,60)>.25);
 assert.ok(evolve(0,0,1,60)<.85);
});

test('remote thin pours retain surface transport while stopping and standalone flow stay unchanged',()=>{
 for(const flow of [.08,.16,.24,.36,.42]){
  const volume=flow*.92;
  assert.ok(surfaceTransportFlow(volume,true)>volume);
  assert.equal(surfaceTransportFlow(volume,false),volume);
 }
 assert.equal(surfaceTransportFlow(0,true),0);
});
