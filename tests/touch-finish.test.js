import test from 'node:test';
import assert from 'node:assert/strict';
import {TouchFinishGesture, AUTO_FINISH_HEIGHT, AUTO_FINISH_FLOW} from '../touch-finish.js';
import {heightProfile} from '../pour-height.js';

test('normal slow pouring and side-to-side rocking keep user height and flow', () => {
  const gesture = new TouchFinishGesture();
  // Slow base pour + rocking at 3Hz (amplitude 0.045) for 2 seconds.
  for (let i = 0; i < 120; i++) {
    const t = i / 60;
    const dx = 0.045 * Math.cos(t * 3 * Math.PI * 2) * (3 * Math.PI * 2) / 60;
    const dy = 0.04 / 60;
    const res = gesture.update(1 / 60, {
      active: true,
      demo: false,
      tool: 'milk',
      height: 0.5,
      flow: 0.32,
      delta: [dx, dy],
      used: 20
    });
    assert.equal(res.triggered, false);
    assert.equal(res.height, 0.5);
    assert.equal(res.flow, 0.32);
  }
});

test('fast upward pull switches to high cut (height=1, flow=0.75) without depositing new foam, then resets on release', () => {
  const gesture = new TouchFinishGesture();
  let triggered = false;
  // Pull upward at 0.9 cup-widths/sec (~0.015 per 60Hz frame).
  for (let i = 0; i < 6; i++) {
    const res = gesture.update(1 / 60, {
      active: true,
      demo: false,
      tool: 'milk',
      height: 0,
      flow: 1,
      delta: [0, 0.015],
      used: 25
    });
    if (res.triggered) {
      triggered = true;
      assert.equal(res.height, AUTO_FINISH_HEIGHT);
      assert.equal(res.flow, AUTO_FINISH_FLOW);
      const profile = heightProfile(res.height, 'milk');
      assert.equal(profile.cut, 1);
      assert.equal(profile.surface, 0);
    }
  }
  assert.equal(triggered, true);

  // Stays in high-finish mode even as finger slows down near the top rim.
  const slowEnd = gesture.update(1 / 60, {
    active: true,
    demo: false,
    tool: 'milk',
    height: 0,
    flow: 1,
    delta: [0, 0.002],
    used: 26
  });
  assert.equal(slowEnd.triggered, true);
  assert.equal(slowEnd.height, 1);
  assert.equal(slowEnd.flow, 0.75);

  // Lifting finger restores user's chosen dial settings on the next stroke.
  gesture.update(1 / 60, {active: false, demo: false, tool: 'milk', height: 0, flow: 0, delta: [0, 0], used: 26});
  const nextStroke = gesture.update(1 / 60, {
    active: true,
    demo: false,
    tool: 'milk',
    height: 0,
    flow: 1,
    delta: [0, 0],
    used: 26
  });
  assert.equal(nextStroke.triggered, false);
  assert.equal(nextStroke.height, 0);
  assert.equal(nextStroke.flow, 1);
});

test('fast wide side-to-side rocking and diagonal swipes do not trigger auto high finish', () => {
  const gesture = new TouchFinishGesture();
  // Fast horizontal rocking (1.8 cup-widths/sec) and slightly diagonal rocking.
  for (let i = 0; i < 60; i++) {
    const dir = Math.floor(i / 6) % 2 === 0 ? 1 : -1;
    const res = gesture.update(1 / 60, {
      active: true,
      demo: false,
      tool: 'milk',
      height: 0.5,
      flow: 0.75,
      delta: [dir * 0.03, 0.008],
      used: 30
    });
    assert.equal(res.triggered, false);
    assert.equal(res.height, 0.5);
    assert.equal(res.flow, 0.75);
  }
});

test('does not trigger on empty cup, manual high height, demo mode, or cocoa pen', () => {
  for (const overrides of [
    {used: 0},
    {height: 1, flow: 0.32},
    {demo: true},
    {tool: 'cocoa'}
  ]) {
    const gesture = new TouchFinishGesture();
    for (let i = 0; i < 10; i++) {
      const res = gesture.update(1 / 60, {
        active: true,
        demo: false,
        tool: 'milk',
        height: 0,
        flow: 1,
        delta: [0, 0.02],
        used: 30,
        ...overrides
      });
      assert.equal(res.triggered, false);
    }
  }
});
