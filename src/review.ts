import {
  type Card,
  cards,
  recipes,
  bosses,
  threshold,
  notes,
  materials,
} from "./content";
import { viewer } from "./viewer";
import { samples } from "./model/index";
import { plate } from "./plate";
import {
  type Records,
  type Entry,
  storageKey,
  marks,
  unpack,
} from "./feedback";
const $ = (id: string) => document.getElementById(id)!;
const memo = $("memo") as HTMLTextAreaElement,
  auto = $("auto") as HTMLInputElement;
const pages: Record<number, Card[]> = {
  1: bosses,
  2: recipes,
  3: Object.keys(samples).map((id) => cards.find((c) => c.id === id)!),
};
const key = (mode: number, c: Card) =>
  (mode === 3 ? "model/" : "concept/") + c.id;
const ids = [...pages[3].map((c) => key(3, c)), ...cards.map((c) => key(2, c))];
let entries: Records = {},
  locked = false;
const history: { mode: number; index: number; old?: Entry }[] = [];
let timer = 0;
function toast(msg: string) {
  $("toast").textContent = msg;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    $("toast").hidden = true;
  }, 2300);
}
function status(ok: boolean) {
  $("save").textContent = ok ? "本地自动保存" : "仅内存，请导出";
  $("save").classList.toggle("alert", !ok);
}
try {
  const raw = localStorage.getItem(storageKey);
  if (raw !== null) entries = unpack(raw, ids);
  status(true);
} catch {
  locked = true;
  status(false);
  toast("无法读取旧记录，已停止覆盖，请及时导出");
}
function save() {
  if (locked) return;
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ version: 1, records: entries }),
    );
    status(true);
  } catch {
    status(false);
  }
}
function warning(msg: string) {
  $("warning").hidden = !msg;
  $("warning").textContent = msg;
}
const canvas = document.querySelector("canvas")!;
let view: ReturnType<typeof viewer> | undefined;
try {
  view = viewer(canvas, warning);
} catch {
  warning("无法打开 WebGL，可切换配方盲审。");
}
let mode = view ? 3 : 2,
  star = 1,
  shown = false,
  filter = "",
  score = "",
  paused = false;
const positions = [0, 0, 0, 0];
const dialog = document.querySelector("dialog")!;
const current = () => pages[mode][positions[mode]];
const itemKey = () => key(mode, current());
const total = (m: number) =>
  pages[m].filter((c) => entries[key(m, c)]?.vote).length;
function count() {
  $("progress").textContent =
    "已评 " + total(mode) + " / " + pages[mode].length;
  $("undo").toggleAttribute("disabled", !history.length);
  document.querySelector<HTMLElement>(".meter div")!.style.width =
    (100 * total(mode)) / pages[mode].length + "%";
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-vote]"))
    b.setAttribute(
      "aria-pressed",
      String(Number(b.dataset.vote) === entries[itemKey()]?.vote),
    );
}
function rank() {
  const c = current(),
    m = samples[c.id];
  if (!view) return;
  const stats = view.select(c.id, star);
  canvas.dataset.geometry = JSON.stringify(stats);
  $("stage").dataset.star = String(star);
  $("spark").innerHTML = Array.from(
    { length: [0, 0, 4, 8, 13, 21][star] },
    (_, i) =>
      '<i style="left:' +
      (i % 2 ? 67 + ((i * 13) % 16) : 15 + ((i * 7) % 18)) +
      "%;top:" +
      (13 + ((i * 29) % 55)) +
      "%;animation-delay:-" +
      i * 0.43 +
      's">✦</i>',
  ).join("");
  $("skin").textContent = m.styles[star - 1];
  for (const b of document.querySelectorAll<HTMLButtonElement>(
    "button[data-star]",
  ))
    b.setAttribute("aria-pressed", String(Number(b.dataset.star) === star));
}
function details() {
  const c = current(),
    model = mode === 3;
  const sample = samples[c.id];
  const head = "<h1>" + c.name + '</h1><b class="pair">' + c.pair + "</b>";
  const description = "<p>" + c.idea + "</p>";
  const move =
    '<p class="move"><strong>' +
    c.move +
    "</strong>　" +
    (c.mechanic || "") +
    "</p>";
  $("bio").innerHTML = model
    ? head +
      description +
      '<div class="meta"><b>星级外观</b><span id="skin"></span></div><div class="stars">' +
      [1, 2, 3, 4, 5]
        .map((n) => '<button data-star="' + n + '">' + n + " <i>★</i></button>")
        .join("") +
      '</div><div class="angles">' +
      ["正面", "侧面", "背面", "复位"]
        .map(
          (name, i) =>
            '<button data-face="' +
            [0, Math.PI / 2, Math.PI, sample.yaw][i] +
            '">' +
            name +
            "</button>",
        )
        .join("") +
      '<button id="original">原画</button></div>'
    : !shown
      ? '<h1>孵了个啥？</h1><p>先猜猜它由哪两样东西组成。认出来了，就看看设计里的小机关。</p><button id="show">揭晓' +
        (mode === 1 ? "神兽" : "配方") +
        "</button>"
      : head +
        description +
        (c.gate
          ? '<b class="gate">发现 ' +
            threshold(c.gate) +
            " 种 · 收集率 " +
            c.gate +
            "%</b>"
          : "") +
        move +
        (notes[c.id] ? '<p class="risk">复核点　' + notes[c.id] + "</p>" : "") +
        (sample && view ? '<button id="compare">查看动态样片 ↗</button>' : "");
  if (model) rank();
}
function open(m: number, index: number) {
  if (m !== mode) {
    filter = score = "";
    if (mode === 3) {
      view?.hide();
      setPause(false);
    }
  }
  mode = m;
  positions[mode] = index;
  shown = false;
  const c = current(),
    model = mode === 3;
  document.body.dataset.mode = String(mode);
  for (const b of document.querySelectorAll<HTMLButtonElement>(
    "button[data-mode]",
  )) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.mode) === mode));
    b.disabled = !view && b.dataset.mode === "3";
  }
  $("scene").hidden = $("toolbar").hidden = !model;
  $("drawing").hidden = model;
  $("drawing").innerHTML = model ? "" : plate(c.slot);
  $("index").textContent =
    ["", "神兽档案", "融合创意", "动态样片"][mode] +
    "　" +
    String(index + 1).padStart(2, "0");
  $("badge").textContent = model
    ? "3D　·　拖动旋转"
    : "2D　·　" + (mode === 1 ? "传说神兽" : "看图猜配方");
  $("question").textContent = model
    ? "造型与动作值得保留吗？"
    : "第一眼看懂了吗？";
  $("strip").innerHTML = model
    ? pages[3]
        .map(
          (v, i) =>
            '<button data-go="' +
            i +
            '" aria-pressed="' +
            (i === index) +
            '">' +
            plate(v.slot) +
            "<span>" +
            v.name +
            "</span></button>",
        )
        .join("")
    : "<span>第 " +
      (index + 1) +
      " / " +
      pages[mode].length +
      ' 只</span><button id="pending">下一只未评 →</button>';
  if (model) {
    $("interact").textContent = samples[c.id].action;
    $("rotate").textContent = "自动旋转";
  }
  memo.value = entries[itemKey()]?.note || "";
  details();
  if (model) view?.face(samples[c.id].yaw);
  count();
  window.scrollTo(0, 0);
}
function step(by: number, pending = false) {
  const size = pages[mode].length;
  for (let j = 1; j <= size; j++) {
    const next = (positions[mode] + by * j + size) % size;
    if (!pending || !entries[key(mode, pages[mode][next])]?.vote) {
      open(mode, next);
      return;
    }
  }
  toast("本组已评完，可在审核记录里导出");
}
function vote(n: number) {
  const id = itemKey(),
    old = entries[id];
  history.push({ mode, index: positions[mode], old });
  entries[id] = { vote: n, note: memo.value };
  save();
  count();
  if (auto.checked) {
    step(1, true);
    if (total(mode) < pages[mode].length) toast(marks[n] + "　·　已记录");
  }
}
function undo() {
  const last = history.pop();
  if (!last) return;
  const id = key(last.mode, pages[last.mode][last.index]);
  if (last.old) entries[id] = last.old;
  else delete entries[id];
  save();
  open(last.mode, last.index);
}
memo.addEventListener("input", () => {
  const id = itemKey();
  entries[id] = { vote: entries[id]?.vote || 0, note: memo.value };
  save();
});
function modal(title: string, html: string) {
  $("title").textContent = title;
  $("panel").innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function directory() {
  const list = pages[mode]
    .map((c, i) => ({ c, i, v: entries[key(mode, c)]?.vote || 0 }))
    .filter(
      ({ c, v }) =>
        (!filter || c.pair.split(" × ").includes(filter)) &&
        (!score || v === +score),
    );
  const opts = (values: string[], selected: string) =>
    values
      .map(
        (v) =>
          "<option " +
          (v === selected ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("");
  modal(
    "快速选片",
    '<div class="filters">' +
      (mode === 2
        ? '<select id="material" aria-label="素材"><option value="">全部素材</option>' +
          opts(Object.values(materials), filter) +
          "</select>"
        : "") +
      '<select id="score" aria-label="评分"><option value="">全部评分</option>' +
      marks
        .map(
          (s, i) =>
            '<option value="' +
            i +
            '" ' +
            (score === String(i) ? "selected" : "") +
            ">" +
            s +
            "</option>",
        )
        .join("") +
      "</select>　" +
      list.length +
      ' 只</div><div class="gallery">' +
      list
        .map(
          ({ c, i, v }) =>
            '<button data-go="' +
            i +
            '">' +
            plate(c.slot) +
            "<b>" +
            String(i + 1).padStart(2, "0") +
            "　" +
            marks[v] +
            "</b></button>",
        )
        .join("") +
      "</div>",
  );
}
function record() {
  const reviewed = ids.filter((id) => entries[id]?.vote).length;
  modal(
    "审核记录 · " + reviewed + " / " + ids.length,
    "<p>动态样片和二维创意分别评分。同一只的五星共用一条动态评语。记录仅保存在本浏览器，建议导出备份。</p>" +
      [3, 2, 1]
        .map(
          (m) =>
            '<button class="summary" ' +
            (!view && m === 3 ? "disabled" : "") +
            ' data-jump="' +
            m +
            '">' +
            ["", "神兽", "配方盲审", "动态样片"][m] +
            "　" +
            total(m) +
            " / " +
            pages[m].length +
            "<span>" +
            marks
              .slice(1)
              .map(
                (s, i) =>
                  s +
                  " " +
                  pages[m].filter((c) => entries[key(m, c)]?.vote === i + 1)
                    .length,
              )
              .join("　") +
            "　›</span></button>",
        )
        .join("") +
      '<button id="export">导出评语与评分</button><label class="load">恢复 JSON 备份<input hidden type="file" accept=".json" id="load"></label><p>恢复时仅补充本页还没有记录的项目。评分不会启动后续制作。</p>',
  );
}
function download() {
  const rows = [3, 2, 1].map((m) =>
    pages[m]
      .filter((c) => entries[key(m, c)])
      .map((c) => {
        const e = entries[key(m, c)];
        return {
          id: key(m, c),
          name: c.name,
          pair: c.pair,
          mark: marks[e.vote],
          note: e.note,
        };
      }),
  );
  const a = document.createElement("a");
  a.download = "WhatTheHatch-P1.json";
  a.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ version: 1, records: entries, rows }, null, 2)],
      { type: "application/json" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
dialog.addEventListener("change", async (event) => {
  const el = event.target as HTMLInputElement;
  if (el.id === "material") {
    filter = el.value;
    directory();
  }
  if (el.id === "score") {
    score = el.value;
    directory();
  }
  if (el.id === "load" && el.files?.[0]) {
    try {
      const backup = unpack(await el.files[0].text(), ids);
      entries = { ...backup, ...entries };
      save();
      history.length = 0;
      dialog.close();
      open(mode, positions[mode]);
      toast("备份已合并");
    } catch {
      dialog.close();
      toast("无法识别这份备份，原记录未改动");
    }
  }
});
function setPause(p: boolean) {
  paused = p;
  $("pause").textContent = p ? "继续" : "暂停";
  $("stage").classList.toggle("paused", p);
}
function interact() {
  if (mode === 3) {
    view?.act();
    setPause(false);
  } else {
    shown = !shown;
    details();
  }
}
canvas.addEventListener("pointerdown", () => {
  if (paused) {
    view?.pause();
    setPause(false);
  }
});
document.addEventListener("click", (event) => {
  const b = (event.target as HTMLElement).closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.mode) {
    open(+d.mode, positions[+d.mode]);
    return;
  }
  if (d.go) {
    dialog.close();
    open(mode, +d.go);
    return;
  }
  if (d.jump) {
    dialog.close();
    open(+d.jump, positions[+d.jump]);
    directory();
    return;
  }
  if (d.vote) {
    vote(+d.vote);
    return;
  }
  if (d.star) {
    star = +d.star;
    rank();
    return;
  }
  if (d.face) {
    view?.face(+d.face);
    $("rotate").textContent = "自动旋转";
    return;
  }
  switch (b.id) {
    case "next":
      step(1);
      break;
    case "prev":
      step(-1);
      break;
    case "pending":
      step(1, true);
      break;
    case "close":
      dialog.close();
      break;
    case "show":
    case "interact":
      interact();
      break;
    case "pause":
      setPause(view!.pause());
      break;
    case "rotate":
      $("rotate").textContent = view!.rotate() ? "停止旋转" : "自动旋转";
      setPause(false);
      break;
    case "undo":
      undo();
      break;
    case "compare":
      open(3, pages[3].indexOf(current()));
      break;
    case "original":
      modal(
        current().name + " · 二维构想",
        '<div class="original">' + plate(current().slot) + "</div>",
      );
      break;
    case "record":
      record();
      break;
    case "export":
      download();
      break;
    case "directory":
      directory();
      break;
  }
});
document.addEventListener("keydown", (e) => {
  if (e.repeat || dialog.open || e.target === memo || e.target === auto) return;
  if (e.ctrlKey || e.metaKey) {
    if (e.key === "z") {
      e.preventDefault();
      undo();
    }
    return;
  }
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
  if (e.code === "Space") {
    e.preventDefault();
    interact();
  }
  if (/^[123]$/.test(e.key)) vote(+e.key);
});
open(mode, 0);
