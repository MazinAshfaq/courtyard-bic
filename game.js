// Shared coordinates. The camera looks toward negative Z.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const power = (t) => 1 - Math.abs(1 - ((Math.max(0, t) / 800) % 2));
export const sweet = (p) => p >= 0.55 && p <= 0.88;
export const home = [
    [8, 1.6],
    [-8, 1.6],
  ],
  targets = [
    [8, 3.15, -6.05],
    [-8, 1, -7.2],
  ];
export function step(p, x, z, dt) {
  const factor = (dt * 7.6) / Math.max(1, Math.hypot(x, z));
  p.x = clamp(p.x + x * factor, -16.4, 28.4);
  p.z = clamp(p.z + z * factor, -7.55, 9.15);
  if (p.z < -6.78 && (Math.abs(p.x - 8) < 0.65 || Math.abs(p.x + 8) < 3.15))
    p.z = -6.78;
  // The timber fort and swings stand behind the open play area.
  if (p.x > 17.45 && p.z < -1.25) p.z = -1.25;
  if (x || z) p.yaw = Math.atan2(x, z);
}
export function player(id, style, color) {
  return {
    id,
    name: "",
    style,
    color,
    x: 0,
    z: 4,
    yaw: 0,
    dx: 0,
    dz: 0,
    emote: 0,
    emoteUntil: 0,
    points: 0,
    hoops: 0,
    number: 0,
    cool: 0,
  };
}
export function ball(k) {
  return {
    k,
    x: home[k][0],
    z: home[k][1],
    y: 0.41,
    owner: 0,
    flight: null,
    held: 0,
    cool: 0,
  };
}
export function fire(b, p, amount) {
  const [x, y, z] = targets[b.k],
    d = Math.hypot(x - p.x, z - p.z);
  const good = sweet(amount) || d <= 6.75;
  const side = amount < 0.55 ? -1 : 1;
  p.yaw = Math.atan2(x - p.x, z - p.z);
  p.cool = 0.6;
  b.owner = 0;
  b.x = p.x;
  b.z = p.z;
  b.y = b.k ? 0.42 : 1.82;
  const X = good
    ? x + (b.k ? clamp((p.x - x) * 0.3, -1.8, 1.8) : 0)
    : x + side * (b.k ? 3.5 : 1.25);
  b.flight = {
    x: b.x,
    y: b.y,
    z: b.z,
    X,
    Y: good ? y : 0.41,
    Z: good ? z : z + 1.5,
    peak: b.k ? 0.72 : 2.55,
    t: 0,
    dur: b.k ? 0.35 + d / 24 : 0.68 + d / 20,
    good,
    id: p.id,
  };
}
export function updateBall(b, people, dt, scored) {
  const p = people.get(b.owner);
  b.cool = Math.max(0, b.cool - dt);
  if (b.flight) {
    const f = b.flight;
    f.t += dt;
    const t = Math.min(1, f.t / f.dur);
    b.x = f.x + (f.X - f.x) * t;
    b.z = f.z + (f.Z - f.z) * t;
    b.y = f.y + (f.Y - f.y) * t + 4 * f.peak * t * (1 - t);
    if (t >= 1) {
      b.flight = null;
      if (f.good) {
        const q = people.get(f.id);
        if (q) {
          q.points++;
          if (!b.k) q.hoops++;
        }
        scored(b.k, f.id);
        b.cool = 1.1;
        b.reset = true;
      } else b.cool = 0.28;
    }
  } else if (b.reset) {
    b.y = Math.max(0.41, b.y - 6 * dt);
    if (!b.cool) {
      Object.assign(b, ball(b.k));
      b.reset = false;
    }
  } else if (p) {
    b.held += dt;
    const forward = Math.cos(p.yaw),
      side = Math.sin(p.yaw),
      away = Math.max(0, -forward);
    // Keep a held ball visible when the avatar faces away from the camera.
    b.x =
      p.x +
      (b.k
        ? side * (0.94 + 0.32 * away) + 0.85 * away * away * (side < 0 ? -1 : 1)
        : side * 0.76 + forward * 0.88);
    b.z = p.z + (b.k ? forward * 0.87 : forward * 0.41 - 0.49 * side);
    b.y = b.k ? 0.41 : 0.43 + Math.abs(Math.sin(b.held * 5)) * 0.84;
    if (b.held > 10 || (!b.k && (p.x < -1 || p.x > 17)) || (b.k && p.x > 1)) {
      Object.assign(b, ball(b.k));
      b.cool = 0.5;
    }
  } else {
    b.owner = 0;
    b.held = 0;
    b.y = 0.41;
    if (!b.cool)
      for (const q of people.values()) {
        if (!q.cool && Math.hypot(q.x - b.x, q.z - b.z) < 1.52) {
          b.owner = q.id;
          break;
        }
      }
  }
}
