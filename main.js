import "@fontsource/oswald/cyrillic-700.css";
import "@fontsource/oswald/latin-700.css";
import "@fontsource/inter/cyrillic-600.css";
import "@fontsource/inter/latin-600.css";
import "./style.css";
import { Match } from "./match.js";
import { defaults, speed } from "./math.js";
import { view } from "./view.js";
import { controls } from "./input.js";
import { lab } from "./lab.js";
import { audio, ambient, sound } from "./audio.js";
const teams = Object.values(
  import.meta.glob("./teams/*.json", { eager: true, import: "default" }),
);
const $ = (s) => document.querySelector("#" + s),
  ui = $("ui"),
  render = view();
let options = {
    ids: [0, 1],
    level: 1,
    period: 60,
    sound: true,
    low: false,
    debug: false,
  },
  cfg = { ...defaults };
try {
  Object.assign(options, JSON.parse(localStorage.hockey || "{}"));
} catch {}
function save() {
  try {
    localStorage.hockey = JSON.stringify(options);
  } catch {}
}
let pair = () => options.ids.map((i) => teams[i]),
  g = new Match(pair()),
  page = "",
  mode = "ИИ × ИИ",
  dirty = true;
let input = controls(() => (page === "play" ? g : null), pause);
const button = (id, name, c = "") =>
    '<button id="' + id + '" class="' + c + '">' + name + "</button>",
  bind = (id, f) => ($(id).onclick = f);
function show(name, html) {
  page = name;
  dirty = true;
  ui.innerHTML = html;
}
function panel(name, title, content, back = home) {
  show(
    name,
    '<div class="overlay"><div class="panel"><div class="row"><h2>' +
      title +
      "</h2>" +
      button("back", "✕") +
      "</div>" +
      content +
      "</div></div>",
  );
  bind("back", back);
}
function home() {
  g = new Match(pair());
  show(
    "home",
    '<div class="home"><div class="brand"><i class="logo"></i>Хоккей 3 на 3</div><h1>Хоккейчик</h1><div class="tag">3×3 Arcade Hockey</div>' +
      button("quick", "Быстрый матч <span> →</span>", "cta primary") +
      '<div class="row">' +
      button("settings", "Настройки") +
      button("lab", "Hockey Lab") +
      '</div><div class="foot"><span>Версия 0.3</span><span>3 периода • ' +
      options.period +
      " сек</span></div></div>",
  );
  bind("quick", setup);
  bind("settings", settings);
  bind("lab", laboratory);
}
function select(id, items, index) {
  return (
    '<select id="' +
    id +
    '">' +
    items
      .map(
        (s, i) =>
          "<option " + (index === i ? "selected" : "") + ">" + s + "</option>",
      )
      .join("") +
    "</select>"
  );
}
function setup() {
  panel(
    "setup",
    "Быстрый матч",
    '<div class="teams">' +
      pair()
        .map(
          (t, i) =>
            '<div class="card" style="--c:' +
            t.home[0] +
            '"><small>' +
            (i ? "СОПЕРНИК • В ГОСТЯХ" : "ТВОЯ КОМАНДА • ДОМА") +
            '</small><div class="row">' +
            button("prev" + i, "‹") +
            "<h3>" +
            t.name +
            "</h3>" +
            button("next" + i, "›") +
            "</div><small>" +
            t.style +
            "</small>" +
            t.skills
              .map(
                (v, j) =>
                  '<div class="stat">' +
                  ["Скорость", "Бросок", "Сила", "Техника", "Защита"][j] +
                  '<progress max="100" value="' +
                  v +
                  '"></progress>' +
                  v +
                  "</div>",
              )
              .join("") +
            "</div>",
        )
        .join("") +
      '</div><div class="row">Сложность ' +
      select("level", ["Лёгкая", "Средняя", "Сложная"], options.level) +
      button("start", "На лёд  →", "primary") +
      "</div>",
  );
  for (let i of [0, 1])
    for (let dir of [-1, 1])
      bind((dir < 0 ? "prev" : "next") + i, () => {
        let ids = options.ids;
        do ids[i] = (ids[i] + dir + teams.length) % teams.length;
        while (ids[i] === ids[1 - i]);
        save();
        setup();
      });
  $("level").onchange = (e) => {
    options.level = e.target.selectedIndex;
    save();
  };
  bind("start", () => start(""));
}
function settings() {
  panel(
    "settings",
    "Настройки",
    '<div class="row">Звук' +
      select("volume", ["Выкл", "Вкл"], +options.sound) +
      '</div><div class="row">Длина периода' +
      select(
        "period",
        [30, 60, 90, 120].map((v) => v + " сек"),
        [30, 60, 90, 120].indexOf(options.period),
      ) +
      '</div><div class="row">Графика' +
      select("quality", ["Адаптивная", "Экономная"], +options.low) +
      "</div><p>Стик слева или WASD / стрелки — катание. Атакуй вправо.</p><p>J — пас / смена игрока · K — бросок / отбор · L — финт / силовой приём · Esc — пауза</p>" +
      button("ok", "Готово", "primary"),
  );
  bind("ok", () => {
    Object.assign(options, {
      sound: !!$("volume").selectedIndex,
      low: !!$("quality").selectedIndex,
      period: parseInt($("period").value),
    });
    save();
    home();
  });
}
function laboratory() {
  panel(
    "lab",
    "Hockey Lab",
    lab(cfg, mode, options.debug) +
      '<div class="row">' +
      button("reset", "Сброс") +
      button("export", "↓ JSON") +
      button("start", "На лёд →", "primary") +
      "</div><p>«Борта» — бросок по стику. В лаборатории ↻ повторяет сценарий. Скорости в м/с.</p>",
  );
  ui.querySelectorAll("input[type=range]").forEach(
    (el) =>
      (el.oninput = () => {
        cfg[el.dataset.key] = +el.value;
        el.nextSibling.value = (+el.value).toFixed(2);
      }),
  );
  $("mode").onchange = (e) => (mode = e.target.value);
  $("debugging").onchange = (e) => (options.debug = e.target.checked);
  bind("start", () => start(mode));
  bind("reset", () => {
    cfg = { ...defaults };
    laboratory();
  });
  bind("export", () => {
    let a = document.createElement("a");
    a.href =
      "data:application/json," +
      encodeURIComponent(JSON.stringify(cfg, null, 2));
    a.download = "hockey.json";
    a.click();
  });
}
function start(m) {
  audio(options.sound);
  g = new Match(
    pair(),
    options.level,
    options.period,
    m,
    sound,
    m ? cfg : { ...defaults },
  );
  resume();
}
function resume() {
  let [a, b] = g.teams;
  show(
    "play",
    '<div class="hud"><b style="background:' +
      a.home[0] +
      '">' +
      a.code +
      '</b><strong class="score" id="score"></strong><b style="background:white;color:' +
      b.home[0] +
      '">' +
      b.code +
      '</b><span id="clock"></span></div><div class="num" id="num"></div><div class="top">' +
      (g.lab ? button("again", "↻") : "") +
      button("pause", "Ⅱ") +
      '</div><div id="msg" class="banner"></div><div id="info"></div>' +
      (g.auto
        ? ""
        : '<div id="zone"><div id="stick"><i></i></div></div>' +
          [0, 1, 2].map((i) => button("k" + i, "", "pad")).join("")),
  );
  bind("pause", () => pause());
  if (g.lab) bind("again", () => g.reset());
  input.attach();
  hud();
}
function pause(force = false) {
  if (page === "paused" && !force) return resume();
  if (page !== "play") return;
  panel(
    "paused",
    "Пауза",
    '<p>Атака вправо → &nbsp; J — пас · K — бросок · L — финт</p><div class="row">' +
      button("exit", "Главное меню") +
      (g.mode ? button("labs", "Hockey Lab") : "") +
      button("resume", "Продолжить", "primary") +
      "</div>",
    resume,
  );
  bind("exit", home);
  bind("resume", resume);
  if (g.mode) bind("labs", laboratory);
}
function results() {
  let a = g.stats,
    total = a[0].hold + a[1].hold || 1;
  panel(
    "result",
    g.teams[+(g.score[1] > g.score[0])].name + " побеждает",
    '<div class="row"><h3>' +
      g.teams[0].name +
      "</h3><h2>" +
      g.score.join(" : ") +
      "</h2><h3>" +
      g.teams[1].name +
      "</h3></div>" +
      (g.duel ? "<center>Буллиты " + g.series.join(" : ") + "</center>" : "") +
      [
        "Броски",
        "Голы",
        "Сейвы",
        "Точность передач",
        "Силовые приёмы",
        "Владение",
      ]
        .map((l, i) => {
          let v = a.map(
            (t) =>
              [
                t.shots,
                t.goals,
                t.saves,
                Math.round((100 * t.complete) / (t.passes || 1)) + "%",
                t.hits,
                Math.round((t.hold * 100) / total) + "%",
              ][i],
          );
          return (
            '<div class="row">' +
            v[0] +
            "<span>" +
            l +
            "</span>" +
            v[1] +
            "</div>"
          );
        })
        .join("") +
      '<div class="row">' +
      button("exit", "Меню") +
      button("teams", "Сменить команды") +
      button("again", "Реванш", "primary") +
      "</div>",
  );
  bind("exit", home);
  bind("teams", setup);
  bind("again", () => start(g.mode));
}
function put(id, v) {
  let a = $(id);
  if (a.textContent !== v) a.textContent = v;
}
let fps = 60,
  calls = 0,
  ms = 0;
function hud() {
  let t = Math.ceil(g.time),
    own = g.owner === g.user,
    watch = g.duel && !g.user;
  put("score", g.score.join(" : "));
  put(
    "clock",
    (g.duel ? "Б " + g.series.join(":") : g.lab ? g.mode : g.round + " П") +
      (g.lab
        ? ""
        : "  " + Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0")),
  );
  put("num", g.user && !g.auto ? "№ " + g.user.number : "ИИ");
  $("msg").hidden = g.phase === "play";
  put("msg", g.label);
  if (!g.auto) {
    $("zone").hidden = watch;
    $("zone").style.display = watch ? "none" : "";
    (own ? ["ПАС", "БРОСОК", "ФИНТ"] : ["СМЕНА", "ОТБОР", "УДАР"]).forEach(
      (l, i) => {
        put("k" + i, l);
        $("k" + i).style.display =
          watch || (g.duel && (i === 0 || g.fired)) ? "none" : "";
      },
    );
  }
  $("info").hidden = !((g.mode && options.debug) || g.lab);
  if (!$("info").hidden)
    put(
      "info",
      (options.debug
        ? fps +
          " FPS · " +
          calls +
          " calls · " +
          ms.toFixed(2) +
          " ms/step\nШайба " +
          speed(g.b).toFixed(1) +
          " м/с\n"
        : "") +
        "Сейвы " +
        g.stats[1].saves +
        " · Голы " +
        g.score[0],
    );
}
home();
let time = performance.now(),
  acc = 0,
  frames = 0,
  secs = 0,
  h = 1 / 120,
  brake = false;
function tick(now) {
  let dt = Math.min(0.1, (now - time) / 1000);
  time = now;
  let play = page === "play";
  if (play) {
    input.update();
    acc += dt;
    let st = performance.now(),
      n = 0;
    while (acc >= h) {
      g.step(h);
      acc -= h;
      n++;
    }
    if (n) ms = 0.95 * ms + (0.05 * (performance.now() - st)) / n;
    if (g.user?.braking && !brake) sound("brake", 0.4);
    brake = g.user?.braking;
    if (g.phase === "end") results();
    else hud();
    frames++;
    secs += dt;
    if (secs >= 1) {
      fps = Math.round(frames / secs);
      render.adapt(fps);
      secs = frames = 0;
    }
  }
  ambient(play && g.phase === "play", speed(g.user || g.b), speed(g.b));
  if (play || dirty) {
    calls = render(
      g,
      ["home", "setup", "lab", "settings"].includes(page),
      dt,
      h - acc,
      { ...options, debug: g.mode && options.debug },
    );
    dirty = false;
  }
  requestAnimationFrame(tick);
}
window.onresize = () => (dirty = true);
requestAnimationFrame(tick);
