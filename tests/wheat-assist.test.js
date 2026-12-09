import test from 'node:test';
import assert from 'node:assert/strict';
import {WheatAssist, HighFinishGuard, centerHeartPoint, WHEAT_ASSIST_END} from '../wheat-assist.js';
import {wheatCase} from '../wheat-case.js';

test('wheat assist guides milk pour toward wheatCase before high-height finish while preserving user influence', () => {
  const assist = new WheatAssist();
  const userPoint = [0.64, 0.24];
  const target = wheatCase(0);
  const res = assist.step(1 / 60, {
    levelId: 'wheat',
    active: true,
    demo: false,
    tool: 'milk',
    point: userPoint,
    flow: 1,
    height: 0
  });

  assert.equal(res.assisted, true);
  assert.equal(res.height, 0.5);
  assert.equal(res.stage, target.stage);
  // Point is pulled closer to wheatCase(0).point than userPoint, but not identical to target.
  const distUser = Math.hypot(userPoint[0] - target.point[0], userPoint[1] - target.point[1]);
  const distGuided = Math.hypot(res.point[0] - target.point[0], res.point[1] - target.point[1]);
  assert.ok(distGuided < distUser * 0.4);
  assert.ok(distGuided > 0.01);
  // Flow is blended toward target.flow (0.75) from user flow (1.0).
  assert.ok(res.flow > target.flow && res.flow < 1);
});

test('wheat assist stops completely at 5.25s so the final high-height pull-through is fully manual', () => {
  const assist = new WheatAssist();
  const steps = Math.round(WHEAT_ASSIST_END * 60);
  for (let i = 0; i < steps; i++) {
    const res = assist.step(1 / 60, {
      levelId: 'wheat',
      active: true,
      demo: false,
      tool: 'milk',
      point: [0.52, 0.3],
      flow: 0.8,
      height: 0.5
    });
    assert.equal(res.assisted, true);
  }

  assert.equal(assist.done, true);
  assert.equal(assist.readyToFinish, true);

  // Any pour at or after 5.25s passes through raw user input unmodified.
  const finishInput = {
    levelId: 'wheat',
    active: true,
    demo: false,
    tool: 'milk',
    point: [0.47, 0.62],
    flow: 0.75,
    height: 1
  };
  const after = assist.step(1 / 60, finishInput);
  assert.equal(after.assisted, false);
  assert.deepEqual(after.point, finishInput.point);
  assert.equal(after.flow, finishInput.flow);
  assert.equal(after.height, finishInput.height);
});

test('switching to high height disengages wheat assist immediately for manual pull-through', () => {
  const assist = new WheatAssist();
  // Pour for 1 second in the body phase.
  for (let i = 0; i < 60; i++) {
    assist.step(1 / 60, {
      levelId: 'wheat',
      active: true,
      demo: false,
      tool: 'milk',
      point: [0.5, 0.4],
      flow: 0.75,
      height: 0.5
    });
  }
  assert.equal(assist.done, false);

  // User raises to high height to finish early: zero correction and locks assist off until reset.
  const highRes = assist.step(1 / 60, {
    levelId: 'wheat',
    active: true,
    demo: false,
    tool: 'milk',
    point: [0.55, 0.65],
    flow: 0.75,
    height: 1
  });
  assert.equal(highRes.assisted, false);
  assert.deepEqual(highRes.point, [0.55, 0.65]);
  assert.equal(highRes.height, 1);
  assert.equal(assist.done, true);

  // Lowering height afterward does not snap back into body correction until reset.
  const later = assist.step(1 / 60, {
    levelId: 'wheat',
    active: true,
    demo: false,
    tool: 'milk',
    point: [0.42, 0.5],
    flow: 0.5,
    height: 0.5
  });
  assert.equal(later.assisted, false);
  assert.deepEqual(later.point, [0.42, 0.5]);
});

test('wheat assist is inactive when disabled, on other levels, during demo, or with non-milk tools', () => {
  const assist = new WheatAssist();
  for (const params of [
    {enabled: false, levelId: 'wheat', active: true, demo: false, tool: 'milk', point: [0.6, 0.4], flow: 1, height: 0.5},
    {levelId: 'heart', active: true, demo: false, tool: 'milk', point: [0.6, 0.4], flow: 1, height: 0.5},
    {levelId: 'swan', active: true, demo: false, tool: 'milk', point: [0.6, 0.4], flow: 1, height: 0.5},
    {levelId: 'wheat', active: true, demo: true, tool: 'milk', point: [0.6, 0.4], flow: 1, height: 0.5},
    {levelId: 'wheat', active: true, demo: false, tool: 'cocoa', point: [0.6, 0.4], flow: 1, height: 0.5},
    {levelId: 'wheat', active: false, demo: false, tool: 'milk', point: [0.6, 0.4], flow: 0, height: 0.5}
  ]) {
    const res = assist.step(1 / 60, params);
    assert.equal(res.assisted, false);
    assert.deepEqual(res.point, params.point);
    assert.equal(res.flow, params.flow);
    assert.equal(res.height, params.height);
  }
  assert.equal(assist.time, 0);
});

test('high finish guard allows forward pull-through and suppresses return-to-upright motion', () => {
  const guard = new HighFinishGuard();
  // Pushing forward at high height is allowed.
  assert.equal(guard.allow({pouring: true, height: 100, y: 2}), true);
  assert.equal(guard.allow({pouring: true, height: 100, y: 15}), true);
  assert.equal(guard.allow({pouring: true, height: 100, y: 36}), true);
  // Returning back toward the user immediately cuts off pouring and stays locked until stop.
  assert.equal(guard.allow({pouring: true, height: 100, y: 32}), false);
  assert.equal(guard.allow({pouring: true, height: 100, y: 20}), false);
  assert.equal(guard.allow({pouring: true, height: 100, y: 40}), false);
  // Straightening the phone (pouring=false) resets the guard for the next pour.
  assert.equal(guard.allow({pouring: false, height: 100, y: 0}), false);
  assert.equal(guard.allow({pouring: true, height: 100, y: 5}), true);
});

test('heart center assist anchors stationary pour toward lower-center [0.5, 0.38]', () => {
  const centered = centerHeartPoint([0.7, 0.2]);
  assert.ok(Math.abs(centered[0] - 0.5) < 0.04);
  assert.ok(centered[0] > 0.5);
  assert.ok(Math.abs(centered[1] - 0.38) < 0.06);
  assert.ok(centered[1] < 0.38);
});
