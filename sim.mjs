import { Match } from "./match.js";
import { puck } from "./puck.js";
import { action } from "./actions.js";
import fs from "node:fs";
import assert from "node:assert/strict";
let seed = 20261229;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const teams = fs
  .readdirSync("teams")
  .sort()
  .map((f) => JSON.parse(fs.readFileSync("teams/" + f)));
const pair = teams.slice(0, 2),
  h = 1 / 120;
function launch(x, z, u, v, y = 0.04) {
  let g = new Match(pair);
  g.active = [];
  g.keepers = [];
  g.phase = "play";
  Object.assign(g.b, { x, z, u, v, y });
  return g;
}
for (let s of [-1, 1]) {
  let g = launch(21.83 * s, 3, 72 * s, 0);
  puck(g, h);
  assert(g.b.u * s < 0);
  g = launch(0, s * 10.88, 0, 72 * s);
  puck(g, h);
  assert(g.b.v * s < 0);
  g = launch(s * 18.15, 0.915, s * 72, 0);
  puck(g, h);
  assert(g.b.u * s < 0);
  assert.equal(g.phase, "play");
  g = launch(s * 18.15, 0, s * 72, 0, 1.22);
  puck(g, h);
  assert(g.b.u * s < 0);
  g = launch(18.48 * s, 0, 5 * s, 0);
  puck(g, h);
  assert.equal(g.phase, "play");
  puck(g, h);
  assert.equal(g.phase, "stop");
  g = launch(19.99 * s, 0, -72 * s, 0);
  puck(g, h);
  assert(g.b.u * s > 0);
  g = launch(0, 0, s * 72, 0);
  let q = g.players[1];
  q.x = 0.61 * s;
  q.z = 0;
  g.active = [q];
  puck(g, h);
  assert(g.b.u * s < 0);
}
let test = new Match(pair, 1, 1, "ИИ × ИИ");
test.duel = true;
test.reset();
for (let i = 0; i < 8; i++) {
  test.phase = "play";
  if (i === 6) test.goal(0);
  else test.stop("Мимо");
  test.step(3);
  assert.equal(test.phase === "end", i === 7);
}
let totals = [0, 0, 0, 0, 0, 0, 0],
  games = +process.env.GAMES || 6,
  duels = 0,
  maxAttempts = 0;
for (let i = 0; i < games; i++) {
  let g = new Match([teams[i % 6], teams[(i + 1) % 6]], i % 3, 60, "ИИ × ИИ");
  for (let j = 0; j < 120000 && g.phase !== "end"; j++) {
    g.step(h);
    assert(
      Number.isFinite(g.b.x + g.b.z + g.b.y) &&
        Math.abs(g.b.x) <= 22.001 &&
        Math.abs(g.b.z) <= 11.001,
    );
    if (g.duel) assert.equal(g.active.length, 1);
  }
  assert.equal(g.phase, "end");
  assert.notEqual(...g.score);
  if (g.duel) duels++;
  maxAttempts = Math.max(g.attempt, maxAttempts);
  for (let t of g.stats) Object.values(t).forEach((n, j) => (totals[j] += n));
  console.log(i, g.score, g.attempt);
}
console.log({ totals, duels, maxAttempts });
for (let mode of [
  "Катание",
  "Борта",
  "Броски",
  "Выход",
  "Поперёк",
  "Добивание",
  "Заслон",
  "Из-за ворот",
  "1×1",
  "2×1",
  "2×2",
  "3×2",
  "3×3",
  "Контратака",
  "Подбор",
  "Контакт",
  "У борта",
]) {
  let g = new Match(pair, 1, 60, mode);
  for (let j = 0; j < 600; j++) {
    if (j === 130) g.act(1);
    g.step(h);
  }
  assert(Number.isFinite(g.b.x + g.b.z));
}
