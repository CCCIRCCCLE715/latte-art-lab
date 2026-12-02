import test from 'node:test';
import assert from 'node:assert/strict';
import {foamMask,matchPattern} from '../matching.js';
const size=64,mask=fn=>Uint8Array.from({length:size*size},(_,i)=>fn(i%size,Math.floor(i/size))?1:0);
const target=mask((x,y)=>x>15&&x<45&&y>14&&y<48&&(x<27||y>32));
test('blank coffee scores zero and identical foreground scores 100',()=>{
  assert.equal(matchPattern(new Uint8Array(size*size),target),0);
  assert.equal(matchPattern(target,target),100);
});
test('small positional changes are allowed; a filled cup and a tiny dot fail',()=>{
  const shifted=mask((x,y)=>target[(y-3)*size+x-4]);
  assert.ok(matchPattern(shifted,target)>=95);
  assert.ok(matchPattern(mask(()=>true),target)<70);
  assert.ok(matchPattern(mask((x,y)=>Math.hypot(x-32,y-32)<2),target)<70);
});
test('texture extraction flips WebGL rows and excludes the cup border',()=>{
  const n=128,field=new Float32Array(n*n*4);
  for(let y=0;y<2;y++)for(let x=0;x<2;x++)field[((n-1-(30+y))*n+60+x)*4]=1;
  field[0]=1;
  const result=foamMask(field,n);
  assert.equal(result[15*64+30],1);
  assert.equal(result[48*64+30],0);
  assert.equal(result[0],0);
});
