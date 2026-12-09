import {wheatCase} from './wheat-case.js';
import {heightProfile} from './pour-height.js';

// Guide the wheat pattern body (0..5.25s) toward the wheatCase reference;
// leave the final high-height pull-through (t >= 5.25s or cut height) fully manual.
export const WHEAT_ASSIST_END = 5.25;
export const WHEAT_POSITION_BLEND = 0.72;
export const WHEAT_FLOW_BLEND = 0.75;
export const HEART_TARGET = [0.5, 0.38];
export const HEART_CENTER_BLEND_X = 0.85;
export const HEART_CENTER_BLEND_Y = 0.72;

const lerp = (a, b, t) => a + (b - a) * t;

export function centerHeartPoint(point) {
  return [
    lerp(point[0], HEART_TARGET[0], HEART_CENTER_BLEND_X),
    lerp(point[1], HEART_TARGET[1], HEART_CENTER_BLEND_Y)
  ];
}

export class WheatAssist {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.done = false;
    this.active = false;
    this.stage = null;
  }

  get readyToFinish() {
    return this.done && this.time > 0;
  }

  step(dt, {enabled = true, levelId, active, demo, tool, point, flow, height}) {
    if (!enabled || levelId !== 'wheat' || demo || !active || tool !== 'milk') {
      this.active = false;
      this.stage = null;
      return {assisted: false, done: this.done, stage: null, point, flow, height};
    }

    if (heightProfile(height, tool).cut > 0) {
      if (this.time > 0) this.done = true;
      this.active = false;
      this.stage = null;
      return {assisted: false, done: this.done, stage: null, point, flow, height};
    }

    if (this.done || this.time >= WHEAT_ASSIST_END - 1e-6) {
      this.done = true;
      this.active = false;
      this.stage = null;
      return {assisted: false, done: true, stage: null, point, flow, height};
    }

    const sample = wheatCase(this.time);
    this.time = Math.min(WHEAT_ASSIST_END, this.time + dt);
    if (this.time >= WHEAT_ASSIST_END - 1e-6) {
      this.time = WHEAT_ASSIST_END;
      this.done = true;
    }
    this.active = true;
    this.stage = sample.stage;

    return {
      assisted: true,
      done: this.done,
      stage: sample.stage,
      point: [
        lerp(point[0], sample.point[0], WHEAT_POSITION_BLEND),
        lerp(point[1], sample.point[1], WHEAT_POSITION_BLEND)
      ],
      flow: lerp(flow, sample.flow, WHEAT_FLOW_BLEND),
      height: sample.height
    };
  }
}

export class HighFinishGuard {
  constructor() {
    this.reset();
  }

  reset() {
    this.peakY = 0;
    this.movedForward = false;
    this.locked = false;
  }

  allow({pouring, height, y, tool = 'milk'}) {
    if (!pouring) {
      this.reset();
      return false;
    }
    if (tool !== 'milk' || height < 75) {
      this.peakY = 0;
      this.movedForward = false;
      this.locked = false;
      return true;
    }
    if (this.locked) return false;
    if (y > this.peakY) this.peakY = y;
    if (this.peakY >= 8) this.movedForward = true;
    if (this.movedForward && y < this.peakY - 2.5) {
      this.locked = true;
      return false;
    }
    return true;
  }
}
