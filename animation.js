import { sheet, plane } from "./geometry.js";
import { speed, clamp } from "./math.js";
const ink = "#091933",
  white = "#effaff",
  metal = "#8aabc1";
export function models(scene, add) {
  let labels = new Map();
  function label(p, color) {
    let key = p.number + color;
    if (!labels.has(key)) {
      let tex = sheet(128, 96, (a) => {
        a.fillStyle = color;
        a.textAlign = "center";
        a.font = "900 84px Arial";
        a.fillText(p.number, 64, 78);
      });
      labels.set(key, [
        plane(scene, tex, 0.52, 0.39),
        plane(scene, tex, 0.48, 0.36),
      ]);
    }
    return labels.get(key);
  }
  function player(p, team, g, hero = false) {
    let [shirt, trim, third] = p.t ? team.away : team.home,
      helmet = p.t ? white : ink,
      stripe = third || white;
    let a = p.a,
      C = Math.cos(a),
      S = Math.sin(a),
      s = p.scale * (hero ? 1 : 1.13),
      goal = p.i === 3;
    let fall = goal ? 0 : clamp(p.fall * 3, 0, 1),
      lean = fall * 1.35,
      co = Math.cos(lean),
      si = Math.sin(lean);
    let celebrate = g.label === "ГОЛ!" && g.lastGoal === p.t && !goal;
    let low = goal && p.save && !p.high ? 0.28 : 0,
      run = hero ? 0.96 : goal ? 0 : Math.min(1, speed(p) / 6),
      stride = hero ? 0.88 : Math.sin(p.stride) * run;
    let bob =
      -low + (celebrate ? 0.2 + Math.sin(g.delay * 14) * 0.17 : -run * 0.085);
    function pos(x, y, z) {
      let f = x * co + y * si;
      return [
        p.x + s * (f * C - z * S),
        s * (y * co - x * si + fall * 0.26),
        p.z + s * (f * S + z * C),
      ];
    }
    function part(t, c, x, y, z, w, h, d, rx = 0, rz = 0) {
      add(t, c, ...pos(x, y, z), w * s, h * s, d * s, rx, -a, rz - lean);
    }
    function rod(c, A, B, w, d = w) {
      let [x, y, z] = A,
        [X, Y, Z] = B,
        dx = X - x,
        dy = Y - y,
        dz = Z - z;
      part(
        "box",
        c,
        (x + X) / 2,
        (y + Y) / 2,
        (z + Z) / 2,
        w,
        Math.hypot(dx, dy, dz) + 0.022,
        d,
        Math.atan2(dz, dy),
        -Math.atan2(dx, Math.hypot(dy, dz)),
      );
    }
    let hip = 0.89 + bob,
      shoulder = 1.42 + bob,
      head = 1.72 + bob;
    part("box", ink, -0.1, hip, 0, 0.53, 0.34, 0.65);
    part("box", shirt, 0.01, hip + 0.32, 0, 0.5, 0.61, 0.695, 0, -0.24);
    part("box", trim, -0.047, hip + 0.115, 0, 0.526, 0.102, 0.72, 0, -0.24);
    part("box", stripe, -0.025, hip + 0.193, 0, 0.53, 0.045, 0.72, 0, -0.24);
    part("box", shirt, 0.085, shoulder, 0, 0.53, 0.235, 0.82, 0, -0.21);
    part("tube", ink, 0.16, shoulder + 0.122, 0, 0.4, 0.09, 0.43);
    part("ball", "#ce8862", 0.21, head, 0, 0.465, 0.52, 0.45);
    part("box", "#c07d5c", 0.323, head - 0.099, 0, 0.22, 0.21, 0.33);
    part("ball", helmet, 0.18, head + 0.109, 0, 0.61, 0.489, 0.59);
    part("tube", helmet, 0.19, head + 0.063, 0, 0.586, 0.12, 0.58);
    part("box", helmet, 0.415, head + 0.073, 0, 0.215, 0.07, 0.49);
    part("box", "#112c47", 0.43, head - 0.012, 0, 0.106, 0.114, 0.454);
    part("box", "#74d9fa", 0.486, head + 0.019, 0, 0.012, 0.014, 0.4);
    for (let i of [-1, 1]) {
      part("box", helmet, 0.202, head - 0.042, 0.236 * i, 0.13, 0.198, 0.07);
      part("box", trim, 0.194, head + 0.319, 0.081 * i, 0.24, 0.023, 0.043);
      part(
        "box",
        trim,
        0.296,
        hip + 0.376,
        0.086 * i,
        0.033,
        0.24,
        0.068,
        i * 0.72,
        -0.22,
      );
      let f = i * stride,
        knee = [0.18 + f * 0.23, 0.535 + bob * 0.45, i * 0.233],
        foot = [
          -0.085 + f * 0.43,
          0.147,
          i * (0.255 + 0.19 * run + low * 0.66),
        ];
      rod(ink, knee, [-0.11, hip, i * 0.175], 0.31, 0.29);
      rod(
        goal ? white : shirt,
        foot,
        knee,
        goal ? 0.38 : 0.213,
        goal ? 0.31 : 0.221,
      );
      part("box", trim, foot[0] + 0.09, 0.312, foot[2], 0.235, 0.064, 0.235);
      part("box", ink, foot[0], 0.148, foot[2], 0.421, 0.163, 0.224);
      part("box", metal, foot[0], 0.051, foot[2], 0.375, 0.054, 0.053);
      if (goal)
        part(
          "box",
          white,
          0.24,
          0.39 - low * 0.43,
          i * (0.23 + low * 0.34),
          0.211,
          0.629,
          0.34,
          i * low * 3,
        );
      let elbow = [0.035 - i * 0.21, shoulder - 0.235, i * 0.51],
        hand = [
          i === 1 ? 0.59 : 0.22,
          hip + (i === 1 ? 0.015 : 0.27),
          i * 0.32,
        ];
      if (hero) hand = i === 1 ? [0.68, 0.78, 0.28] : [0.25, 1.05, -0.51];
      if (goal)
        hand = [
          0.28,
          p.save && p.high ? 0.98 : 0.69,
          i * 0.49 + (p.save ? p.reach * 0.14 : 0),
        ];
      if (celebrate) hand = [0.15, 2.1, i * 0.6];
      if (p.hit) hand = [0.7, 1.33, i * 0.24];
      if (p.swing) hand[0] += p.swing;
      if (p.poke) hand[0] += 0.23;
      rod(shirt, elbow, [0.09, shoulder, i * 0.33], 0.303, 0.28);
      rod(trim, hand, elbow, 0.218);
      part(
        "ball",
        shirt,
        0.093,
        shoulder - 0.02,
        i * 0.39,
        0.397,
        0.355,
        0.312,
      );
      part("box", stripe, elbow[0], elbow[1], elbow[2], 0.278, 0.096, 0.261);
      part(
        "box",
        goal ? white : ink,
        ...hand,
        goal ? 0.365 : 0.26,
        goal ? 0.36 : 0.225,
        0.238,
      );
      part("box", trim, hand[0], hand[1] + 0.077, hand[2], 0.267, 0.051, 0.245);
    }
    let w = Math.sin((Math.PI * (p.feint || 0)) / 0.4),
      end = hero
        ? [1.23, 0.055, 1.05]
        : goal
          ? [0.61, 0.05, 0.22]
          : [
              0.84 + p.push * w + p.poke * 2,
              0.055 + (p.swing || 0) * 1.6,
              0.15 + p.side * w,
            ];
    if (celebrate) end = [0.5, 2.92, 1];
    rod(
      ink,
      end,
      goal ? [0.28, 0.8, 0.44] : [0.16, 1.24 + bob, -0.43],
      goal ? 0.105 : 0.046,
    );
    rod(ink, end, [end[0] + 0.16, end[1], end[2] - 0.32], 0.086);
    let ls = label(p, p.t ? trim : white);
    ls.forEach((m, i) => {
      m.visible = !fall;
      m.position.set(...pos(i ? -0.241 : 0.296, hip + 0.381, i ? 0 : 0));
      m.rotation.set(0, ((i ? -1 : 1) * Math.PI) / 2 - a, 0);
      m.rotateX(i ? -0.24 : 0.24);
      m.scale.setScalar(s * 0.93);
    });
  }
  player.hide = () =>
    labels.forEach((ls) => ls.forEach((m) => (m.visible = false)));
  return player;
}
