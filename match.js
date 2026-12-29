import { defaults, blade, sign, dist, noise } from "./math.js";
import { action } from "./actions.js";
import { skate, contacts } from "./skate.js";
import { goalie } from "./goalie.js";
import { plan, steer } from "./ai.js";
import { puck } from "./puck.js";
const stats = () => ({
  shots: 0,
  goals: 0,
  saves: 0,
  passes: 0,
  complete: 0,
  hits: 0,
  hold: 0,
});
export class Match {
  constructor(
    teams,
    level = 1,
    period = 60,
    mode = "",
    sound = () => {},
    cfg = { ...defaults },
  ) {
    Object.assign(this, {
      teams,
      level,
      period,
      mode,
      sound,
      cfg,
      stats: [stats(), stats()],
      score: [0, 0],
      series: [0, 0],
      round: 1,
      time: period,
      attempt: 0,
      auto: mode === "ИИ × ИИ",
      lab: !!mode && mode !== "ИИ × ИИ",
      players: [],
      keepers: [],
      input: [0, 0],
    });
    teams.forEach((c, t) =>
      c.players.forEach((a, i) =>
        (i === 3 ? this.keepers : this.players).push({
          ...a,
          t,
          i,
          id: 4 * t + i,
        }),
      ),
    );
    this.reset();
  }
  reset() {
    let g = this,
      m = g.mode,
      t = g.attempt % 2;
    Object.assign(g, {
      phase: "start",
      delay: 0.85,
      label: g.duel ? "Буллит • " + g.teams[t].name : "Вбрасывание",
      owner: null,
      last: null,
      receiver: null,
      passTime: 0,
      fired: 0,
      brain: 0,
      still: 0,
      b: { x: 0, z: 0, y: 0.04, u: 0, v: noise() * 1.8, w: 0, safe: 0 },
    });
    let counts = /^(\d)×(\d)/.exec(m),
      solo = [
        "Катание",
        "Борта",
        "Броски",
        "Выход",
        "Добивание",
        "Из-за ворот",
      ].includes(m);
    for (let p of g.players) {
      let s = sign(p.t),
        i = p.i;
      let on = g.duel
        ? p.t === t && i === Math.floor(g.attempt / 2) % 3
        : counts
          ? i < +counts[1 + p.t]
          : solo
            ? !p.t && !i
            : m === "Поперёк"
              ? !p.t && i < 2
              : ["Заслон", "Контакт", "У борта"].includes(m)
                ? !i
                : true;
      Object.assign(p, {
        on,
        x: -s * [1.13, 4, 9][i],
        z: [-0.15, -5, 3][i] * s,
        u: 0,
        v: 0,
        a: p.t ? Math.PI : 0,
        hit: 0,
        fall: 0,
        lock: 0,
        queued: 0,
        poke: 0,
        feint: 0,
        swing: 0,
        push: 0,
        side: 0,
        cool: 0,
        stride: 0,
        held: 0,
        roleAI: "Старт",
      });
      if (g.duel) p.x = -2 * s;
      else if (g.lab && m !== "Подбор") {
        p.x += m === "Контратака" ? -6 : 9;
        if (p.t) p.x += m === "Заслон" ? 5 : 2;
        if (m === "У борта") p.z = 9.9;
        if (!p.t && !i) {
          if (m === "Из-за ворот") {
            p.x = 20.7;
            p.z = -2;
            p.a = Math.PI;
          }
          if (m === "Броски") {
            p.x = 9 + noise() * 4;
            p.z = noise() * 6;
          }
          if (m === "Добивание") p.x = 14;
          if (m === "Поперёк") p.z = 5;
        }
        if (m === "Поперёк" && i) p.x = 14;
      }
      p.tx = p.x;
      p.tz = p.z;
    }
    g.active = g.players.filter((p) => p.on);
    for (let k of g.keepers)
      Object.assign(k, {
        x: -18 * sign(k.t),
        z: 0,
        a: k.t ? Math.PI : 0,
        cd: 0,
        save: 0,
        on: g.duel ? k.t !== t : !["Катание", "Борта"].includes(m),
        parts: [],
      });
    g.user = g.active.find((p) => !p.t);
    if (g.duel || (g.lab && m !== "Подбор")) {
      let p = g.active[0];
      Object.assign(g.b, blade(p), { v: 0 });
      g.take(p);
    }
  }
  take(p) {
    if (this.receiver && p.t === this.receiver.t && p !== this.last)
      this.stats[p.t].complete++;
    this.receiver = null;
    this.owner = this.last = p;
    p.held = 0;
    if (!p.t) this.user = p;
    this.sound("stick", 0.44);
    if (p.queued > 0) {
      p.queued = 0;
      action(this, p, 1);
    }
  }
  drop() {
    if (this.owner) this.owner.lock = 0.18;
    this.owner = null;
  }
  act(key) {
    if (!this.auto) action(this, this.user, key, ...this.input);
  }
  goal(t) {
    if (this.duel && t !== this.attempt % 2) return this.stop("Мимо");
    this.lastGoal = t;
    this.stats[t].goals++;
    if (this.duel) {
      this.series[t]++;
      this.stats[t].goals--;
    } else this.score[t]++;
    this.sound("goal");
    this.stop("ГОЛ!");
    this.delay = 2.1;
  }
  stop(label) {
    this.label = label;
    this.phase = "stop";
    this.delay = 0.86;
  }
  step(h) {
    let g = this;
    if (g.phase === "end") return;
    if (g.phase !== "play") {
      if ((g.delay -= h) > 0) return;
      if (g.phase === "start") {
        g.phase = "play";
        return;
      }
      if (g.duel) {
        g.attempt++;
        if (
          g.attempt >= 6 &&
          g.attempt % 2 === 0 &&
          g.series[0] !== g.series[1]
        ) {
          g.score[+(g.series[1] > g.series[0])]++;
          g.phase = "end";
          return;
        }
        g.time = 8;
      } else if (g.time <= 0) {
        if (g.round === 3) {
          if (g.score[0] !== g.score[1]) {
            g.phase = "end";
            return;
          }
          g.duel = true;
          g.time = 8;
        } else {
          g.round++;
          g.time = g.period;
        }
      }
      return g.reset();
    }
    if (!g.lab && (g.time -= h) <= 0) {
      g.time = 0;
      return g.stop(g.duel ? "Время" : "Конец периода");
    }
    if (g.fired && (g.fired -= h) <= 0) return g.stop("Мимо");
    if (g.duel && !g.owner && !g.fired) return g.stop("Потеря");
    if ((g.passTime -= h) < 0) g.receiver = null;
    if ((g.brain -= h) <= 0) {
      plan(g, 0);
      plan(g, 1);
      g.brain = 0.19 - 0.047 * g.level;
    }
    for (let p of g.active) {
      let manual = p === g.user && !g.auto;
      let [x, z] = manual ? g.input : steer(g, p);
      if (manual && p === g.receiver && Math.hypot(x, z) < 0.06)
        [x, z] = steer(g, p);
      skate(g, p, x, z, h);
    }
    contacts(g);
    for (let k of g.keepers) if (k.on) goalie(g, k, h);
    g.b.safe -= h;
    puck(g, h);
    if (g.phase !== "play") return;
    if (g.owner) {
      g.stats[g.owner.t].hold += h;
      g.still = 0;
    } else if (Math.hypot(g.b.u, g.b.v) < 0.45 && (g.still += h) > 3 && !g.lab)
      g.stop("Спорная шайба");
  }
}
