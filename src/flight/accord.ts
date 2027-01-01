import type { Network } from "./atlas";

export type Side = "watch" | "rebels";
export type Accord = {
  side: Side;
  watch: number;
  rebels: number;
};
export const sides: Side[] = ["watch", "rebels"];
export const rival = (side: Side) => (side === "watch" ? "rebels" : "watch");
export const premium = (side: Side | undefined, route: Side) =>
  side === undefined ? 0 : side === route ? 40 : -20;

// Store only the actual swing. Undoing a capped gain must never take away
// pre-existing standing. Other missions can still change either rank.
export function pledge(n: Network, side: Side): Network {
  if (n.accord) return n;
  const watch = Math.max(
    -2,
    Math.min(10, n.watch + (side === "watch" ? 2 : -2)),
  );
  const rebels = Math.max(
    -2,
    Math.min(10, n.rebels + (side === "rebels" ? 2 : -2)),
  );
  return {
    ...n,
    watch,
    rebels,
    accord: { side, watch: watch - n.watch, rebels: rebels - n.rebels },
  };
}

export function reconcile(n: Network): Network {
  const a = n.accord;
  if (!a) return n;
  const restore = (side: Side) => Math.max(0, Math.min(10, n[side] - a[side]));
  return {
    ...n,
    accord: undefined,
    watch: restore("watch"),
    rebels: restore("rebels"),
    relief: Math.max(n.relief ?? 0, n.elapsed + 90),
    convoy: n.convoy && { ...n.convoy, intercepted: false },
  };
}
