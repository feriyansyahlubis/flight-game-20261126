// The flight course: a winding valley route from the coast to Meridian Ridge.
// Meridian Ridge Run — original code, written for this entry.

// The course runs roughly north (+Z). Its centreline winds gently so the
// pilot must keep turning, and the runway sits at its far end.
export const RUNWAY_Z = 11400;
export const RUNWAY_ALT = 46;
export const COURSE_LENGTH = 12000;

export function courseX(z) {
  return (
    520 * Math.sin(z * 0.00032) +
    260 * Math.sin(z * 0.0009 + 1.3) +
    90 * Math.sin(z * 0.0021 + 4.0)
  );
}

// Heading (radians, 0 = +Z) of the centreline tangent at distance z.
export function courseHeading(z) {
  const dz = 10;
  const slope = (courseX(z + dz) - courseX(z - dz)) / (2 * dz);
  return Math.atan(slope);
}

export function runwayCenterX() {
  return courseX(RUNWAY_Z);
}
