import { all, cardFor } from "./roster";
import { makeCutIn } from "./show/comic";
import { inputRate, launchRate } from "./show/tempo";
import { game, step, DT, begin, release, ready } from "./field/physics";
import { practice, captions } from "./field/practice";
import { encounter } from "./encounter";
import { settleMatch } from "./settlement";
import layout from "./layout.html";
import base from "./style.css";
import hud from "./battle.css";
import { renderer } from "./renderer";
import { createDirector } from "./stageDirector";
import { createMeter } from "./meter";
import { gradeNames, tiers, rankFor, timing } from "./timing";
import { icon } from "../release/icons";
import { thumbnail } from "../creatures";
import { fitStage } from "./sizing";
import { miniTool, pixelBudget } from "../release/pixels";

const catalog = {};
for (const c of all)
  catalog[c.form] = [c.name, c.pair, c.move, c.short, c.story, c.id];
const textAt = (el, s) => {
  if (el.textContent !== String(s)) el.textContent = s;
};
const aim = { mash: "连点", quick: "绿灯点", ring: "合圈点" };
const tones = ["miss", "click", "cue", "tier", "perfect"];
const grades = ["没蓄满", ...gradeNames.slice(1)];
const instructions = {
  mash: "快速连点 · 越快越强",
  quick: "变绿那一刻点一下",
  ring: "两圈重合时点一下",
};
const track = (id) => cardFor(id).n;

// A practice run shares geometry, animation, controls and effects with live play.
// Its private world and a replay can never settle or award anything.
export function createSession(host, hooks) {
  let session;
  const mount = () => (session ??= attach(host, hooks));
  return {
    open: (config) => mount().start(config),
    replay: (record) => mount().start(record.config, record),
    preview: (id, star = 1, stars = {}) =>
      mount().preview(id, { ...stars, [id]: star }),
    close: () => session?.stop(),
  };
}
function attach(host, hooks) {
  const {
    sound,
    muted = () => false,
    toggleMute: toggle = () => {},
    finish,
    exit: back,
  } = hooks;
  let reduced = false,
    show,
    config,
    foes,
    stars = {},
    events = [],
    replay = null,
    cursor = 0,
    practiceId = "",
    arrival = 0,
    practiceEnd = 0,
    sampleClock = 0;
  const pic = (form) => {
    const id = catalog[form][5];
    return (
      '<img draggable="false" alt="" src="' +
      thumbnail(id, stars[id] || 1) +
      '">'
    );
  };
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML =
    "<style>" +
    base +
    hud +
    '</style><div id="screen" data-view="fight">' +
    layout +
    "</div><slot></slot>";
  const $ = (id) => root.getElementById(id),
    field = $("field"),
    pad = $("actionPad"),
    sheet = $("sheet");
  const { setupTrack, paintPrompt } = createMeter($, sound, textAt);

  $("screen").dataset.reduced = String(reduced);
  const top = $("matchTop"),
    panel = root.querySelector(".panel");
  top.innerHTML =
    '<button data-ui="pause" aria-label="暂停"><svg viewBox="0 0 24 24"><path d="M8 6v12M16 6v12" stroke-width="4"/></svg></button><button data-ui="mute"></button>';
  top.insertBefore($("score"), top.lastChild);
  const mute = top.lastChild;
  function refreshMute() {
    mute.innerHTML = icon(muted() ? "off" : "on");
    mute.setAttribute("aria-label", muted() ? "打开声音" : "静音");
  }
  $("hint").hidden = true;
  $("grade").innerHTML = "<b></b>";
  panel.innerHTML = `
    <div id="console">
      <section id="gauge">
        <div class="stripTitle"><span id="mode"></span><strong id="status" aria-live="polite"></strong><em id="level"></em></div>
        <div id="battery"><div></div></div>
      </section>
    </div>
    <section id="buttons" aria-label="点头像发动大招"></section>
    <div id="foot"></div>`;
  $("console").append(pad);
  const buttons = $("buttons"),
    gauge = $("gauge"),
    level = $("level"),
    status = $("status"),
    foot = $("foot"),
    fill = $("battery").firstChild;
  const grade = $("grade"),
    word = $("word");
  let R,
    dir,
    w,
    team,
    active = false,
    paused = 0,
    q,
    shot,
    ended,
    gradeEnd,
    clock,
    prev,
    acc,
    wasReady,
    raf;

  function init() {
    for (const canvas of [field, $("fx")]) canvas.height = canvas.width;
    R = renderer(field, true);
    dir = createDirector({
      root,
      renderer: R,
      sound,
      pic,
      catalog,
      textAt,
      options: { zoom: !reduced, slow: !reduced, focus: true, reduced },
    });
  }
  const budget = pixelBudget();
  function resizeStage() {
    fitStage(root);
    if (!miniTool) return;
    const side = field.clientWidth;
    if (!side) return;
    const size = Math.min(1120, Math.round(side * budget.scale(side, side)));
    for (const layer of [field, $("fx")]) {
      if (layer.width !== size) layer.width = size;
      if (layer.height !== size) layer.height = size;
    }
  }
  function prepare() {
    R.prepare(
      w.pets.map((p) => p.form),
      stars,
    );
    show.prepare(practiceId ? [team[0]] : w.boss ? w.pets : team, stars);
    resizeStage();
  }
  function refreshMotion() {
    const next =
      !!hooks.reduceMotion?.() ||
      matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (show && reduced !== next) {
      show.dispose();
      R?.dispose();
      R = dir = show = undefined;
    }
    reduced = next;
    if (!show) show = makeCutIn(root.querySelector(".scene"), sound, reduced);
    $("screen").dataset.reduced = String(reduced);
    if (!R) init();
  }
  function emit(type, p, d) {
    if (type === "windup") {
      // The opponent's visual cue still shows while the player's QTE is listening.
      if (!q && !shot) sound("alarm");
      return;
    }
    if (type === "launch") {
      if (p.side) sound("cast:" + p.card.id);
      dir.visual("cast", p, { d: 1.1 });
      if (!p.side && !practiceId) {
        announce(grades[d.grade] + (d.grade === 4 ? "！" : ""), d.grade);
      }
      return;
    }
    dir.visual(type, p, d);
  }
  // Landings and snapped tethers can happen without damaging an animal. Let the
  // same physics event drive both their sound and their visible impact.
  function playContacts(since) {
    for (const f of w.effects) {
      if (f.at <= since) continue;
      if (f.type === "blast") sound("boom:" + f.p.card.id);
      if (f.type === "snap") sound("parry");
      if (f.type === "throw") sound("drop");
    }
  }
  function announce(text, rank) {
    gradeEnd = clock + 1;
    textAt(grade.firstChild, text);
    grade.className = "rank" + rank;
    grade.hidden = false;
  }

  const screen = $("screen"),
    trial = document.createElement("section");
  trial.className = "trial";
  panel.appendChild(trial);
  const initialSky = root.querySelector(".sky");
  const backdrop = document.createElement("div");
  backdrop.className = "habitat";
  root.querySelector(".scene").insertBefore(backdrop, initialSky);
  const gaugeBoss = document.createElement("div");
  gaugeBoss.className = "chief-meter";
  gaugeBoss.innerHTML = "<i></i><strong></strong>";
  root.querySelector(".arena").appendChild(gaugeBoss);
  function openView(mode, area) {
    arrival = 0;
    gaugeBoss.hidden = true;
    cancelAnimationFrame(raf);
    refreshMotion();
    screen.dataset.mode = mode;
    screen.classList.toggle("guardian", !!area);
    backdrop.style.backgroundImage =
      'url("./art/' + (area || "island") + '.webp")';
    initialSky.style.opacity = area ? ".1" : ".14";
    top.firstChild.dataset.ui = mode === "live" ? "pause" : "exit";
    top.firstChild.setAttribute(
      "aria-label",
      mode === "live" ? "暂停" : "返回",
    );
    top.firstChild.innerHTML =
      mode === "live"
        ? '<svg viewBox="0 0 24 24"><path d="M8 6v12M16 6v12" stroke-width="4"/></svg>'
        : icon("back");

    screen.hidden = false;
    trial.hidden = mode !== "trial";
    grade.hidden = true;
    shot = null;
    show.hide();
    if (sheet.open) sheet.close();
    dir.reset();
    refreshMute();
    dropPrompt();
    wasReady = false;
    active = true;

    ended =
      clock =
      acc =
      prev =
      paused =
      gradeEnd =
      cursor =
      sampleClock =
      practiceEnd =
        0;
    word.textContent = "";
    screen.scrollTop = 0;
  }
  function start(next, record = null) {
    replay = record;
    config = next;
    practiceId = "";
    foes =
      record?.foes ||
      config.foes ||
      encounter(config.seed, config.first, config.boss);
    stars = config.stars;
    events = [];
    openView(replay ? "replay" : "live", config.boss);
    w = game(
      config.team.map(track),
      foes.map(track),
      config.seed,
      emit,
      undefined,
      { first: config.first, boss: config.boss },
    );
    team = w.pets.slice(0, 3);
    prepare();
    gaugeBoss.hidden = !config.boss;
    if (config.boss && !reduced) {
      const chief = w.pets[3];
      if (show.start(chief, 4)) arrival = 1.38;
      dir.drawWorld(w, 0, 0, "fight", null);
    }
    buttons.innerHTML = team
      .map(
        ({ card, form, i }) =>
          `<button data-index="${i}" aria-label="${card.name} · ${card.short}">
       <span class="portrait">${pic(form)}<i></i></span>
       <span class="move"><b>${card.short}</b><small>${card.name}<span class="hp">
       <svg viewBox="0 0 20 18" aria-hidden="true"><path fill="currentColor" d="M10 17 2 9A5.1 5.1 0 0 1 10 2.6 5.1 5.1 0 0 1 18 9Z"/></svg>
       <span></span></span></small></span>
       </button>`,
      )
      .join("");
    textAt($("mode"), "限时机会");
    $("screen").scrollTop = 0;
    textAt(
      word,
      replay
        ? "战斗回放"
        : config.boss
          ? cardFor(config.boss).name
          : config.first
            ? "谁亮点谁！"
            : "海岛切磋",
    );
    update();

    sound("start");
    raf = requestAnimationFrame(frame);
  }
  function preview(id, ranks) {
    practiceId = id;
    replay = config = null;
    stars = ranks;
    const c = cardFor(id);
    openView("trial", c.gate ? id : undefined);
    w = practice(c.n, emit);
    team = w.pets.slice(0, 3);
    prepare();
    trial.innerHTML =
      '<div class="trialTitle"><b>' +
      c.name +
      "</b><span>" +
      c.role +
      "</span></div><h2>" +
      c.move +
      "</h2><p>" +
      c.effect +
      '</p><div class="trialFact"></div><div class="trialActions"><button data-ui="exit">返回</button><button class="again" data-ui="repeat">再看一次</button>' +
      (Object.keys(ranks).length > 1
        ? '<button data-ui="next">下一只 ›</button>'
        : "") +
      "</div>";
    trial.querySelector(".trialFact").textContent = captions[c.n] || c.short;
    textAt($("our"), "试");
    textAt($("opp"), "招");
    textAt($("timer"), "预览");
    dir.drawWorld(w, 0, 0, "trial", null);
    const p = team[0];
    shot = { p, rank: 4, duration: show.start(p, 4), elapsed: 0 };
    raf = requestAnimationFrame(frame);
  }
  function previewFrame(dt) {
    const p = team[0];
    if (shot) {
      shot.elapsed += dt;
      if (shot.elapsed < shot.duration) {
        show.draw(shot.elapsed / shot.duration);
        return;
      }
      show.hide();
      shot = null;
      release(w, p, 4);
      practiceEnd = (p.ult?.end || 2.1) + 0.58;
    }
    const impact = dir.hitStop.remaining > 0 && !reduced;
    if (impact) dir.hitStop.remaining -= dt;
    const delta = dt * (impact ? 0.31 : dir.rate(w) * 0.92);
    dir.advance(delta);
    sampleClock += delta;
    const before = w.t;
    acc += delta;
    while (acc >= DT && !w.done) {
      step(w);
      acc -= DT;
    }
    if (w.t > before) playContacts(before);
    if (w.done) practiceEnd = Math.min(w.t + 0.7, practiceEnd);
    dir.drawWorld(w, clock, delta, "trial", null);
    if (sampleClock >= practiceEnd) {
      const out = w.pets.find((e) => e.side && e.dead && e.time >= 0);
      const result = p.healed
        ? "恢复 " + Math.round(p.healed) + " 点体力"
        : p.hugs
          ? "接住了伙伴"
          : p.lures
            ? "引来 " + p.lures + " 次冲撞"
            : p.boosts
              ? "帮伙伴加速"
              : out
                ? out.card.name +
                  (out.reason === "out" ? " 被撞出场" : " 体力耗尽")
                : p.damage > 0
                  ? "造成 " + Math.round(p.damage) + " 点伤害"
                  : p.card.short;
      trial.querySelector(".trialFact").textContent = "这一次 · " + result;
      cancelAnimationFrame(raf);
    }
  }
  function stop() {
    shot = null;
    show?.hide();
    active = false;
    cancelAnimationFrame(raf);
    if (sheet.open) sheet.close();
    dropPrompt();
    screen.hidden = true;
    R?.clear();
    show?.prepare([]);
  }
  function pause() {
    if (!active || paused || ended) return;
    paused = performance.now();
    cancelAnimationFrame(raf);
    sheet.innerHTML = `<h2>已暂停</h2>
    <p>头像随机亮起，倒计时结束前点它。再看提示等绿灯、合圈或连点。对手出招时也能发动。</p>
    <p>撞出场或打空血条就能淘汰对手。抓取只瞄准对手。撞到伙伴仍会把它弹开，误伤只扣四分之一体力。</p>
    <button class="primary" data-ui="resume">继续</button>
    <button class="alt" data-ui="mute">${muted() ? "打开声音" : "静音"}</button>
    <button class="alt" data-ui="restart">本局重来</button>
    <button class="alt" data-ui="exit">回去换队</button>`;
    sheet.showModal();
  }
  function resume() {
    if (!paused) return;
    if (q) q.start += performance.now() - paused;
    sheet.close();
    paused = prev = 0;
    raf = requestAnimationFrame(frame);
  }

  // Input is measured in real milliseconds, independent of the fixed-step arena.
  function pick(i) {
    if (!active || paused || q || shot || ended || arrival) return;
    const p = team[i];
    if (!p || p.dead || !ready(w, p) || !begin(w, p)) return;
    note("begin", p);
    const level = Math.min(1, p.uses),
      kind = p.card.kind;
    const { target, limit } = timing(kind, level, w.inputRand());
    q = {
      p,
      kind,
      level,
      targets: [p],
      target,
      limit,
      green: target / 1000,
      n: 0,
      rank: 0,
      age: 0,
      ms: 0,
      start: performance.now(),
      cut: tiers[level][kind],
      last: -1000,
    };
    pad.hidden = false;
    grade.hidden = gauge.hidden = true;
    pad.className = kind;
    $("badge").innerHTML = pic(p.form);
    textAt($("actionName"), p.card.move + " · 点任意处");
    setupTrack(q);
    if (kind === "quick") textAt($("marks").lastChild, "没蓄满");
    paintPrompt(q);
    sound("select");
    update();
  }
  function dropPrompt() {
    q = null;
    pad.hidden = true;
    gauge.hidden = false;
  }
  function settle(rank) {
    const p = q.p;
    dropPrompt();
    sound(tones[rank]);
    note("shot", p, rank);
    const duration = show.start(p, rank);
    if (duration || replay) shot = { p, rank, duration, elapsed: 0 };
    else fire(p, rank);
    update();
  }
  function tickMeter(now, tapped) {
    if (!q || paused || ended) return;
    q.ms = Math.max(0, Math.round(now - q.start));
    q.age = q.ms / 1000;
    if (q.ms > q.limit) {
      settle(q.kind === "mash" ? rankFor("mash", q.n, q.level) : 0);
      return;
    }
    paintPrompt(q);
    if (!tapped) return;
    if (q.kind === "mash") {
      if (q.ms - q.last < 58) return;
      q.last = q.ms;
      q.n++;
      note("pulse", q.p);
      sound("mash" + q.n);
      if (q.n === q.cut[3]) settle(4);
      else paintPrompt(q);
    } else if (q.ms >= 160) {
      const diff = q.ms - q.target;
      settle(
        rankFor(q.kind, q.kind === "ring" ? Math.abs(diff) : diff, q.level),
      );
    }
  }

  function update() {
    const count = (s) =>
      w.pets.reduce((k, p) => k + Number(p.side === s && !p.dead), 0);
    textAt($("our"), count(0));
    textAt($("opp"), count(1));
    if (config.boss) {
      const chief = w.pets[3],
        hp = Math.max(0, Math.ceil(chief.hp)),
        braced = hp > 0 && chief.braced > w.t;
      gaugeBoss.classList.toggle("braced", braced);
      gaugeBoss.firstChild.style.transform = "scaleX(" + hp / chief.s.hp + ")";
      textAt(
        gaugeBoss.lastChild,
        (braced ? "稳住 · 减伤" : chief.card.name) +
          "　" +
          hp +
          " / " +
          chief.s.hp,
      );
    }
    textAt($("timer"), Math.max(0, Math.ceil(w.timeout - w.t)));
    if (clock > gradeEnd) grade.hidden = true;
    let can = false;
    for (const p of team) {
      const btn = buttons.children[p.i],
        enabled = !q && !ended && !p.dead && ready(w, p);
      const out = p.dead ? (p.reason === "hp" ? "耗尽" : "撞出场") : "";
      const hp = Math.max(0, Math.ceil(p.hp));
      if (
        btn.dataset.hp !== String(hp) ||
        (out && btn.dataset.state !== "empty")
      ) {
        const health = btn.querySelector(".hp");
        textAt(health.lastElementChild, hp);
        health.classList.toggle("low", hp <= p.card.hp * 0.3);
        btn.dataset.hp = hp;
        btn.setAttribute(
          "aria-label",
          p.card.name + " · " + (out || p.card.short) + " · 剩余生命 " + hp,
        );
      }
      can = can || enabled;
      const state = p.dead
        ? "empty"
        : shot?.p === p
          ? "going"
          : q?.p === p
            ? "using"
            : enabled
              ? "available"
              : p.ult
                ? "going"
                : "";
      if (btn.dataset.state !== state) {
        btn.dataset.state = state;
        btn.className = state;
        btn.disabled = !!replay || !enabled;
        textAt(
          btn.querySelector("i"),
          p.dead
            ? out
            : q?.p === p
              ? aim[p.card.kind]
              : enabled
                ? "开大"
                : shot?.p === p || p.ult
                  ? "发动中"
                  : "",
        );
      }
    }
    if (can && !wasReady && !replay) sound("opportunity");
    wasReady = can;
    if (shot) {
      textAt($("mode"), grades[shot.rank]);
      textAt(status, shot.p.card.name + "出动！");
      textAt(level, "");
      fill.style.transform =
        "scaleX(" + Math.min(1, shot.elapsed / (shot.duration || 0.5)) + ")";
      gauge.className = "chance";
      textAt(foot, shot.p.card.style);
      return;
    }
    textAt($("mode"), replay ? "回放" : "限时机会");
    if (q) {
      textAt(foot, instructions[q.kind] + " · 点屏幕任意处");
      return;
    }
    const chance = w.chance,
      timed = can && !!chance;
    const value = timed
      ? Math.max(0, (chance.end - w.t) / (chance.end - chance.at))
      : w.energy;
    fill.style.transform = "scaleX(" + Math.min(1, value).toFixed(3) + ")";
    const state = timed ? "chance" : can ? "full" : "";
    if (gauge.className !== state) gauge.className = state;
    textAt(
      level,
      timed
        ? (Math.ceil((chance.end - w.t) * 10) / 10).toFixed(1) + "秒"
        : can
          ? "就绪"
          : Math.floor(w.energy * 100) + "%",
    );
    textAt(
      status,
      ended ? "对战结束" : timed ? "点 " + chance.p.card.name : "等头像亮起",
    );
    textAt(
      foot,
      ended
        ? ""
        : can
          ? "点头像，再按提示点屏幕"
          : "撞出界或耗光体力 · 当心撞飞伙伴",
    );
  }

  function note(type, p, g) {
    if (!replay && !practiceId) events.push({ type, i: p.i, tick: w.tick, g });
  }
  // Only input and release ticks are authoritative. The replay camera can
  // run on a different display refresh rate without changing the result.
  function playback() {
    while (
      cursor < replay.events.length &&
      replay.events[cursor].tick === w.tick
    ) {
      const e = replay.events[cursor++],
        p = team[e.i];
      if (e.type === "begin") pick(e.i);
      if (e.type === "pulse" && q?.kind === "mash" && q.n < q.cut[3]) {
        q.n++;
        sound("mash" + q.n);
      }
      if (e.type === "shot" && q) settle(e.g);
      if (e.type === "fire") {
        show.hide();
        shot = null;
        dropPrompt();
        release(w, p, e.g);
      }
    }
  }
  function fire(p, rank) {
    note("fire", p, rank);
    release(w, p, rank);
  }
  function frame(now) {
    if (!active || paused || document.hidden) return;
    raf = requestAnimationFrame(frame);
    const dt = prev ? Math.min(0.09, Math.max(0, (now - prev) / 1000)) : 0;
    if (budget.sample(dt)) resizeStage();
    prev = now;
    clock += dt;
    if (practiceId) {
      previewFrame(dt);
      return;
    }
    if (arrival) {
      if (clock < arrival) {
        show.draw(clock / arrival);
        return;
      }
      show.hide();
      arrival = clock = 0;
    }
    if (ended) {
      if (clock - ended > 1.2) {
        stop();
        if (replay) back();
        else finish(settleMatch(config, foes, events, w));
        return;
      }
    } else if (clock > 1.05) textAt(word, "");
    if (q && !replay) tickMeter(now, false);
    if (q && replay) {
      q.ms = Math.min(q.limit, Math.round(now - q.start));
      q.age = q.ms / 1000;
      paintPrompt(q);
    }
    const impact = dir.hitStop.remaining > 0 && !reduced;
    if (impact) dir.hitStop.remaining -= dt;
    const pace = ended
      ? 0.65
      : shot
        ? launchRate
        : q
          ? inputRate
          : impact
            ? 0.32
            : dir.rate(w);
    const sim = dt * pace;
    dir.advance(sim);
    if (!ended) {
      const before = w.t;
      acc += sim;
      while (acc >= DT && !w.done) {
        if (replay) playback();
        step(w);
        acc -= DT;
        if (q && q.p.dead) {
          dropPrompt();
          if (!w.done) announce("已退场", 0);
        }
      }
      if (replay && !w.done) playback();
      if (w.t > before) playContacts(before);
      if (shot) {
        shot.elapsed += dt;
        if (
          shot.p.dead ||
          w.done ||
          (!replay && shot.elapsed >= shot.duration)
        ) {
          const { p, rank } = shot;
          shot = null;
          show.hide();
          if (!w.done && !p.dead && !replay) fire(p, rank);
          else if (!w.done) announce("已退场", 0);
        } else show.draw(Math.min(1, shot.elapsed / (shot.duration || 0.5)));
      }
      if (w.done) {
        dropPrompt();
        ended = clock;
        grade.hidden = true;
        sound(w.win === 0 ? "win" : "lose");
        textAt(
          word,
          w.win === 0 ? "胜利！" : w.win === 1 ? "再接再厉" : "平局",
        );
      }
    }
    update();
    dir.drawWorld(w, clock, sim, ended ? "end" : "fight", q);
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !active) return;
    if (b.dataset.index !== undefined) {
      if (!replay && !practiceId) pick(+b.dataset.index);
      return;
    }
    switch (b.dataset.ui) {
      case "pause":
        pause();
        break;
      case "resume":
        resume();
        break;
      case "restart":
        start(config);
        break;
      case "exit":
        stop();
        back();
        break;
      case "mute":
        toggle();
        refreshMute();
        if (sheet.open) b.textContent = muted() ? "打开声音" : "静音";
        break;
      case "repeat":
        preview(practiceId, stars);
        break;
      case "next": {
        const list = all
          .filter((c) => stars[c.id])
          .sort((a, b) => a.slot - b.slot);
        preview(
          list[(list.findIndex((c) => c.id === practiceId) + 1) % list.length]
            .id,
          stars,
        );
        break;
      }
    }
  });
  root.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || paused || !active || replay || practiceId) return;
    if (!q) {
      const b = e.target.closest("#buttons button.available");
      if (b) {
        e.preventDefault();
        pick(+b.dataset.index);
      }
      return;
    }
    if (e.target.closest("#matchTop button")) return;
    e.preventDefault();
    const now = performance.now();
    tickMeter(e.timeStamp > 0 && e.timeStamp <= now ? e.timeStamp : now, true);
  });
  sheet.addEventListener("cancel", (e) => {
    e.preventDefault();
    resume();
  });
  document.addEventListener("visibilitychange", () => {
    if (!active) return;
    if (document.hidden) {
      if (!practiceId && !replay && !ended) pause();
      cancelAnimationFrame(raf);
    } else if (!paused) {
      prev = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!active || paused || e.repeat) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (practiceId || replay) {
        stop();
        back();
      } else pause();
      return;
    }
    if (practiceId || replay) return;
    if (/^[123]$/.test(e.key)) pick(Number(e.key) - 1);
    if (e.code === "Space" && q) {
      e.preventDefault();
      tickMeter(performance.now(), true);
    }
  });
  window.addEventListener("resize", () => {
    if (active) resizeStage();
  });
  field.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (!active) return;
    if (practiceId || replay) {
      stop();
      back();
    } else pause();
  });
  field.addEventListener("webglcontextrestored", () => {
    init();
    if (active) prepare();
  });
  return { start, preview, stop };
}
