// Hand motion disrupts a coherent return current; holding lets it rebuild.
// Speed uses cup-widths per second, independent of display pixels and zoom.
export function advanceReturn(previous, speed, dt) {
  const resting = Math.exp(-Math.pow(speed / .16, 2));
  const time = resting > previous ? 1.2 : .09;
  return previous + (resting - previous) * (1 - Math.exp(-dt / time));
}
