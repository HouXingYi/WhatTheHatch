import type { Source } from "./catalog";
type Glyph = [string, string, string, string];
const faces: Record<Source, Glyph> = {
  croc: [
    "#98d953",
    "#eaff9e",
    "M9 28C2 11 10 7 19 15Q25 4 31 17L38 22Q46 22 44 34Q42 43 18 41Q4 40 9 28Z",
    "M9 28Q18 31 27 29T44 31Q40 43 18 41Q8 40 9 28Z",
  ],
  octo: [
    "#ff7982",
    "#ffcba6",
    "M9 27Q1 32 6 38Q10 43 15 37Q19 46 24 39Q31 45 34 37Q44 43 44 32L39 27C45 -1 3 -1 9 27Z",
    "M24 24a6 5 0 1 0 .01 0Z",
  ],
  whale: [
    "#56adee",
    "#dfedff",
    "M3 28C6 9 24 5 34 22Q41 12 46 20L41 26Q48 31 41 33L34 30Q26 44 9 38Q3 36 3 28Z",
    "M4 29Q21 32 33 26Q26 43 9 38Q3 36 4 29Z",
  ],
  panda: [
    "#fff8e7",
    "#302947",
    "M11 21C-1 9 13 1 19 12L28 12C39 0 49 13 38 21Q50 42 24 42Q0 42 11 21Z",
    "M9 20C0 9 13 3 17 12L9 20M30 12Q42 2 41 15L38 20Z",
  ],
  rex: [
    "#ff9262",
    "#fff5c9",
    "M5 25Q0 3 26 9Q44 8 44 24L29 29L41 34Q33 48 11 39Z",
    "M14 26L44 24L37 32L30 26L25 33Z",
  ],
  cat: [
    "#ffb854",
    "#fff2de",
    "M7 24L7 6L19 14L29 14L41 6L41 24Q49 42 24 42Q0 42 7 24Z",
    "M24 26Q36 26 35 39Q24 45 13 39Q13 26 24 26Z",
  ],
  crab: [
    "#ff6b4d",
    "#ffb060",
    "M11 27Q-4 19 6 7L10 13L16 7Q20 17 15 24L33 24Q28 14 32 7L38 13L42 7Q52 19 37 27Q43 41 24 41Q5 41 11 27Z",
    "M10 29Q24 17 38 29Q34 42 24 41Q14 42 10 29Z",
  ],
  bunny: [
    "#fffaf1",
    "#ff9aa1",
    "M13 21C1 0 17 -4 21 18L27 18C30 -4 47 0 35 21Q52 42 24 42Q-4 42 13 21Z",
    "M14 9L17 17M34 9L31 17",
  ],
  phone: [
    "#425c8d",
    "#9cfff5",
    "M10 8Q10 4 16 4H32Q38 4 38 10V38Q38 44 32 44H16Q10 44 10 38Z",
    "M15 10H33V34H15ZM22 39H26",
  ],
  umbrella: [
    "#ff645f",
    "#fff6dc",
    "M24 4V9M4 27Q5 10 24 9Q43 10 44 27L35 24L24 27L13 24Z",
    "M13 24Q15 13 24 9L24 27ZM24 27V39Q19 47 16 38",
  ],
  clock: [
    "#ff9c4d",
    "#fff4c4",
    "M11 22C-4 16 9 -1 19 11H29C39 -1 52 16 37 22V35L40 41H34L30 37H18L14 41H8L11 35Z",
    "M24 9a16 16 0 1 0 .01 0ZM24 14V25L31 29",
  ],
  cream: [
    "#e9a35b",
    "#ffabc1",
    "M10 19H38L24 45Z",
    "M7 22Q7 15 12 15Q10 5 24 4Q34 5 36 15Q43 16 40 25Q37 31 29 26Q23 33 17 26Q9 30 7 22Z",
  ],
  bolt: [
    "#ffbe23",
    "#fff897",
    "M25 3L6 29H20L17 45L42 17H28L33 3Z",
    "M26 11L16 23H24",
  ],
  cloud: [
    "#8bdcff",
    "#fcfcff",
    "M16 18V37L11 42M26 21V43M36 22V38",
    "M8 31C-1 27 3 13 12 15C13 1 33 1 34 15C48 10 51 33 38 32Z",
  ],
};
export function material(id: Source) {
  const [base, accent, shape, detail] = faces[id];
  const [x, y] =
    id === "croc"
      ? [18, 20]
      : id === "rex"
        ? [18, 18]
        : id === "whale"
          ? [12, 23]
          : id === "crab"
            ? [24, 27]
            : id === "octo"
              ? [24, 21]
              : [24, 25];
  const eyes = [
    "phone",
    "umbrella",
    "clock",
    "cream",
    "bolt",
    "cloud",
  ].includes(id)
    ? ""
    : [-1, 1]
        .map(
          (i) =>
            '<circle cx="' +
            (x + i * 6) +
            '" cy="' +
            y +
            '" r="' +
            (id === "panda" ? 4 : 2) +
            '" fill="#242643"/><circle cx="' +
            (x + i * 6 - 1) +
            '" cy="' +
            (y - 1) +
            '" r=".9" stroke="none" fill="white"/>',
        )
        .join("");
  return (
    '<svg class="token" viewBox="0 0 48 48" aria-hidden="true"><path d="' +
    shape +
    '" fill="' +
    base +
    '"/><path d="' +
    detail +
    '" fill="' +
    accent +
    '"/>' +
    eyes +
    "</svg>"
  );
}
const line = {
  on: "M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q6 7 0 14",
  off: "M2 9h4l6-5v16l-6-5H2zM16 9l6 6m0-6-6 6",
  back: "M19 12H5m7-7-7 7 7 7",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  egg: "M20 14a8 8 0 0 1-16 0C4 8 9 2 12 2s8 6 8 12ZM8 14l3 2 4-4",
  book: "M12 6Q8 2 2 5v15q6-3 10 0 4-3 10 0V5q-6-3-10 1v14",
  crown: "M4 16 2 6l6 4 4-7 4 7 6-4-2 10zM5 20h14",
  tune: "M3 6h6m4 0h8M3 12h12m4 0h2M3 18h2m4 0h12M9 4v4m6 2v4M7 16v4",
  change: "M3 8h17l-4-4m5 12H4l4 4",
  die: "M9 3h9q3 0 3 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4ZM7 7h.3m4.6 5h.3m4.6 5h.3",
  close: "M6 6l12 12M6 18 18 6",
  share: "M12 14V2m-4 4 4-4 4 4M5 10H3v11h18V10h-2",
  play: "M8 5v14l11-7z",
};
export const icon = (key: keyof typeof line) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  line[key] +
  '"/></svg>';
export const logo =
  '<div class="brand"><svg viewBox="0 0 48 48"><path fill="#ffd671" stroke-width="3" d="M42 28a18 17 0 1 1-36 0C6 15 16 3 24 3S42 15 42 28Z"/><path fill="#88ebd4" stroke-width="3" d="M5 27 16 32 24 24 32 32 43 27Q43 45 24 45T5 27Z"/><path stroke-width="4" d="M18 17v2m12-2v2"/></svg><div>孵了个啥<small>未发现物种研究所</small></div></div>';
