import { PursuitSession, accuracy } from "../src/flight/pursuit";
import { newInput, steering } from "../src/flight/model";
import { bearing, screenPoint, pointerAim } from "../src/flight/aim";

for (const direct of [false, true]) {
  for (const style of ["centre", "manuel", "poursuite", "reprise"]) {
    const session = new PursuitSession();
    const s = session.ship,
      i = newInput();
    i.direct = direct;
    let rear = 0;
    for (let frame = 0; frame < 740 && !session.finished; frame++) {
      const a = bearing(s, s.fight!.focus!).degrees;
      if (a > 90 && !session.trial.closed) rear++;
      if (
        style === "poursuite" ||
        (style === "reprise" && frame >= 240 && frame < 420)
      )
        i.keys.add("assist");
      else i.keys.delete("assist");
      if (style === "manuel" && frame % 6 === 0) {
        const p = screenPoint(s, s.target.pos, 16 / 9);
        Object.assign(
          i,
          steering(p.x, p.y, 16 / 9, 1),
          pointerAim(p.x, p.y, 1280, 720, s.fov),
        );
      }
      i.fire = style !== "reprise" || frame < 120 || frame >= 420;
      session.tick(i);
    }
    const score = session.scores[0];
    if (!score) throw Error(style);
    const { manual, manualHits, pursuit, pursuitHits, recovered } = score;
    console.log(
      direct ? "Direct" : "Souple",
      style,
      manualHits + "/" + manual,
      accuracy(manualHits, manual) ?? "—",
      pursuitHits + "/" + pursuit,
      accuracy(pursuitHits, pursuit) ?? "—",
      recovered,
      (rear / 60).toFixed(2),
    );
  }
}
