import { line, service, type Express } from "./express";
import { Vector3 as V } from "@babylonjs/core/Maths/math.vector";
import type { ShipState } from "./model";

// Two pairs share an elevated loop above the Khepri–Nacre corridor.
// Phase comes from the saved clock. Physics, radar and meshes share a sample.
const rate = 0.117;
const tracks = [0, -0.21, Math.PI, Math.PI - 0.21];
function createTraffic() {
  return {
    time: -1,
    ships: tracks.map((_, i) => ({
      pos: new V(0, i % 2 ? 65 : 29, 0),
      vel: V.Zero(),
    })),
  };
}
const samples = new WeakMap<ShipState, ReturnType<typeof createTraffic>>();
const empty: Contact[] = [];
export function localTraffic(s: ShipState): Contact[] {
  if (!s.freight || s.abroad || s.courier?.escort) return empty;
  let sample = samples.get(s);
  if (!sample) {
    sample = createTraffic();
    samples.set(s, sample);
  }
  if (sample.time !== s.time) {
    sample.time = s.time;
    for (let i = 0; i < tracks.length; i++) {
      const a = s.time * rate + tracks[i],
        x = Math.cos(a),
        z = Math.sin(a);
      const { pos, vel } = sample.ships[i];
      pos.x = 48 * x;
      pos.z = 888 + 635 * z;
      vel.set(-48 * rate * z, 0, 635 * rate * x);
    }
  }
  return sample.ships;
}

// The central flight path stays clear. Soften a deliberate close pass
// without damage, throttle changes or taking the controls away.
export function yieldToTraffic(s: ShipState) {
  for (const { pos, vel } of civilTraffic(s)) {
    if (V.DistanceSquared(s.pos, pos) >= 16 ** 2) continue;
    const normal = s.pos.subtract(pos);
    if (normal.lengthSquared() < 0.01) normal.y = -1;
    normal.normalize();
    s.pos.copyFrom(pos).addInPlace(normal.scale(16));
    // Never transfer travel-drive speed to a pilot brushing past Ibis.
    const closing = V.Dot(s.vel, normal) - Math.min(85, V.Dot(vel, normal));
    if (closing < 0) s.vel.subtractInPlace(normal.scale(closing));
  }
}

// Elliptical turnarounds clear the docks. The outbound and inbound tracks
// run on opposite sides of the public centreline, inside the rock-free strip.
type Contact = { pos: V; vel: V; rival?: boolean; noria?: boolean };
function contact(rival = false): Contact {
  return { pos: V.Zero(), vel: V.Zero(), rival };
}
function schedule() {
  return {
    time: -1,
    system: "",
    job: undefined as Express | undefined,
    ships: [contact(), contact(), contact(), contact()],
    noria: { ...contact(), noria: true },
    inService: false,
    rival: contact(true),
    visible: [] as Contact[],
    combined: [] as Contact[],
  };
}
const routes = new WeakMap<ShipState, ReturnType<typeof schedule>>();
function setTrack(
  ship: Contact,
  leg: ReturnType<typeof line>,
  along: number,
  side: number,
  speed: number,
  drift: number,
) {
  const { a, axis, side: lateral } = leg;
  ship.pos.set(
    a.x + axis.x * along + lateral.x * side,
    a.y + axis.y * along,
    a.z + axis.z * along + lateral.z * side,
  );
  ship.vel.set(
    axis.x * speed + lateral.x * drift,
    axis.y * speed,
    axis.z * speed + lateral.z * drift,
  );
}
export function outerTraffic(s: ShipState): Contact[] {
  if (!s.freight || s.courier?.escort) return empty;
  const system = s.nav?.system ?? "khepri";
  let r = routes.get(s);
  if (!r) {
    r = schedule();
    routes.set(s, r);
  }
  const inService = system === "voile" && s.noriaInService;
  if (
    r.time === s.time &&
    r.system === system &&
    r.job === s.express &&
    r.inService === inService
  )
    return r.visible;
  r.inService = inService;
  r.time = s.time;
  r.system = system;
  r.job = s.express;
  const leg = line(system),
    half = leg.length / 2,
    radius = half - 295,
    rate = 355 / radius;
  r.visible.length = 0;
  r.combined.length = 0;
  for (let i = 0; i < r.ships.length; i++) {
    const a = s.time * rate + 0.21 + (i * Math.PI) / 2,
      c = Math.cos(a),
      v = Math.sin(a);
    const ship = r.ships[i];
    setTrack(ship, leg, half - radius * c, 68 * v, 355 * v, 68 * rate * c);
    r.visible.push(ship);
  }
  if (inService) {
    // A separate lower loop keeps the tug clear of freighters and Ibis.
    const angle = s.time * rate + Math.PI / 4;
    const c = Math.cos(angle),
      v = Math.sin(angle);
    setTrack(r.noria, leg, half - radius * c, 115 * v, 355 * v, 115 * rate * c);
    leg.up.scaleAndAddToRef(-85, r.noria.pos);
    r.visible.push(r.noria);
  }
  if (s.express) {
    const rival = service(s.express.from)!;
    const time = s.time - s.express.start;
    if (rival.system === system && time >= 0 && time <= rival.limit) {
      // Brake from 85 to 25 m/s over the final second to enter the
      // 95 m approach sphere, accounting for the 64 m altitude offset.
      const end = rival.length - 69,
        slow = 85,
        fast = (end - 138 - 20 * slow + 30) / (rival.limit - 20);
      const remaining = rival.limit - time;
      const distance =
        time < 10
          ? 138 + time * slow
          : remaining < 1
            ? end - remaining * (25 + 30 * remaining)
            : remaining < 10
              ? end + 30 - remaining * slow
              : 138 + 10 * slow + (time - 10) * fast;
      setTrack(
        r.rival,
        rival,
        distance,
        0,
        remaining < 1
          ? 25 + 60 * remaining
          : time < 10 || remaining < 10
            ? slow
            : fast,
        0,
      );
      // Fly above the lane, with vertical separation from the regular ships.
      r.rival.pos.x += rival.up.x * 64;
      r.rival.pos.y += rival.up.y * 64;
      r.rival.pos.z += rival.up.z * 64;
      r.visible.push(r.rival);
    }
  }
  return r.visible;
}

// Share the same contact list between avoidance, HUD, and the render pass.
export function civilTraffic(s: ShipState): Contact[] {
  const outer = outerTraffic(s);
  if (!outer.length || s.abroad) return outer;
  const r = routes.get(s)!;
  if (r.combined.length === 0) r.combined.push(...localTraffic(s), ...outer);
  return r.combined;
}
