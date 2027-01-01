import type { Run } from "./expedition";

export type AimMode = "manual" | "pursuit";
export type Gunnery = {
  manual: number;
  manualHits: number;
  pursuit: number;
  pursuitHits: number;
  damage: number;
};

export function emptyGunnery(): Gunnery {
  return { manual: 0, manualHits: 0, pursuit: 0, pursuitHits: 0, damage: 0 };
}

export type Leg = Gunnery & {
  tech: Run["tech"];
  shadow: boolean;
  name: string;
};
export type Attempt = { legs: Leg[]; score: number };

export function totals(legs: Leg[]) {
  const sum = emptyGunnery();
  for (const leg of legs) {
    sum.manual += leg.manual;
    sum.manualHits += leg.manualHits;
    sum.pursuit += leg.pursuit;
    sum.pursuitHits += leg.pursuitHits;
    sum.damage += leg.damage;
  }
  return sum;
}
