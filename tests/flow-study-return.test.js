import test from 'node:test';
import assert from 'node:assert/strict';
import {returnTarget} from '../flow-study/return-response.js';
test('a stationary incoming stream builds circulation as milk accumulates',()=>{
 assert.equal(returnTarget(0,0,0),0);
 assert.ok(returnTarget(0,0,25)>.9);
 assert.ok(returnTarget(0,0,5)<returnTarget(0,0,25));
});
test('gentle movement retains discharge circulation and fast movement weakens it',()=>{
 const stationary=returnTarget(0,0,25),slow=returnTarget(0,.06,25);
 assert.ok(slow>stationary*.9);
 assert.ok(returnTarget(0,.6,25)<stationary*.35);
});
