import { sign, clamp, speed, dist, lane, blade, noise } from "./math.js";
export function targets(g, p) {
  let s = sign(p.t),
    en = g.active.filter((q) => q.t !== p.t);
  return g.active
    .filter((q) => p !== q && q.t === p.t)
    .map((q) => {
      let d = dist(q, g.b),
        open = Math.min(5, ...en.map((r) => dist(r, q))),
        gap = Math.min(3, ...en.map((r) => lane(g.b, q, r)));
      return {
        q,
        score:
          open * 0.56 +
          gap * 1.6 -
          0.19 * Math.abs(d - 7) +
          s * (q.x - p.x) * 0.18 -
          Math.abs(q.z) * 0.11 +
          q.shot * 0.012,
      };
    })
    .sort((a, b) => b.score - a.score);
}
export function action(g, p, key, x = 0, z = 0) {
  if (!p || p.fall || g.phase !== "play" || g.fired) return;
  let s = sign(p.t),
    b = g.b,
    c = g.cfg,
    own = g.owner === p,
    err = p.t ? 1.4 - 0.4 * g.level : 1;
  if (!own) {
    if (key === 1 && p === g.receiver && dist(p, b) < 4.5) {
      p.queued = 0.28;
      return;
    }
    if (key === 0 && !g.duel) {
      let cost = (q) =>
        Math.hypot(q.x - b.x - b.u * 0.17, q.z - b.z - b.v * 0.17) +
        s * q.x * 0.11;
      g.user =
        g.active
          .filter((q) => q !== p && !q.t)
          .sort((a, b) => cost(a) - cost(b))[0] || p;
    } else if (key === 1 && !p.cool) {
      p.poke = 0.25;
      p.cool = 0.48;
      if (dist(p, b) < 1.9) p.a = Math.atan2(b.z - p.z, b.x - p.x);
    } else if (key === 2 && !p.cool) {
      let a = Math.hypot(x, z) > 0.1 ? Math.atan2(z, x) : p.a;
      p.a = a;
      p.hit = 0.22;
      p.cool = 1.1;
      p.u += 6 * Math.cos(a);
      p.v += 6 * Math.sin(a);
    }
    return;
  }
  if (key === 2) {
    if (p.cool) return;
    let l = x * Math.cos(p.a) + z * Math.sin(p.a),
      r = z * Math.cos(p.a) - x * Math.sin(p.a);
    p.feint = 0.4;
    p.cool = 0.8;
    p.push = Math.abs(l) > Math.abs(r) ? (l > 0 ? 0.68 : -0.55) : 0;
    p.side = p.push
      ? 0
      : Math.abs(r) < 0.1
        ? -0.43
        : Math.sign(r) * p.skill * 0.011;
    p.u += x * 1.8;
    p.v += z * 1.8;
    return;
  }
  let aim,
    v,
    Y = 0.04,
    st = g.stats[p.t];
  if (key === 0) {
    let q = targets(g, p)[0]?.q;
    if (!q || g.duel) return;
    let d = dist(q, b);
    v = c.pass * (0.75 + Math.min(1, d / 12) * 0.35);
    aim = {
      x: blade(q).x + ((q.u * d) / v) * 0.58,
      z:
        blade(q).z +
        ((q.v * d) / v) * 0.58 +
        noise() * err * (106 - p.skill) * 0.012,
    };
    g.receiver = q;
    g.passTime = 1.55;
    st.passes++;
    if (!p.t) g.user = q;
  } else {
    let k = g.keepers[1 - p.t],
      d = Math.abs(18.5 * s - b.x),
      best = -Infinity;
    for (let z of [-0.69, 0, 0.69]) {
      let q = { x: 18.65 * s, z },
        gap = Math.min(
          1,
          ...g.active.filter((r) => r.t !== p.t).map((r) => lane(b, q, r)),
        );
      let rank =
        Math.abs(z - k.z) +
        gap * 0.64 +
        noise() * 0.48 +
        (z === 0 && !k.save ? 0.16 : 0);
      if (rank > best) {
        best = rank;
        aim = q;
      }
    }
    let back = Math.cos(p.a) * s < 0.1;
    if (g.mode === "Борта" && Math.hypot(x, z) > 0.1)
      aim = { x: b.x + x * 15, z: b.z + z * 15 };
    aim.z +=
      noise() *
      err *
      (0.05 +
        (102 - p.shot) * 0.006 +
        d * 0.015 +
        speed(p) * 0.01 +
        Math.abs(b.z) * 0.02 +
        (back ? 0.19 : 0));
    v =
      c.shot *
      (0.6 + 0.004 * p.shot) *
      (back ? 0.82 : d > 9 ? 1.09 : d < 3 ? 0.83 : 1) *
      (p.held < 0.24 ? 1.08 : 1);
    Y = Math.random() < 0.32 ? 0.065 : 0.38 + Math.random() * 0.75;
    if (!g.duel) st.shots++;
    g.receiver = null;
    if (g.duel) g.fired = 1.15;
  }
  v *= 0.17 / c.mass;
  let t = dist(aim, b) / v || 0.01;
  b.u = (aim.x - b.x) / t;
  b.v = (aim.z - b.z) / t;
  b.w = (Y - b.y) / t + 4.905 * t;
  g.owner = null;
  p.lock = 0.24;
  p.swing = key ? 0.29 : 0.18;
  g.last = p;
  g.sound(key ? "shot" : "pass");
}
