// The incoming stream drives circulation even at a fixed hand position.
// A larger pool supports a broader return; rapid hand motion disrupts it.
export function returnTarget(speedX, speedY, milkVolume) {
  const established = 1 - Math.exp(-milkVolume / 9);
  const coherent = Math.exp(-(speedX * speedX + speedY * speedY) / (.20 * .20));
  return established * (.30 + .70 * coherent);
}
