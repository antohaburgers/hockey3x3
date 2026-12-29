export function controls(state, pause) {
  let keys = new Set(),
    id = null,
    anchor,
    stick,
    analog = [0, 0];
  const buttons = ["KeyJ", "KeyK", "KeyL"];
  window.onkeydown = (e) => {
    if (e.repeat) return;
    if (e.code === "Escape") pause();
    if (!state()) return;
    if (buttons.includes(e.code)) state().act(buttons.indexOf(e.code));
    keys.add(e.code);
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = () => {
    keys.clear();
    pause(true);
  };
  document.onvisibilitychange = () => {
    if (document.hidden) pause(true);
  };
  window.oncontextmenu = (e) => e.preventDefault();
  function attach() {
    keys.clear();
    id = null;
    analog = [0, 0];
    let zone = document.querySelector("#zone");
    if (!zone) return;
    stick = document.querySelector("#stick");
    zone.onpointerdown = (e) => {
      if (id !== null) return;
      zone.setPointerCapture(e.pointerId);
      id = e.pointerId;
      anchor = [e.clientX, e.clientY];
      stick.style.left = anchor[0] - stick.offsetWidth / 2 + "px";
      stick.style.top =
        anchor[1] -
        zone.getBoundingClientRect().top -
        stick.offsetWidth / 2 +
        "px";
    };
    zone.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      let x = e.clientX - anchor[0],
        z = e.clientY - anchor[1],
        l = Math.max(stick.offsetWidth * 0.44, Math.hypot(x, z));
      analog = [x / l, z / l];
      stick.firstChild.style.transform =
        "translate(" + analog[0] * 80 + "%," + analog[1] * 80 + "%)";
    };
    zone.onlostpointercapture =
      zone.onpointercancel =
      zone.onpointerup =
        (e) => {
          if (id === e.pointerId) {
            id = null;
            analog = [0, 0];
            stick.removeAttribute("style");
            stick.firstChild.removeAttribute("style");
          }
        };
    buttons.forEach(
      (_, i) =>
        (document.querySelector("#k" + i).onpointerdown = (e) => {
          e.preventDefault();
          update();
          state()?.act(i);
        }),
    );
  }
  function update() {
    let g = state();
    if (!g) return;
    let key = (a, b) => +(keys.has("Key" + a) || keys.has("Arrow" + b));
    let [x, z] =
      id !== null
        ? analog
        : [
            key("D", "Right") - key("A", "Left"),
            key("S", "Down") - key("W", "Up"),
          ];
    let n = Math.max(Math.hypot(x, z), 1 / g.cfg.sensitivity);
    g.input = [x / n, z / n];
  }
  return { attach, update };
}
