import { defaults } from "./math.js";
const labels = [
  "Скорость",
  "Разгон",
  "Торможение",
  "Трение коньков",
  "Поворот",
  "Снос",
  "Стик",
  "Трение шайбы",
  "Масса",
  "Борт",
  "Бросок",
  "Пас",
  "Удержание",
  "Рикошет",
];
const modes = {
  Катание: ["Катание"],
  Шайба: ["Борта"],
  Вратарь: ["Броски", "Выход", "Поперёк", "Добивание", "Заслон", "Из-за ворот"],
  Тактика: [
    "1×1",
    "2×1",
    "2×2",
    "3×2",
    "3×3",
    "Контратака",
    "Подбор",
    "ИИ × ИИ",
  ],
  Контакты: ["Контакт", "У борта"],
};
export function lab(cfg, mode, debug) {
  return (
    '<div class="row"><select id="mode">' +
    Object.entries(modes)
      .map(
        ([k, v]) =>
          '<optgroup label="' +
          k +
          '">' +
          v
            .map(
              (m) =>
                "<option " +
                (m === mode ? "selected" : "") +
                ">" +
                m +
                "</option>",
            )
            .join("") +
          "</optgroup>",
      )
      .join("") +
    '</select><label><input id="debugging" type="checkbox" ' +
    (debug ? "checked" : "") +
    '> Диагностика</label></div><div class="lab">' +
    Object.entries(defaults)
      .map(
        ([k, v], i) =>
          "<label>" +
          labels[i] +
          ' <input type="range" min="' +
          v * 0.5 +
          '" max="' +
          Math.min(v * 1.6, ["bounce", "ricochet"].includes(k) ? 1 : 999) +
          '" step="any" value="' +
          cfg[k] +
          '" data-key="' +
          k +
          '"><output>' +
          Number(cfg[k].toFixed(2)) +
          "</output></label>",
      )
      .join("") +
    "</div>"
  );
}
