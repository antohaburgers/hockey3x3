import goal from "./clip3.js";
import crowd from "./clip10.js";
let ctx, out, noise, bed, music, bg, skate, slide;
function play(buffer, v, loop = false, rate = 1) {
  let a = ctx.createBufferSource(),
    gain = ctx.createGain();
  a.buffer = buffer;
  a.playbackRate.value = rate;
  a.loop = loop;
  a.connect(gain);
  gain.connect(out);
  gain.gain.value = v;
  a.start();
  return gain;
}
export function audio(enabled) {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    let data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    Promise.all(
      [goal, crowd].map(async (url) =>
        ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()),
      ),
    ).then(([a, b]) => {
      music = a;
      bed = b;
      bg = play(b, 0, true);
    });
    skate = play(noise, 0, true, 0.58);
    slide = play(noise, 0, true, 0.23);
  }
  ctx.resume();
  out.gain.value = enabled ? 0.68 : 0;
}
export function ambient(run, v, b) {
  if (ctx) {
    if (bg) bg.gain.value = run ? 0.19 : 0;
    skate.gain.setTargetAtTime(run ? v * 0.003 : 0, ctx.currentTime, 0.065);
    slide.gain.setTargetAtTime(run ? b * 0.00065 : 0, ctx.currentTime, 0.08);
  }
}
const sounds = {
  pass: [1450, 0.085, 6],
  shot: [990, 0.14, 4],
  stick: [2250, 0.069, 8],
  board: [198, 0.22, 4],
  post: [1550, 0.45, 62],
  hit: [116, 0.31, 3],
  fall: [265, 0.46, 2],
  save: [442, 0.17, 3],
  brake: [4800, 0.31, 1],
};
let last = {};
export function sound(k, v = 1) {
  if (!ctx || ctx.currentTime - last[k] < 0.06) return;
  let now = (last[k] = ctx.currentTime);
  if (k === "goal") {
    if (music) play(music, 0.64);
    if (bed) play(bed, 0.47, false, 1.26);
    for (let hz of [214, 268, 321]) {
      let a = ctx.createOscillator(),
        gain = ctx.createGain();
      a.type = "sawtooth";
      a.frequency.value = hz;
      a.connect(gain);
      gain.connect(out);
      gain.gain.value = 0.073;
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      a.start();
      a.stop(now + 1.7);
    }
    return;
  }
  let [f, d, Q] = sounds[k];
  for (let i of [1, 2.48]) {
    let a = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    a.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = f * i * (0.9 + 0.2 * Math.random());
    filter.Q.value = Q;
    a.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    gain.gain.value = (Math.min(1, v) * Math.sqrt(Q) * 0.69) / i;
    gain.gain.exponentialRampToValueAtTime(0.001, now + d / i);
    a.start(now, Math.random());
    a.stop(now + d);
  }
}
