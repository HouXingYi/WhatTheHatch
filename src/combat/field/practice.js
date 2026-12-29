// Fixed starting positions for a short demonstration. No scripted hits,
// knockouts or stat boosts: the live move and the contact solver take over.
import { all } from "../roster";
import { game, begin } from "./physics";

const at = (n, x, y, cd = 0.65, extras) => ({ n, x, y, cd, ...extras });
const cast = (x, y) => ({ x, y, cd: 5 });

// A setup, one or more opponents, and sometimes a teammate to help.
// Keep the opening sightline clear so players see where the momentum goes.
const originals = [
  [cast(0, 10), [at(5, -102, -52), at(1, 101, -32), at(7, -15, 122)]],
  [cast(-36, 8), [at(5, 113, 8), at(7, -126, 141), at(10, 17, -146)]],
  [cast(-219, 18), [at(5, -92, 99), at(7, 40, -120), at(8, 133, 42)]],
  [cast(-21, 35), [at(5, 164, 82), at(10, -163, -76), at(7, 69, -135)]],
  [cast(-77, 180), [at(5, 16, 37), at(2, 100, -92), at(8, -152, -93)]],
  [cast(-112, 108), [at(2, 94, 0), at(1, -67, -148), at(6, 76, 157)]],
  [cast(0, 20), [at(5, -88, 14), at(2, 100, 35), at(10, 13, -101)]],
  [cast(-155, -13), [at(1, 12, -44), at(9, 88, 123), at(2, -83, 125)]],
  [cast(-72, 32), [at(5, 78, -27, 2)]],
  [cast(29, 31), [at(4, -148, 4, 0.12), at(5, 132, -63, 0.24)]],
  [
    cast(-160, 158),
    [at(1, 21, -65, 0.98), at(5, 116, -32, 0.78), at(2, 44, 48, 1)],
  ],
  [cast(24, -102), [at(5, -198, 166, 2)]],
  [
    cast(15, 67),
    [at(4, -128, -25, 0.25), at(7, 145, -32, 0.25)],
    at(5, -5, -175, 4),
  ],
  [cast(-80, 70), [at(9, 157, -187, 4)], at(5, 61, 40, 3, { hp: 52 })],
  [
    cast(110, -30),
    [at(6, -188, -140, 4)],
    at(5, 206, 35, 3, { vx: 510, vy: 28, drive: 0.4 }),
  ],
  [cast(-147, 81), [at(2, 68, -16, 2)], at(4, -48, 21, 0.56)],
  [cast(-37, -66), [at(5, -5, 56, 1.5)]],
  [cast(-64, 38), [at(1, 73, -8, 1.4, { hp: 47 })]],
];

const labels = [
  "八条腿旋转，擦到谁就把谁甩开",
  "糖浆先砸人，再粘住经过的脚",
  "飞起来避撞，收伞落地震开一圈",
  "触手只拉对手，谁重谁占便宜",
  "短腿连续冲刺，顶着对手往外跑",
  "压耳弹出，落地再换方向",
  "越吃越大，肚皮也能挤人",
  "毛球越撞越弹，碰到边线还能回来",
  "翻盖夹住对手，左右甩完再松口",
  "趴下顶住，睡醒再伸个懒腰",
  "看准影子，落地砸伤一群",
  "越过伙伴，抓前方最远的对手",
  "铜铃招客，把普通冲撞引向自己",
  "尾巴接通，给受伤的伙伴补血",
  "抱紧往外滑的同伴，一起刹车",
  "雷云给伙伴下一次冲撞加速",
  "钳子一拧，脚下打滑的先飞",
  "先退两步，再扑向前方",
];

// Layouts use active partners when the move protects, carries or heals.
// Each tuple has a different approach line. Velocities are actual physics inputs.
const runner = (x, y, vx, vy, id = 5) =>
  at(id, x, y, 0.8, { vx, vy, drive: 0.29 });
const patient = (x, y, n = 4) => at(n, x, y, 0.8, { hp: 58 });
const setups = {
  2: [
    cast(0, 54),
    [runner(42, -176, -69, 524), at(9, -172, -77)],
    at(5, 4, 166),
  ],
  3: [cast(25, 90), [runner(27, -154, 0, 534, 4)], at(5, -75, 137)],
  4: [cast(-140, 12), [at(1, 48, -30), at(5, 154, 13), at(9, 222, 95)]],
  5: [cast(-6, 2), [at(9, -79, 46), at(5, 83, 43), at(0, 28, -88)]],
  6: [cast(8, 16), [at(9, 73, -116)], runner(-173, 51, -471, 52, 4)],
  7: [cast(-120, 45), [runner(80, -132, -11, 429, 5)], patient(78, 64)],
  9: [cast(-97, 115), [at(7, 106, -83)], at(5, 39, 32, 1.55)],
  11: [cast(-69, 98), [runner(82, -140, -331, 484), at(0, -162, -64)]],
  12: [cast(-98, 69), [at(2, 17, -67), at(9, 70, 54), at(1, -79, -148)]],
  13: [cast(2, 51), [runner(27, -160, -60, 593, 4)], at(1, -19, 147)],
  14: [cast(-72, 18), [runner(157, -44, -534, 148, 4)]],
  15: [cast(108, 49), [at(7, -81, -35)], runner(232, 81, 104, 38, 4)],
  16: [cast(0, 115), [runner(18, -126, -51, 458, 7), at(4, 167, -69)]],
  17: [cast(-30, 44), [runner(-199, 80, 421, -65, 4), at(9, 104, -101)]],
  18: [cast(-105, 68), [at(17, 105, -126)], runner(207, 25, 307, 33, 4)],
  19: [cast(107, 101), [runner(-64, -167, 0, 546, 5)], patient(-65, 61)],
  20: [
    { ...cast(-163, 48), vx: 78, vy: -31 },
    [at(1, 79, 21), at(9, 16, -103), at(5, -50, 97)],
  ],
  25: [cast(-135, 11), [at(9, 29, 25), at(2, 175, 9)]],
  26: [cast(-58, 42), [at(6, 63, 56), at(17, 14, -45)]],
  27: [cast(-119, 98), [at(3, 38, -56), at(4, 3, -128), at(9, 99, 42)]],
  28: [cast(-163, 53), [at(1, 55, 5), at(9, 88, -126)]],
  29: [cast(-68, 8), [at(7, 41, -26)]],
  33: [cast(0, 23), [at(1, 95, 68), at(6, -136, 1)]],
  34: [cast(-127, 26), [at(7, 61, -37), at(9, 195, -83)]],
  35: [cast(-129, 17), [at(4, 40, -54), at(10, 40, 85)]],
  36: [cast(-43, 18), [at(1, 167, -100)], patient(-143, 67, 5)],
  37: [cast(0, 112), [at(9, -41, 13), at(1, 77, -16), at(5, -145, 24)]],
  38: [cast(-64, 16), [at(5, 44, 4)]],
  41: [cast(-79, 13), [runner(84, -31, -262, 72)]],
  42: [cast(-65, 37), [at(7, 37, -104)], runner(206, 3, 188, -11, 4)],
  43: [cast(0, 84), [at(9, -94, -24), at(5, 33, -20), at(12, 141, 34)]],
  44: [cast(31, 13), [at(4, 116, -96)], runner(-154, 44, -457, 29, 5)],
  45: [cast(-134, 52), [at(9, 35, -18, 3), at(1, 98, 52)]],
  46: [cast(3, 14), [at(15, 114, 12), at(5, -108, 26), at(1, -23, -127)]],
  48: [cast(-107, 58), [runner(45, -146, -22, 495, 4)], patient(37, 42, 6)],
  49: [cast(-125, 22), [at(1, -4, -32), at(6, 64, 67), at(5, 44, -133)]],
  50: [cast(0, 34), [runner(11, -165, -20, 514, 4)]],
  51: [cast(-126, 43), [at(1, -18, 8), at(2, 68, -21)]],
  52: [cast(-153, 47), [at(9, -7, 24, 3)]],
  53: [cast(-107, 18), [at(2, 52, -97), at(9, 74, 114), at(1, 161, 152)]],
  54: [cast(0, 68), [runner(50, -114, -98, 397, 7)], at(1, -97, 137)],
  55: [cast(-114, 14), [at(9, 1, 29), at(1, 23, -66), at(5, 103, 15)]],
  56: [cast(84, 86), [at(3, -86, -105), at(9, 133, -122)], patient(-83, 69, 5)],
  59: [cast(1, 111), [runner(-73, -46, -243, 0), runner(63, -48, 243, 0, 4)]],
  61: [cast(-121, 17), [at(1, 8, -8), at(5, -45, -111)]],
  62: [cast(-165, 58), [at(9, 89, -23), at(7, 164, 64)]],
  64: [
    cast(0, 72),
    [at(9, -75, -95), at(5, 105, -99)],
    patient(94, 66, 1),
    patient(-126, 57, 4),
  ],
  65: [cast(141, -62), [at(7, -75, -102)], runner(114, 65, 181, 37, 1)],
  66: [cast(-154, 15), [at(7, 38, -48), at(5, 26, 64), at(9, 139, 7)]],
  67: [cast(3, 18), [at(1, 102, 41), at(2, -42, -103), at(10, -126, 61)]],
  68: [cast(-59, 15), [runner(84, -2, -376, 39, 9)]],
  69: [{ ...cast(-13, 25), vx: 249 }, [runner(-169, 36, 419, -15, 4)]],
  70: [cast(65, 51), [runner(-131, -39, 419, 194, 4)]],
  71: [
    cast(-6, 59),
    [at(5, -76, -46, 0.22), at(9, 99, 57, 0.26), at(1, 57, -103, 0.38)],
  ],
  72: [cast(-43, 52), [at(1, 67, 19), at(2, -6, -43), at(7, 82, -96)]],
  73: [cast(-121, 49), [at(9, 49, -10, 4)]],
  74: [cast(-54, 69), [runner(84, -158, 34, 465, 4)], patient(76, 53, 5)],
  76: [
    cast(5, 53),
    [at(4, 28, -96, 0.19), at(1, -171, -79)],
    patient(-90, 82, 5),
  ],
  77: [cast(-132, 89), [at(9, 72, 29, 3), at(1, 109, -63, 2), at(7, -3, -62)]],
  78: [cast(-116, 99), [at(7, 51, -6), at(9, 37, -116), at(4, 129, 67)]],
  79: [cast(-142, 54), [at(9, 24, -16), at(1, 117, -73)]],
  80: [cast(0, 27), [at(7, -115, 27), at(1, 67, -98), at(10, 119, 32)]],
};
const scenes = all.map((c) => originals[c.n] || setups[c.slot]);
export const captions = all.map((c) => labels[c.n] || c.move + " · " + c.short);

export function practice(n, emit) {
  const [hero, foes, mate, second] = scenes[n];
  const initial = [hero, mate, second, ...foes];
  const w = game(
    [n, mate?.n ?? 0, second?.n ?? 1],
    [foes[0].n, foes[1]?.n ?? 2, foes[2]?.n ?? 3],
    0x57f1 + 71 * n,
    emit,
  );
  // No second ultimate or off-screen participants in the showcase.
  w.botAt = Infinity;
  for (const [i, p] of w.pets.entries()) {
    const start = initial[i];
    if (!start) {
      p.dead = true;
      p.time = -10;
      continue;
    }
    const { n: actorId, ...pose } = start;
    Object.assign(p, { vx: 0, vy: 0, ...pose });
    p.stress = 100 * (1 - p.hp / p.s.hp);
    const other = i < 3 ? foes[0] : hero;
    p.face = Math.atan2(other.y - p.y, other.x - p.x);
  }
  const p = w.pets[0];
  w.energy = 1;
  w.chance = { p, at: 0, end: 2.75 };
  begin(w, p);
  return w;
}
