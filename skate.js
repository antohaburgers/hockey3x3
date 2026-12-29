import { clamp, speed, dist, blade, sign } from "./math.js";
export function skate(g, p, x, z, h) {
  let c = g.cfg,
    n = Math.hypot(x, z),
    s = speed(p),
    stop = p.u * x + p.v * z < -0.2;
  for (let k of [
    "fall",
    "hit",
    "cool",
    "feint",
    "poke",
    "swing",
    "lock",
    "queued",
  ])
    p[k] = Math.max(0, p[k] - h);
  p.braking = stop && s > 3;
  if (n > 0.04 && !p.fall && !p.hit) {
    let a = Math.atan2(z, x) - p.a;
    p.a +=
      clamp(Math.atan2(Math.sin(a), Math.cos(a)), -c.turn * h, c.turn * h) *
      (p.feint ? 0.28 : 1);
    let top = (4.8 + 0.05 * p.speed) * c.speed * Math.min(1, n),
      dx = x / n,
      dz = z / n;
    let long = p.u * dx + p.v * dz,
      side = p.v * dx - p.u * dz;
    long += clamp(top - long, -c.brake * h, (stop ? c.brake : c.accel) * h);
    side *= Math.exp(-h * c.slide);
    p.u = long * dx - side * dz;
    p.v = long * dz + side * dx;
  } else {
    let f = Math.exp(-h * (p.fall ? 2 : p.hit ? 0.55 : c.drag));
    p.u *= f;
    p.v *= f;
  }
  p.x += p.u * h;
  p.z += p.v * h;
  p.stride += s * h * 1.95;
}
export function bound(p, r, b) {
  let x = p.x - clamp(p.x, -17, 17),
    z = p.z - clamp(p.z, -6, 6),
    n = Math.hypot(x, z);
  if (n <= 5 - r) return 0;
  x /= n;
  z /= n;
  p.x -= x * (n - 5 + r);
  p.z -= z * (n - 5 + r);
  let v = Math.max(0, x * p.u + z * p.v);
  p.u -= v * (1 + b) * x;
  p.v -= v * (1 + b) * z;
  return v;
}
export function contacts(g) {
  for (let p of g.active) {
    for (let q of g.active)
      if (p.id < q.id) {
        let n = dist(p, q);
        if (n >= 0.94) continue;
        let x = n ? (q.x - p.x) / n : 1,
          z = n ? (q.z - p.z) / n : 0,
          d = (0.94 - n) * 0.5;
        p.x -= x * d;
        p.z -= z * d;
        q.x += x * d;
        q.z += z * d;
        let v = Math.max(0, (p.u - q.u) * x + (p.v - q.v) * z);
        p.u -= x * v * 0.56;
        p.v -= z * v * 0.56;
        q.u += x * v * 0.56;
        q.v += z * v * 0.56;
        if (p.t === q.t) continue;
        let a = p.hit ? p : q,
          b = a === p ? q : p,
          f = a === p ? 1 : -1;
        if (a.hit && v > 1) {
          let j =
            (((v + 2) * a.scale * a.power) / (b.scale * b.power)) *
            (0.6 +
              0.4 * Math.max(0, f * (x * Math.cos(a.a) + z * Math.sin(a.a))));
          b.u += x * f * j * 0.8;
          b.v += z * f * j * 0.8;
          b.fall = clamp(j * 0.09, 0.13, 1.2);
          a.hit = 0;
          g.stats[a.t].hits++;
          g.sound(j > 7 ? "fall" : "hit", j / 9);
          if (g.owner === b) g.drop();
        } else if (
          v > 10 &&
          g.owner &&
          (p === g.owner || q === g.owner) &&
          v > 6 + g.owner.skill * 0.07
        )
          g.drop();
      }
    for (let s of [-1, 1]) {
      let x = p.x - s * clamp(s * p.x, 18.5, 19.65),
        z = p.z - clamp(p.z, -0.92, 0.92),
        n = Math.hypot(x, z);
      if (n < 0.46) {
        if (!n) p.z = Math.sign(p.z || 1) * 1.4;
        else {
          p.x += x * (0.46 / n - 1);
          p.z += z * (0.46 / n - 1);
        }
      }
    }
    if (bound(p, 0.45, 0.16) > 5) g.sound("hit");
  }
}
