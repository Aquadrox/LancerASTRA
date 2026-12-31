import type { Legacy, Run } from "./expedition";
import type { ShipState } from "./model";

export type Passage = 1 | 2;
export type Parcel = Passage | "saisi";
export const fee = (stage: Passage) => stage * 90;
export const stormDamage = 132;
export const scanSeconds = 3.6;
export const boundary = (stage: Passage) => (stage === 1 ? 42 : 62);
export function offer(run: Run, bank: Legacy): Passage | undefined {
  if (
    run.phase !== "map" ||
    run.crew !== "pax" ||
    bank.paxPaid ||
    !bank.extracts
  )
    return;
  if (!run.path.length && !run.parcel) return 1;
  if (run.path.length === 1 && run.parcel === 1) return 2;
}
export function toggleParcel(run: Run, bank: Legacy): Run {
  const stage = offer(run, bank);
  return stage ? { ...run, passage: run.passage ? undefined : stage } : run;
}
export function premium(run: Run, bank: Legacy) {
  return !bank.paxPaid &&
    run.crew === "pax" &&
    (run.parcel === 1 || run.parcel === 2)
    ? fee(run.parcel)
    : 0;
}
export type Scan = {
  storm?: boolean;
  stage: Passage;
  center: number;
  remaining: number;
  cleared?: boolean;
};
export function offset(s: ShipState, scan: Scan) {
  return s.pos.x - scan.center;
}
export function clearOfScan(s: ShipState, scan: Scan) {
  return Math.abs(offset(s, scan)) >= boundary(scan.stage);
}
export function tickScan(s: ShipState, dt: number) {
  const fight = s.fight!,
    scan = fight.scan;
  if (!scan || scan.cleared !== undefined) return;
  if (scan.remaining === scanSeconds) fight.events.push("warning");
  scan.remaining = scan.remaining <= dt + 1e-9 ? 0 : scan.remaining - dt;
  if (scan.remaining > 0) return;
  scan.cleared = clearOfScan(s, scan);
  fight.events.push(scan.cleared ? "loot" : "warning");
  if (scan.storm) {
    if (!scan.cleared) s.damage(stormDamage);
    fight.note(scan.cleared ? "Onde évitée" : "Onde ionique · Impact", 2);
    return;
  }
  fight.note(
    scan.cleared ? "Pax · Contrôle évité" : "Colis saisi · Combat maintenu",
    3,
  );
}
