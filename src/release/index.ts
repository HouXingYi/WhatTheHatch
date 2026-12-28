import { exhibition, samples } from "./exhibit";
declare const EXHIBIT: boolean;
import { recipes } from "../content";
import { pose } from "../creatures";
import { createCombat } from "../combat";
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
import { orbit } from "./gestures";
import { sound } from "./audio";
import { poster } from "./poster";
import {
  journal,
  hatch,
  lineup,
  settle,
  available,
  type Save,
  type Channel,
} from "./progress";
import { platform, random } from "./platform";
import {
  top,
  panel,
  settings,
  picker,
  album,
  roster,
  head,
  btn,
  escapeText,
  type Nav,
  type Page,
} from "./ui";

const modal = el("aside"),
  world = el<HTMLCanvasElement>("#world"),
  main = el("main"),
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
    db = await journal(EXHIBIT ? exhibition() : port.port);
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
  const music = sound();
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
    cracked = false;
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
      act("touch");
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
    reduceMotion: () => s.reduced,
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
      refresh();
    },
  });
  function leaveBattle() {
    fight.close();
    arena.hidden = true;
    main.hidden = false;
    music.setScene("lab");
  }
  function enter(kind: "play" | "preview" | "replay") {
    view.release();
    main.hidden = true;
    arena.hidden = false;
    const boss = v.arena === "wild" ? undefined : v.arena;
    music.setScene(boss && kind !== "preview" ? "boss" : "fight");
    try {
      if (kind === "preview") fight.preview(v.id, s.book[v.id].star);
      else if (kind === "replay" && s.pending?.type === "report")
        fight.replay(s.pending.battle.record);
      else if (kind === "play") {
        const stars: Record<string, number> = {};
        for (const id of Object.keys(s.book)) stars[id] = s.book[id].star;
        fight.open({
          team: s.team.slice(),
          stars,
          boss,
          seed: random(),
          positions: s.positions,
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
    music.volume(s.audio);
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
      v.page === "map"
        ? v.arena === "wild"
          ? "island"
          : v.arena
        : (v.page === "detail" || (v.page === "report" && v.id)) && isBoss(v.id)
          ? v.id
          : "lab";
    el("#scene").className = scene;
    el("header").innerHTML = top(s, v);
    el("#controls").innerHTML =
      panel(s, v) +
      (EXHIBIT && v.page === "detail" ? samples(v.id, s.book[v.id].star) : "");
    if (EXHIBIT && v.page === "lab")
      el("#controls .copy").innerHTML =
        "<small>美术鉴赏　/　独立临时档案</small><h1>全员到齐！</h1><p>图鉴中可转面、切星和试招。四处神兽栖息地都已开放。</p>";
    const hint =
      v.page === "lab"
        ? "轻触岛上的伙伴，查看档案"
        : v.page === "detail" || v.page === "reveal"
          ? "拖动转面　·　双指缩放　·　轻触互动"
          : v.page === "map" && v.arena !== "wild" && available(s, v.arena)
            ? card(v.arena).name
            : "";
    el("#hint").innerHTML = hint ? "<b>" + hint + "</b>" : "";
  }
  function act(value: string) {
    mode = value;
    age = 0;
    if (value && v.id) music.play(v.id);
  }
  function show(page: Page) {
    close();
    v.page = page;
    camera.reset(v.id ? pose(v.id) : [0, 0.08]);
    cracked = false;
    act(
      page === "reveal" || page === "detail" || (page === "map" && v.id)
        ? "entry"
        : "",
    );
    refresh();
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
  function look(id: string) {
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
      if (origin === "map") map(v.arena);
      else lab();
      if (v.album) book();
    } else lab();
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
        if (action === "again") {
          map(v.arena);
          enter("play");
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
        (port.browser
          ? btn("download", "保存 PNG", "action")
          : port.share
            ? btn("send", "分享图片", "action")
            : "<p>当前客户端暂不支持分享图片。</p>"),
    );
    el<HTMLImageElement>(".poster").src = picture;
  }
  function action(name: string, arg: string) {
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
      case "settings":
        draft = { ...s, audio: { ...s.audio } };
        dialog(settings(draft));
        break;
      case "volume": {
        const k = arg as Channel;
        draft!.audio[k] = !draft!.audio[k];
        music.volume(draft!.audio);
        dialog(settings(draft!));
        break;
      }
      case "reduce":
        draft!.reduced = !draft!.reduced;
        dialog(settings(draft!));
        break;
      case "apply": {
        const d = draft!;
        save((n) => {
          n.nickname = d.nickname.trim() || "海岛研究员";
          n.audio = d.audio;
          n.reduced = d.reduced;
        }, refresh);
        break;
      }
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
      case "again":
      case "challenge":
      case "recruit":
        acknowledge(name);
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
      case "roster":
        dialog(roster(s, item));
        break;
      case "swap":
        save(
          (n) =>
            lineup(
              n,
              n.team.map((id) => (id === arg ? item : id)),
            ),
          refresh,
        );
        break;
      case "like":
        save((n) => {
          n.book[item].liked = !n.book[item].liked;
        }, refresh);
        break;
      case "share":
        share();
        break;
      case "download": {
        const a = document.createElement("a");
        a.href = picture;
        a.download = card(item).name + "-观察档案.png";
        a.click();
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
        enter("play");
        break;
      case "preview":
      case "replay":
        enter(name);
        break;
    }
  }
  document.addEventListener(
    "pointerdown",
    () => music.unlock(draft?.audio || s.audio),
    true,
  );
  document.addEventListener("click", (event) => {
    if (writing || !arena.hidden) return;
    const target = event.target as HTMLElement;
    if (target === modal && modal.querySelector("[data-do=close]")) {
      close();
      return;
    }
    const b = target.closest<HTMLButtonElement>("button[data-do]");
    if (!b || b.disabled || (!modal.hidden && !modal.contains(b))) return;
    music.unlock(draft?.audio || s.audio);
    music.play("click");
    const [name, arg] = b.dataset.do!.split(":");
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
    const [yaw, pitch, zoom] = camera.frame(dt);
    view.clear(time, s.reduced || systemReduced.matches);
    switch (v.page) {
      case "mix":
      case "shell":
        view.machine(v.page === "mix" ? -1 : age, yaw);
        break;
      case "map":
      case "lab":
      case "report":
        if (!v.id) {
          if (v.page !== "map" || v.arena === "wild") view.lab(s);
          break;
        }
        view.model(v.id, 5, yaw, pitch, zoom, age, mode, false);
        break;
      case "reveal":
      case "detail":
        view.model(
          v.id,
          v.page === "reveal" && s.pending?.type === "egg"
            ? s.pending.star
            : s.book[v.id].star,
          yaw,
          pitch,
          zoom,
          age,
          mode,
          false,
        );
        break;
    }
  }
  function frame(stamp: number) {
    const dt = last ? Math.min(0.15, (stamp - last) / 1000) : 0;
    last = stamp;
    music.tick();
    if (arena.hidden && !lost && modal.hidden && !document.hidden) {
      time += dt;
      age += dt;
      if (v.page === "shell") {
        if (age > 1.34 && !cracked) {
          cracked = true;
          music.play("open");
        }
        if (age > 1.82) result();
      }
      draw(dt);
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    last = 0;
    if (document.hidden) music.hide();
    else music.resume();
  });
  if (s.pending) result();
  else if (s.team.length < 3) mix();
  else lab();
  requestAnimationFrame(frame);
}
document.addEventListener("click", (event) => {
  if ((event.target as HTMLElement).closest("[data-do=reload]"))
    location.reload();
});
void boot().catch((err) => error(err));
