// Detect a deliberate fast upward pull (or fast straight cutting swipe) during
// manual touch/mouse pouring and switch that stroke to default high-finish
// settings: height = 1 (高), flow = 0.75 (中).
export const AUTO_FINISH_HEIGHT = 1;
export const AUTO_FINISH_FLOW = 0.75;
export const AUTO_FINISH_MIN_MILK = 2;

export class TouchFinishGesture {
  constructor() {
    this.reset();
  }

  reset() {
    this.active = false;
    this.upwardTravel = 0;
    this.fastTravel = 0;
    this.fastDir = null;
  }

  update(dt, {active, demo, tool, height, flow, delta, pourDirection = [0, 1], used = 0}) {
    if (!active || demo || tool !== 'milk') {
      this.reset();
      return {triggered: false, height, flow};
    }

    if (this.active) {
      return {triggered: true, height: AUTO_FINISH_HEIGHT, flow: AUTO_FINISH_FLOW};
    }

    // Already at high height or cup has no milk yet: keep user's own settings.
    if (height >= 0.75 || used < AUTO_FINISH_MIN_MILK || dt <= 0) {
      return {triggered: false, height, flow};
    }

    const vx = delta[0] / dt;
    const vy = delta[1] / dt;
    const speed = Math.hypot(vx, vy);
    const [fx, fy] = pourDirection;
    const forwardSpeed = vx * fx + vy * fy;
    const lateralSpeed = Math.abs(vx * fy - vy * fx);

    // 1. Fast upward pull along cup centerline (the classic latte art finish).
    if (forwardSpeed >= 0.42 && forwardSpeed >= lateralSpeed * 1.1) {
      this.upwardTravel += forwardSpeed * dt;
      if (this.upwardTravel >= 0.032) {
        this.active = true;
        return {triggered: true, height: AUTO_FINISH_HEIGHT, flow: AUTO_FINISH_FLOW};
      }
    } else {
      this.upwardTravel = Math.max(0, this.upwardTravel - dt * 0.4);
    }

    // 2. Fast straight cutting swipe in any direction (not back-and-forth rocking).
    if (speed >= 1.05) {
      const dir = [vx / speed, vy / speed];
      const aligned = !this.fastDir || (dir[0] * this.fastDir[0] + dir[1] * this.fastDir[1]) > 0.75;
      if (aligned) {
        this.fastTravel += speed * dt;
        this.fastDir = dir;
        if (this.fastTravel >= 0.075) {
          this.active = true;
          return {triggered: true, height: AUTO_FINISH_HEIGHT, flow: AUTO_FINISH_FLOW};
        }
      } else {
        this.fastTravel = 0;
        this.fastDir = dir;
      }
    } else {
      this.fastTravel = 0;
      this.fastDir = null;
    }

    return {triggered: false, height, flow};
  }
}
