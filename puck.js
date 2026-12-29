import { sign, dist, blade, speed, clamp, noise } from "./math.js";
import { bound } from "./skate.js";
function reflect(b, x, z, e) {
  let l = Math.hypot(x, z) || 1;
  x /= l;
  z /= l;
  let v = Math.min(0, x * b.u + z * b.v) * (1 + e);
  b.u -= x * v;
  b.v -= z * v;
}
export function puck(g, h) {
  let b = g.b,
    c = g.cfg,
    o = g.owner;
  if (o) {
    let q = blade(o),
      d = dist(q, b);
    if (d > 1.3 || o.fall) g.drop();
    else {
      let k = (c.control * o.skill) / 80;
      for (let [x, v] of [
        ["x", "u"],
        ["z", "v"],
      ])
        b[v] +=
          h *
          clamp(
            (q[x] - b[x]) * k + (o[v] - b[v]) * Math.sqrt(k) * 1.68,
            -95,
            95,
          );
      o.held += h;
    }
  }
  // Limit travel per collision sample to less than the puck radius.
  let count = Math.max(1, Math.ceil((Math.hypot(b.u, b.v, b.w) * h) / 0.041)),
    dt = h / count;
  for (let i = 0; i < count; i++) {
    let old = b.x;
    b.x += b.u * dt;
    b.z += b.v * dt;
    b.w -= 9.81 * dt;
    b.y += b.w * dt;
    if (b.y < 0.04) {
      b.y = 0.04;
      b.w = b.w < -0.9 ? -b.w * 0.34 : 0;
      let f = Math.exp(-c.friction * dt);
      b.u *= f;
      b.v *= f;
    }
    let impact = bound(b, 0.06, c.bounce);
    if (impact > 1) {
      if (b.y > 2.65) return g.stop("Аут");
      g.sound("board", impact / 18);
      if (impact > 6) g.drop();
    }
    for (let s of [-1, 1]) {
      let x = b.x * s - 18.5,
        z = Math.abs(b.z),
        y = b.y;
      if (x < -0.14 || x > 1.29 || z > 1.06 || y > 1.35) continue;
      if (Math.hypot(x, z - 0.915) < 0.092 && y < 1.27) {
        reflect(b, x * s, b.z - Math.sign(b.z) * 0.915, 0.81);
        g.sound("post");
        g.drop();
      } else if (Math.hypot(x, y - 1.22) < 0.088 && z < 0.95) {
        b.u = -s * Math.sign(-x || 1) * Math.abs(b.u) * 0.77;
        b.w = -b.w * 0.55;
        g.sound("post");
        g.drop();
      } else if (x >= 0.06 && old * s < 18.56 && z < 0.855 && y < 1.18)
        return g.goal(s === 1 ? 0 : 1);
      else if (x > 0.01 && x < 1.22 && y < 1.26) {
        if (z > 0.85 && z < 0.985) {
          b.z = Math.sign(b.z) * (b.v * b.z < 0 ? 0.986 : 0.849);
          b.v *= -0.42;
          g.drop();
        }
        if (x > 1.08 && x < 1.22) {
          b.x = s * (18.5 + (s * b.u < 0 ? 1.23 : 1.07));
          b.u *= -0.36;
          g.drop();
        }
        if (z < 0.94 && y > 1.16 && b.w < 0) {
          b.y = 1.27;
          b.w = Math.abs(b.w) * 0.4;
        }
      }
    }
    for (let k of g.keepers)
      if (k.on && Math.abs(k.x - b.x) < 0.45 && b.safe <= 0) {
        for (let [z, y, r, part] of k.parts) {
          if (Math.hypot(b.x - k.x, b.z - k.z - z, b.y - y) > r + 0.053)
            continue;
          let s = sign(k.t),
            v = speed(b);
          if (!g.duel && v > 6 && b.u * s < 0) g.stats[k.t].saves++;
          g.drop();
          g.sound("save");
          b.safe = 0.14;
          if (
            part === "glove" &&
            Math.random() < g.teams[k.t].keeper.control / 110
          )
            return g.stop("Фиксация");
          b.u = (Math.sign(b.x - k.x) || s) * Math.max(3, v * 0.34);
          b.v = (b.z - k.z - z) * v + noise() * 3;
          b.w = Math.abs(b.w) * 0.32;
          break;
        }
      }
    for (let p of g.active) {
      if (p === g.owner || p.lock || dist(p, b) > 1.94) continue;
      let d = dist(p, b),
        tip = dist(blade(p), b),
        inFront = (b.x - p.x) * Math.cos(p.a) + (b.z - p.z) * Math.sin(p.a);
      if (
        g.owner &&
        p.t !== g.owner.t &&
        p.poke &&
        tip < (0.72 * p.defense) / 85 &&
        b.y < 0.3
      ) {
        g.drop();
        b.u = p.u + 6 * Math.cos(p.a);
        b.v = p.v + 6 * Math.sin(p.a);
        g.sound("pass");
        p.poke = 0;
        p.lock = 0.09;
      }
      if (
        !g.owner &&
        !g.fired &&
        !p.fall &&
        b.y < 0.29 &&
        inFront > (p === g.receiver ? -0.45 : -0.08) &&
        tip < (p === g.receiver ? 0.97 : 0.48 + p.skill * 0.003) &&
        speed(b) < 15 + p.skill * 0.09
      ) {
        g.take(p);
        continue;
      }
      if (
        (d < 0.397 && b.y < (p.fall ? 0.45 : 1.57)) ||
        (tip < 0.18 && b.y < 0.16 && p.t !== g.owner?.t)
      ) {
        let q = d < 0.397 ? p : blade(p);
        g.drop();
        reflect(b, b.x - q.x, b.z - q.z, c.ricochet);
        b.u += p.u * 0.37;
        b.v += p.v * 0.37;
        p.lock = 0.095;
        g.sound("stick");
      }
    }
  }
}
