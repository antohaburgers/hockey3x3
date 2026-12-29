import * as T from "three";
export function sheet(w, h, paint) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function batch(scene, capacity) {
  const dummy = new T.Object3D(),
    color = new T.Color(),
    groups = {};
  for (let [key, geo] of Object.entries({
    box: new T.BoxGeometry(),
    ball:
      capacity > 1000
        ? new T.IcosahedronGeometry(0.5, 0)
        : new T.SphereGeometry(0.5, 10, 7),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    lit: new T.BoxGeometry(),
  })) {
    let m = new T.InstancedMesh(
      geo,
      key === "lit"
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ flatShading: true, roughness: 0.55 }),
      capacity,
    );
    m.frustumCulled = false;
    m.count = 0;
    groups[key] = m;
    scene.add(m);
  }
  function add(type, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.updateMatrix();
    let m = groups[type];
    m.setMatrixAt(m.count, dummy.matrix);
    m.setColorAt(m.count++, color.set(c));
  }
  return {
    add,
    clear() {
      for (let m of Object.values(groups)) m.count = 0;
    },
    flush() {
      for (let m of Object.values(groups)) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    },
  };
}
export function plane(scene, texture, w, h) {
  let p = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  scene.add(p);
  return p;
}
