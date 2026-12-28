import { materials, recipes, bosses, cards } from "../content";
import { thumbnail } from "../creatures";
import { skillInfo } from "../combat";
import {
  key,
  animals,
  partners,
  card,
  discoveries,
  gates,
  labSites,
  parts,
  isBoss,
  type Animal,
  type Source,
} from "./catalog";
import type { Save, Channel } from "./progress";
import { icon, material, logo } from "./icons";
export const escapeText = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export const btn = (act: string, label: string, cls = "", disabled = false) =>
  '<button data-do="' +
  act +
  '" class="' +
  cls +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  label +
  "</button>";
export const title = (tag: string, name: string, desc = "") =>
  '<div class="copy"><small>' +
  tag +
  "</small><h1>" +
  name +
  "</h1>" +
  (desc ? "<p>" + desc + "</p>" : "") +
  "</div>";
const row = (...buttons: string[]) =>
  '<div class="row">' + buttons.join("") + "</div>";
const primary = (act: string, label: string, disabled = false) =>
  btn(act, label + " " + icon("arrow"), "action", disabled);
export const head = (name: string) =>
  '<div class="sheet-title"><h2>' +
  name +
  "</h2>" +
  btn("close", icon("close")) +
  "</div>";
const stars = (n: number) =>
  '<strong class="rare">' + "★".repeat(n) + "</strong>";
const photo = (id: string, star = 1) =>
  '<img alt="" loading="lazy" draggable="false" src="' +
  thumbnail(id, star) +
  '">';
const badge = (s: Save, id: string) =>
  "<span>" +
  card(id).name +
  "<small>" +
  (isBoss(id) ? "神兽" : s.book[id]?.star + " ★") +
  "</small></span>";
export const channels: Record<Channel, string> = {
  score: "配乐",
  ambient: "环境",
  sfx: "音效",
  voices: "叫声",
};
export type Page =
  | "mix"
  | "lab"
  | "shell"
  | "reveal"
  | "detail"
  | "map"
  | "report";
export type Nav = {
  page: Page;
  id: string;
  a: Animal;
  b: Source;
  arena: string;
  filter: string;
  album: boolean;
};
export function top(s: Save, v: Nav) {
  const { page } = v;
  const home = page === "lab" || (page === "mix" && s.team.length < 3);
  const back =
    page === "shell"
      ? btn("skip", "跳过")
      : home
        ? '<div class="mark">' + logo + "</div>"
        : page === "report" || page === "reveal"
          ? ""
          : btn("back", icon("back") + "返回");
  return (
    back +
    '<span class="push"></span><div class="pill">' +
    icon("egg") +
    s.eggs +
    " 蛋　" +
    s.shards +
    "/2 壳</div>" +
    btn("settings", icon("tune") + '<span class="sr">设置</span>')
  );
}
export function mix(s: Save, v: Nav) {
  const id = key(v.a, v.b),
    old = s.book[id],
    early = s.team.length < 3,
    block = old && early;
  const source = (name: Source, slot: string) =>
    btn(
      slot,
      material(name) + "<span>" + materials[name] + " <em>⌄</em></span>",
      "vial",
    );
  return (
    title(
      "造物机　/　" + discoveries(s.book) + " 种发现",
      "今天，孵个啥？",
      s.team.length === 0
        ? "造物机炸了！核心不见了，滚落的蛋只找回三颗。"
        : early
          ? "再发现 " + (3 - s.team.length) + " 种奇兽，就能组队去岛上找蛋了。"
          : "选一只生命和它的搭档，试试哪两样会擦出火花。",
    ) +
    '<div class="vials">' +
    source(v.a, "pickA") +
    "<b>×</b>" +
    source(v.b, "pickB") +
    "</div>" +
    '<div class="row pair">' +
    btn(
      "random",
      icon("die") +
        (discoveries(s.book) < recipes.length ? "换个新配方" : "随机选料"),
    ) +
    "<p>" +
    (block
      ? "先孵不同种类"
      : old
        ? card(id).name + " · " + old.star + "★"
        : "还没见过它") +
    "</p></div>" +
    primary(
      s.eggs ? "hatch" : "map",
      s.eggs ? (old ? "再次融合" : "开始融合") + "　−1 蛋" : "去对战赢蛋",
      !!block,
    )
  );
}
export function picker(s: Save, v: Nav, first: boolean) {
  const options = first ? animals : partners.filter((p) => p !== v.a);
  const items = options.map((m) => {
    const id = key(first ? (m as Animal) : v.a, first ? v.b : m);
    const label = first
      ? recipes.filter((r) => r.id.split("-").includes(m) && s.book[r.id])
          .length + "/13"
      : s.book[id]
        ? "已发现"
        : "未知";
    return btn(
      (first ? "chooseA:" : "chooseB:") + m,
      material(m) + materials[m] + "<small>" + label + "</small>",
      "pick " + (m === (first ? v.a : v.b) ? "selected" : ""),
    );
  });
  return (
    head(first ? "选择生命" : "选择搭档") +
    "<p>" +
    (first
      ? "下方显示这类生命已解锁的配方数。"
      : "可以和另一只生命融合，也能搭配物品或自然元素。") +
    '</p><div class="picker">' +
    items.join("") +
    "</div>"
  );
}
function laboratory(s: Save) {
  const count = discoveries(s.book),
    next = gates.find((g) => !s.book[g.id]);
  const matched = next && count >= next.count;
  const progress = next
    ? matched
      ? next.name + " 已出现，前往挑战！"
      : "再发现 " + (next.count - count) + " 种，探索" + labSites[next.id]
    : "四只神兽都在岛上安家了。";
  const complete = Object.keys(s.book).length === cards.length;
  const desc = complete
    ? "80 种奇兽全都找到了！翻开图鉴，看看这一路认识的伙伴吧。"
    : s.book.eclipse
      ? "核心找回来了！还能继续探索未发现的配方。"
      : !s.fights
        ? "脚印通往海边。带上伙伴去回收散落的蛋吧。"
        : progress;
  return (
    title(
      "第 " + (s.fights + 1) + " 次调查　/　" + count + " 种发现",
      complete ? "全图鉴达成！" : "海岛研究所",
      desc,
    ) +
    '<div class="meter"><i style="width:' +
    Math.min(100, (100 * count) / (next?.count || 76)) +
    '%"></i></div>' +
    '<div class="squad">' +
    s.team
      .map((id) =>
        btn(
          "look:" + id,
          photo(id, s.book[id].star) + badge(s, id),
          "portrait",
        ),
      )
      .join("") +
    "</div>" +
    row(
      btn("mix", icon("egg") + "融合机"),
      btn("album", icon("book") + "图鉴 " + Object.keys(s.book).length + "/80"),
    ) +
    primary(
      "map",
      matched ? "神兽现身 · 出发" : s.eggs ? "出发对战" : "去野外找蛋",
    )
  );
}
function reveal(s: Save) {
  const p = s.pending!;
  if (p.type !== "egg") throw Error();
  const c = card(p.id);
  const header = p.old
    ? p.old < p.star
      ? "刷新最高星"
      : "保留原有最高星"
    : "首次发现";
  const gate = gates.find((b) => b.count === discoveries(s.book));
  return (
    title(header + "　/　" + c.pair, c.name, c.idea) +
    stars(p.star) +
    (!p.old && gate
      ? '<p class="news">' + labSites[gate.id] + " 有新的动静！</p>"
      : "") +
    row(btn("touch", "逗一逗"), btn("share", icon("share") + "档案卡")) +
    (s.team.length < 3
      ? primary("next", "继续孵化")
      : row(
          btn("next", "回研究所", "sea"),
          btn(
            s.eggs ? "more" : "go",
            s.eggs ? "再孵一个" : gate ? "前往探索" : "去找蛋",
            "action",
          ),
        ))
  );
}
export function album(s: Save, filter: string) {
  const items = cards.filter(
    (c) =>
      filter === "all" ||
      (filter === "star"
        ? s.book[c.id]?.liked
        : filter === "new"
          ? !s.book[c.id]
          : filter === "boss"
            ? c.gate
            : c.id.split("-").includes(filter)),
  );
  return (
    head("奇兽图鉴　" + Object.keys(s.book).length + " / 80") +
    '<div class="filters">' +
    ["all", "new", "star", "boss", ...animals]
      .map((v, i) =>
        btn(
          "filter:" + v,
          ["全部", "未发现", "收藏", "神兽"][i] || materials[v as Animal],
          filter === v ? "selected" : "",
        ),
      )
      .join("") +
    "</div>" +
    '<div class="tiles">' +
    (items.length
      ? items
          .map((c) => {
            const f = s.book[c.id];
            return btn(
              f ? "look:" + c.id : c.gate ? "guide:" + c.id : "recipe:" + c.id,
              (f
                ? photo(c.id, f.star)
                : c.gate
                  ? icon("crown")
                  : "<div>" + parts(c.id).map(material).join("") + "</div>") +
                "<span>" +
                (f
                  ? (f.liked ? "♥ " : "") + c.name
                  : c.gate
                    ? labSites[c.id]
                    : c.pair) +
                "</span>" +
                "<small>" +
                (f
                  ? c.gate
                    ? "神兽"
                    : f.star + " ★"
                  : c.gate
                    ? gates.find((b) => b.id === c.id)!.count + " 种发现"
                    : "去融合") +
                "</small>",
              "tile " + (f ? "" : "unknown"),
            );
          })
          .join("")
      : '<p class="empty">这里还没有记录。</p>') +
    "</div>"
  );
}
export function roster(s: Save, id: string) {
  const old = s.team.find(isBoss);
  return (
    head("让" + card(id).name + "替换谁？") +
    s.team
      .map((o) =>
        btn(
          "swap:" + o,
          photo(o, s.book[o].star) + badge(s, o),
          "slot",
          isBoss(id) && !!old && !isBoss(o),
        ),
      )
      .join("") +
    "<p>每队最多一只神兽。也可以在战斗前调整站位。</p>"
  );
}
function detail(s: Save, id: string) {
  const c = card(id),
    f = s.book[id],
    sk = skillInfo(id);
  return (
    title(
      c.pair + "　/　" + (c.gate ? "神兽" : f.star + " ★"),
      c.name,
      c.idea,
    ) +
    '<p class="meta">' +
    new Date(f.found).toLocaleDateString() +
    " 发现　" +
    f.games +
    " 战 " +
    f.wins +
    " 胜　" +
    (f.count > 1 ? "孵化 " + f.count + " 次" : "") +
    "</p>" +
    btn(
      "preview",
      "<span><b>" +
        c.move +
        "</b>　" +
        sk.kind +
        "<small>" +
        sk.description +
        "</small></span>" +
        icon("play"),
      "move",
    ) +
    row(
      btn("like", f.liked ? "♥ 已收藏" : "♡ 收藏"),
      btn("share", "档案卡"),
      btn(
        "roster",
        s.team.includes(id) ? "已在队伍" : "换入队伍",
        "sea",
        s.team.includes(id),
      ),
    ) +
    row(
      btn("touch", "互动"),
      btn("spin", "转面"),
      btn("show", "登场"),
      btn("skill", "绝招"),
    )
  );
}
function map(s: Save, v: Nav) {
  const count = discoveries(s.book),
    id = v.arena,
    g = gates.find((b) => b.id === id),
    locked = g && count < g.count;
  const copy = g
    ? locked
      ? "再发现 " + (g.count - count) + " 种奇兽，才能进入这片栖息地。"
      : g.mechanic
    : "胜利回收两颗蛋。失利或平局带回一片蛋壳，两片自动合蛋。";
  return (
    title(
      "探索路线　/　" + count + " 种发现",
      g ? labSites[id] : "海岛切磋",
      copy,
    ) +
    '<div class="destinations">' +
    ["wild", ...bosses.map((b) => b.id)]
      .map((b, i) => {
        const f = gates[i - 1],
          open = !f || f.count <= count;
        return btn(
          "area:" + b,
          (f ? (open ? photo(b) : icon("crown")) : icon("egg")) +
            "<small>" +
            (f
              ? s.book[b]
                ? "已收服"
                : open
                  ? "挑战"
                  : f.count + " 种"
              : "切磋") +
            "</small>",
          id === b ? "selected" : "",
        );
      })
      .join("") +
    "</div>" +
    row(btn("lab", "回研究所"), btn("album", "查看图鉴")) +
    primary(
      "battle",
      g ? (locked ? "尚未开启" : "挑战" + g.name) : "组队出发",
      !!locked,
    )
  );
}
function report(s: Save) {
  const p = s.pending!;
  if (p.type !== "report") throw Error();
  const { battle: b } = p,
    id = b.record.config.boss,
    final = p.joined && id === "eclipse";
  const need =
    !id && gates.find((g) => !s.book[g.id] && g.count <= discoveries(s.book));
  return (
    title(
      (id ? labSites[id] : "海岛切磋") + "　/　战报",
      final
        ? "日光回来了！"
        : b.draw
          ? "平分秋色"
          : b.won
            ? "调查成功！"
            : "下次再战",
      final
        ? "原来核心一直藏在狮王的鬃毛里！造物机又能转了。主线完成，研究所继续开放。"
        : escapeText(p.prize),
    ) +
    '<div class="stats">' +
    [
      b.seconds.toFixed(1) + " 秒",
      b.knockouts + b.ringOuts + " 淘汰",
      b.grades.filter((x) => x === 4).length + " 完美",
    ]
      .map((n) => "<b>" + n + "</b>")
      .join("") +
    "</div>" +
    (p.joined
      ? btn("recruit", "带" + card(id!).name + "入队", "sea")
      : need
        ? btn("challenge", "去挑战" + need.name, "sea")
        : "") +
    row(btn("replay", "战斗回放"), btn("again", "再来一局")) +
    row(
      btn("next", "回研究所"),
      btn(s.eggs ? "more" : "go", s.eggs ? "去孵蛋" : "去野外找蛋", "action"),
    )
  );
}
export function settings(s: Save) {
  return (
    head("研究所设置") +
    '<label>研究员署名<input id="nickname" maxlength="16" value="' +
    escapeText(s.nickname) +
    '"></label>' +
    '<div class="toggles">' +
    Object.entries(channels)
      .map(([key, label]) =>
        btn(
          "volume:" + key,
          label + " · " + (s.audio[key as Channel] ? "开" : "关"),
          s.audio[key as Channel] ? "selected" : "",
        ),
      )
      .join("") +
    "</div>" +
    btn("reduce", "减少动态效果 · " + (s.reduced ? "开" : "关")) +
    "<p>档案仅保存在当前设备。收集新物种可以发现神兽，伙伴的星级只影响外观。</p>" +
    primary("apply", "保存设置")
  );
}
export function panel(s: Save, v: Nav) {
  switch (v.page) {
    case "mix":
      return mix(s, v);
    case "lab":
      return laboratory(s);
    case "shell":
      return title("融合进行中", card(v.id).pair, "听，蛋壳里有动静。");
    case "reveal":
      return reveal(s);
    case "detail":
      return detail(s, v.id);
    case "map":
      return map(s, v);
    case "report":
      return report(s);
  }
}
