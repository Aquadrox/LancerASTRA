import type { Legacy, Run, Sector } from "./expedition";
import { premium } from "./pax";
import { insurance } from "./talents";

// Ordinal warning for comparing cards, never a probability of survival.
// Use only visible information, including challenges selected before departure.
export function threat(sector: Sector, hull: number) {
  const { level, boss, elite, shadow, manta, nadir } = sector;
  return Math.min(
    5,
    1 +
      Number(level >= 2) +
      Number(boss) +
      Number(level === 4) * 2 +
      Number(!!elite) +
      Number(!!shadow) +
      Number(!!manta) +
      Number(!!nadir) * 2 +
      Number(hull <= 35),
  );
}

// Compare cashing out now with losing the ship on the next jump.
// The insurance only pays on earned sector rewards, not salvage or Pax's fee.
export function stakes(run: Run, bank: Legacy) {
  const fee = premium(run, bank);
  const extract = run.cargo + fee + (run.salvage ?? 0);
  const insured = Math.floor((run.cargo * insurance(bank)) / 100);
  return { extract, insured, fee, atRisk: extract - insured };
}
