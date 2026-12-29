// Catalogue slots are permanent even if the researcher's roster is re-sorted.
// Deep, light and the projected long side of each animal on the 440px panel.
// Long snouts need considerably more room than round faces.
export const tones = {
  2: ["#11708c", "#7de495", 223],
  3: ["#a43323", "#f9c158", 219],
  4: ["#9c3480", "#ffad92", 217],
  5: ["#403789", "#bcda61", 218],
  6: ["#09736c", "#73e59d", 207],
  7: ["#983566", "#ff9a99", 184],
  9: ["#ab4529", "#ffcd6a", 184],
  11: ["#333b99", "#80aaff", 181],
  12: ["#2557a6", "#77e3fd", 182],
  13: ["#373b95", "#6edeee", 228],
  14: ["#1b4b9c", "#35d8e0", 215],
  15: ["#086997", "#78efee", 209],
  16: ["#3065ab", "#7cf1da", 218],
  17: ["#452278", "#a88df6", 226],
  18: ["#3468a7", "#94e8f3", 217],
  19: ["#236a5f", "#a0e68b", 185],
  20: ["#994266", "#ffb27d", 184],
  25: ["#1858a2", "#6ff2cd", 199],
  26: ["#b73436", "#ffb464", 206],
  27: ["#882a3a", "#ffb354", 191],
  28: ["#2f599f", "#92fde6", 198],
  29: ["#69359e", "#da94ec", 201],
  33: ["#9e3725", "#ffcc63", 188],
  34: ["#a63b64", "#ffad64", 187],
  35: ["#432481", "#a496ff", 191],
  36: ["#146e90", "#9beed8", 184],
  37: ["#3f379d", "#82bffa", 177],
  38: ["#b03a43", "#ffa66d", 178],
  41: ["#453195", "#c8a7ff", 182],
  42: ["#4d49a3", "#85eedf", 180],
  43: ["#99447d", "#fa94c8", 200],
  44: ["#157987", "#75f1e0", 193],
  45: ["#b24221", "#ffb85d", 200],
  46: ["#8b3e69", "#ff948e", 196],
  48: ["#473882", "#a7abfa", 202],
  49: ["#64378f", "#fe9681", 218],
  50: ["#086074", "#73d4dc", 215],
  51: ["#3f6543", "#bccd5d", 194],
  52: ["#ae3824", "#ffbe53", 220],
  53: ["#3e326b", "#b38597", 219],
  54: ["#793745", "#f69d57", 214],
  55: ["#b65422", "#ffc964", 217],
  56: ["#20275e", "#8572d9", 198],
  59: ["#b33254", "#fc9a71", 188],
  61: ["#553498", "#de9ad9", 198],
  62: ["#196857", "#89da8d", 234],
  64: ["#5560ab", "#72dfdf", 223],
  65: ["#164d74", "#8be3d8", 212],
  66: ["#292969", "#739ade", 216],
  67: ["#246545", "#c7e765", 205],
  68: ["#39476e", "#8bc5ee", 184],
  69: ["#a34a31", "#ffb36d", 193],
  70: ["#702f42", "#f69589", 186],
  71: ["#833b60", "#ffb881", 202],
  72: ["#9f2439", "#ff9063", 193],
  73: ["#975336", "#f6bf75", 200],
  74: ["#a6532f", "#ffc978", 194],
  76: ["#9a4d39", "#efb658", 184],
  77: ["#511534", "#f86627", 211],
  78: ["#132959", "#18bcb8", 204],
  79: ["#160c4a", "#7951b3", 213],
  80: ["#221248", "#b94843", 210],
};
const { abs, sin, cos, PI } = Math;
const sat = (t) => Math.min(1, Math.max(0, t));
const rise = (t) => 1 - (1 - sat(t)) ** 3;

// Motion follows the beat of the large prop. The same anticipation and impact
// play at the animal's actual location; the camera never changes its hitbox.
export function entry(slot, t) {
  const wind = sin(PI * sat(t / 0.67)),
    hit = rise((t - 0.5) * 4),
    bounce = sin(PI * sat((t - 0.51) * 2.35));
  const arc = sin(PI * t),
    trip = abs(sin(3 * PI * t)),
    nod = sin(21 * t);
  let yaw = 0.62 - 0.88 * rise(t * 2),
    roll = 0,
    bob = 0,
    stretch = 1,
    zoom = 1,
    action = 0.21 + 0.78 * arc;
  switch (slot) {
    case 2:
      yaw = -0.91 + 0.62 * wind;
      roll = 0.19 * wind - 0.29 * hit;
      stretch -= 0.18 * hit;
      bob = 12 * hit;
      break;
    case 3:
      yaw = 0.75 + 0.32 * nod;
      roll = 0.21 * nod;
      stretch -= 0.24 * hit;
      action = wind;
      break;
    case 4:
      bob = 9 * trip;
      roll = 0.21 - 0.43 * t;
      stretch += 0.1 * cos(6 * PI * t);
      yaw = -0.83 - 0.12 * trip;
      break;
    case 5:
      yaw = 0.2 + 0.61 * wind;
      roll = 0.08 * sin(70 * t) * hit;
      stretch += 0.18 * wind - 0.18 * bounce;
      action = 1 - hit;
      break;
    case 6:
      yaw = -0.37 - 0.46 * wind;
      roll = -0.22 * wind;
      stretch += 0.17 * arc;
      bob = -13 * bounce;
      break;
    case 7:
      yaw = 0.42 * sin(15 * t);
      roll = -0.22 * wind + 0.19 * bounce;
      stretch += 0.14 * trip;
      bob = 8 * hit;
      break;
    case 9:
      stretch += 0.09 * sin(16 * PI * t);
      roll = 0.14 * nod;
      bob = -11 * trip;
      zoom += 0.12 * hit;
      break;
    case 11:
      yaw = 0.23 * cos(18 * t);
      stretch += 0.22 * wind - 0.18 * hit;
      bob = 18 * hit;
      roll = 0.05 * sin(69 * t);
      break;
    case 12:
      yaw = -0.54 + 1.09 * t;
      stretch += 0.24 * wind - 0.17 * hit;
      bob = -19 * arc;
      zoom -= 0.12 * bounce;
      break;
    case 13:
      yaw = 0.74 - 0.49 * wind;
      stretch += 0.24 * wind - 0.15 * bounce;
      roll = 0.18 * hit;
      zoom += 0.11 * wind;
      break;
    case 14:
      yaw = 1.01 - 0.38 * sin(8 * t);
      roll = 0.3 * wind - 0.31 * hit;
      bob = 13 * wind - 15 * bounce;
      break;
    case 15:
      yaw = 0.92 * cos(4 * t);
      roll = 0.15 * sin(10 * t);
      stretch += 0.17 * bounce;
      bob = -18 * hit;
      break;
    case 16:
      yaw = -0.86 + 0.53 * wind;
      roll = -0.22 * wind + 0.36 * hit;
      bob = 19 * hit;
      zoom -= 0.09 * wind;
      break;
    case 17:
      yaw = 0.94 - 0.42 * t;
      stretch += 0.21 * bounce;
      roll = 0.1 * sin(44 * t) * hit;
      bob = 18 * bounce;
      break;
    case 18:
      yaw = -0.65 - 0.17 * arc;
      stretch += 0.17 * wind - 0.15 * hit;
      bob = 17 * hit;
      roll = -0.11 * hit;
      break;
    case 19:
      yaw = 0.18 * sin(t * 7);
      zoom += 0.19 * wind - 0.11 * bounce;
      bob = 7 * nod;
      action = hit;
      break;
    case 20:
      roll = 0.25 * cos(t * 8);
      stretch += 0.21 * cos(4 * PI * t);
      bob = -23 * abs(sin(2 * PI * t));
      break;
    case 25:
      yaw = 0.52 + 0.19 * trip;
      stretch -= 0.17 * trip;
      roll = -0.14 * trip;
      zoom += 0.125 * trip;
      break;
    case 26:
      yaw = -0.76 + 0.35 * trip;
      stretch += 0.18 * trip - 0.26 * hit;
      bob = 15 * hit;
      roll = 0.23 * hit;
      break;
    case 27:
      yaw = -0.33 * wind;
      stretch += 0.17 * hit;
      zoom += 0.05 * trip + 0.1 * bounce;
      action = hit;
      break;
    case 28:
      yaw = 0.81 - 0.28 * wind;
      roll = 0.31 - 0.52 * t;
      bob = 12 * sin(9 * t);
      stretch -= 0.16 * hit;
      break;
    case 29:
      yaw = -0.62 - 0.46 * wind + 1.5 * hit;
      roll = -0.19 * bounce;
      zoom += 0.23 * bounce;
      break;
    case 33:
      yaw = 0.55 + 2 * PI * rise(t * 1.21);
      roll = 0.14 * sin(PI * 2 * t);
      bob = 5 * trip;
      break;
    case 34:
      roll = -0.54 * wind + 2 * PI * hit;
      stretch += 0.17 * wind;
      zoom += 0.18 * hit;
      break;
    case 35:
      yaw = -0.42 * wind;
      stretch += 0.27 * wind - 0.2 * bounce;
      bob = 15 * hit;
      roll = 0.08 * nod;
      break;
    case 36:
      yaw = 0.3 * nod;
      roll = 0.22 * nod;
      bob = 11 * trip;
      stretch -= 0.11 * trip;
      action = trip;
      break;
    case 37:
      yaw = -0.12 + 0.96 * hit;
      stretch -= 0.18 * bounce;
      zoom += 0.08 * wind;
      roll = -0.15 * hit;
      break;
    case 38:
      yaw = 0.8 - 0.67 * hit;
      stretch += 0.21 * wind - 0.22 * hit;
      zoom += 0.23 * bounce;
      bob = 8 * hit;
      break;
    case 41:
      yaw = 0.25 * sin(13 * t);
      roll = 0.16 * sin(33 * t) * hit;
      stretch += 0.16 * bounce;
      bob = -17 * bounce;
      break;
    case 42:
      yaw = -0.57 + 0.68 * arc;
      roll = 0.18 * wind - 0.41 * bounce;
      stretch += 0.18 * bounce;
      bob = -14 * bounce;
      break;
    case 43:
      yaw = -0.22 * cos(8 * t);
      stretch += 0.08 * wind - 0.23 * hit;
      bob = 11 * bounce;
      zoom += 0.09 * bounce;
      break;
    case 44:
      yaw = 0.42 * arc;
      roll = 0.24 * cos(5 * t);
      bob = -15 * wind + 8 * bounce;
      stretch -= 0.15 * hit;
      break;
    case 45:
      yaw = 0.34 * cos(14 * t);
      stretch += 0.23 * (trip - 0.52);
      bob = -15 * trip;
      action = trip;
      break;
    case 46:
      yaw = -0.24 + 0.43 * t;
      stretch += 0.14 * trip;
      bob = -19 * arc;
      roll = 0.12 * nod;
      break;
    case 48:
      yaw = -0.33;
      roll = 0.22 + 0.21 * arc;
      stretch -= 0.16 * wind;
      bob = 12 * wind - 15 * bounce;
      break;
    case 49:
      yaw = -0.21;
      stretch -= 0.23 * wind;
      bob = 11 * wind;
      zoom += 0.18 * bounce;
      break;
    case 50:
      yaw = 0.76 + 0.43 * wind;
      roll = -0.11 * wind;
      stretch += 0.18 * hit;
      bob = -12 * hit;
      break;
    case 51:
      yaw = -0.82 + 0.14 * trip;
      stretch += 0.28 * trip;
      roll = 0.09 * nod;
      action = trip;
      break;
    case 52:
      yaw = 1.15;
      roll = -PI * 2 * rise((t - 0.19) * 1.42);
      bob = -23 * arc;
      zoom -= 0.14 * wind;
      break;
    case 53:
      yaw = 0.37 + 0.32 * wind;
      stretch -= 0.48 * wind;
      bob = 19 * wind - 21 * bounce;
      zoom += 0.25 * bounce;
      break;
    case 54:
      yaw = -0.32;
      stretch += 0.23 * wind - 0.17 * hit;
      roll = 0.08 * nod * hit;
      action = wind;
      break;
    case 55:
      yaw = 0.29 * sin(11 * t);
      bob = -13 * trip;
      roll = 0.26 * t;
      stretch += 0.12 * trip;
      break;
    case 56:
      yaw = 0.29 * cos(7 * t);
      zoom += 0.095 * wind;
      stretch += 0.21 * wind - 0.24 * hit;
      bob = 18 * hit;
      break;
    case 59:
      yaw = 0.43 * sin(17 * t);
      bob = -11 * abs(nod);
      roll = 0.2 * nod;
      stretch -= 0.19 * bounce;
      break;
    case 61:
      yaw = 0.24 * arc;
      roll = PI * rise(t * 2.5) + 0.43 * sin(11 * t);
      bob = -19 * wind + 7 * bounce;
      zoom -= 0.12 * arc;
      break;
    case 62:
      yaw = -0.88;
      roll = 0.13 * trip;
      stretch -= 0.13 * trip;
      bob = 13 * trip;
      zoom += 0.08 * hit;
      break;
    case 64:
      yaw = 0.47;
      roll = 0.17 * arc;
      stretch -= 0.23 * arc - 0.09 * sin(4 * PI * t);
      bob = 13 * arc;
      action = 0.12;
      break;
    case 65:
      yaw = 1.02 - 0.54 * hit;
      roll = -0.16 * wind + 0.15 * hit;
      bob = 5 * nod;
      zoom += 0.12 * hit;
      break;
    case 66:
      yaw = 0.65 - 0.81 * t;
      bob = -29 * abs(sin(2 * PI * t));
      roll = 0.33 * sin(4 * PI * t);
      break;
    case 67:
      yaw = 0.34 * cos(10 * t);
      stretch -= 0.13 * cos(4 * PI * t);
      bob = -14 * abs(sin(2 * PI * t));
      break;
    case 68:
      yaw = 0.31 * nod;
      stretch += 0.09 * trip;
      roll = -0.13 * nod;
      zoom += 0.15 * hit;
      break;
    case 69:
      yaw = 0.92 - 0.67 * hit;
      roll = 2 * PI * rise(t * 1.57);
      stretch -= 0.24 * bounce;
      bob = 13 * bounce;
      break;
    case 70:
      yaw = 0.18 * cos(8 * t);
      roll = 0.35 * wind - 0.52 * hit;
      stretch -= 0.17 * wind;
      bob = 11 * wind;
      break;
    case 71:
      yaw = 0.15 * trip;
      stretch += 0.26 * wind - 0.24 * hit;
      zoom += 0.18 * wind - 0.27 * hit;
      bob = 18 * hit;
      break;
    case 72:
      yaw = 0.19 * sin(16 * t);
      stretch -= 0.19 * trip;
      roll = -0.48 * rise((t - 0.69) * 4);
      bob = 6 * trip;
      break;
    case 73:
      yaw = -0.36;
      roll = -PI * rise((t - 0.26) * 2.5);
      bob = -21 * wind + 26 * hit;
      stretch -= 0.2 * bounce;
      break;
    case 74:
      yaw = 0.43 * sin(6 * t);
      roll = 0.11 * nod;
      bob = -7 * trip;
      zoom = 0.83 + 0.27 * t;
      break;
    case 76:
      yaw = 0.17 * sin(19 * t);
      stretch -= 0.33 * wind;
      bob = 21 * wind - 16 * bounce;
      zoom += 0.08 * hit;
      break;
    case 77:
      yaw = -1.18 + 0.56 * rise(t * 1.8);
      roll = -0.12 * wind + 0.06 * bounce;
      stretch += 0.11 * hit;
      zoom = 0.84 + 0.28 * t;
      bob = 12 * bounce;
      break;
    case 78:
      yaw = 0.92 - 0.45 * arc;
      roll = 0.12 * wind - 0.13 * hit;
      stretch -= 0.07 * wind;
      bob = 9 * wind - 16 * bounce;
      break;
    case 79:
      yaw = -0.54 + 0.97 * t;
      roll = 0.13 * sin(2 * PI * t);
      zoom = 0.79 + 0.48 * t;
      bob = -12 * wind + 7 * bounce;
      break;
    case 80:
      yaw = -1.12 + 0.65 * rise(t);
      zoom += 0.1 * bounce;
      roll = 0.06 * sin(4 * t);
      stretch += 0.08 * arc;
      break;
  }
  return {
    yaw,
    roll,
    bob,
    stretch,
    action,
    scale: zoom * (0.85 + 0.15 * rise(t * 5)),
  };
}
