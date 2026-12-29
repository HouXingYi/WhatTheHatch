import {
  roleOf,
  profiles,
  forms,
  formById,
  species,
  advice,
  kindOf,
  labels,
  opponents,
  squadFor,
} from "./profiles";
import {
  world,
  step,
  attributes,
  startPos,
  SPEC,
  plan,
  available,
  ENERGY,
  BATTLE,
  offer,
  windowFor,
  schedule,
  afterOffer,
  distance,
  limit as clip,
  norm,
  DT,
} from "./engine";
import {
  gradeNames,
  rankFor,
  timing,
  powers,
  tiers,
  mashWindow,
} from "./timing";
import { createHighlights } from "./highlights";
import { createMeter } from "./meter";
import { applyInput, validRecording } from "./input";
import { createDirector } from "./director";
import { pose, thumbnail } from "../creatures";
import { P, Y0, renderer } from "./renderer";
import markup from "./layout.html";
import stylesheet from "./style.css";

const sn = Math.sin;
const IDS = forms.map((c) => c.handle);
const baseIDs = forms.filter((c) => !c.gate).map((c) => c.handle);
const opposition = ["cream-whale", "croc-phone", "cream-octo"].map(formById);
const catalog = {};
for (const { handle, id, name, pair, move } of forms) {
  const role = roleOf(handle);
  if (!profiles[id] || !advice[role]) throw Error("缺少战斗设定 " + id);
  catalog[handle] = [name, pair, move, ...advice[role], id];
}
export function description(key) {
  const id = formById(key);
  return {
    kind: labels[kindOf(id)],
    description: catalog[id][3],
    role: SPEC[roleOf(id)].role,
  };
}

const cues = { opportunity: "cue", 2: "start" };
// Combat owns only its arena and event listeners. Inventory and settlement stay in the host.
export function createSession(host, hooks) {
  let arena;
  const mount = () => arena ?? (arena = attach(host, hooks));
  return {
    open(config) {
      mount().start(config);
    },
    replay(record) {
      if (!validRecording(record)) {
        arena?.stop();
        hooks.exit();
        return;
      }
      mount().start(record.config, record);
    },
    preview(id, star) {
      mount().preview(id, star);
    },
    close() {
      arena?.stop();
    },
  };
}
function attach(host, hooks) {
  const root = host.shadowRoot || host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = stylesheet;
  const screen = document.createElement("div");
  screen.id = "screen";
  screen.innerHTML = markup;
  root.append(style, screen);
  const $ = (id) => root.getElementById(id);
  const field = $("field");
  const sound = (name) => hooks.sound(cues[name] || String(name));
  const motionPreference = () =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
    !!hooks.reduceMotion?.();
  const reduced = motionPreference();
  const options = {
    slow: !reduced,
    zoom: !reduced,
    focus: true,
    reduced,
  };
  let R3 = renderer(field),
    director;
  let config,
    FOES,
    squad,
    highlights,
    announced,
    bossMode,
    solo,
    frame = 0,
    running = false;
  let team = [],
    pos = startPos(),
    seed = 1,
    w,
    phase = "home",
    time = 0,
    delay = 0,
    dr,
    rot,
    angle = -0.34,
    showID = null,
    acc = 0,
    lastFrame = 0,
    demoID,
    back,
    press,
    suppress = 0,
    hover = 0;
  let record = [],
    replaying = false,
    playIndex = 0,
    pausedAt = 0;
  const knows = (id) =>
    team.includes(id) || Boolean(config.stars[species(id).id]);
  function battleSelector() {
    const msg = bossMode
      ? "40 秒内击败神兽 · 首胜收服"
      : config.first
        ? "把对手撞出圈，赢两颗蛋！"
        : squad
          ? "<b>" + squad.title + "</b><small>" + squad.tactic + "</small>"
          : "胜利 +2 蛋 · 失败 +1 蛋壳";
    return (
      '<div class="intro"><span>' +
      msg +
      "</span>" +
      (squad ? button("foes", "看打法") : button("help", "规则")) +
      "</div>"
    );
  }
  function drawWorld(w, time, dt) {
    director.drawWorld(w, time, dt, phase, qte);
  }
  function resetView() {
    director = createDirector({
      root,
      renderer: R3,
      sound,
      pic,
      catalog,
      textAt,
      options,
    });
  }

  const sheet = $("sheet"),
    pop = $("bubble"),
    slots = $("slots");
  const icon = (n) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
    (["bolt", "play"].includes(n) ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    {
      info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7h.01",
      help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.9Q12 12 12 14M12 17h.01",

      bolt: "M14 2L4 14h7l-1 8 10-13h-7z",
      play: "M6 3l14 9-14 9z",
      close: "M5 5l14 14M5 19 19 5",
      swap: "M3 8h17l-5-5M21 16H4l5 5",
      book: "M12 6Q7 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14",
      move: "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
      pause: "M8 5v14M16 5v14",
      sound: "M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
      mute: "M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6",
    }[n] +
    '"/></svg>';
  const el = (a) => root.querySelector('[data-a="' + a + '"]'),
    button = (a, t, cls = "") =>
      '<button data-a="' + a + '" class="' + cls + '">' + t + "</button>",
    pic = (id) =>
      '<img draggable="false" alt="' +
      catalog[id][0] +
      '" src="' +
      thumbnail(species(id).id, config?.stars[species(id).id]) +
      '">';
  el("help").innerHTML = icon("help");
  el("guide").innerHTML = icon("book") + "技能图鉴";
  $("flags").innerHTML = [0, 1]
    .map(
      (i) =>
        '<g transform="translate(' +
        i * 800 +
        " 0) scale(" +
        (1 - 2 * i) +
        ' 1)">' +
        [0, 1, 2, 3, 4, 5]
          .map(
            (n) =>
              '<path transform="translate(' +
              (5 + n * 36) +
              " " +
              (14 + 23 * n - 2.44 * n * n) +
              ") rotate(" +
              (31 - n * 8) +
              ')" d="M0 0H26L12 35Z" fill="' +
              ["#ff6c80", "#fff7da", "#ffda40"][n % 3] +
              '"/>',
          )
          .join("") +
        "</g>",
    )
    .join("");
  function textAt(e, v) {
    if (e.textContent !== String(v)) e.textContent = v;
  }
  function refreshMute() {
    const muted = hooks.muted?.();
    for (const b of root.querySelectorAll('[data-a="mute"]')) {
      b.hidden = !hooks.toggleMute;
      b.title = muted ? "开启声音" : "静音";
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", String(!!muted));
      b.innerHTML =
        icon(muted ? "mute" : "sound") + (sheet.contains(b) ? b.title : "");
    }
  }

  function update(dt = 0) {
    const live = (s) => w.pets.filter((p) => p.side === s && !p.dead).length;
    textAt($("our"), live(0));
    textAt($("opp"), live(1));
    textAt(
      $("timer"),
      phase === "lobby"
        ? "VS"
        : phase === "demo"
          ? "试"
          : Math.max(0, Math.ceil(BATTLE.limit - w.t)),
    );
    if (bossMode && phase !== "demo") {
      const enemy = w.pets[3],
        pct = enemy.dead
          ? 0
          : Math.max(0, Math.ceil((enemy.hp * 100) / enemy.s.hp));
      $("bossMeter").style.setProperty("--hp", pct + "%");
      textAt($("bossMeter").firstChild, catalog[FOES[0]][0] + "  " + pct + "%");
    }
    if (phase !== "fight" && phase !== "end") return;
    for (let p of w.pets.slice(0, 3)) {
      let card = slots.children[p.i],
        ready = available(w, p);
      let state = p.dead
        ? p.reason === "hp"
          ? "被击倒"
          : "已出界"
        : p.uses >= ENERGY.max
          ? "已用完"
          : p.ready > w.t
            ? Math.ceil(p.ready - w.t) + " 秒"
            : p.energy < 100
              ? "充能 " + Math.floor(p.energy) + "%"
              : ready
                ? labels[kindOf(p.form)] + " · 放招"
                : "受控中";
      card.classList.toggle("ready", ready || qte?.p === p);
      card.classList.toggle("used", p.dead || p.uses >= ENERGY.max);
      card.style.setProperty("--pct", (p.dead ? 0 : p.energy) + "%");
      textAt(
        card.querySelector("b"),
        ready || qte?.p === p ? catalog[p.form][0] : state,
      );
      textAt(
        card.querySelector(".stock"),
        p.dead ? "" : "●".repeat(2 - p.uses) + "○".repeat(p.uses),
      );
    }
    suggest(dt);
    if (phase !== "fight") return;
    textAt(
      $("heading"),
      replaying ? "本局回放" : qte ? "战场慢放" : "点头像选招",
    );
    textAt(
      el("change"),
      qte
        ? "点擂台任意位置"
        : replaying
          ? "按原时机播放"
          : opportunity?.choices
            ? "也可点其他亮起的头像"
            : "每只最多 2 次",
    );
    const moment = highlights.current();
    if (moment && moment !== announced) {
      announced = moment;
      if (moment.priority >= 4 && !w.done) sound("highlight");
    }
    const lesson = config.first && !bossMode && !replaying && !record.length;
    let message = squad?.title || "实时操控";
    if (moment) message = moment.label;
    else if (replaying) message = "本局回放";
    else if (qte) message = instruction(qte.p);
    else if (lesson)
      message = opportunity ? "点「发动」进入操作" : "头像亮起就能放招";
    else if (opportunity) message = "抓住时机";
    textAt($("liveText"), message);
    $("liveText").classList.toggle("moment", !!moment);
    textAt(
      $("stats"),
      replaying ? "回放中" : lesson ? "首次出战" : "完美连击 × " + streak,
    );
    const enemy = w.pets.find((p) => p.charge && !p.dead),
      line = $("hint").firstChild;
    let str =
      w.t < BATTLE.shrinkAt - 2
        ? lesson
          ? "队员会自动打，等提示再点「发动」"
          : "等高亮，也可主动点头像"
        : w.t < BATTLE.shrinkAt
          ? "即将缩圈！"
          : "擂台缩小中 · 小心边缘";
    if (enemy) str = catalog[enemy.form][0] + "蓄力中！";
    else if (director.showing("parry", 0)) str = "守护成功 · 弹开攻击！";
    else if (director.showing("break", 0)) str = "抓取成功 · 对方大招被打断！";
    else {
      const last = w.pets
        .slice(0, 3)
        .filter((p) => p.used && w.t - p.castAt > 0.83 && w.t - p.castAt < 2.58)
        .sort((a, b) => b.castAt - a.castAt)[0];
      if (last)
        str = catalog[last.form][2] + " · " + director.resultLine(last, w);
    }
    if (replaying)
      str =
        "回放中 · " +
        (enemy ? catalog[enemy.form][2] + " 蓄力" : "已跳过操作等待");
    line.classList.toggle("danger", !!enemy);
    textAt(line, str);
  }
  function training() {
    return phase === "demo";
  }
  function practiceTips(id) {
    const kind = kindOf(id),
      cut = tiers[practiceLevel][kind];
    const goal =
      kind === "mash"
        ? mashWindow[practiceLevel] / 1000 +
          " 秒内连续点擂台，" +
          cut[3] +
          " 下完美"
        : kind === "quick"
          ? "等变绿再点，抢点会落空"
          : "等金圈和白圈重合，点一下擂台";
    return (
      '<div class="drill"><h2>' +
      catalog[id][0] +
      " · " +
      catalog[id][2] +
      "</h2><p>" +
      goal +
      "</p>" +
      button("repeat", "开始试招", "primary") +
      '<div class="totals">' +
      cut
        .map(
          (v, i) =>
            '<span class="rank' +
            (i + 1) +
            '">' +
            gradeNames[i + 1] +
            "<b>" +
            (kind === "ring" ? "±" : "") +
            v +
            (kind === "mash" ? " 下" : " ms") +
            "</b></span>",
        )
        .join("") +
      "</div></div>"
    );
  }
  function layout() {
    resetCue();
    screen.dataset.view = phase;
    el("exit").hidden = phase === "fight" && !replaying;
    $("combat").dataset.chief = config.boss || "";
    $("bossMeter").hidden = !(bossMode && phase !== "demo");
    $("combat").classList.toggle("boss", !$("bossMeter").hidden);
    let lobby = phase === "lobby",
      demo = phase === "demo";
    $("ranks").innerHTML = lobby
      ? battleSelector()
      : demo
        ? '<div class="practice">' +
          [0, 1]
            .map(
              (i) =>
                '<button data-a="try' +
                i +
                '" aria-pressed="' +
                (practiceLevel === i) +
                '">' +
                (i ? "第二招 · 进阶" : "第一招 · 标准") +
                "</button>",
            )
            .join("") +
          "</div>"
        : '<div class="liveMode"><b id="liveText" aria-live="polite"></b><span id="stats"></span></div>';
    $("score").classList.toggle("compact", !lobby);
    slots.classList.toggle("fighting", !lobby && !demo);
    $("heading").textContent = lobby
      ? bossMode
        ? "神兽挑战"
        : "出战小队"
      : demo
        ? "单招练习"
        : replaying
          ? "本局回放"
          : "点头像选招";
    el("change").innerHTML = lobby
      ? icon("swap") + "更换队员"
      : demo
        ? "换个招式"
        : replaying
          ? "按原时机播放"
          : "每只最多 2 次";
    el("change").disabled = !(lobby || demo);
    $("hint").innerHTML = lobby
      ? "<span>" +
        icon(config.first && !bossMode ? "bolt" : "move") +
        (config.first && !bossMode
          ? "自动普攻，等提示放大招"
          : "拖动我方布阵") +
        "</span>" +
        button("foes", "查看对手")
      : "<span>" +
        (demo ? instruction(w.pets[0]) : "血量越低，越容易被击飞") +
        "</span>";
    slots.innerHTML = demo
      ? practiceTips(demoID)
      : team
          .map(
            (id, i) =>
              '<div class="card" style="--tone:' +
              ["#d9f7ff", "#ffe8d6", "#f5e3ff"][i] +
              '">' +
              button(
                "unit" + i,
                pic(id) +
                  "<span><b>" +
                  catalog[id][0] +
                  "</b><small>" +
                  icon("bolt") +
                  '<span class="move">' +
                  catalog[id][2] +
                  "</span></small></span>",
                "who",
              ) +
              button("detail" + id, icon("info") + "说明", "detail") +
              (lobby
                ? '<i class="kind ' +
                  kindOf(id) +
                  '">' +
                  labels[kindOf(id)] +
                  "</i>"
                : '<i class="energy"></i><i class="stock"></i>') +
              "</div>",
          )
          .join("");
    el("go").innerHTML = lobby
      ? icon("play") + (bossMode ? "挑战" + catalog[FOES[0]][0] : "开始对战")
      : demo
        ? solo
          ? "结束试招"
          : "返回布阵"
        : icon("pause") + "暂停";
    el("go").className = lobby ? "primary" : "alt";
    $("word").textContent = "";
    update();
  }
  function init(fight = false, replay = false) {
    if (team.length !== 3) {
      exit();
      return;
    }
    screen.scrollTop = 0;
    director.reset();
    replaying = replay;
    playIndex = 0;
    record = [];
    close();
    R3.prepare([...team, ...FOES], config.stars);
    squad = squadFor(FOES);
    announced = null;
    w = world(
      1,
      team,
      FOES,
      pos,
      seed,
      bossMode ? 1 : 0,
      (type, point, data) => {
        director.visual(type, point, data);
        highlights.observe(type, point, data);
      },
    );
    highlights = createHighlights(w);
    phase = fight ? "fight" : "lobby";
    acc = delay = 0;
    dr = null;
    layout();
    if (fight) {
      if (!replay)
        hooks.lineup?.(
          team.map((id) => species(id).id),
          pos.map((v) => v.slice()),
        );
      delay = 0.63;
      $("word").textContent = "开战！";
      sound(2);
    }
  }

  // Use a single WebGL context, retaining the paused frame behind the inspector.
  const frozen = document.createElement("canvas");
  frozen.id = "frozen";
  frozen.width = field.width;
  frozen.height = field.height;
  function restoreField() {
    if (frozen.parentNode) {
      frozen.replaceWith(field);
      drawWorld(w, time, 0);
    }
  }
  function demo(id) {
    if (id !== demoID || phase !== "demo") practiceLevel = 0;
    director.reset();
    replaying = false;
    close();
    demoID = id;
    phase = "demo";
    const allies = [id, ...baseIDs.filter((x) => x !== id).slice(0, 2)];
    R3.prepare([...allies, ...opposition], config.stars);
    w = world(
      1,
      allies,
      opposition,
      [
        [0, 115],
        [-188, 112],
        [188, 112],
      ],
      78,
      1,
      director.visual,
    );
    for (const p of w.pets) {
      p.bot = Infinity;
      p.cd = 10;
      if (p.side) p.y = p.i === 1 ? -68 : -144;
    }

    acc = delay = 0;
    record = [];
    for (const p of w.pets) {
      p.stun = 0;
      p.ready = 0;
      if (!p.side && [2, 10].includes(roleOf(id))) p.hp -= 30;
    }
    w.pets[0].y = 64;
    layout();
    drawWorld(w, time, 0.016);
  }
  function close() {
    restoreField();
    if (sheet.open) {
      if (qte) qte.start += performance.now() - pausedAt;
      sheet.close();
    }
    showID = null;
    rot = null;
    pop.hidden = true;
    lastFrame = 0;
  }
  function openSheet(title, html, cb = "close") {
    restoreField();
    showID = null;
    rot = null;
    pop.hidden = true;
    clearTimeout(hover);
    clearTimeout(press);
    press = null;
    sheet.innerHTML =
      '<div class="row"><h2>' +
      title +
      "</h2>" +
      button(cb, icon("close"), "close") +
      "</div>" +
      html;
    sheet.querySelector(".close").ariaLabel = "关闭";
    if (!sheet.open) {
      pausedAt = performance.now();
      sheet.showModal();
    }
    sheet.scrollTop = 0;
  }
  function unitSheet(id, from = "close") {
    const boss = phase !== "demo" && bossMode && id === FOES[0];
    const stats = attributes(id, boss);
    let [name, base, skill, desc, tips] = catalog[id],
      inTeam = team.indexOf(id),
      allowed = phase === "lobby" && knows(id);
    if (boss) desc = species(id).mechanic;
    openSheet(
      name + " · " + stats.role,
      '<div class="pedestal"><div id="mount"></div>' +
        base +
        "　·　左右拖动旋转</div><h2>" +
        skill +
        "</h2><p>" +
        desc +
        '</p><div class="tip">' +
        tips +
        "</div><small>" +
        (stats.ranged ? "远程" : "近战") +
        "　·　重量 " +
        Math.round(stats.mass * 100) +
        "　·　" +
        (boss
          ? "重复蓄力"
          : "最多两次　·　" + (!knows(id) ? "自动蓄力" : labels[kindOf(id)])) +
        '</small><div class="bar">' +
        ((phase === "lobby" || phase === "demo") && knows(id)
          ? button("demo" + id, "单独试招", "alt")
          : "") +
        button(
          allowed && inTeam === -1 ? "replace" + id : from,
          allowed && inTeam === -1
            ? "换上场"
            : phase === "fight"
              ? "继续对战"
              : "返回",
          "primary",
        ) +
        "</div>",
      from,
    );
    drawWorld(w, time, 0);
    frozen.getContext("2d").drawImage(field, 0, 0);
    field.before(frozen);
    field.style.transform = "";
    $("mount").append(field);
    showID = id;
    angle = pose(species(id).id)[0];
  }
  function choices(ids, op) {
    return (
      '<div class="pool">' +
      ids
        .map((id) =>
          button(
            op + id,
            pic(id) +
              catalog[id][0] +
              (!["opponent", "guideItem"].includes(op) && team.includes(id)
                ? "<i>已上场</i>"
                : ""),
            team.includes(id) ? "on" : "",
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function guide(foes = false) {
    const cb = foes ? "opponent" : "guideItem";
    openSheet(
      foes ? squad?.title || "对手小队" : "技能图鉴",
      (foes && squad ? "<p>" + squad.tip + "</p>" : "") +
        "<p>点头像查看模型和招式。" +
        (phase === "fight" ? "战斗已暂停。" : "可单独试招。") +
        "</p>" +
        (foes
          ? ""
          : "<h3>我方候选</h3>" +
            choices(
              IDS.filter((id) => knows(id)),
              cb,
            ) +
            "<h3>对手</h3>") +
        choices(FOES, cb),
    );
  }
  function choose(slot = -1) {
    back = slot;
    openSheet(
      "更换队员",
      "<p>" +
        (slot < 0
          ? "点选替补，再指定换下的队员。"
          : "替换 " + catalog[team[slot]][0] + "，也可以交换站位。") +
        "</p>" +
        choices(
          IDS.filter((id) => knows(id)),
          "pick",
        ) +
        button("close", "完成", "primary"),
    );
  }
  function replace(id) {
    openSheet(
      "换上" + catalog[id][0],
      "<p>选择要换下的队员</p>" + choices(team, "drop" + id + "-"),
    );
  }
  function help() {
    openSheet(
      "实时操控 · 判定规则",
      '<p>点「发动」或亮起的头像后，擂台会以五分之一速度继续战斗。点擂台任意位置，或按空格键。错过推荐保留能量，主动发动后失误会消耗一次大招。</p><div class="totals">' +
        gradeNames
          .map(
            (s, i) =>
              '<span class="rank' +
              i +
              '">' +
              s +
              "<b>" +
              Math.round(100 * powers[i]) +
              "%</b></span>",
          )
          .join("") +
        "</div><h3>同一只的第二招更难</h3><p>下面记录每档的最低连点数或最大时间误差。每格依次是第一招和第二招。</p><table><thead><tr><th>判定</th><th>连点次数</th><th>变绿后</th><th>合圈误差</th></tr></thead><tbody>" +
        gradeNames
          .slice(1)
          .map(
            (s, i) =>
              "<tr><th>" +
              s +
              "</th>" +
              ["mash", "quick", "ring"]
                .map(
                  (k) =>
                    "<td>" + tiers[0][k][i] + " / " + tiers[1][k][i] + "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        `</tbody></table><p>连点第一招限时 ${mashWindow[0] / 1000} 秒，第二招 ${mashWindow[1] / 1000} 秒。变绿后越快点击越好，抢点会落空。合圈时看金圈靠近白圈，也可以看指针进入金色区。时间单位为毫秒。</p><h3>怎么获胜</h3><p>我方每只最多放两次大招。击倒对方或将其推出场。第 16 秒开始缩圈。普通战到第 40 秒先比存活数，再比剩余血量比例总和。神兽战须在 40 秒内击败首领，首领可以多次发动技能。</p>` +
        button("close", "知道了", "primary"),
    );
  }
  function pause() {
    openSheet(
      "已暂停",
      "<p>点头像查看能力。继续对战时会恢复计时。</p>" +
        choices(team, "detail") +
        button("mute", "", "alt") +
        button("close", "继续对战", "primary") +
        (replaying
          ? button("exit", "退出回放", "alt")
          : button("retry", "同局重试", "alt") +
            button("reset", "返回布阵", "alt")),
    );
    refreshMute();
  }
  function result() {
    phase = "result";
    if (replaying) {
      exit();
      return;
    }
    const report = {
      won: w.win === 0,
      draw: w.win === 2,
      seconds: w.t,
      knockouts: w.pets.slice(3).filter((p) => p.reason === "hp").length,
      ringOuts: w.pets.slice(3).filter((p) => p.reason === "edge").length,
      grades: record.map((v) => v.g),
      ...highlights.report(record),
      record: {
        version: 1,
        config: {
          ...config,
          stars: { ...config.stars },
          team: team.map((id) => species(id).id),
          positions: pos.map((v) => v.slice()),
        },
        foes: FOES.map((id) => species(id).id),
        events: events.slice(),
      },
    };
    stop();
    hooks.finish(report);
  }
  function swap(id, index) {
    const next = team.slice(),
      other = team.indexOf(id);
    if (other >= 0) next[other] = next[index];
    next[index] = id;
    if (next.filter((v) => species(v).gate).length > 1) {
      openSheet(
        "每队最多一只神兽",
        "<p>请替换当前队伍中的神兽。</p>" +
          button("replace" + id, "选择队员", "primary"),
      );
      return;
    }
    team = next;
    init();
  }

  function act(k) {
    if (k === "exit") {
      exit();
      return;
    }
    if (k === "try0" || k === "try1") {
      practiceLevel = Number(k.slice(-1));
      demo(demoID);
      return;
    }
    const n = +k.replace(/\D/g, "");
    if (k === "mute") {
      hooks.toggleMute?.();
      refreshMute();
      return;
    }

    if (k === "retry" && !replaying) {
      init(true);
      return;
    }

    if (k === "reset") {
      if (solo || replaying) exit();
      else init();
      return;
    }
    if (k === "close") {
      close();
      return;
    }

    if (phase === "end" || phase === "result") return;
    if (k === "guide" || k === "foes") {
      guide(k === "foes");
      return;
    }
    if (k === "help") {
      help();
      return;
    }
    if (k === "go") {
      if (phase === "fight") pause();
      else if (solo) exit();
      else init(phase === "lobby");
      return;
    }
    if (k === "change") {
      if (phase === "demo") guide();
      else if (phase === "lobby") choose();
      return;
    }
    if (k === "repeat") {
      demo(demoID);
      requestSkill(w.pets[0]);
      el("repeat").textContent = "再练一次";
      textAt(el("change"), "换个招式");
      el("change").disabled = false;
      return;
    }
    if (k.startsWith("demo")) {
      demo(n);
      return;
    }
    if (k.startsWith("guideItem") || k.startsWith("opponent")) {
      unitSheet(
        n,
        phase === "fight"
          ? "close"
          : k.startsWith("guideItem")
            ? "guide"
            : "foes",
      );
      return;
    }
    if (k.startsWith("detail")) {
      unitSheet(n);
      return;
    }
    if (k.startsWith("unit")) {
      if (phase === "lobby") choose(n);
      else if (phase === "fight" && !replaying) {
        requestSkill(w.pets[n]);
        update();
        pop.hidden = true;
      }
      return;
    }
    if (k.startsWith("replace")) {
      replace(n);
      return;
    }
    if (k.startsWith("drop")) {
      const [a, b] = k.slice(4).split("-").map(Number);
      swap(a, team.indexOf(b));
      return;
    }
    if (k.startsWith("pick")) {
      const other = team.indexOf(n);
      if (back === -1) {
        if (other < 0) replace(n);
        else choose(other);
      } else swap(n, back);
    }
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    if (b.classList.contains("who") && performance.now() < suppress) return;
    clearTimeout(hover);
    pop.hidden = true;
    act(b.dataset.a);
    if (phase !== "fight" && b.dataset.a !== "mute") sound("click");
  });
  slots.onpointerdown = (e) => {
    const b = e.target.closest(".who");
    if (!b || qte) return;
    clearTimeout(press);
    suppress = 0;
    let i = +b.dataset.a.slice(4);
    press = setTimeout(() => {
      suppress = performance.now() + 900;
      unitSheet(team[i]);
    }, 430);
  };
  slots.oncontextmenu = (e) => e.preventDefault();
  root.addEventListener("pointerup", () => {
    clearTimeout(press);
    rot = null;
  });
  root.addEventListener("pointercancel", () => {
    clearTimeout(press);
    rot = null;
  });
  slots.onpointerover = (e) => {
    if (e.pointerType !== "mouse" || sheet.open || phase === "demo") return;
    const b = e.target.closest(".card");
    if (!b || b.contains(e.relatedTarget)) return;
    const id = team[[...slots.children].indexOf(b)],
      a = catalog[id];
    clearTimeout(hover);
    hover = setTimeout(
      () => {
        if (sheet.open || qte || opportunity || !b.isConnected) return;
        pop.innerHTML =
          "<b>" +
          a[0] +
          " · " +
          a[2] +
          "</b>" +
          a[3] +
          "<small>" +
          a[4] +
          "</small>";
        pop.hidden = false;
        let r = b.getBoundingClientRect();
        if (phase === "fight" && innerWidth >= 800)
          r = {
            left: r.left + 286,
            top: Math.max(10, r.top - pop.offsetHeight - 7),
          };
        pop.style.left = clip(r.left - 285, 8, innerWidth - 285) + "px";
        pop.style.top =
          clip(
            r.top + (r.left < 285 ? -pop.offsetHeight - 9 : 0),
            8,
            innerHeight - pop.offsetHeight - 8,
          ) + "px";
      },
      phase === "fight" ? 630 : 240,
    );
  };
  slots.onpointerout = (e) => {
    let b = e.target.closest(".card");
    if (b && !b.contains(e.relatedTarget)) {
      clearTimeout(hover);
      pop.hidden = true;
    }
  };
  sheet.oncancel = (e) => {
    e.preventDefault();
    phase === "result" ? init() : close();
  };

  function key(e) {
    if (sheet.open || e.repeat || (phase !== "fight" && !training())) return;
    if (e.code === "Space") {
      e.preventDefault();
      tapPrompt(e);
      return;
    }
    if (training()) {
      if (e.key === "Escape") act("reset");
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      pause();
    }
    if (/^[123]$/.test(e.key)) act("unit" + (+e.key - 1));
  }
  function coords(e) {
    const r = field.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * 800) / r.width - 400,
      y: (((e.clientY - r.top) * 700) / r.height - Y0) / sn(P),
    };
  }
  field.onpointerdown = (e) => {
    if (showID !== null) {
      rot = [e.clientX, angle];
      field.setPointerCapture(e.pointerId);
      return;
    }
    if (phase !== "lobby" || dr) return;
    let q = coords(e),
      p = w.pets
        .slice()
        .sort(
          (a, b) =>
            distance(a, { x: q.x, y: q.y + 77 }) -
            distance(b, { x: q.x, y: q.y + 77 }),
        )[0];
    if (distance(p, { x: q.x, y: q.y + 77 }) > 103) return;
    dr = { p, q, x: p.x, y: p.y, id: e.pointerId };
    field.setPointerCapture(e.pointerId);
  };
  field.onpointermove = (e) => {
    if (rot) {
      angle = rot[1] + (e.clientX - rot[0]) * 0.018;
      return;
    }
    if (!dr || e.pointerId !== dr.id || dr.p.side) return;
    let q = coords(e),
      x = q.x - dr.q.x + dr.x,
      y = Math.max(70, q.y - dr.q.y + dr.y),
      k = Math.min(1, 247 / norm(x, y));
    dr.p.x = x * k;
    dr.p.y = Math.max(65, y * k);
  };
  field.onpointerup = (e) => {
    if (!dr || e.pointerId !== dr.id) return;
    let { p, x, y } = dr;
    dr = null;
    if (distance(p, { x, y }) < 6) {
      p.x = x;
      p.y = y;
      unitSheet(p.form);
      return;
    }
    let other = w.pets.find((b) => !b.side && b !== p && distance(p, b) < 123);
    if (other) {
      pos[p.i] = pos[other.i];
      pos[other.i] = [x, y];
    } else pos[p.i] = [p.x, p.y];
    init();
  };
  field.onpointercancel = () => {
    if (dr) init();
  };
  function visibility() {
    if (document.hidden && !sheet.open) {
      if (phase === "fight") pause();
      else if (training() && qte) demo(demoID);
    }
    lastFrame = 0;
  }
  function loop(now) {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    if (now - lastFrame < (phase === "fight" || phase === "demo" ? 15 : 31))
      return;
    let real = lastFrame ? (now - lastFrame) / 1000 : 0.016,
      dt = Math.min(0.097, real);
    lastFrame = now;
    if (sheet.open) {
      if (showID !== null) {
        if (!rot && !options.reduced) angle += dt * 0.235;
        R3.inspect(showID, angle, now / 1000);
      }
      return;
    }

    if (phase === "fight" || training()) {
      if (qte) {
        advancePrompt();
        if (!qte) return;
      }
      if (!grade.hidden && (gradeTime -= dt) <= 0) {
        grade.hidden = true;
        if (training()) textAt($("heading"), "单招练习");
      }
      if (training() && !qte && !w.pets[0].used) {
        drawWorld(w, (time += dt), dt);
        return;
      }
    }
    if (director.hitStop.remaining > 0 && !qte) {
      director.hitStop.remaining -= dt;
      return;
    }
    time += dt;
    let pace = qte?.p?.control
      ? 0.2
      : phase === "demo"
        ? options.slow
          ? 0.68
          : 1
        : phase === "end"
          ? 0.58
          : opportunity
            ? 0.16
            : director.rate(w);
    director.advance(dt * pace);
    if (delay > 0) {
      delay -= dt;
      if (phase === "end") w.t += dt * 0.58;
      if (delay <= 0) {
        if (phase === "end") {
          w.t = w.final;
          result();
          return;
        }
        $("word").textContent = "";
      }
    } else if (phase === "fight" || phase === "demo") {
      acc += dt * pace;
      while (acc >= DT && !w.done) {
        if (replaying)
          while (events[playIndex] && events[playIndex].tick === w.tick)
            applyEvent(events[playIndex++]);

        step(w);
        if (phase === "fight") highlights.afterStep();
        acc -= DT;
      }
      if (qte && (w.done || qte.p.dead)) clearAction();
      update(real);
      if (phase === "demo" && (w.done || w.t > 2.6)) {
        demo(demoID);
        return;
      }
      if (w.done) {
        dismiss();
        grade.hidden = true;
        phase = "end";
        w.final = w.t;
        delay = 1.3;
        $("word").textContent = ["胜利！", "惜败", "平局"][w.win];
        sound(w.win ? "lose" : "win");
      }
    }
    drawWorld(w, time, dt * pace);
  }

  const tell = {
    quick: "变绿后点一下",
    ring: "两圈重合时点",
    mash: "尽快连续点击",
  };

  const pad = $("actionPad"),
    grade = $("grade"),
    cue = $("cue");
  const { setupTrack, paintPrompt } = createMeter($, sound, textAt);
  let round,
    qte = null,
    opportunity = null,
    streak = 0,
    gradeTime = 0,
    coolTap = 0,
    events = [],
    practiceLevel = 0,
    practiceCount = 0;

  const levelOf = (p) => (training() ? practiceLevel : Math.min(1, p.uses));
  function instruction(p) {
    const kind = kindOf(p.form);
    return kind === "mash"
      ? mashWindow[levelOf(p)] / 1000 +
          " 秒连点 " +
          tiers[levelOf(p)].mash[3] +
          " 下"
      : tell[kind];
  }
  function resetCue() {
    round = schedule();
    qte = opportunity = null;
    pad.hidden = grade.hidden = cue.hidden = true;
    streak = gradeTime = coolTap = 0;
    if (!replaying) events = [];
  }
  function mark(p, kind, waiting = false) {
    if (training()) return;
    for (const [i, card] of [...slots.children].entries()) {
      card.classList.toggle("now", !!p && p.i === i);
      card.classList.toggle("waiting", !!p && p.i !== i && !waiting);
      card.dataset.hot = waiting ? "发动！" : labels[kind] || "";
      if (!waiting) textAt(card.querySelector(".move"), catalog[team[i]][2]);
    }
  }
  // The recommendation remains a single prompt. The other ready cards offer
  // genuine alternatives using the same target planner as the skill itself.
  function showChoices() {
    const active = opportunity.p;
    const [reason] = windowFor(w, active);
    textAt(
      cue.querySelector("small"),
      (active.uses ? "进阶 · " : "") + catalog[active.form][2] + " · " + reason,
    );
    opportunity.choices = false;
    for (const p of w.pets.slice(0, 3)) {
      if (p === active) continue;
      const usable = available(w, p);
      const move = slots.children[p.i].querySelector(".move");
      textAt(move, usable ? windowFor(w, p)[0] : catalog[p.form][2]);
      if (usable) opportunity.choices = true;
    }
    opportunity.refresh = w.tick + 9;
  }
  function dismiss(skip = false) {
    if (skip && opportunity) afterOffer(w, round, opportunity.p, false);
    opportunity = null;
    cue.hidden = true;
    mark(null);
  }
  function suggest(dt) {
    if (qte || replaying || phase !== "fight") return;
    if (w.done) {
      if (opportunity) dismiss();
      return;
    }
    if (opportunity) {
      opportunity.left -= dt;
      if (opportunity.left <= 0 || !available(w, opportunity.p)) dismiss(true);
      else {
        if (w.tick >= opportunity.refresh) showChoices();
        cue.style.setProperty("--left", opportunity.left / 3.8);
      }
      return;
    }
    if (sheet.open || !grade.hidden) return;
    const v = offer(w, round);
    if (!v) return;
    opportunity = { ...v, left: 3.8 };
    clearTimeout(hover);
    pop.hidden = true;
    cue.hidden = false;
    cue.disabled = false;
    cue.style.setProperty("--left", 1);
    cue.innerHTML =
      pic(v.p.form) +
      "<span><small></small><b>" +
      instruction(v.p) +
      "</b></span><em>点我发动</em>";
    mark(v.p, kindOf(v.p.form), true);
    showChoices();
    sound("opportunity");
  }
  function stamp(type, p, extra = {}) {
    const event = { type, tick: w.tick, i: p.i, ...extra };
    events.push(event);
    applyEvent(event);
  }
  function applyEvent(e) {
    if (!applyInput(w, e)) return;
    if (e.type === "fire") launch(e);
    if (e.type === "pulse" && w.pets[e.i].control)
      sound("mash" + w.pets[e.i].control.n);
  }
  function present(p) {
    dismiss();
    pop.hidden = true;
    clearTimeout(hover);
    clearTimeout(press);
    const kind = kindOf(p.form),
      level = levelOf(p);
    // Training varies the cue on retries. In battle it is stable for same-seed runs.
    const raw =
      Math.sin(
        seed * 12.98 +
          p.id * 7.56 +
          level * 49.31 +
          (training() ? ++practiceCount : 0),
      ) * 43758.545;
    const { target, limit } = timing(kind, level, raw - Math.floor(raw));
    stamp("begin", p);
    qte = {
      p,
      targets: plan(w, p).targets,
      kind,
      level,
      n: 0,
      start: performance.now(),
      age: 0,
      green: target / 1000,
      limit,
      target,
      last: -1000,
      ms: 0,
      cut: tiers[level][kind],
      rank: 0,
    };
    grade.hidden = true;
    pad.hidden = false;
    pad.className = kind;
    $("badge").innerHTML = pic(p.form);
    textAt($("actionName"), catalog[p.form][2] + (level ? " · 进阶" : ""));
    mark(p, kind);
    sound("click");
    setupTrack(qte);
    paintPrompt(qte);
    textAt($("heading"), "战场慢放");
    textAt(el("change"), "点擂台任意位置");
    drawWorld(w, time, 0);
  }
  function launch(r) {
    const p = w.pets[r.i];
    if (training()) {
      textAt($("heading"), "单招练习");
      textAt($("hint").firstChild, "点击「再练一次」继续");
    }
    if (!replaying) {
      record.push(r);
      afterOffer(w, round, p, true);
      round.next = w.t + 2.55;
    }
    streak = r.streak;
    if (!training()) highlights.fired(r);
    grade.hidden = false;
    grade.className = "rank" + r.g;
    gradeTime = 1.55;
    grade.innerHTML = "<b></b><small></small>";
    textAt(
      grade.firstChild,
      gradeNames[r.g] + (streak > 1 ? " ×" + streak : ""),
    );
    textAt(
      grade.lastChild,
      r.detail + " · 威力 " + Math.round(100 * powers[r.g]) + "%",
    );
    if (r.g === 4)
      sound(streak > 1 ? "perfect" + Math.min(6, streak) : "perfect");
    else if (!r.g) sound("miss");
    else if (r.g === 3) sound("tier");
  }
  function clearAction() {
    qte = null;
    pad.hidden = true;
    mark(null);
    coolTap = performance.now() + 360;
  }
  function finishPrompt(g, detail) {
    const { p, kind, level } = qte;
    clearAction();
    stamp("fire", p, {
      kind,
      level,
      g,
      detail,
      power: powers[g],
      streak: g === 4 ? streak + 1 : 0,
    });
  }
  function settleMash(q) {
    const g = rankFor("mash", q.n, q.level);
    finishPrompt(g, q.n + "/" + q.cut[3] + " 连点");
  }
  function advancePrompt(now = performance.now()) {
    if (!qte || sheet.open) return;
    const q = qte;
    if (q.p.dead || w.done) {
      clearAction();
      return;
    }
    q.ms = Math.max(0, Math.round(now - q.start));
    q.age = q.ms / 1000;
    if (q.ms <= q.limit) {
      paintPrompt(qte);
      return;
    }
    if (q.kind === "mash") settleMash(q);
    else finishPrompt(0, "超时");
  }
  function tapPrompt(e) {
    if (sheet.open || replaying || (phase !== "fight" && !training())) return;
    if (!qte) {
      if (opportunity) requestSkill(opportunity.p);
      return;
    }
    const now = performance.now();
    // Use the original press time if a busy rendering frame delayed dispatch.
    advancePrompt(
      e && e.timeStamp > 0 && e.timeStamp <= now ? e.timeStamp : now,
    );
    if (!qte) return;
    const q = qte,
      t = q.ms;
    if (t < 160 && q.kind !== "mash") return;
    if (q.kind === "mash") {
      if (t - q.last < 58) return;
      q.n++;
      q.last = t;
      stamp("pulse", q.p);
      if (q.n >= q.cut[3] || (q.p.id === 6 && q.targets[0]?.dead))
        settleMash(q);
      else {
        paintPrompt(qte);
        if (!options.reduced)
          $("reading").animate?.(
            [{ transform: "scale(1.23)" }, { transform: "scale(1)" }],
            { duration: 100 },
          );
      }
    } else if (q.kind === "quick") {
      const d = t - q.target;
      finishPrompt(rankFor("quick", d, q.level), d < 0 ? "抢早了" : d + " ms");
    } else {
      const d = Math.abs(t - q.target);
      finishPrompt(
        rankFor("ring", d, q.level),
        (t < q.target ? "早 " : "晚 ") + d + " ms",
      );
    }
  }
  function requestSkill(p) {
    if (qte) {
      if (qte.p === p) tapPrompt();
      return;
    }
    if (!available(w, p) || performance.now() < coolTap) return;
    present(p);
  }
  root.querySelector(".scene").addEventListener("pointerdown", (e) => {
    if ((!qte && !opportunity) || e.button !== 0 || sheet.open) return;
    e.preventDefault();
    tapPrompt(e);
  });
  pad.onclick = cue.onclick = (e) => {
    if (!e.detail) tapPrompt(e);
  };

  function start(input, replay) {
    stop();
    config = input;
    team = config.team.map(formById);
    seed = config.seed;
    bossMode = !!config.boss;
    solo = false;
    const positions = input.positions || startPos();
    pos = positions.map(([x, y]) => [x, y]);
    FOES = replay
      ? replay.foes.map(formById)
      : bossMode
        ? [formById(input.boss)]
        : opponents(seed, config.first, config.stars);
    if (replay) events = replay.events.slice();
    init(!!replay, !!replay);
    run();
  }

  function preview(id, star = 1) {
    stop();
    team = [formById(id)];
    config = { stars: { [id]: star }, team: [id], seed: 32 };
    seed = config.seed;
    FOES = opposition;
    bossMode = false;
    solo = true;
    demo(team[0]);
    run();
  }

  function run() {
    const reduced = motionPreference();
    if (reduced !== options.reduced) {
      options.slow = options.zoom = !reduced;
      options.reduced = reduced;
    }
    screen.dataset.reduced = String(reduced);
    running = true;
    screen.hidden = false;
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("keydown", key);
    screen.scrollTop = 0;
    refreshMute();
    frame = requestAnimationFrame(loop);
  }
  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(hover);
    clearTimeout(press);
    document.removeEventListener("visibilitychange", visibility);
    document.removeEventListener("keydown", key);
    close();
    resetCue();
    screen.hidden = true;
    R3.clear();
    phase = "home";
    lastFrame = 0;
    dr = null;
    suppress = 0;
  }
  function exit() {
    stop();
    hooks.exit();
  }
  field.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (running && !sheet.open && phase === "fight") pause();
  });
  field.addEventListener("webglcontextrestored", () => {
    R3 = renderer(field);
    resetView();
    if (running) {
      w.effect = director.visual;
      R3.prepare(
        w.pets.map((p) => p.form),
        config.stars,
      );
    }
  });
  resetView();
  return { start, preview, stop };
}
