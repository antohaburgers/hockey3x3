export const clamp = (n, m, M) => Math.min(M, Math.max(m, n)),
  dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z),
  speed = (p) => Math.hypot(p.u, p.v),
  noise = () => Math.random() * 2 - 1,
  sign = (t) => 1 - 2 * t;
export function lane(p, q, r) {
  let x = q.x - p.x,
    z = q.z - p.z,
    h = clamp(((r.x - p.x) * x + (r.z - p.z) * z) / (x * x + z * z || 1), 0, 1);
  return Math.hypot(r.x - p.x - x * h, r.z - p.z - z * h);
}
export function blade(p) {
  let a = p.a,
    w = Math.sin((Math.PI * p.feint) / 0.4),
    l = 0.89 + p.push * w + p.poke * 2,
    s = 0.15 + p.side * w;
  return {
    x: p.x + l * Math.cos(a) - s * Math.sin(a),
    z: p.z + l * Math.sin(a) + s * Math.cos(a),
  };
}
export const defaults = {
  speed: 1,
  accel: 8,
  brake: 19,
  drag: 1.55,
  turn: 9,
  slide: 5,
  sensitivity: 1,
  friction: 0.25,
  mass: 0.17,
  bounce: 0.78,
  shot: 32,
  pass: 17,
  control: 215,
  ricochet: 0.63,
};
