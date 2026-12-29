import type { Kind } from "./profiles";
import { gradeNames, rankFor } from "./timing";

// Pure display state. The input adapter owns the time source and accepted taps.
interface Prompt {
  kind: Kind;
  level: number;
  cut: number[];
  target: number;
  limit: number;
  ms: number;
  n: number;
  rank: number;
  match?: boolean;
  scale?: number;
  sounded?: boolean;
  painted?: number;
}

export function createMeter(
  $: (id: string) => HTMLElement,
  sound: (id: string) => void,
  textAt: (e: HTMLElement, v: string) => void,
) {
  const pad = $("actionPad"),
    meter = $("meter"),
    rail = $("track");
  function setupTrack(qte: Prompt) {
    const { kind, cut, target, limit } = qte;
    const cells = [],
      marks = [];
    if (kind === "mash") {
      for (let i = 1; i <= cut[3]; i++)
        cells.push(
          '<i class="part rank' + rankFor(kind, i, qte.level) + '"></i>',
        );
      cut.forEach((v, i) =>
        marks.push(
          '<span class="rank' +
            (i + 1) +
            '" style="left:' +
            ((v - 0.5) * 100) / cut[3] +
            '%">' +
            v +
            " " +
            gradeNames[i + 1] +
            "</span>",
        ),
      );
    } else if (kind === "ring") {
      const x = (target / limit) * 100;
      cut.forEach((v, i) =>
        cells.push(
          '<i class="zone rank' +
            (i + 1) +
            '" style="left:' +
            ((target - v) / limit) * 100 +
            "%;width:" +
            ((2 * v) / limit) * 100 +
            '%"></i>',
        ),
      );
      marks.push('<span style="left:' + x + '%">完美</span>');
    } else {
      for (let i = 3; i >= 0; i--)
        cells.push(
          '<i class="zone rank' +
            (i + 1) +
            '" style="left:0;width:' +
            (cut[i] / cut[0]) * 100 +
            "%;z-index:" +
            i +
            '"></i>',
        );
      marks.push(
        '<span style="left:0">完美</span><span style="left:100%">落空</span>',
      );
    }
    rail.innerHTML = cells.join("");
    $("marks").innerHTML = marks.join("");
    meter.style.setProperty("--pointer", "0%");
    pad.dataset.rank = "0";
  }
  function paintPrompt(qte: Prompt) {
    const q = qte,
      { ms, kind, n, limit: duration, target, level, cut } = q;
    const d = ms - target,
      dist = Math.abs(d),
      quick = kind === "quick",
      mash = kind === "mash";
    const active = quick ? d >= 0 : kind === "ring" && dist <= cut[3];
    const rank = rankFor(kind, mash ? n : quick ? d : dist, level);
    if (active && !q.sounded) {
      sound("opportunity");
      q.sounded = true;
    }
    if (mash && q.painted !== n) {
      if (rank !== q.rank && rank >= 2) sound("tier");
      if (n) rail.children[n - 1].classList.add("on");
      q.painted = n;
    }
    q.rank = rank;
    q.match = active;
    q.scale = kind === "ring" ? 1 + (target - ms) * 0.00058 : 1;
    pad.classList.toggle("match", active);
    pad.classList.toggle("wait", quick && d < 0);
    pad.dataset.rank = String(rank);
    $("countdown").style.transform =
      "scaleX(" + Math.max(0, 1 - ms / duration) + ")";
    meter.style.setProperty(
      "--pointer",
      (quick ? Math.max(0, d / cut[0]) : ms / duration) * 100 + "%",
    );
    let line, read;
    if (mash) {
      line = n
        ? gradeNames[rank] + " · 再点 " + (cut[rank] - n) + " 下升档"
        : "连点！越快越强";
      read = n + "/" + cut[3];
    } else if (quick) {
      line = d < 0 ? "等变绿再点" : "现在点！";
      read = d < 0 ? "等绿灯" : gradeNames[rank];
    } else {
      line = active ? "现在点！" : d > 0 ? "快点！" : "两圈重合时点";
      read = rank ? gradeNames[rank] : "瞄准";
    }
    textAt($("actionLine"), line);
    textAt($("reading"), read);
    textAt(
      $("seconds"),
      quick && d < 0 ? "准备" : ((duration - ms) / 1000).toFixed(1) + "s",
    );
  }
  return { setupTrack, paintPrompt };
}
