declare const GAME_VERSION: string;
import { entries } from "./journalEntries";
import { intro, honors, repairs } from "./island";
import { silent, type Mixer } from "./mixer";
import { materials, recipes, bosses, cards } from "../content";
import {
  btn,
  head,
  photo,
  profile,
  deployment,
  discoveryMove,
  contributions,
  warnings,
  type SquadNav,
} from "./squad";
export { btn, head, roster } from "./squad";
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
const stars = (n: number) =>
  '<strong class="rare">' + "★".repeat(n) + "</strong>";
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
  | "intro"
  | "mix"
  | "lab"
  | "shell"
  | "reveal"
  | "detail"
  | "map"
  | "squad"
  | "report";
export type Nav = SquadNav & {
  page: Page;
  id: string;
  a: Animal;
  b: Source;
  arena: string;
  filter: string;
  album: boolean;
};
export function top(s: Save, v: Nav, m: Mixer) {
  const audio = btn(
    "mute",
    icon(silent(m) ? "off" : "on") +
      '<span class="sr">' +
      (silent(m) ? "恢复声音" : "静音") +
      "</span>",
    silent(m) ? "quiet" : "",
  );
  if (v.page === "intro")
    return (
      '<div class="mark">' +
      logo +
      '</div><span class="push"></span>' +
      audio +
      btn("skipIntro", "跳过")
    );
  const { page } = v;
  if (page === "squad") {
    const name = v.arena === "wild" ? "海岛切磋" : labSites[v.arena];
    return (
      btn("back", icon("back") + "路线") +
      "<h1>" +
      name +
      "</h1>" +
      audio +
      btn("settings", icon("tune") + '<span class="sr">设置</span>')
    );
  }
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
    audio +
    (page === "shell"
      ? ""
      : btn("settings", icon("tune") + '<span class="sr">设置</span>'))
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
      early
        ? "组建调查队　/　" + (s.team.length + 1) + " 号蛋"
        : "造物机　/　" + discoveries(s.book) + " 种发现",
      "今天，孵个啥？",
      s.team.length === 0
        ? "核心飞走了，只剩三颗蛋。点「开始融合」，看看第一颗孵了个啥！"
        : early
          ? s.team.length === 1
            ? "点右边的材料换个搭档。试试雨伞，或者另一只动物？"
            : "最后一颗，配方你做主！集齐三种奇兽，就能出海找蛋了。"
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
    : s.book.eclipse && !next
      ? "核心找回来了！还能继续探索未发现的配方。"
      : !s.fights
        ? "海滩上有蛋壳和新脚印！带队去切磋，赢了就能带回两颗蛋。"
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
    '<div class="lab-tools">' +
    btn(
      "repairs",
      icon("tune") + " 修复 " + gates.filter((g) => s.book[g.id]).length + "/4",
    ) +
    btn("teams", "常用队伍 " + icon("change")) +
    "</div>" +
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
      matched
        ? "神兽现身 · 出发"
        : !s.fights
          ? "组队出发"
          : s.eggs
            ? "出海切磋"
            : "去野外找蛋",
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
    (!p.old ? medal(s) : "") +
    (!p.old && gate
      ? '<p class="news">' + labSites[gate.id] + " 有新的动静！</p>"
      : "") +
    discoveryMove(p.id) +
    row(
      btn("look:" + p.id, "详情"),
      btn("touch", "逗一逗"),
      btn("journal", "手记", "paper-link"),
      s.team.includes(p.id)
        ? btn("share", "档案卡")
        : btn("roster", "换上场", "sea"),
    ) +
    (s.team.length < 3
      ? primary("next", "继续孵化")
      : row(
          btn("next", "回研究所", "sea"),
          btn(
            s.eggs ? "more" : "go",
            s.eggs
              ? "再孵一个"
              : gate
                ? "前往探索"
                : !s.fights
                  ? "组队出发"
                  : "去找蛋",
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
        : filter === "five"
          ? !c.gate && s.book[c.id]?.star === 5
          : filter === "new"
            ? !s.book[c.id]
            : filter === "boss"
              ? c.gate
              : c.id.split("-").includes(filter)),
  );
  return (
    head("奇兽图鉴　" + Object.keys(s.book).length + " / 80") +
    '<div class="filters">' +
    ["all", "new", "star", "five", "boss", ...animals]
      .map((v, i) =>
        btn(
          "filter:" + v,
          ["全部", "未发现", "收藏", "五星", "神兽"][i] ||
            materials[v as Animal],
          filter === v ? "selected" : "",
        ),
      )
      .join("") +
    "</div>" +
    (filter === "five"
      ? '<p class="five">★★★★★　五星收藏　' + items.length + " / 76</p>"
      : "") +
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
function detail(s: Save, v: Nav) {
  const id = v.id,
    f = s.book[id],
    rival = !!v.scout || !f,
    playing = s.team.includes(id);
  const main = profile(s, id, rival, rival && v.arena === id);
  if (rival)
    return (
      main +
      '<div class="row profile-actions">' +
      (f ? btn("journal", icon("book") + "研究员手记", "paper-link") : "") +
      btn("back", icon("back") + "回到组队", "sea") +
      "</div>"
    );
  return (
    main +
    '<div class="observed">' +
    btn("journal", icon("book") + "研究员手记", "paper-link") +
    '<p class="meta">' +
    new Date(f.found).toLocaleDateString() +
    " 发现　" +
    f.games +
    " 战 " +
    f.wins +
    " 胜　" +
    (f.count > 1 ? "孵化 " + f.count + " 次" : "") +
    "</p></div>" +
    row(
      btn("touch", "互动"),
      btn("spin", "转面"),
      btn("show", "登场"),
      btn("skill", "摆造型"),
    ) +
    '<div class="row profile-actions">' +
    btn("like", f.liked ? "♥ 已收藏" : "♡ 收藏") +
    btn("share", "档案卡") +
    (playing && v.fromSquad && Object.keys(s.book).length > 3
      ? btn("findReserve", "找替补", "sea")
      : btn(
          "roster",
          playing
            ? "已在队伍"
            : v.fromSquad && v.picked
              ? "换人对比"
              : "换上场",
          "sea",
          playing,
        )) +
    "</div>"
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
      : (s.book[id] ? repairs[id].part + "已修复。" : repairs[id].clue) +
        " " +
        warnings[id]
    : !s.fights
      ? "把对手撞出界或耗光它的体力，赢回两颗蛋。失利也能捡到蛋壳，两片合一颗蛋。"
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
    row(btn("lab", "研究所"), btn("teams", "常用队伍"), btn("album", "图鉴")) +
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
        ? repairs.eclipse.restored
        : p.joined
          ? repairs[id!].restored
          : escapeText(p.prize) +
            (b.won && s.victories === 1 && !id
              ? "。把蛋带回造物机，发现更多奇兽！"
              : ""),
    ) +
    (p.joined ? medal(s) : "") +
    (b.highlight
      ? '<p class="news">' +
        (b.won ? "✦ 本场高光" : "本局回顾") +
        "　" +
        escapeText(b.highlight) +
        "</p>"
      : "") +
    (b.tip && !b.won ? '<p class="lesson">' + escapeText(b.tip) + "</p>" : "") +
    '<div class="stats">' +
    [
      b.seconds.toFixed(1) + " 秒",
      b.ringOuts + " 出界",
      b.knockouts + " 体力耗尽",
      b.grades.filter((x) => x === 4).length + " 完美",
    ]
      .map((n) => "<b>" + n + "</b>")
      .join("") +
    "</div>" +
    contributions(b) +
    (p.joined
      ? btn("recruit", "带" + card(id!).name + "入队", "sea")
      : need
        ? btn("challenge", "去挑战" + need.name, "sea")
        : "") +
    row(
      btn("replay", "看回放"),
      btn("regroup", "换队"),
      btn("again", "原队再战", "sea"),
    ) +
    row(
      btn("next", "回研究所"),
      btn(s.eggs ? "more" : "go", s.eggs ? "去孵蛋" : "去野外找蛋", "action"),
    )
  );
}
function medal(s: Save) {
  const n = Object.keys(s.book).length;
  return honors[n]
    ? btn("repairs", "✦　发现 " + n + " 种 · " + honors[n] + "　✦", "ribbon")
    : "";
}
export function observation(s: Save, id: string) {
  const c = card(id),
    f = s.book[id],
    record = entries[id];
  return (
    head(c.name) +
    '<div class="specimen">' +
    photo(id, f.star) +
    "<div><small>NO. " +
    String(c.slot).padStart(3, "0") +
    "　" +
    (c.gate ? "神兽" : f.star + " ★") +
    "</small><h3>" +
    c.pair +
    "</h3>" +
    (c.gate ? labSites[id] : "海岛观察站") +
    '</div></div><p class="story">' +
    escapeText(record.story) +
    '</p><div class="note"><small>研究员备注</small><p>' +
    escapeText(record.note) +
    "</p></div>"
  );
}
export function repairsLog(s: Save) {
  return (
    head("研究所修复日志") +
    "<p>第 10001 次实验事故后，沿着散落的蛋，找回造物机的四处生命信号。</p>" +
    gates
      .map((g) => {
        const fixed = !!s.book[g.id],
          part = repairs[g.id];
        return (
          '<section class="repair ' +
          (fixed ? "fixed" : "") +
          '"><b>' +
          (fixed ? "✓ " : "") +
          part.part +
          " · " +
          labSites[g.id] +
          "</b><p>" +
          (fixed
            ? part.restored
            : discoveries(s.book) >= g.count
              ? part.clue
              : "发现 " + g.count + " 种普通奇兽后追踪信号") +
          "</p></section>"
        );
      })
      .join("") +
    '<div class="medals">' +
    Object.keys(honors)
      .map(
        (n) =>
          '<span class="' +
          (+n <= Object.keys(s.book).length ? "earned" : "") +
          '"><b>' +
          n +
          "</b>" +
          honors[+n] +
          "</span>",
      )
      .join("") +
    "</div>"
  );
}
export function teams(s: Save) {
  return (
    head("常用队伍") +
    "<p>把喜欢的三只伙伴存到一起，下次就能一键换回。</p>" +
    [0, 1, 2]
      .map((i) => {
        const group = s.presets?.[i];
        return (
          '<section class="preset"><b>队伍 ' +
          (i + 1) +
          '</b><div class="saved">' +
          (group
            ? group.team
                .map(
                  (id) =>
                    "<span>" +
                    photo(id, s.book[id].star) +
                    card(id).name +
                    "</span>",
                )
                .join("")
            : "尚未保存") +
          "</div>" +
          row(
            btn("storeTeam:" + i, group ? "更新为当前队伍" : "保存当前队伍"),
            btn("loadTeam:" + i, "换入", "sea", !group),
          ) +
          "</section>"
        );
      })
      .join("")
  );
}
export function opening(i: number, playing: boolean) {
  const [, name, desc] = intro[i];
  return (
    title("未发现物种研究所　/　事故档案", name, desc) +
    (playing
      ? '<div class="transcript">' + intro[i][3] + "</div>"
      : primary("startIntro", "启动造物机"))
  );
}
export const soundLabel = (m: Mixer) =>
  icon(silent(m) ? "off" : "on") + (silent(m) ? "恢复声音" : "一键静音");
export const volumeLabel = (m: Mixer, k: Channel) =>
  channels[k] + " · " + (m.enabled[k] ? "开" : "关");
function supportLab(pending: boolean) {
  const coffee =
    '<svg viewBox="0 0 32 32" aria-hidden="true" class="coffee">' +
    '<path stroke="#b67953" d="M10 8q3-2 1-5m6 5q3-2 1-5"/>' +
    '<path stroke="#593627" d="M22 15c10-4 10 9 0 8"/>' +
    '<path stroke="#593627" fill="#fffbf5" d="M4 14h20l-1 9c-1 8-16 8-18 0z"/>' +
    '<ellipse fill="#ae6439" stroke="#593627" cx="14" cy="14" rx="10" ry="3"/>' +
    '<path fill="#ff5967" stroke="none" d="M14 26c-10-6-2-9 0-5 3-4 10-1 0 5"/></svg>';
  return btn(
    "reward",
    '<img src="./art/thumb/clock-panda.webp" alt="">' +
      coffee +
      "<span>资助研究所<small>请研究员喝杯咖啡</small></span>" +
      "<strong>赞赏" +
      icon("arrow") +
      "</strong>",
    "support-lab",
    pending,
  );
}
export function settings(
  s: Save,
  m: Mixer,
  canReward: boolean,
  pending: boolean,
) {
  return (
    head("研究所设置") +
    '<label>研究员署名<input id="nickname" maxlength="16" value="' +
    escapeText(s.nickname) +
    '"></label>' +
    '<div class="sound-title">声音自动保存' +
    btn("mute", soundLabel(m)) +
    '</div><div class="toggles">' +
    Object.entries(channels)
      .map(([key, label]) => {
        const k = key as Channel;
        return (
          '<div class="mixer">' +
          btn(
            "volume:" + key,
            volumeLabel(m, k),
            m.enabled[k] ? "selected" : "",
          ) +
          '<input type="range" aria-label="' +
          label +
          '音量" min="0" max="100" data-level="' +
          key +
          '" value="' +
          m.levels[k] +
          '"><output>' +
          m.levels[k] +
          "%</output></div>"
        );
      })
      .join("") +
    "</div>" +
    row(
      btn("reduce", "减少动态 · " + (s.reduced ? "开" : "关")),
      btn("rewatch", "重看开场"),
    ) +
    (canReward ? supportLab(pending) : "") +
    "<p>V" +
    GAME_VERSION.replace(/\.0$/, "") +
    "　·　档案仅保存在当前设备。星级只影响外观。</p>" +
    primary("apply", "保存设置")
  );
}
export function panel(s: Save, v: Nav) {
  switch (v.page) {
    case "intro":
      return opening(0, false);
    case "mix":
      return mix(s, v);
    case "lab":
      return laboratory(s);
    case "shell":
      return title("融合进行中", card(v.id).pair, "听，蛋壳里有动静。");
    case "reveal":
      return reveal(s);
    case "detail":
      return detail(s, v);
    case "map":
      return map(s, v);
    case "squad":
      return deployment(s, v);
    case "report":
      return report(s);
  }
}
