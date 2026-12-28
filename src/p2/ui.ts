import { plate } from "../plate";
import { samples } from "../model/index";
import {
  base,
  beasts,
  info,
  roster,
  arenas,
  isBoss,
  type Id,
  type Match,
} from "./content";
import { owned, unlocked, type Save } from "./progress";
import { audible } from "./sound";
const icons: Record<string, string> = {
  back: "M19 12H5m7-7-7 7 7 7",
  go: "M5 12h14m-7-7 7 7-7 7",
  egg: "M20 14a8 8 0 0 1-16 0C4 8 9 2 12 2s8 6 8 12ZM8 14l3 2 4-4",
  sound: "M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6",
  crown: "M4 16 2 6l6 4 4-7 4 7 6-4-2 10zM5 20h14",
  spin: "M5 6c8-5 17 0 17 6s-11 9-17 4l-3-3m0 5v-6h6",
  home: "m3 10 9-7 9 7v11h-6v-7H9v7H3z",
  check: "m4 12 5 5L20 6",
  pause: "M8 5v14M16 5v14",
  star: "m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z",
};
export const icon = (i: string) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  icons[i] +
  '"/></svg>';
export const brand =
  '<div class="brand"><svg viewBox="0 0 48 48"><path fill="#ffd671" stroke-width="3" d="M42 28a18 17 0 1 1-36 0C6 15 16 3 24 3S42 15 42 28Z"/><path fill="#88ebd4" stroke-width="3" d="M5 27 16 32 24 24 32 32 43 27Q43 45 24 45T5 27Z"/><path stroke-width="4" d="M18 17v2m12-2v2"/></svg><div>孵了个啥<small>未发现物种研究所</small></div></div>';
export function btn(id: string, label: string, style = "", off = false) {
  return (
    '<button data-do="' +
    id +
    '" class="' +
    style +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
export const row = (...args: string[]) =>
  '<div class="row">' + args.join("") + "</div>";
const stack = (items: string[], cls = "") =>
  '<div class="stack ' + cls + '">' + items.join("") + "</div>";
const escapeText = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const copy = (top: string, name: string, desc = "") =>
  '<div class="copy"><small class="label">' +
  escapeText(top) +
  "</small><h1>" +
  escapeText(name) +
  "</h1>" +
  (desc ? "<p>" + escapeText(desc) + "</p>" : "") +
  "</div>";
export const stars = (n: number) =>
  '<div class="rare">' + "★".repeat(n) + "</div>";
export type Screen =
  | "mix"
  | "shell"
  | "reveal"
  | "lab"
  | "book"
  | "detail"
  | "gallery"
  | "match"
  | "fight"
  | "report";
export function bar(s: Save, page: Screen, replay: boolean) {
  let back =
    page === "gallery" ||
    page === "detail" ||
    page === "match" ||
    page === "book" ||
    (page === "mix" && s.team.length === 3);
  return (
    (page === "fight"
      ? btn("pause", icon("pause") + (replay ? "回放" : "暂停"))
      : back
        ? btn("back", icon("back") + "返回")
        : page === "shell"
          ? btn("skip", "跳过演出")
          : page === "mix" || page === "lab"
            ? btn("gallery", icon("crown") + "神兽鉴赏")
            : "") +
    '<span class="push"></span>' +
    (["mix", "lab", "report"].includes(page)
      ? '<div class="pill">' +
        icon("egg") +
        s.eggs +
        " 蛋　" +
        s.shards +
        "/2 壳</div>"
      : "") +
    '<button data-do="mute" aria-label="切换声音">' +
    icon(audible() ? "sound" : "mute") +
    "</button>"
  );
}
export function mix(s: Save, id: Id) {
  return (
    copy(
      "造物机　/　0" + Math.min(3, s.team.length + 1),
      "今天，孵个啥？",
      s.team.length
        ? "已发现 " + owned(s).length + " / 5　·　同种保留最高星"
        : "机器炸了，蛋倒是活了！选一组素材试试。",
    ) +
    stack(
      base.map((v, i) =>
        btn(
          "pick-" + v,
          "<i>0" +
            (i + 1) +
            "</i><span>" +
            info(v).pair +
            "<small>" +
            (s.book[v]
              ? info(v).name + " " + s.book[v]!.star + "★"
              : "结果未知") +
            "</small></span>" +
            (id === v ? icon("check") : ""),
          "card " + (v === id ? "selected" : ""),
          !!s.book[v] && s.team.length < 3,
        ),
      ),
      "options",
    ) +
    btn(
      "hatch",
      s.eggs
        ? (s.book[id] ? "再次融合" : "开始融合") + "　−1 蛋 " + icon("go")
        : "去对战赢蛋 " + icon("go"),
      "action fill",
    )
  );
}
export function lab(s: Save) {
  return (
    copy(
      "未发现物种研究所　/　当班伙伴",
      "海岛研究所",
      s.book.eclipse
        ? "找回了核心！两只神兽都来报到了。"
        : s.book.caldera
          ? "日光消失了。带上暴君去星台看看。"
          : s.wild
            ? "远处那座火山，刚刚动了一下。"
            : "三只到齐了。去野外找回散落的蛋吧。",
    ) +
    stack(
      s.team.map((id) =>
        btn(
          "look-" + id,
          "<span>" +
            info(id).name +
            "<small>" +
            (isBoss(id) ? "神兽" : s.book[id]!.star + "★") +
            "</small></span>",
          "card",
        ),
      ),
      "options",
    ) +
    row(
      btn("mix", icon("egg") + "融合机"),
      btn("book", "图鉴 " + owned(s).length + "/5"),
    ) +
    btn("match", "出发对战 " + icon("go"), "action fill")
  );
}
export function book(s: Save) {
  return (
    copy("研究档案　/　" + owned(s).length + " 种", "奇兽图鉴") +
    stack(
      roster.map((id) =>
        btn(
          "look-" + id,
          (s.book[id]?.liked ? "♥ " : "") +
            (s.book[id]
              ? info(id).name +
                "　" +
                (isBoss(id) ? "神兽" : s.book[id]!.star + "★")
              : info(id).pair + "　未发现"),
          "card",
          !s.book[id],
        ),
      ),
    ) +
    btn("lab", "回研究所")
  );
}
export function detail(s: Save, id: Id) {
  const f = s.book[id]!,
    inTeam = s.team.includes(id);
  return (
    copy(info(id).pair, info(id).name, info(id).idea) +
    (isBoss(id) ? "" : stars(f.star)) +
    "<p>" +
    new Date(f.found).toLocaleDateString() +
    " 发现 · " +
    f.played +
    " 战 " +
    f.wins +
    " 胜</p>" +
    row(
      btn("like", f.liked ? "♥ 已收藏" : "♡ 收藏"),
      btn("touch", "互动"),
      btn("skill", info(id).move, "sea"),
    ) +
    (isBoss(id)
      ? btn("deploy", inTeam ? "换回普通队伍" : "与鳄鱼、章鱼组队", "action")
      : btn("lab", "回研究所", "action"))
  );
}
export function gallery(id: Id, compare: boolean, spin: boolean) {
  const card = info(id);
  return (
    '<div class="tabs">' +
    beasts
      .map((b) => btn("show-" + b, info(b).name, b === id ? "selected" : ""))
      .join("") +
    "</div>" +
    (compare
      ? '<div class="compare">' +
        plate(card.slot) +
        "<small>二维原画　/　" +
        card.name +
        "</small></div>"
      : copy("神兽鉴赏　/　" + card.pair, card.name, card.idea)) +
    row(
      btn(
        "compare",
        compare ? "回到场景" : "原画对照",
        compare ? "selected" : "",
      ),
      btn("spin", spin ? "停转" : "自动转面", spin ? "selected" : ""),
      btn("reset", "复位"),
    ) +
    row(
      btn("entry", "登场"),
      btn("touch", id === "caldera" ? "逗它咆哮" : "唤醒尾星"),
      btn("skill", card.move, "sea"),
    )
  );
}
export function match(s: Save, m: Match) {
  return (
    copy(
      "野外调查　/　免费挑战",
      "选择目的地",
      "自动追击，按提示放招。出界或生命耗尽即淘汰。",
    ) +
    stack(
      (["wild", ...beasts] as const).map((v) =>
        btn(
          "arena-" + v,
          "<span>" +
            arenas[v] +
            "<small>" +
            (v === "wild"
              ? "3 对 3 · 胜利回收 2 颗蛋"
              : unlocked(s, v)
                ? "挑战 " + info(v).name
                : v === "caldera"
                  ? "完成一次海岛切磋"
                  : "先收服熔冠暴君") +
            "</small></span>" +
            (m === v ? icon("check") : ""),
          "card " + (m === v ? "selected" : ""),
          !unlocked(s, v),
        ),
      ),
    ) +
    "<p>" +
    (m === "wild"
      ? "变绿时按下，双圈重合时按下，连点尽量达到 7 次。"
      : info(m).mechanic) +
    "</p>" +
    btn("start", "开始挑战 " + icon("go"), "action fill")
  );
}
export function reveal(s: Save) {
  const p = s.pending!;
  if (p.type !== "hatch") throw Error();
  const card = info(p.id);
  return (
    copy(
      (p.old ? (p.star > p.old ? "刷新最高星" : "已保留最高星") : "首次发现") +
        "　/　" +
        samples[p.id].styles[p.star - 1],
      card.name,
      card.idea,
    ) +
    stars(p.star) +
    row(
      btn("touch", samples[p.id].action, "sea"),
      btn("next", s.team.length === 3 ? "回研究所" : "下一颗蛋", "action"),
    )
  );
}
export function report(s: Save) {
  const p = s.pending!;
  if (p.type !== "battle") throw Error();
  const m = p.record.match;
  return (
    copy(arenas[m], p.won ? "调查成功！" : "下次再战", p.reward) +
    (m !== "wild" && p.won
      ? btn(
          "recruit",
          s.team.includes(m) ? "已在队中" : "带它出战",
          "sea",
          s.team.includes(m),
        )
      : "") +
    row(btn("replay", "战斗回放"), btn("again", "再来一局")) +
    btn("next", "回研究所", "action")
  );
}
export const fightControls =
  '<div class="copy"><small id="timer"></small><h2 id="prompt">自动追击中</h2><p id="tip">等待伙伴发出信号</p></div><button id="pad" aria-label="施放技能"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="35" stroke="#ffffff99"/><circle id="ring" cx="60" cy="60" r="54" stroke="#ffda51"/></svg><b></b></button>';
