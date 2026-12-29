import { flat } from "./canvas.js";
import * as T from "three";
import { rink } from "./arena.js";
import { batch, plane, sheet } from "./geometry.js";
import { models } from "./animation.js";
import { speed, clamp, dist, blade } from "./math.js";
export function view() {
  const canvas = document.createElement("canvas");
  let context = canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) return flat();
  let renderer = new T.WebGLRenderer({
      canvas,
      context,
      antialias: true,
      powerPreference: "high-performance",
    }),
    scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120),
    heroCam = new T.PerspectiveCamera(36, 1, 0.05, 110);
  document.body.prepend(renderer.domElement);
  rink(scene);
  let dyn = batch(scene, 850),
    draw = models(scene, dyn.add),
    x = 0,
    z = 0,
    width = 32,
    dpr = 1.65;
  let shade = sheet(64, 64, (a) => {
    let f = a.createRadialGradient(32, 32, 1, 32, 32, 32);
    f.addColorStop(0, "#08275490");
    f.addColorStop(1, "#19395c00");
    a.fillStyle = f;
    a.fillRect(0, 0, 64, 64);
  });
  let shadows = Array.from({ length: 9 }, () =>
    plane(scene, shade, 1.85, 1.28),
  );
  let ring = new T.Mesh(
    new T.RingGeometry(0.72, 0.822, 40),
    new T.MeshBasicMaterial({ color: "#0092ff", side: T.DoubleSide }),
  );
  scene.add(ring);
  ring.rotation.x = -Math.PI / 2;
  let traces = [],
    frame = 0,
    last = null;
  const debug = document.createElement("canvas");
  document.body.append(debug);
  debug.id = "debug";
  function render(g, hero, dt, alpha, options) {
    let W = innerWidth,
      H = innerHeight,
      ratio = W / H,
      pix = Math.min(devicePixelRatio, options.low ? 1 : dpr);
    if (
      renderer.domElement.width !== Math.floor(W * pix) ||
      renderer.domElement.height !== Math.floor(H * pix)
    ) {
      renderer.setPixelRatio(pix);
      renderer.setSize(W, H, false);
      debug.width = W;
      debug.height = H;
    }
    dyn.clear();
    draw.hide();
    shadows.forEach((m) => (m.visible = false));
    let b = g.b,
      u = g.user || b;
    if (hero) {
      heroCam.aspect = ratio;
      heroCam.position.set(0.9, 1.28, 4.34);
      heroCam.lookAt(-0.9, 1.03, 0);
      heroCam.updateProjectionMatrix();
    } else {
      let k = last !== g ? 1 : 1 - Math.exp(-dt * 5),
        mx = (b.x * 2 + u.x) / 3,
        mz = (b.z * 2 + u.z) / 3;
      let target = Math.max(
        25,
        Math.min(32, ratio * 14.3),
        Math.abs(u.x - b.x) * 1.46 + 5,
        Math.abs(u.z - b.z) * ratio * 0.94 + 6,
      );
      width += (target - width) * k;
      x +=
        (clamp(
          mx,
          -Math.max(0, 23 - width * 0.5),
          Math.max(0, 23 - width * 0.5),
        ) -
          x) *
        k;
      z += (clamp(mz, -6, 6) - z) * k;
      let edge = Math.max(2, (width / ratio) * 0.61 - 1);
      z = clamp(z, b.z - edge, b.z + edge);
      x = clamp(x, b.x - width * 0.46, b.x + width * 0.46);
      cam.left = -width / 2;
      cam.right = width / 2;
      cam.top = width / ratio / 2;
      cam.bottom = -cam.top;
      cam.position.set(x, 39, z + 38);
      cam.lookAt(x, 0, z);
      cam.updateProjectionMatrix();
    }
    if (last !== g) traces = [];
    last = g;
    let list = hero
      ? [
          { ...g.players[0], x: 0.53, z: 0, a: 2.26, stride: 1 },
          { ...g.players[3], x: 4, z: -4, a: 2.6 },
          { ...g.players[1], x: -4, z: -6, a: 0.7 },
        ]
      : [...g.active, ...g.keepers.filter((k) => k.on)];
    function shadow(i, p) {
      let m = shadows[i];
      m.visible = true;
      m.rotation.x = -Math.PI / 2;
      m.position.set(p.x, 0.012, p.z);
      m.scale.setScalar(i === 8 ? 0.35 : 1);
    }
    function smooth(p) {
      return { ...p, x: p.x - (p.u || 0) * alpha, z: p.z - (p.v || 0) * alpha };
    }
    for (let [i, p] of list.entries()) {
      let q = hero ? p : smooth(p);
      draw(q, g.teams[p.t], g, hero && i === 0);
      shadow(i, q);
      if (!hero && p.i !== 3 && speed(p) > 2 && frame % 4 === 0) {
        traces.push([p.x, p.z, -p.a, p.braking, 1]);
        if (traces.length > 135) traces.shift();
      }
    }
    frame++;
    for (let t of traces) {
      t[4] -= dt * 0.48;
      if (t[4] > 0) {
        dyn.add(
          "lit",
          "#bbd9ed",
          t[0],
          0.009,
          t[1],
          0.54,
          0.005,
          0.021 * t[4],
          0,
          t[2],
        );
        if (t[3] && t[4] > 0.81)
          for (let i = 1; i < 6; i++)
            dyn.add(
              "lit",
              "#ffffff",
              t[0] + 0.35 * Math.sin(i),
              0.04 + i * (1 - t[4]),
              t[1] + 0.35 * Math.cos(i),
              0.058,
              0.06,
              0.062,
            );
      }
    }
    let q = hero ? { x: -1.07, y: 0.04, z: 0.33 } : smooth(b);
    shadow(8, q);
    dyn.add("tube", "#030712", q.x, q.y + 0.035, q.z, 0.328, 0.115, 0.328);
    ring.visible = !hero && !!g.user && !g.auto;
    if (ring.visible) {
      ring.position.set(u.x, 0.022, u.z);
      dyn.add("lit", "#0081fb", u.x, 2.57, u.z, 0.29, 0.29, 0.18, 0, 0, 0.785);
    }
    if (!hero)
      dyn.add("lit", "#ff4b12", q.x, q.y + 0.102, q.z, 0.14, 0.012, 0.14);
    dyn.flush();
    renderer.render(scene, hero ? heroCam : cam);
    let ctx = debug.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    if (options.debug && !hero) {
      let project = (p, y = 0.1) => {
        let v = new T.Vector3(p.x, y, p.z).project(cam);
        return [((1 + v.x) * W) / 2, ((1 - v.y) * H) / 2];
      };
      ctx.strokeStyle = "#0085a4";
      ctx.font = "bold 11px sans-serif";
      ctx.fillStyle = "#061d43";
      function line(p, q) {
        ctx.beginPath();
        ctx.moveTo(...project(p));
        ctx.lineTo(...project(q));
        ctx.stroke();
      }
      for (let p of g.active) {
        line(p, { x: p.tx, z: p.tz });
        if (g.owner?.t === p.t) line(b, p);
        ctx.fillText(p.roleAI + " " + speed(p).toFixed(1), ...project(p, 2.2));
        for (let a of [p, blade(p)]) {
          ctx.beginPath();
          ctx.arc(...project(a), (W / width) * (a === p ? 0.47 : 0.19), 0, 7);
          ctx.stroke();
        }
      }
      for (let k of g.keepers)
        if (k.on)
          for (let [z, y, r] of k.parts) {
            ctx.beginPath();
            ctx.arc(
              ...project({ x: k.x, z: k.z + z }, y),
              (r * W) / width,
              0,
              7,
            );
            ctx.stroke();
          }
      line(b, { x: b.x + b.u * 0.3, z: b.z + b.v * 0.3 });
    }
    return renderer.info.render.calls;
  }
  render.adapt = (fps) => {
    dpr = clamp(dpr + (fps < 47 ? -0.17 : fps > 57 ? 0.05 : 0), 0.85, 1.85);
  };
  return render;
}
