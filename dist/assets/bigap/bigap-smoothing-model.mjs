// Section 5.1 inverse cut, x_2 = -0.2, and its local query disks.
// On this region L_2 > L_3, and corridor 1 minimizes f + gamma*g.
export const x0 = [0.3, -0.5];
export const x2 = -0.2;
export const gamma = 0.35;
export const slice = [-0.34, -0.06];

export function penalty(x1) {
  return ((x1 - x0[0]) ** 2 + (x2 - x0[1]) ** 2) / 2
    + 2 * gamma * Math.max(0, x1 - x2);
}

// CDF of one coordinate of a uniform point in the two-dimensional unit disk.
function diskCDF(t) {
  if (t <= -1) return 0;
  if (t >= 1) return 1;
  return 0.5 + (Math.asin(t) + t * Math.sqrt(1 - t * t)) / Math.PI;
}

export function smoothedPenalty(x1, rho) {
  if (rho === 0) return penalty(x1);

  const offset = x1 - x2;
  const radius = Math.SQRT2 * rho;
  const t = offset / radius;
  let averagedPositivePart = Math.max(0, offset);

  if (Math.abs(t) < 1) {
    averagedPositivePart = offset * diskCDF(t)
      + 2 * radius / (3 * Math.PI) * (1 - t * t) ** 1.5;
  }

  // E ||w||^2 = 1/2 for w uniform on the unit disk.
  return ((x1 - x0[0]) ** 2 + (x2 - x0[1]) ** 2) / 2
    + rho * rho / 4 + 2 * gamma * averagedPositivePart;
}

export function sliceMinimum(rho) {
  if (rho === 0) return x2;

  // The averaged penalty is strictly convex on the slice.
  let lower = slice[0];
  let upper = slice[1];
  while (upper - lower > 1e-10) {
    const center = (lower + upper) / 2;
    const derivative = center - x0[0] + 2 * gamma * diskCDF((center - x2) / (Math.SQRT2 * rho));
    if (derivative < 0) lower = center;
    else upper = center;
  }
  return (lower + upper) / 2;
}
