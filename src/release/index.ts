import { exhibition, samples } from "./exhibit";
declare const EXHIBIT: boolean;

import { recipes } from "../content";
import { pose } from "../creatures";
import { createCombat } from "../combat";
import { encounter, sampleTeam } from "../combat/encounter";
import {
  gates,
  discoveries,
  key,
  parts,
  suggestions,
  isBoss,
  card,
  type Animal,
  type Source,
} from "./catalog";
import { stage, el } from "./scene";
import { shellTiming } from "./fusion";
import { orbit } from "./gestures";
import { intro, honors } from "./island";
import { mixer, silent, toggle } from "./mixer";
import { sound } from "./audio";
import { poster } from "./poster";
import {
  journal,
  hatch,
  lineup,
  preset,
  settle,
  available,
  type Save,
  type Channel,
} from "./progress";
import { platform } from "@platform";
import {
  top,
  panel,
  settings,
  opening,
  soundLabel,
  volumeLabel,
  observation,
  repairsLog,
  teams,
  picker,
  album,
  roster,
  head,
  btn,
  escapeText,
  type Nav,
  type Page,
} from "./ui";

const random = () => crypto.getRandomValues(new Uint32Array(1))[0];

const modal = el("aside"),
  world = el<HTMLCanvasElement>("#world"),
  main = el("main"),
  hintBar = el("#hint"),
  arena = el("#arena");
function message(err: unknown) {
  return escapeText(err instanceof Error ? err.message : String(err));
}
function dialog(html: string, cls = "") {
  modal.innerHTML =
    '<article role="dialog" aria-modal="true" class="' +
    cls +
    '">' +
    html +
    "</article>";
  modal.hidden = false;
  main.setAttribute("inert", "");
}
let toastTimer = 0;
function toast(text: string) {
  const notice = el("#notice");
  notice.textContent = text;
  notice.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (notice.hidden = true), 2200);
}
function error(err: unknown, allowRetry = false) {
  dialog(
    "<h2>进度已暂停</h2><p>" +
      message(err) +
      "</p>" +
      (allowRetry ? btn("retry", "重试保存", "action") : "") +
      btn("reload", "重新读取档案"),
  );
}

async function boot() {
  const port = await platform(),
    store = EXHIBIT ? exhibition() : port.port,
    db = await journal(store);
  let s = db.value;
  const v: Nav = {
    page: "mix",
    id: "",
    a: "croc",
    b: "phone",
    filter: "all",
    arena: "wild",
    album: false,
  };
  const { settings: mixing, persist } = await mixer(store, s.audio, () =>
    toast("声音偏好未保存，当前操作仍然有效"),
  );
  const music = sound(mixing, port.streamMusic);
  function changeSound() {
    music.volume();
    persist();
    el("header").innerHTML = top(s, v, mixing);
  }
  function toggleMute() {
    toggle(mixing);
    changeSound();
  }
  let rewarding = false;
  function settingsSheet() {
    const offset = modal.querySelector("article")?.scrollTop || 0;
    dialog(settings(draft!, mixing, !!port.reward, rewarding));
    el("article").scrollTop = offset;
  }
  async function supportLab() {
    const button = () =>
      modal.querySelector<HTMLButtonElement>("[data-do=reward]");
    const trigger = button();
    if (!port.reward || rewarding || !trigger || modal.hidden) return;
    rewarding = trigger.disabled = true;
    try {
      // The bridge reports opening the panel, not payment completion.
      await port.reward();
    } catch (err) {
      const detail = (err as { errMsg?: string } | null)?.errMsg || String(err);
      if (button() && !modal.hidden && !/cancel|取消/i.test(detail))
        toast("暂时无法打开赞赏，请稍后再试");
    } finally {
      rewarding = false;
      const current = button();
      if (current) current.disabled = false;
    }
  }
  let view: ReturnType<typeof stage>,
    lost = false;
  function graphicsError() {
    const names = s.team.length ? s.team : suggestions.slice(0, 3);
    dialog(
      '<h2>三维画面暂时无法显示</h2><div class="fallback">' +
        names
          .map(
            (id) =>
              '<img alt="' +
              card(id).name +
              '" src="./art/thumb/' +
              id +
              '.webp">',
          )
          .join("") +
        "</div><p>档案已保留，请在支持 WebGL 的环境中重新打开。</p>" +
        btn("reload", "重新加载", "action"),
    );
  }
  try {
    view = stage();
  } catch {
    graphicsError();
    return;
  }
  let writing = false,
    draft: Save | undefined,
    retry: (() => void) | undefined;
  let mode = "",
    age = 0,
    time = 0,
    last = 0,
    cue = 0;
  let albumOffset = 0,
    albumFilters = 0,
    origin: Page = "lab",
    picture = "";
  const systemReduced = matchMedia("(prefers-reduced-motion:reduce)");
  const camera = orbit(world, (p) => {
    if (writing || !modal.hidden || !arena.hidden) return;
    if (v.page === "lab" || (v.page === "map" && v.arena === "wild")) {
      const f = view.places
        .slice()
        .reverse()
        .find((q) => Math.hypot(q.x - p.x, q.y - p.y) < q.r * 1.13);
      if (f) look(f.id);
    } else if (
      v.page === "detail" ||
      v.page === "reveal" ||
      (v.page === "map" && available(s, v.arena))
    )
      act(view.touch(p.x, p.y));
  });
  world.addEventListener("webglcontextlost", (ev) => {
    ev.preventDefault();
    lost = true;
    window.setTimeout(() => {
      if (lost && modal.hidden && !writing && arena.hidden) graphicsError();
    }, 3000);
  });
  world.addEventListener("webglcontextrestored", () => {
    try {
      view = stage();
      lost = false;
      if (modal.querySelector(".fallback")) close();
    } catch {
      graphicsError();
    }
  });
  const fight = createCombat(arena, {
    sound: music.play,
    muted: () => silent(mixing),
    toggleMute,
    reduceMotion: () => s.reduced || systemReduced.matches,
    finish(report) {
      leaveBattle();
      const now = Date.now();
      save(
        (n) => settle(n, report, now),
        () => {
          if (report.won && report.record.config.boss)
            music.play(report.record.config.boss);
          result();
        },
      );
    },
    exit() {
      leaveBattle();
      if (v.page === "detail" || v.page === "reveal") return;
      refresh();
      if (v.page === "squad") restoreScroll();
    },
  });
  function leaveBattle() {
    fight.close();
    arena.hidden = true;
    main.hidden = false;
    music.setScene("lab");
  }
  let roundSeed = 0,
    benchTop = 0,
    jobsLeft = 0;
  function beginSquad(rematch = false) {
    roundSeed = random();
    if (!rematch || !v.foes?.length)
      v.foes = encounter(
        roundSeed,
        !s.fights,
        v.arena === "wild" ? undefined : v.arena,
      );
    v.previous = v.picked = undefined;
    v.job = "all";
    jobsLeft = benchTop = 0;
    squad();
  }
  function rememberScroll() {
    benchTop = document.querySelector(".team-bench")?.scrollTop || 0;
    jobsLeft = document.querySelector(".team-jobs")?.scrollLeft || 0;
  }
  function restoreScroll() {
    const bench = document.querySelector(".team-bench"),
      jobs = document.querySelector(".team-jobs");
    if (bench) bench.scrollTop = benchTop;
    if (jobs) jobs.scrollLeft = jobsLeft;
  }
  function squad() {
    v.id = "";
    v.scout = false;
    show("squad");
    restoreScroll();
  }
  function enter(kind: "play" | "preview" | "replay") {
    if (v.page === "squad") rememberScroll();
    view.release();
    main.hidden = true;
    arena.hidden = false;
    const boss = v.arena === "wild" ? undefined : v.arena;
    const battleBoss =
      kind === "replay" && s.pending?.type === "report"
        ? s.pending.battle.record.config.boss
        : boss;
    music.setScene(battleBoss && kind !== "preview" ? "boss" : "fight");
    try {
      if (kind === "preview") {
        const stars: Record<string, number> = {};
        for (const id of Object.keys(s.book)) stars[id] = s.book[id].star;
        fight.preview(
          v.id,
          v.scout ? 1 : stars[v.id] || 1,
          v.scout ? {} : stars,
        );
      } else if (kind === "replay" && s.pending?.type === "report")
        fight.replay(s.pending.battle.record);
      else if (kind === "play") {
        const stars: Record<string, number> = {};
        for (const id of Object.keys(s.book)) stars[id] = s.book[id].star;
        fight.open({
          team: s.team.slice(),
          stars,
          boss,
          seed: roundSeed,
          foes: v.foes?.slice(),
          first: !s.fights,
        });
      }
    } catch (err) {
      leaveBattle();
      error(err);
    }
  }
  function close() {
    modal.hidden = true;
    modal.innerHTML = "";
    main.removeAttribute("inert");
    picture = "";
    draft = undefined;
  }
  // Input is locked until the complete operation, including its outcome, is durable.
  function save(edit: (n: Save) => void, then: () => void) {
    if (writing) return;
    writing = true;
    db.commit(s.seq, edit)
      .then(
        (ok) => {
          writing = false;
          if (!ok) throw Error("记录已更新，请重新打开。");
          s = db.value;
          retry = undefined;
          close();
          then();
        },
        (err) => {
          writing = false;
          retry = () => save(edit, then);
          error(err, true);
        },
      )
      .catch((err) => error(err));
  }
  function refresh() {
    const scene =
      v.page === "map" || v.page === "squad"
        ? v.arena === "wild"
          ? "island"
          : v.arena
        : (v.page === "detail" || (v.page === "report" && v.id)) && isBoss(v.id)
          ? v.id
          : "lab";
    el("#scene").className = scene;
    el("header").innerHTML = top(s, v, mixing);
    main.className =
      v.page + (s.reduced || systemReduced.matches ? " reduced" : "");
    el("#controls").innerHTML =
      panel(s, v) +
      (EXHIBIT && v.page === "detail" && !v.scout
        ? samples(v.id, s.book[v.id]?.star || 1)
        : "");
    if (EXHIBIT && v.page === "lab")
      el("#controls .copy").innerHTML =
        "<small>美术鉴赏　/　独立临时档案</small><h1>全员到齐！</h1><p>图鉴中可转面、切星和试招。四处神兽栖息地都已开放。</p>";
    const hint =
      v.page === "lab"
        ? gates.every((g) => s.book[g.id])
          ? "研究所修复完成　·　轻触伙伴查看档案"
          : "轻触伙伴查看档案　·　收服神兽修复研究所"
        : v.page === "detail" || v.page === "reveal"
          ? "拖动转面 · 双指缩放 · 摸摸头和肚子"
          : v.page === "map" && v.arena !== "wild" && available(s, v.arena)
            ? card(v.arena).name
            : "";
    // Let the flash clear before laying out the gesture hint over the model.
    hintBar.hidden =
      v.page === "reveal" && age < 0.4 && !s.reduced && !systemReduced.matches;
    hintBar.innerHTML = hint ? "<b>" + hint + "</b>" : "";
  }
  function act(value: string) {
    mode = value;
    age = 0;
    if (value && v.id) music.play(v.id);
  }
  function show(page: Page) {
    close();
    if (v.page === "shell" || v.page === "intro")
      music.endSequence(v.page === "shell" && age >= shellTiming.reveal);
    v.page = page;
    camera.reset(v.id ? pose(v.id) : [0, 0.08]);
    cue = 0;
    act(
      page === "reveal"
        ? "hatch"
        : page === "detail" || (page === "map" && v.id)
          ? "entry"
          : "",
    );
    refresh();
    if (page === "shell") music.beginSequence("fuse");
    if (page === "reveal" || page === "report") {
      if (
        honors[Object.keys(s.book).length] &&
        el("#controls").querySelector(".ribbon")
      )
        music.play("medal");
    }
    el("#controls").scrollTop = 0;
  }
  function result() {
    const p = s.pending!;
    if (p.type === "egg") {
      v.id = p.id;
      show("reveal");
    } else {
      v.arena = p.battle.record.config.boss || "wild";
      v.id = p.joined ? v.arena : "";
      show("report");
    }
  }
  function lab() {
    v.id = "";
    show("lab");
  }
  function mix(id?: string) {
    const choice = id || suggestions.find((k) => !s.book[k]) || suggestions[0];
    [v.a, v.b] = parts(choice);
    v.id = "";
    show("mix");
  }
  function map(id?: string) {
    v.arena =
      id ||
      gates.find((g) => !s.book[g.id] && available(s, g.id))?.id ||
      "wild";
    v.id = available(s, v.arena) ? v.arena : "";
    show("map");
  }
  function look(id: string, scout = false) {
    if (v.page === "squad") rememberScroll();
    v.fromSquad = v.page === "squad";
    v.scout = scout;
    v.album = !!modal.querySelector(".album");
    if (v.album) {
      albumOffset = el(".tiles").scrollTop;
      albumFilters = el(".filters").scrollLeft;
    }
    origin = v.page;
    v.id = id;
    show("detail");
  }
  function book() {
    dialog(album(s, v.filter), "album");
    el(".tiles").scrollTop = albumOffset;
    el(".filters").scrollLeft = albumFilters;
  }
  function back() {
    if (v.page === "detail") {
      v.scout = false;
      if (origin === "squad") squad();
      else if (origin === "reveal" && s.pending?.type === "egg") result();
      else if (origin === "map") map(v.arena);
      else lab();
      if (v.album) book();
    } else if (v.page === "squad") map(v.arena);
    else lab();
  }
  function acknowledge(action: string) {
    const p = s.pending;
    if (!p) return;
    save(
      (n) => {
        if (action === "recruit" && p.type === "report" && p.joined) {
          const team = n.team.slice(),
            old = team.findIndex(isBoss);
          team[old < 0 ? 2 : old] = p.battle.record.config.boss!;
          lineup(n, team);
        }
        delete n.pending;
      },
      () => {
        if (
          (action === "again" || action === "regroup") &&
          p.type === "report"
        ) {
          v.foes = p.battle.record.foes.slice();
          beginSquad(true);
          if (action === "again") enter("play");
        } else if (action === "challenge") map();
        else if (action === "go")
          map(
            p.type === "egg" &&
              gates.some((g) => g.count === discoveries(s.book))
              ? undefined
              : "wild",
          );
        else if (action === "more" || s.team.length < 3) mix();
        else lab();
      },
    );
  }
  function share() {
    const id = v.id,
      star = s.pending?.type === "egg" ? s.pending.star : s.book[id].star;
    const [yaw, pitch] = camera.frame(0);
    view.clear(time, true);
    view.model(id, star, yaw, pitch, 1, 1.9, "", false);
    picture = poster(world, id, s, star);
    dialog(
      head("奇兽观察档案") +
        '<img class="poster" alt="我的奇兽档案卡">' +
        (port.saveImage
          ? btn("download", "保存 PNG", "action")
          : port.share
            ? btn("send", "分享图片", "action")
            : "<p>当前客户端暂不支持分享图片。</p>"),
    );
    el<HTMLImageElement>(".poster").src = picture;
  }
  let returnPage: Page | undefined, returnSettings: Save | undefined;
  function endIntro() {
    if (returnPage) {
      show(returnPage);
      returnPage = undefined;
      if (returnSettings) {
        draft = returnSettings;
        returnSettings = undefined;
        settingsSheet();
      }
    } else mix();
  }
  async function applySettings(d: Save) {
    const nickname = d.nickname.trim() || "海岛研究员";
    if (
      port.checkNickname &&
      nickname !== s.nickname &&
      nickname !== "海岛研究员"
    ) {
      const input = el<HTMLInputElement>("#nickname");
      const button = el<HTMLButtonElement>("[data-do=apply]");
      input.readOnly = button.disabled = true;
      button.textContent = "正在检查署名…";
      let timer = 0;
      try {
        const allowed = await Promise.race([
          port.checkNickname(nickname),
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(() => reject(Error("timeout")), 6000);
          }),
        ]);
        // The player may have closed or replaced the sheet in the meantime.
        if (!input.isConnected || draft !== d) return;
        if (!allowed) return toast("这个署名暂不可用，请换一个试试");
      } catch {
        if (input.isConnected) toast("暂时无法验证署名，请稍后重试或清空署名");
        return;
      } finally {
        clearTimeout(timer);
        input.readOnly = button.disabled = false;
        button.textContent = "保存设置";
      }
    }
    save((n) => {
      n.nickname = nickname;
      n.audio = { ...mixing.enabled };
      n.reduced = d.reduced;
    }, refresh);
  }
  function action(name: string, arg: string) {
    el("#notice").hidden = true;
    if (draft && modal.querySelector("#nickname"))
      draft.nickname = el<HTMLInputElement>("#nickname").value;
    const item = v.id;
    if (EXHIBIT && name === "turn") {
      v.id = arg;
      show("detail");
      return;
    }
    if (EXHIBIT && name === "rank") {
      save((n) => {
        n.book[item].star = Number(arg);
      }, refresh);
      return;
    }
    switch (name) {
      case "close":
        close();
        break;
      case "retry":
        retry?.();
        break;
      case "startIntro":
      case "rewatch":
        if (name === "rewatch") {
          returnPage = v.page;
          returnSettings = draft;
          show("intro");
        }
        mode = "start";
        age = 0;
        music.beginSequence("motor");
        el("#controls").innerHTML = opening(0, true);
        break;
      case "skipIntro":
        endIntro();
        break;
      case "journal":
        dialog(observation(s, item), "observation");
        break;
      case "repairs":
        dialog(repairsLog(s));
        break;
      case "teams":
        dialog(teams(s));
        break;
      case "storeTeam":
      case "loadTeam": {
        const load = name === "loadTeam";
        const previous = s.team.slice();
        if (v.page === "squad") rememberScroll();
        save(
          (n) => preset(n, Number(arg), load),
          () => {
            if (load) {
              v.picked = undefined;
              v.previous = previous;
            }
            refresh();
            if (v.page === "squad") restoreScroll();
            if (!load) dialog(teams(s));
            toast("队伍 " + (Number(arg) + 1) + (load ? " 已换入" : " 已保存"));
          },
        );
        break;
      }
      case "mute":
        toggleMute();
        if (draft) settingsSheet();
        break;
      case "settings":
        draft = { ...s };
        settingsSheet();
        break;
      case "reward":
        void supportLab();
        break;
      case "volume": {
        const k = arg as Channel;
        mixing.enabled[k] = !mixing.enabled[k];
        if (mixing.enabled[k]) {
          mixing.muted = false;
          if (!mixing.levels[k]) mixing.levels[k] = 75;
        }
        changeSound();
        settingsSheet();
        break;
      }
      case "reduce":
        draft!.reduced = !draft!.reduced;
        settingsSheet();
        break;
      case "apply":
        void applySettings(draft!);
        break;
      case "back":
        back();
        break;
      case "lab":
        lab();
        break;
      case "map":
        map(v.page === "mix" ? "wild" : undefined);
        break;
      case "guide":
      case "area":
        map(arg);
        break;
      case "mix":
        mix();
        break;
      case "recipe":
        mix(arg);
        break;
      case "pickA":
      case "pickB":
        dialog(picker(s, v, name === "pickA"));
        break;
      case "chooseA":
        v.a = arg as Animal;
        if (v.a === v.b) v.b = "phone";
        close();
        refresh();
        break;
      case "chooseB":
        v.b = arg as Source;
        close();
        refresh();
        break;
      case "random": {
        const missing = recipes.filter(
          (r) => !s.book[r.id] && r.id !== key(v.a, v.b),
        );
        const options = missing.length
          ? missing
          : recipes.filter((r) => !s.book[r.id]);
        const all = options.length ? options : recipes;
        mix(all[random() % all.length].id);
        break;
      }
      case "hatch": {
        const id = key(v.a, v.b),
          r = random() / 4294967296,
          now = Date.now();
        save(
          (n) => hatch(n, id, r, now),
          () => {
            v.id = id;
            if (s.reduced || systemReduced.matches) result();
            else show("shell");
          },
        );
        break;
      }
      case "skip":
        result();
        break;
      case "next":
      case "more":
      case "go":
      case "regroup":
      case "again":
      case "challenge":
      case "recruit":
        acknowledge(name);
        break;
      case "scout":
        look(arg, true);
        break;
      case "look":
        look(arg);
        break;
      case "album":
        albumOffset = albumFilters = 0;
        v.filter = "all";
        book();
        break;
      case "filter":
        albumOffset = 0;
        albumFilters = el(".filters").scrollLeft;
        v.filter = arg;
        book();
        break;
      case "findReserve":
        v.picked = item;
        v.job = "all";
        benchTop = jobsLeft = 0;
        squad();
        break;
      case "cancelFind":
        v.picked = undefined;
        rememberScroll();
        squad();
        break;
      case "roster":
        dialog(
          roster(
            s,
            item,
            v.fromSquad && v.page === "detail" ? v.picked : undefined,
          ),
        );
        break;
      case "compare":
        dialog(roster(s, item, arg));
        break;
      case "job":
        rememberScroll();
        benchTop = 0;
        v.job = arg || "all";
        refresh();
        restoreScroll();
        break;
      case "shuffle":
      case "undoTeam": {
        rememberScroll();
        const previous = s.team.slice();
        const draw =
          name === "shuffle"
            ? sampleTeam(Object.keys(s.book), random())
            : v.previous;
        if (!draw) break;
        save(
          (n) => lineup(n, draw),
          () => {
            v.picked = undefined;
            v.previous = name === "shuffle" ? previous : undefined;
            squad();
          },
        );
        break;
      }
      case "swap": {
        const previous = s.team.slice();
        save(
          (n) =>
            lineup(
              n,
              n.team.map((id) => (id === arg ? item : id)),
            ),
          () => {
            if (v.page === "detail" && origin === "squad") {
              v.picked = undefined;
              v.previous = previous;
              squad();
            } else refresh();
            toast(card(item).name + " 已上场");
          },
        );
        break;
      }
      case "like":
        save((n) => {
          n.book[item].liked = !n.book[item].liked;
        }, refresh);
        break;
      case "share":
        share();
        break;
      case "download": {
        port.saveImage?.(picture, card(item).name + "-观察档案.png");
        break;
      }
      case "send":
        void port.share?.(picture).catch(() => {
          if (modal.querySelector(".poster"))
            el("[data-do=send]").textContent = "重新分享";
        });
        break;
      case "spin":
        camera.spin();
        break;
      case "show":
        act("entry");
        break;
      case "touch":
      case "skill":
        act(name);
        break;
      case "battle":
        beginSquad();
        break;
      case "launch":
        enter("play");
        break;
      case "preview":
      case "replay":
        enter(name);
        break;
    }
  }
  document.addEventListener("pointerdown", () => music.unlock(), true);
  modal.addEventListener("input", (event) => {
    const range = event.target as HTMLInputElement,
      k = range.dataset.level as Channel;
    if (!k || !draft) return;
    mixing.levels[k] = range.valueAsNumber;
    mixing.enabled[k] = range.valueAsNumber > 0;
    if (mixing.enabled[k]) mixing.muted = false;
    range.nextElementSibling!.textContent = range.value + "%";
    changeSound();
    const b = range.previousElementSibling!;
    b.classList.toggle("selected", mixing.enabled[k]);
    b.textContent = volumeLabel(mixing, k);
    modal.querySelector("[data-do=mute]")!.innerHTML = soundLabel(mixing);
  });
  modal.addEventListener("change", (event) => {
    const k = (event.target as HTMLElement).dataset.level;
    if (k === "voices") music.play(s.team[0] || "croc-phone");
    if (k === "sfx") music.play("select");
  });
  document.addEventListener("click", (event) => {
    if (writing || !arena.hidden) return;
    const target = event.target as HTMLElement;
    if (target === modal && modal.querySelector("[data-do=close]")) {
      close();
      return;
    }
    const b = target.closest<HTMLButtonElement>("button[data-do]");
    if (!b || b.disabled || (!modal.hidden && !modal.contains(b))) return;
    music.unlock();
    const [name, arg] = b.dataset.do!.split(":");
    if (name !== "mute" && name !== "skip")
      music.play(
        name.startsWith("choose") || name === "random" ? "select" : "click",
      );
    action(name, arg);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      !writing &&
      arena.hidden &&
      modal.querySelector("[data-do=close]")
    )
      close();
  });
  function draw(dt: number) {
    if (v.page === "squad") return;
    const [yaw, pitch, zoom] = camera.frame(dt);
    view.clear(time, s.reduced || systemReduced.matches, dt);
    switch (v.page) {
      case "intro":
        view.intro(age);
        break;
      case "mix":
      case "shell":
        view.machine(
          v.page === "mix" ? -1 : age,
          yaw,
          v.id,
          s.pending?.type === "egg" ? s.pending.star : 1,
        );
        break;
      case "map":
      case "lab":
      case "report":
        if (!v.id) {
          if (v.page !== "map" || v.arena === "wild")
            view.lab(s, v.page === "lab", music.play);
          break;
        }
        view.model(v.id, 5, yaw, pitch, zoom, age, mode, false);
        break;
      case "reveal":
      case "detail":
        // An immediate skip may precede the first preparation frame. Show
        // the result controls now and finish sampling under the landing glow.
        if (
          v.page === "reveal" &&
          mode === "hatch" &&
          age <= dt &&
          s.pending?.type === "egg" &&
          !s.reduced &&
          !systemReduced.matches &&
          !view.prepareHatch(v.id, s.pending.star, 9)
        ) {
          age = 0;
          view.hatchGlow(s.pending.star);
          break;
        }
        view.model(
          v.id,
          v.page === "reveal" && s.pending?.type === "egg"
            ? s.pending.star
            : v.scout
              ? 1
              : s.book[v.id]?.star || 1,
          yaw,
          pitch,
          zoom,
          age,
          mode,
          false,
          s.pending?.type === "egg" && s.pending.old < 5,
        );
        break;
    }
  }
  const shellTimeline = [
    [0.6, "lock"],
    [0.91, "pulse"],
    [1.36, "pulse"],
    [1.68, "crack"],
    [shellTiming.hush, "hush"],
    [shellTiming.burst, "burst"],
    [3.07, "glow"],
  ] as const;
  function frame(stamp: number) {
    const dt = last ? Math.min(0.15, (stamp - last) / 1000) : 0;
    last = stamp;

    if (arena.hidden && !lost && modal.hidden && !document.hidden) {
      time += dt;
      if (v.page === "intro") {
        if (mode === "start") {
          age += dt;
          if (cue + 1 < intro.length && age >= intro[cue + 1][0]) {
            cue++;
            music.play(["", "alarm", "blast", "drop"][cue]);
            el("#controls").innerHTML = opening(cue, true);
          }
          if (age >= 6.6) endIntro();
        }
      } else if (v.page === "shell" && s.pending?.type === "egg") {
        const { star, old, id } = s.pending;
        const fast = old >= star && star < 4;
        const nextAge = age + dt * (fast ? 2 : 1);
        // Keep the final wind-up and its audio together, even on slow devices.
        const budget = nextAge >= shellTiming.hush ? 6 : fast ? 4 : 2.5;
        const waiting =
          age <= shellTiming.hush &&
          nextAge >= 0.08 &&
          !view.prepareHatch(id, star, budget);
        age = waiting ? Math.min(nextAge, shellTiming.hush) : nextAge;
        while (cue < shellTimeline.length && age >= shellTimeline[cue][0]) {
          music.shell(shellTimeline[cue++][1], star, id);
        }
        if (age >= shellTiming.reveal) result();
      } else {
        age += dt;
        if (hintBar.hidden && age >= 0.4) hintBar.hidden = false;
      }
      draw(dt);
    }
    raf = requestAnimationFrame(frame);
  }
  let raf = 0;
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    last = 0;
    if (document.hidden) music.hide();
    else {
      music.resume();
      raf = requestAnimationFrame(frame);
    }
  });
  if (s.pending) result();
  else if (!s.seq && !s.reduced && !systemReduced.matches) show("intro");
  else if (s.team.length < 3) mix();
  else lab();
  if (!document.hidden) raf = requestAnimationFrame(frame);
}
document.addEventListener("click", (event) => {
  if ((event.target as HTMLElement).closest("[data-do=reload]"))
    location.reload();
});
void boot().catch((err) => error(err));
