import * as T from "three";
import { sheet, batch, plane } from "./geometry.js";
export function rink(scene) {
  let { add, flush } = batch(scene, 6500);
  scene.background = new T.Color("#071830");
  scene.add(new T.HemisphereLight(0xe4f6ff, 0xa9badf, 1.77));
  let sun = new T.DirectionalLight(0xfffaff, 2.1);
  sun.position.set(6, 10, 5);
  scene.add(sun);
  let back = new T.DirectionalLight(0x9fe5ff, 2.3);
  back.position.set(-5, 4, -8);
  scene.add(back);
  let ice = sheet(3072, 1536, (a, w, h) => {
    a.scale(w / 44, h / 22);
    a.translate(22, 11);
    a.beginPath();
    a.roundRect(-22, -11, 44, 22, 5);
    a.clip();
    a.fillStyle = "#d5ebfa";
    a.fillRect(-22, -11, 44, 22);
    for (let i = 0; i < 36; i++) {
      let x = Math.random() * 44 - 22,
        z = Math.random() * 22 - 11;
      let f = a.createRadialGradient(x, z, 0, x, z, 4);
      f.addColorStop(0, "#ffffffaa");
      f.addColorStop(1, "#ffffff00");
      a.fillStyle = f;
      a.fillRect(x - 4, z - 4, 8, 8);
    }
    const red = "#e34b62",
      blue = "#367ccc";
    function circle(x, z, r, c, fill = false) {
      a.beginPath();
      a.arc(x, z, r, 0, Math.PI * 2);
      a.strokeStyle = a.fillStyle = c;
      fill ? a.fill() : a.stroke();
    }
    a.lineWidth = 0.075;
    for (let s of [-1, 1]) {
      a.fillStyle = blue;
      a.fillRect(7 * s - 0.13, -11, 0.26, 22);
      circle(s * 18.5, 0, 1.72, "#7dcdf4", true);
      circle(s * 18.5, 0, 1.72, red);
      a.fillStyle = red;
      a.fillRect(s * 18.5 - 0.04, -10.9, 0.08, 21.8);
      for (let r of [-1, 1]) {
        let x = 13 * s,
          z = r * 5;
        circle(x, z, 3.35, red);
        circle(x, z, 0.29, red, true);
        circle(5.4 * s, z, 0.18, red, true);
        for (let i of [-1, 1])
          for (let j of [-1, 1]) {
            a.fillRect(x + i * 0.46, z + j * 0.31, 0.73 * i, 0.064 * j);
            a.fillRect(x + i * 0.46, z + j * 0.31, 0.064 * i, 0.62 * j);
            a.fillRect(x + i * 0.59, z + j * 3.29, 0.073, 0.43 * j);
          }
      }
    }
    a.fillStyle = red;
    a.fillRect(-0.105, -11, 0.21, 22);
    for (let i = -11; i < 11; i += 0.38) {
      a.fillStyle = "#ffffffba";
      a.fillRect(-0.055, i, 0.11, 0.15);
    }
    circle(0, 0, 3.4, blue);
    circle(0, 0, 2.48, "#ecf8ff", true);
    circle(0, 0, 2.26, "#163965", true);
    a.save();
    a.transform(1, 0, -0.17, 1, 0, 0);
    a.font = "900 1.52px Arial";
    a.textAlign = "center";
    a.fillStyle = "#ffffff";
    a.fillText("3×3", 0, 0.51);
    a.restore();
    for (let i = 0; i < 19000; i++) {
      let x = Math.random() * 44 - 22,
        y = Math.random() * 22 - 11,
        t = Math.random() * 6.28;
      a.lineWidth = 0.009;
      a.strokeStyle = i % 2 ? "#ffffff70" : "#5784aa22";
      a.beginPath();
      a.arc(x, y, 1 + Math.random() * 4, t, t + 0.24);
      a.stroke();
    }
  });
  let floor = plane(scene, ice, 44, 22);
  floor.rotation.x = -Math.PI / 2;
  floor.material.depthWrite = true;
  floor.material.transparent = false;
  floor.material.alphaTest = 0.5;
  let glass = new T.MeshBasicMaterial({
      color: 0x9edbff,
      transparent: true,
      opacity: 0.115,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    pane = new T.PlaneGeometry();
  let ad = sheet(512, 96, (a) => {
    a.fillStyle = "#162e50";
    a.font = "italic 900 60px Arial";
    a.textAlign = "center";
    a.fillText("ICE  •  LEAGUE", 256, 70);
    a.fillStyle = "#fa5619";
    a.fillRect(4, 21, 24, 49);
  });
  function board(x, z, w, a) {
    let h = z > 7 ? 0.38 : 1.04;
    add("box", "#f3f8ff", x, h / 2, z, w, h, 0.14, 0, a);
    add("box", "#ffb433", x, 0.08, z, w, 0.16, 0.17, 0, a);
    add("box", "#ed364a", x, h, z, w, 0.09, 0.18, 0, a);
    let p = new T.Mesh(pane, glass);
    p.scale.set(w, 1.7, 1);
    p.position.set(x, h + 0.85, z);
    p.rotation.y = a;
    scene.add(p);
    if (z < 7)
      add(
        "box",
        "#8eb1cd",
        x + w * 0.49 * Math.cos(a),
        1.9,
        z - w * 0.49 * Math.sin(a),
        0.045,
        1.76,
        0.045,
      );
  }
  for (let s of [-1, 1]) {
    for (let i = -8; i <= 8; i++) board(i * 2, s * 11, 2.02, 0);
    for (let i = -3; i < 3; i++) board(s * 22, 2 * i + 1, 2.02, Math.PI / 2);
    for (let r of [-1, 1])
      for (let i = 0; i < 10; i++) {
        let a = ((i + 0.5) * Math.PI) / 20;
        board(
          s * (17 + 5 * Math.sin(a)),
          r * (6 + 5 * Math.cos(a)),
          0.807,
          Math.atan2(s * Math.sin(a), r * Math.cos(a)),
        );
      }
    for (let i = 0; i < 3; i++) {
      let p = plane(scene, ad, 4, 0.72);
      p.position.set(s * (3 + 5.5 * i), 0.57, -10.91);
    }
    add("box", "#20344a", s * 6, 0.55, -12.1, 8, 0.35, 1);
    for (let i = 0; i < 9; i++)
      add(
        "box",
        i % 2 ? "#ed5721" : "#225591",
        s * 6 + i * 0.8 - 3.2,
        1,
        -12.2,
        0.69,
        0.8,
        0.55,
      );
    for (let r of [-1, 1]) {
      add("tube", "#f21831", s * 18.5, 0.61, r * 0.915, 0.105, 1.22, 0.105);
      add(
        "tube",
        "#df142b",
        s * 19.07,
        1.22,
        r * 0.915,
        0.07,
        1.16,
        0.07,
        0,
        0,
        Math.PI / 2,
      );
      for (let i = 0; i <= 10; i++)
        add(
          "box",
          "#a4bbcb",
          s * (18.5 + i * 0.115),
          0.61,
          r * 0.915,
          0.018,
          1.22,
          0.018,
        );
    }
    add("tube", "#ff1531", s * 18.5, 1.22, 0, 0.105, 1.92, 0.105, Math.PI / 2);
    add("box", "#dd1f37", s * 19.65, 0.06, 0, 0.09, 0.12, 1.88);
    for (let i = -8; i <= 8; i++)
      add("box", "#91aec3", s * 19.65, 0.61, i * 0.11, 0.022, 1.22, 0.022);
    for (let i = 0; i <= 10; i++) {
      add("box", "#94adbe", s * 19.65, i * 0.122, 0, 0.021, 0.022, 1.83);
      add(
        "box",
        "#91aec3",
        s * (18.5 + i * 0.115),
        1.22,
        0,
        0.018,
        0.018,
        1.83,
      );
      for (let r of [-1, 1])
        add(
          "box",
          "#b6cadd",
          s * 19.07,
          i * 0.122,
          r * 0.915,
          1.15,
          0.016,
          0.018,
        );
    }
  }
  for (let j = 0; j < 4; j++) {
    let a = (j * Math.PI) / 2,
      l = j % 2 ? 25 : 47;
    for (let i = 0; i < 11; i++) {
      let d = (j % 2 ? 23 : 13.6) + i * 0.89,
        y = i * 0.51;
      function put(t, c, x, h, w, H, D) {
        add(
          t,
          c,
          x * Math.cos(a) - d * Math.sin(a),
          y + h,
          -x * Math.sin(a) - d * Math.cos(a),
          w,
          H,
          D,
          0,
          a,
        );
      }
      put("box", "#162d49", 0, 0, l, 0.6, 1);
      for (let x = -l / 2; x < l / 2; x += 0.73) {
        if (Math.random() < 0.13) continue;
        let color = [
          "#163f69",
          "#33517b",
          "#ed662b",
          "#87a2bd",
          "#132440",
          "#2656a1",
        ][Math.floor(Math.random() * 6)];
        put("box", color, x, 0.73, 0.55, 0.81, 0.45);
        put(
          "ball",
          Math.random() < 0.5 ? "#cb9e89" : "#354971",
          x,
          1.23,
          0.37,
          0.45,
          0.39,
        );
      }
      if (i === 5) put("lit", "#46d1ff", 0, 1.55, l, 0.19, 0.14);
      if (i === 10)
        for (let x = -l / 2; x < l / 2; x += 3)
          put("lit", "#e7fcff", x, 2.4, 2.48, 0.46, 0.54);
    }
  }
  flush();
}
