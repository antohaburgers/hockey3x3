import { blade, clamp } from "./math.js";
// Compatibility renderer for browsers without WebGL 2. Simulation stays shared.
export function flat() {
  let canvas = document.createElement("canvas"),
    c = canvas.getContext("2d"),
    x = 0,
    z = 0;
  document.body.prepend(canvas);
  let blue = "#1f65b8",
    red = "#eb3d58",
    navy = "#081932",
    white = "#ffffff";
  function box(x, z, w, h, color, r = 0) {
    c.beginPath();
    c.roundRect(x, z, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  function oval(x, z, w, h, color, stroke = 0) {
    c.beginPath();
    c.ellipse(x, z, w, h, 0, 0, Math.PI * 2);
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function line(x, z, X, Z, w, color) {
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(X, Z);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  function athlete(p, team, selected) {
    let [shirt, trim] = p.t ? team.away : team.home,
      goal = p.i === 3;
    c.save();
    c.translate(p.x, p.z);
    c.rotate(p.a);
    oval(0, 0, 0.7, 0.76, "#09223f35");
    if (selected) oval(0, 0, 0.9, 0.9, "#0094ff", 0.1);
    let tip = goal ? { x: p.x + 0.5, z: p.z } : blade(p),
      dx = tip.x - p.x,
      dz = tip.z - p.z;
    let a = dx * Math.cos(p.a) + dz * Math.sin(p.a),
      b = dz * Math.cos(p.a) - dx * Math.sin(p.a);
    line(0.12, -0.55, a, b + 0.2, 0.075, navy);
    line(a, b + 0.22, a, b - 0.18, 0.12, navy);
    if (p.fall) c.scale(1.7, 0.74);
    for (let s of [-1, 1]) {
      box(
        -0.58 + s * 0.19 * Math.sin(p.stride || 0),
        s * 0.32 - 0.105,
        0.43,
        0.21,
        navy,
        0.045,
      );
      box(-0.22, s * 0.45 - 0.15, 0.6, 0.3, trim, 0.1);
      box(0.26, s * 0.45 - 0.135, 0.26, 0.27, navy, 0.06);
      if (goal) box(0.13, s * 0.38 - 0.23, 0.31, 0.46, white, 0.05);
    }
    box(-0.5, -0.46, 0.86, 0.92, navy, 0.23);
    box(-0.47, -0.43, 0.8, 0.86, shirt, 0.21);
    box(-0.37, -0.424, 0.085, 0.848, trim, 0.03);
    oval(0.22, 0, 0.315, 0.32, navy);
    oval(0.22, 0, 0.27, 0.27, p.t ? "#c3d6e7" : "#193658");
    box(0.37, -0.236, 0.11, 0.472, navy, 0.04);
    box(0.401, -0.19, 0.023, 0.34, "#88dcff");
    c.rotate(-p.a);
    c.font = "900 .34px Arial";
    c.textAlign = "center";
    c.fillStyle = p.t ? navy : white;
    c.fillText(p.number, -0.14, 0.11);
    c.restore();
  }
  function paint(g, hero, dt, alpha, options) {
    let W = innerWidth,
      H = innerHeight,
      D = Math.min(2, devicePixelRatio);
    if (
      canvas.width !== Math.floor(W * D) ||
      canvas.height !== Math.floor(H * D)
    ) {
      canvas.width = W * D;
      canvas.height = H * D;
    }
    c.setTransform(D, 0, 0, D, 0, 0);
    box(0, 0, W, H, "#0b2444");
    let b = g.b,
      u = g.user || b,
      k = 1 - Math.exp(-dt * 6);
    x += (clamp((2 * b.x + u.x) / 3, -9, 9) - x) * k;
    z += (clamp((2 * b.z + u.z) / 3, -4, 4) - z) * k;
    let scale = hero
      ? H / 15
      : Math.min(
          W / Math.max(31, Math.abs(b.x - u.x) * 1.5 + 5),
          H / Math.max(17, Math.abs(b.z - u.z) * 1.5 + 5),
        );
    c.translate(W * (hero ? 0.74 : 0.5), H * 0.5);
    c.scale(scale, scale);
    if (hero) {
      c.rotate(-0.43);
      c.translate(-13, 0);
    } else c.translate(-x, -z);
    box(-22.3, -11.3, 44.6, 22.6, "#ed971e", 5.3);
    box(-22, -11, 44, 22, "#deeffb", 5);
    box(-0.08, -11, 0.16, 22, red);
    for (let s of [-1, 1]) {
      box(7 * s - 0.11, -11, 0.22, 22, blue);
      oval(s * 18.5, 0, 1.66, 1.66, "#90d4ff");
      box(s * 18.5 - 0.04, -10.65, 0.08, 21.3, red);
      let X = s > 0 ? 18.5 : -19.65;
      box(X, -0.96, 1.15, 1.92, red, 0.08);
      box(X + 0.09, -0.86, 0.97, 1.72, "#f8fdff");
      for (let j = 1; j <= 6; j++)
        line(X + 0.15 * j, -0.85, X + 0.15 * j, 0.85, 0.025, "#82a3bf");
      for (let r of [-1, 1]) {
        oval(13 * s, 5 * r, 3.35, 3.35, red, 0.075);
        oval(13 * s, 5 * r, 0.28, 0.28, red);
        oval(5 * s, 5 * r, 0.18, 0.18, red);
      }
    }
    oval(0, 0, 3.4, 3.4, blue, 0.085);
    oval(0, 0, 2.1, 2.1, "#254e73");
    c.font = "italic 900 1.4px Arial";
    c.textAlign = "center";
    c.fillStyle = white;
    c.fillText("3×3", 0, 0.46);
    if (hero) {
      let p = { ...g.players[0], x: 13, z: 0, a: 0.76 };
      c.translate(13, 0);
      c.scale(4.5, 4.5);
      c.translate(-13, 0);
      athlete(p, g.teams[0], false);
      b = blade(p);
    } else
      for (let p of [...g.active, ...g.keepers.filter((k) => k.on)]) {
        athlete(p, g.teams[p.t], p === g.user && !g.auto);
        if (options.debug && p.i !== 3) line(p.x, p.z, p.tx, p.tz, 0.044, blue);
      }
    oval(b.x, b.z, 0.19, 0.19, "#ff641c");
    oval(b.x, b.z - (b.y || 0) * 0.35, 0.143, 0.143, "#030915");
    return 0;
  }
  paint.adapt = () => {};
  return paint;
}
