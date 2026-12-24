// Plan in game coordinates, viewed from above. Back fence is north (negative Z).
// Boxes are [west, north, east, south]. Distances are for play, not construction.
export const yard = {
  upper: [-18, -22, 32, 12.5],
  lower: [32, -22, 58, 14],
  turf: [-18, -22, 0, 8.45],
  pad: [0, -6.7, 12, 5.4],
  play: [12, -9, 29, 9.55],
  bed: [-18, 8.45, -3, 12.5],
  deck: [4.8, 12.5, 32, 15.5],
  entry: [-3, 9, 4.8, 12.5],
  path: [7, -22, 32, -15.7],
  garden: [45.6, 0.2, 55.6, 12.2],
};
export const heightAt = (x) => -Math.min(1.8, Math.max(0, (x - 32) * 0.2));
export const walls = [
  // Guardrail and its return. The path along the back fence stays open.
  [31.35, -16.32, 32.65, 16, 1.47],
  [11.4, -16.32, 32.65, -15.08, 1.47],
  [4.8, 14.36, 32, 15.5, 1.34],
  [-18, 8.05, -3.05, 13], // tree bed
  [-12.2, -22, -5.8, -18.73],
  [5.35, -6.97, 6.65, -5.83],
  [13.86, -6.91, 17.33, -4.05, 2.38],
  [20.45, -6.9, 27.05, -2.52],
  // Raised garden beds with paths in between.
  ...[1.9, 5.95, 10].map((z) => [46.48, z - 1.15, 54.68, z + 1.15, -1.29]),
];
export function surfaceAt(x, z) {
  let level = heightAt(x);
  for (const [l, n, r, s, top] of walls)
    if (top != null && x > l && x < r && z > n && z < s)
      level = Math.max(level, top);
  if (x > 14.76 && x < 16.44 && z >= -4.05 && z < -0.55)
    level = Math.max(level, Math.min(2.38, 0.31 + (-z - 0.55) * 0.655));
  return level;
}
export function moveWithinYard(p, dx, dz) {
  // Resolve axes independently so holding a diagonal slides along a fence.
  let x = Math.max(-17.38, Math.min(57.38, p.x + dx));
  if (p.z > 11.9 && p.x < 32) x = Math.max(5.26, x);
  for (const [l, n, r, s, top] of walls) {
    if (top != null && p.y >= top - 0.02) continue;
    if (p.z <= n || p.z >= s) continue;
    if (p.x <= l && x > l) x = l;
    if (p.x >= r && x < r) x = r;
  }
  const edge = x < 4.8 ? 11.9 : x < 32 ? 14.9 : 13.4;
  let z = Math.max(-21.4, Math.min(edge, p.z + dz));
  for (const [l, n, r, s, top] of walls) {
    if (top != null && p.y >= top - 0.02) continue;
    if (x <= l || x >= r) continue;
    if (p.z <= n && z > n) z = n;
    if (p.z >= s && z < s) z = s;
  }
  // Slide slopes downward toward the open part of the playground.
  if (surfaceAt(x, z) > p.y + 0.21 && p.y !== undefined) {
    if (surfaceAt(x, p.z) > p.y + 0.21) x = p.x;
    if (surfaceAt(x, z) > p.y + 0.21) z = p.z;
  }
  p.x = x;
  p.z = z;
}
export function zoneAt(x, z) {
  if (x > 32)
    return x > 45.6 && x < 55.6 && z > 0.2 && z < 12.2
      ? "Garden"
      : "Lower yard";
  if (z < -15.7 && x > 7) return "Back path";
  if (z > 12.25) return "Wooden deck";
  if (x < 0 && z < 8.45) return "Soccer";
  if (x >= 12 && z >= -9 && z <= 9.55) return "Playground";
  if (x >= 0 && x <= 12 && z >= -6.7 && z <= 5.4) return "Basketball";
  if (z > 8 && x < 4.8) return "Entry";
  return "Upper yard";
}
