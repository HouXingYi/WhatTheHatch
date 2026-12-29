import type { BattleReport } from "../combat";
import { bossHealth } from "../combat/field/physics.js";
import { cardFor, type Fighter, type Role } from "../combat/roster";
import { thumbnail } from "../creatures";
import { card, isBoss } from "./catalog";
import { icon } from "./icons";
import type { Save } from "./progress";

export interface SquadNav {
  foes?: string[];
  job?: string;
  previous?: string[];
  scout?: boolean;
  fromSquad?: boolean;
  picked?: string;
}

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
export const head = (name: string) =>
  '<div class="sheet-title"><h2>' +
  name +
  "</h2>" +
  btn("close", icon("close") + '<span class="sr">关闭</span>') +
  "</div>";
export const photo = (id: string, star = 1) =>
  '<img alt="" loading="lazy" draggable="false" src="' +
  thumbnail(id, star) +
  '">';

// Keep the same colour and mark in the candidate list, detail and comparison.
const jobs: Record<Role, [string, string]> = {
  坦克: ["#23639c", "M12 2 3 6v6c0 5 6 9 9 10 3-1 9-5 9-10V6zM12 7v10"],
  斗士: ["#b03b30", "m4 3 4 1 11 11-4 4L3 7zM12 20l8-8m-4 4 5 5"],
  刺客: ["#9e409d", "M14 2 4 14h7l-1 8 10-12h-7z"],
  推手: ["#ac4d0d", "m4 5 7 7-7 7m9-14 7 7-7 7"],
  控场: ["#5851bc", "M14 21C3 24-2 8 8 4c11-5 18 13 6 13-7 0-6-9 0-7"],
  辅助: ["#007454", "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"],
};
function role(job: Role) {
  const [ink, path] = jobs[job];
  return `<span class="job" style="--ink:${ink}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${job}</span>`;
}
const inputLabel = {
  quick: "变绿时点",
  ring: "两圈重合时点",
  mash: "快速连点",
};
const attributes = [
  ["hp", "体力"],
  ["stability", "站稳"],
  ["strike", "伤害"],
  ["shove", "推力"],
] as const;

export const warnings: Record<string, string> = {
  caldera: "三处裂口依次喷发。留意脚下，别漏了暴君身边的余震！",
  tide: "先往里吸，再往外冲。回头浪最猛的地方在正中间。",
  midnight: "第一声钟响后看清羽痕。第二声响起，它会再扫一次原路。",
  eclipse: "金环先收拢再推开。看尾星，那里留着一道缺口。",
};

function crew(s: Save, ids: string[], rival: boolean, picked?: string) {
  const chief = rival && ids.length === 1;
  const members = ids.map((id) => {
    const c = cardFor(id);
    return btn(
      (rival ? "scout:" : "look:") + id,
      `<span class="cast-portrait">${photo(id, rival ? 1 : s.book[id].star)}</span>
        <span class="cast-name"><b>${c.name}</b><small>${c.short}</small></span>`,
      "cast-member" + (id === picked ? " finding" : ""),
    );
  });
  return `<section class="crew ${rival ? "rivals" : "partners"}${chief ? " chief" : ""}">
      <strong>${rival ? (chief ? "首领" : "对手") : "我方"}</strong>
      ${members.join("")}
      ${chief ? `<div class="chief-intel"><b>体力 ${bossHealth(cardFor(ids[0]).slot)}</b><p>${warnings[ids[0]]}</p></div>` : ""}
    </section>`;
}
function teamNote(s: Save) {
  if (Object.keys(s.book).length === 3) return "点头像看大招，认识你的三只伙伴";
  const team = s.team.map(cardFor);
  if (
    s.team.includes("cloud-rex") &&
    team.some((c) => c.slot === 39 || c.slot === 8)
  )
    return "等伙伴聚起一群对手，腾云腿一坐一个准！";
  if (s.team.includes("crab-cream") && s.team.includes("bunny-clock"))
    return "糖浆黏住对手，分秒兔就有空多跳几下！";
  if (s.team.includes("cat-phone") && s.team.includes("octo-panda"))
    return "一个抱住快出界的伙伴，一个给伤员充电。";
  if (team.every((c) => c.role === "辅助"))
    return "三只都能帮忙，小心别被一起推下海！";
  if (team.every((c) => c.shove >= 4))
    return "个个推力足，等对手靠近边线再发力。";
  if (team.every((c) => c.hp < 170))
    return "这队体力偏低，抢在对手前面出招吧！";
  if (team.every((c) => c.stability >= 4))
    return "三只都站得稳，当心被慢慢耗光体力。";
  return "点头像查招式，选个搭档一起出发";
}
function fieldGuide(s: Save) {
  return `<section class="field-guide">
    <h2>${s.fights ? "海岛切磋" : "第一次出海"}</h2>
    <p>伙伴会自己冲撞。把对手撞出界，或耗光它的体力！</p>
    <div class="guide-trio">${s.team
      .map((id) => {
        const c = cardFor(id);
        return btn(
          "look:" + id,
          `${role(c.role)}<b>${c.name}</b><small>${inputLabel[c.kind]}</small>`,
          "guide-unit",
        );
      })
      .join("")}</div>
    <p>赢了带回两颗蛋，收集两片蛋壳也能合蛋。孵出新伙伴就能换队啦！</p>
  </section>`;
}

function bench(s: Save, v: SquadNav, extras: string[]) {
  const roles = Object.keys(jobs) as Role[];
  const job = roles.find((role) => role === v.job) || "all";
  const candidates = extras
    .filter((id) => job === "all" || cardFor(id).role === job)
    .sort(
      (a, b) =>
        Number(s.book[b].liked) - Number(s.book[a].liked) ||
        s.book[b].found - s.book[a].found ||
        card(a).slot - card(b).slot,
    );
  const tab = (id: Role | "all") =>
    `<button data-do="job:${id}" aria-pressed="${job === id}" class="${job === id ? "selected" : ""}">${id === "all" ? "全部" : role(id)}</button>`;
  const list = candidates.map((id) => {
    const c = cardFor(id);
    return btn(
      "look:" + id,
      `<span class="candidate-label">${role(c.role)}<b>${isBoss(id) ? "神兽" : s.book[id].star + "★"}</b></span>
        ${photo(id, s.book[id].star)}<b>${c.name}</b><small>${c.short}</small>`,
      "candidate",
    );
  });
  const heading = v.picked
    ? `<h2>给${card(v.picked).name}找替补 <span>${candidates.length}</span></h2>`
    : `<h2>候补 <span>${candidates.length}</span></h2>
        ${v.previous ? btn("undoTeam", "撤销") : ""}
        ${btn("shuffle", icon("die") + "随机组队")}
        ${btn("teams", "常用队")}`;
  return `<section class="bench-desk">
    <div class="bench-tools">${heading}</div>
    <div class="team-jobs" role="group" aria-label="按职业筛选">${tab("all")}${roles.map(tab).join("")}</div>
    <div class="team-bench">${list.join("") || `<div class="empty"><p>候补里还没有${job}。</p>${btn("job:all", "查看全部候补")}</div>`}</div>
  </section>`;
}

export function deployment(s: Save, v: SquadNav) {
  const extras = Object.keys(s.book).filter((id) => !s.team.includes(id));
  const foes = v.foes || [];
  const launch = v.picked
    ? btn("cancelFind", "取消挑选，保留原队", "action cancel-find")
    : btn(
        "launch",
        (foes.length === 1 ? "开始挑战" : "开始切磋") + icon("arrow"),
        "action",
        !foes.length,
      );
  return `<div class="matchup">
    ${crew(s, foes, true)}
    <div class="versus" aria-hidden="true"><b>VS</b></div>
    ${crew(s, s.team, false, v.picked)}
    <p class="coach">${v.picked ? "点候补看详情，确认后才会换人" : teamNote(s)}</p>
  </div>
  ${extras.length ? bench(s, v, extras) : fieldGuide(s)}
  <div class="embark">
    <p>${v.picked ? "选一只候补 " + icon("arrow") + " 对比招式和属性" : "头像亮了就点 " + icon("arrow") + " 跟着提示开大"}</p>
    ${launch}
  </div>`;
}

function meters(c: Fighter, hp: number) {
  return `<div class="profile-stats">${attributes
    .map(([key, label]) => {
      const life = key === "hp";
      const value = life ? hp : c[key];
      return `<div data-stat="${key}"><span>${label}</span><b>${value}</b>
      <i aria-hidden="true" style="--amount:${life ? Math.min(100, (100 * value) / 250) : 20 * value}%"></i></div>`;
    })
    .join("")}</div>`;
}

export function profile(s: Save, id: string, rival: boolean, chief: boolean) {
  const c = cardFor(id),
    found = s.book[id];
  const origin = found ? c.pair : "尚未收录";
  const identity = chief
    ? "本场首领"
    : rival
      ? "本场对手"
      : isBoss(id)
        ? "神兽"
        : found.star + " ★";
  return `<div class="profile-title">
    <div><small>${identity}　/　${origin}</small><div><h1>${c.name}</h1>${role(c.role)}</div></div>
    ${btn("preview", icon("play") + (chief ? "看入队大招" : "看大招"), "sea")}
  </div>
  ${meters(c, chief ? bossHealth(c.slot) : c.hp)}
  ${chief ? `<div class="chief-watch"><b>本场预警</b> ${warnings[id]}<br>野外神兽被抓后会迅速挣脱，稳住时受伤更轻。<br>收服后体力 ${c.hp}，招式范围缩小。</div>` : ""}
  <div class="skill-notes">
    <h2>${c.move}<small>${inputLabel[c.kind]}</small></h2>
    <p>${c.effect}</p>
    <p class="power-up">${rival ? "按准时" : "按得好"}，${c.up}</p>
  </div>
  <div class="timing">
    <p><b>好机会</b>${c.scene}</p>
    <p><b>小心</b>${c.risk}</p>
  </div>
  <p class="habit"><b>平时的它</b>　${c.trait}</p>`;
}

export function discoveryMove(id: string) {
  const c = cardFor(id);
  return btn(
    "preview",
    `${role(c.role)}<b>${c.move}</b><span>${icon("play")}看大招</span>`,
    "discovery-move",
  );
}

export function roster(s: Save, id: string, chosen?: string) {
  const chief = isBoss(id) ? s.team.find(isBoss) : undefined;
  const out = chief || (chosen && s.team.includes(chosen) ? chosen : s.team[0]);
  const before = cardFor(out),
    after = cardFor(id);
  const choices = s.team.map((o) =>
    btn(
      "compare:" + o,
      photo(o, s.book[o].star) + card(o).name,
      "slot" + (o === out ? " selected" : ""),
      !!chief && chief !== o,
    ),
  );
  const compare = attributes.map(([key, label]) => {
    const change = after[key] - before[key];
    const delta =
      change > 0 ? "+" + change : change < 0 ? String(change) : "持平";
    return `<div><span>${label}</span><b>${before[key]}</b>${icon("arrow")}<b>${after[key]}</b><strong class="${change > 0 ? "gain" : change < 0 ? "loss" : ""}">${delta}</strong></div>`;
  });
  return (
    head("让" + after.name + "替换谁？") +
    `<div class="compare-team">${choices.join("")}</div>
    ${chief ? "<p>每队最多带一只神兽，已选中队里的神兽。</p>" : ""}
    <div class="compare-sheet">
      <div class="exchange"><span>${photo(out, s.book[out].star)}<b>${before.name}</b>${role(before.role)}<small>${before.short}</small></span>
        ${icon("change")}
        <span>${photo(id, s.book[id].star)}<b>${after.name}</b>${role(after.role)}<small>${after.short}</small></span>
      </div>
      <div class="compare-deltas">${compare.join("")}</div>
    </div>
    <p>换下「${before.move}」，换入「${after.move}」。</p>` +
    btn("swap:" + out, "确认换入" + after.name, "action")
  );
}

export function contributions(b: BattleReport) {
  // Saves from before the island update have no per-partner statistics.
  const rows = b.contributions;
  if (
    !Array.isArray(rows) ||
    rows.length !== 3 ||
    !rows.every((unit, i) => unit?.id === b.record.config.team[i])
  )
    return "";
  const amount = (n?: number) =>
    n && Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  return `<table class="team-report" aria-label="我方表现">
    <thead><tr><th>伙伴</th><th>开大</th><th>伤害</th><th>回血</th><th>协助</th><th>淘汰</th></tr></thead>
    <tbody>${rows
      .map((unit) => {
        const c = cardFor(unit.id);
        const support = [
          amount(unit.lures) ? "引敌 " + amount(unit.lures) + " 次" : "",
          amount(unit.hugs) ? "接住 " + amount(unit.hugs) + " 次" : "",
          amount(unit.boosts) ? "助跑 " + amount(unit.boosts) + " 次" : "",
          amount(unit.blocked) ? "挡伤 " + amount(unit.blocked) + " 点" : "",
        ]
          .filter(Boolean)
          .join("<br>");
        return `<tr><th scope="row">${c.name}</th><td>${amount(unit.casts)}</td><td>${amount(unit.damage)}</td><td>${amount(unit.healing)}</td><td>${support ? "<b>" + support + "</b>" : amount(unit.assists) || "–"}</td><td>${amount(unit.ringOuts) + amount(unit.knockouts)}</td></tr>`;
      })
      .join("")}</tbody>
  </table>`;
}
