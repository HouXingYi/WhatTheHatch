// Bundled only in the optional art review build. Never reads or writes the player's storage.
import { cards } from "../content";
import { fresh, type StoragePort } from "./progress";
import { btn } from "./ui";
import { card, isBoss } from "./catalog";
export function exhibition(): StoragePort {
  const temp = new Map<string, string>();
  const state = fresh();
  state.team = ["croc-phone", "octo-umbrella", "clock-panda"];
  state.seq = 2;
  state.eggs = 99;
  state.nickname = "美术鉴赏";
  for (const c of cards)
    state.book[c.id] = {
      star: c.gate ? 5 : 1,
      liked: false,
      games: 0,
      wins: 0,
      count: 1,
      found: Date.now(),
    };
  const initial = JSON.stringify(state);
  return {
    read: async (k) => temp.get(k) ?? (k.endsWith("0") ? initial : null),
    write: async (k, data) => {
      temp.set(k, data);
    },
  };
}
export function samples(id: string, star: number) {
  const i = cards.indexOf(card(id));
  const turn = (d: number, label: string) =>
    btn("turn:" + cards[(i + cards.length + d) % cards.length].id, label);
  return (
    '<div class="samples">' +
    turn(-1, "‹") +
    (isBoss(id)
      ? btn("guide:" + id, "去挑战", "sea")
      : [1, 2, 3, 4, 5]
          .map((n) => btn("rank:" + n, n + "★", star === n ? "selected" : ""))
          .join("")) +
    turn(1, "›") +
    "</div>"
  );
}
