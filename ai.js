import { dist, sign, speed, clamp, noise, lane } from "./math.js";
import { action, targets } from "./actions.js";
export function plan(g, t) {
  let team = g.teams[t],
    s = sign(t),
    b = g.b,
    o = g.owner,
    level = t ? g.level : 1;
  let mates = g.active.filter((p) => p.t === t),
    foes = g.active.filter((p) => p.t !== t),
    x = clamp(b.x + b.u * 0.23, -21, 21),
    z = clamp(b.z + b.v * 0.23, -10, 10);
  let cost = (p) =>
    Math.hypot(p.x - x, p.z - z) +
    (p.fall ? 5 : 0) -
    (p === o || p === g.receiver ? 60 : 0) -
    (p.roleAI === "Прессинг" ? 0.64 : 0);
  mates.sort((p, q) => cost(p) - cost(q));
  if (mates.length === 3 && mates[1].x * s < mates[2].x * s - 1)
    [mates[1], mates[2]] = [mates[2], mates[1]];
  mates.forEach((p, i) => {
    let target = (X, Z, role) => {
      p.tx = clamp(X, -21.45, 21.45);
      p.tz = clamp(Z, -10.5, 10.5);
      p.roleAI = role;
    };
    if (p === o) {
      let d = 18.5 - s * b.x,
        near = Math.min(20, ...foes.map((q) => dist(p, q))),
        option = targets(g, p)[0],
        wide = Math.abs(p.z) > 4.4;
      let clear = foes.every((q) => lane(b, { x: s * 18.5, z: 0 }, q) > 0.64);
      let side = Math.sign(p.z || 1);
      if (d < 1.6) target(15 * s, side * 2.7, "Выезд");
      else target(s * 17, side * (d > 9 ? 2.8 : 0.62), "Атака");
      if (!g.auto && g.user === p) return;
      if (p.held < 0.21 - 0.06 * level) return;
      if (
        (d > 1.1 &&
          d < 6.7 + level &&
          !wide &&
          (clear || near < 1.8 || d < 3)) ||
        (g.duel && (d < 4 || g.time < 1.4))
      )
        action(g, p, 1);
      else if (
        option &&
        p.held > 0.28 &&
        (near < 2.7 ||
          (wide && d < 6) ||
          (p.held > 1.25 && option.score > 4.5) ||
          d < 1.2) &&
        option.score > 1.7 - level * 0.46
      )
        action(g, p, 0);
      else if (near < 2.6 && !p.cool && Math.random() < 0.25 * level)
        action(g, p, 2, 0, -side);
    } else if (o?.t === t || g.receiver?.t === t) {
      if (p === g.receiver) target(x, z, "Приём");
      else if (i === 1)
        target(
          s * Math.min(16, s * x + 5 * team.attack),
          -Math.sign(z || 1) * (s * x > 11 ? 1.95 : 5.4),
          "Дальний край",
        );
      else
        target(s * clamp(s * x - 6, -15, 10), z > 0 ? -2.8 : 2.8, "Поддержка");
    } else if (i === 0) {
      let lead = o?.t !== undefined ? 0.12 * level : 0;
      target(
        x + (o?.u || 0) * lead,
        z + (o?.v || 0) * lead,
        o ? "Прессинг" : "Подбор",
      );
    } else if (i === 1) {
      let q =
        foes.filter((q) => q !== o).sort((a, b) => s * (a.x - b.x))[0] || b;
      target(q.x * 0.68 + x * 0.32 - s * 1.1, q.z * 0.68 + z * 0.32, "Опека");
    } else target(s * clamp(x * s - 7, -16, 4), z * 0.32, "Страховка");
    if (
      p !== o &&
      o &&
      o.t !== t &&
      (p !== g.user || g.auto) &&
      dist(p, b) < 1.64 &&
      Math.random() < (team.press * (0.42 + 0.25 * level) * p.defense) / 85
    )
      action(
        g,
        p,
        dist(p, o) < 1.6 && Math.random() < 0.34 ? 2 : 1,
        o.x - p.x,
        o.z - p.z,
      );
  });
}
export function steer(g, p) {
  let x = p.tx - p.x,
    z = p.tz - p.z,
    n = Math.hypot(x, z) || 1;
  if (p.roleAI === "Приём" && dist(p, g.b) < 4) {
    p.a = Math.atan2(g.b.z - p.z, g.b.x - p.x);
    return [0, 0];
  }
  if (p.roleAI === "Подбор" || p.roleAI === "Приём") {
    x = g.b.x + g.b.u * 0.09 - p.x;
    z = g.b.z + g.b.v * 0.09 - p.z;
    n = Math.hypot(x, z) || 1;
  }
  let k = Math.min(1, n * (p.roleAI === "Подбор" ? 2 : 0.65)) / n;
  if (p.roleAI === "Прессинг")
    k *= Math.min(1, g.teams[p.t].press + 0.13 * (p.t ? g.level : 1));
  x *= k;
  z *= k;
  for (let q of g.active)
    if (q !== p && q.t === p.t) {
      let d = dist(q, p);
      if (d < 2) {
        x += (p.x - q.x) * (2 - d) * 0.37;
        z += (p.z - q.z) * (2 - d) * 0.37;
      }
    }
  if (
    Math.abs(p.x) > 16.8 &&
    Math.abs(p.z) < 1.6 &&
    (Math.abs(p.tx) - 18.9) * (Math.abs(p.x) - 18.9) < 0
  )
    z += Math.sign(p.z || 1) * 1.6;
  return [x, z];
}
