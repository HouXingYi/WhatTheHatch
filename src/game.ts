import {
  type Screen,
  bar,
  brand,
  btn,
  copy,
  mix,
  lab,
  detail,
  book,
  gallery,
  match,
  reveal,
  report,
  fightControls,
} from "./p2/ui";
import { base, type Id, type Match, info, isBoss } from "./p2/content";
import { type Save, journal, hatch, settle, deploy } from "./p2/progress";
import { stage, el } from "./p2/scene";
import { Fight, type RecordInput } from "./p2/battle";
import { samples } from "./model/index";
import { call, mute, unlock, tap, breakShell, chime } from "./p2/sound";
const panel = el("#controls"),
  header = el("header"),
  scene = el("#scene"),
  canvas = el("#world"),
  aside = el("aside"),
  hint = el("#hint");
const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
function dialog(content: string) {
  aside.hidden = !content;
  aside.innerHTML = content ? "<article>" + content + "</article>" : "";
}
function blocked(text: string) {
  dialog(
    copy("无法继续", "需要恢复", text) + btn("reload", "重新载入", "action"),
  );
}
let retry: (() => void) | undefined;
let view: ReturnType<typeof stage>, db: ReturnType<typeof journal>, s: Save;
let page: Screen = "mix",
  from: Screen = "mix",
  returnTo: Screen = "lab",
  id: Id = base[0],
  arena: Match = "wild";
let time = 0,
  stamp = 0,
  mode = "",
  yaw = 0,
  pitch = 0,
  zoom = 1,
  spin = false,
  compare = false,
  paused = false,
  replay = false;
let fight: Fight | undefined,
  last = 0,
  started = 0,
  held = 0,
  previous = "",
  lastNote = "";
let drag: { x: number; y: number; a: number; b: number; n: number } | undefined;
function change(edit: (n: Save) => void, done: () => void) {
  const seq = s.seq;
  function save() {
    try {
      s = db.commit(seq, edit);
    } catch (e) {
      retry = save;
      dialog(
        copy(
          "存档保护",
          "进度暂未保存",
          e instanceof Error ? e.message : "请检查存储空间",
        ) +
          btn("retry", "重试保存", "action") +
          btn("reload", "重新载入已保存进度"),
      );
      return;
    }
    retry = undefined;
    dialog("");
    done();
  }
  save();
}
function notice(text: string) {
  if (text === previous) return;
  previous = text;
  hint.textContent = "";
  if (text) {
    const b = document.createElement("b");
    b.textContent = text;
    hint.append(b);
  }
}
function reset() {
  yaw = isBoss(id) ? (id === "caldera" ? -0.884 : -1.083) : samples[id].yaw;
  pitch = isBoss(id) ? 0.057 : samples[id].pitch;
  zoom = 1;
  spin = false;
}
function animate(action: string) {
  mode = action;
  stamp = time;
  if (page === "gallery" || page === "detail" || page === "reveal")
    notice(compare ? "三维实机 · 拖动转面" : "拖动转面 · 轻触互动");
  if (action === "touch" || action === "skill") call(id);
}
function drawPanel() {
  header.innerHTML = bar(s, page, replay);
  panel.dataset.screen = page;
  const content =
    page === "mix"
      ? mix(s, id)
      : page === "lab"
        ? lab(s)
        : page === "shell"
          ? copy("造物机启动", "里面有动静！", "正在记录第一声心跳。")
          : page === "reveal"
            ? reveal(s)
            : page === "gallery"
              ? gallery(id, compare, spin)
              : page === "book"
                ? book(s)
                : page === "detail"
                  ? detail(s, id)
                  : page === "match"
                    ? match(s, arena)
                    : page === "fight"
                      ? fightControls
                      : report(s);
  panel.innerHTML =
    (page === "fight" || (page === "gallery" && compare) ? "" : brand) +
    content;
  panel.scrollTop = 0;
}
function show(next: Screen, who?: Id) {
  page = next;
  drag = undefined;
  compare = false;
  if (who) id = who;
  if (page === "mix") id = base.find((v) => !s.book[v]) || base[0];
  if (page === "match")
    arena =
      s.book.caldera && !s.book.eclipse
        ? "eclipse"
        : s.wild && !s.book.caldera
          ? "caldera"
          : "wild";
  if (page === "fight" || page === "match" || page === "report")
    id = arena === "wild" ? s.team[0] : arena;
  scene.className =
    ["gallery", "detail", "report", "match", "fight"].includes(page) &&
    isBoss(id)
      ? id
      : "lab";
  reset();
  animate(
    ["reveal", "gallery", "detail", "report"].includes(page) ? "entry" : "",
  );
  drawPanel();
  notice(
    ["detail", "gallery", "reveal"].includes(page)
      ? "拖动转面 · 轻触互动"
      : page === "lab"
        ? "轻触伙伴查看档案"
        : page === "mix"
          ? "选择一组素材 · 融合消耗 1 颗蛋"
          : "",
  );
}
function restore() {
  const p = s.pending;
  if (p?.type === "battle") {
    arena = p.record.match;
    show("report");
  } else if (p) show("reveal", p.id);
  else show(s.team.length === 3 ? "lab" : "mix");
}
function play(record?: RecordInput) {
  replay = !!record;
  fight = new Fight(
    record || {
      team: [...s.team],
      version: 1,
      match: arena,
      seed: random(),
      taps: [],
    },
    replay,
  );
  paused = false;
  lastNote = "";
  show("fight");
  started = performance.now();
}
function pause() {
  if (page !== "fight" || paused || retry) return;
  paused = true;
  held = performance.now() - started;
  dialog(
    copy("调查暂停", "休息一下", "倒计时和技能判定都已暂停。") +
      btn("resume", "继续", "action") +
      btn("leave", replay ? "退出回放" : "放弃本局，不结算"),
  );
}
function advance(now: number) {
  if (!fight || paused || retry || page !== "fight") return;
  fight.advance(now - started);
  if (fight.finished) {
    const f = fight;
    fight = undefined;
    if (replay) {
      replay = false;
      show("report");
      return;
    }
    const date = Date.now();
    change(
      (n) => settle(n, f.record, f.won, date),
      () => {
        if (f.won) chime();
        show("report");
      },
    );
  }
}
function step(now: number) {
  const dt = last ? Math.max(0, Math.min(0.07, (now - last) / 1000)) : 0;
  last = now;
  if (paused || document.hidden || retry) {
    requestAnimationFrame(step);
    return;
  }
  time += dt;
  advance(now);
  if (spin && !drag) yaw += dt * 0.72;
  view.clear(time);
  const age = time - stamp,
    p = s.pending;
  if (page === "fight" && fight) {
    const msg = view.battle(fight, s, replay);
    notice(msg);
    if (fight.feedback !== lastNote) {
      lastNote = fight.feedback;
      if (lastNote) tap();
    }
  } else if (page === "mix" || page === "shell") {
    view.machine(page === "mix" ? -1 : age, yaw);
    if (page === "shell" && age > 1.34) {
      if (mode !== "break") {
        breakShell();
        mode = "break";
      }
      if (age > 1.82) show("reveal");
    }
  } else if (
    page === "lab" ||
    page === "book" ||
    (page === "match" && arena === "wild")
  )
    view.lab(s);
  else {
    const star =
      page === "reveal" && p?.type === "hatch" ? p.star : s.book[id]?.star || 1;
    view.model(id, star, yaw, pitch, zoom, age, mode, compare);
    if (mode === "skill" && age > 2.2) animate("");
  }
  requestAnimationFrame(step);
}
function action(a: string) {
  if (a === "reload") {
    location.reload();
    return;
  }
  if (a === "retry") {
    retry?.();
    return;
  }
  if (a === "mute") {
    mute();
    header.innerHTML = bar(s, page, replay);
    return;
  }
  if (a === "pause") {
    pause();
    return;
  }
  if (a === "resume" || a === "leave") {
    dialog("");
    paused = false;
    if (a === "resume") {
      started = performance.now() - held;
      return;
    }
    fight = undefined;
    show(replay ? "report" : "match");
    replay = false;
    return;
  }
  if (page === "fight") return;
  if (a === "gallery") {
    from = page;
    show("gallery", "caldera");
  } else if (a === "back")
    show(page === "gallery" ? from : page === "detail" ? returnTo : "lab");
  else if (a === "skip" && page === "shell") show("reveal");
  else if (a === "mix" || a === "book" || a === "lab" || a === "match") show(a);
  else if (a.startsWith("pick-")) {
    id = a.slice(5) as Id;
    drawPanel();
  } else if (a.startsWith("look-")) {
    returnTo = page;
    show("detail", a.slice(5) as Id);
  } else if (a.startsWith("show-")) {
    const paper = compare;
    show("gallery", a.slice(5) as Id);
    if (paper) action("compare");
  } else if (a.startsWith("arena-")) {
    arena = a.slice(6) as Match;
    id = arena === "wild" ? s.team[0] : arena;
    scene.className = arena === "wild" ? "lab" : arena;
    reset();
    animate("");
    drawPanel();
  } else if (a === "hatch" && page === "mix") {
    if (!s.eggs) {
      show("match");
      return;
    }
    const draw = random() / 4294967296,
      now = Date.now();
    change(
      (n) => hatch(n, id, draw, now),
      () => show("shell"),
    );
  } else if (a === "compare") {
    compare = !compare;
    scene.className = compare ? "paper" : id;
    reset();
    animate("");
    drawPanel();
  } else if (a === "spin") {
    spin = !spin;
    drawPanel();
  } else if (a === "reset") {
    reset();
    animate("");
    drawPanel();
  } else if (a === "entry" || a === "touch" || a === "skill") {
    if (a === "entry") {
      reset();
      drawPanel();
    }
    animate(a);
    if (a === "skill") notice(info(id).move);
  } else if (a === "next" || a === "again") {
    change(
      (n) => delete n.pending,
      () => {
        if (a === "again") play();
        else restore();
      },
    );
  } else if (a === "start") play();
  else if (a === "replay" && s.pending?.type === "battle")
    play(s.pending.record);
  else if (a === "like")
    change((n) => (n.book[id]!.liked = !n.book[id]!.liked), drawPanel);
  else if (a === "deploy" || a === "recruit") {
    if (!isBoss(id)) return;
    const boss = id;
    change(
      (n) => {
        deploy(n, n.team.includes(boss) ? undefined : boss);
        delete n.pending;
      },
      () => show("lab"),
    );
  }
}
document.addEventListener("click", (e) => {
  const btn = (e.target as Element).closest("button");
  if (!btn?.dataset.do || (!aside.hidden && !aside.contains(btn))) return;
  unlock();
  tap();
  action(btn.dataset.do);
});
function press(now: number) {
  if (page !== "fight" || paused || replay || retry) return;
  advance(now);
  if (fight?.cue) {
    fight.press(now - started);
    tap();
  }
}
panel.addEventListener("pointerdown", (e) => {
  if ((e.target as Element).closest("#pad") && e.isPrimary && e.button === 0)
    press(e.timeStamp);
});
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Space" && page === "fight" && !paused) {
    e.preventDefault();
    press(e.timeStamp);
  }
  if (e.code === "Escape" && page === "fight") pause();
});
canvas.addEventListener("pointerdown", (e) => {
  if (e.button || drag || page === "fight" || !aside.hidden) return;
  drag = { x: e.clientX, y: e.clientY, a: yaw, b: pitch, n: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (drag?.n !== e.pointerId) return;
  yaw = drag.a + (e.clientX - drag.x) * 0.013;
  pitch = Math.max(
    -0.48,
    Math.min(0.63, drag.b + (e.clientY - drag.y) * 0.008),
  );
});
canvas.addEventListener("pointerup", (e) => {
  if (drag?.n !== e.pointerId) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) {
    unlock();
    if (page === "lab") {
      const rect = canvas.getBoundingClientRect();
      const item = view.places.find(
        (p) =>
          Math.hypot(e.clientX - rect.left - p.x, e.clientY - rect.top - p.y) <
          p.r,
      );
      if (item) {
        returnTo = "lab";
        show("detail", item.id);
      }
    } else if (["gallery", "detail", "reveal"].includes(page)) animate("touch");
  }
  drag = undefined;
});
canvas.addEventListener("lostpointercapture", () => (drag = undefined));
canvas.addEventListener(
  "wheel",
  (e) => {
    if (page === "gallery" || page === "detail") {
      e.preventDefault();
      zoom = Math.max(0.72, Math.min(1.56, zoom - e.deltaY * 0.001));
    }
  },
  { passive: false },
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
  last = 0;
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  pause();
  blocked("图形上下文中断，请重新载入。");
});
try {
  view = stage();
  try {
    db = journal(localStorage);
    s = db.read();
    restore();
    requestAnimationFrame(step);
  } catch {
    blocked("无法读取本地进度，未覆盖存档。请检查浏览器的本地存储权限。");
  }
} catch {
  blocked("需要支持 WebGL 的浏览器和硬件加速。");
}
