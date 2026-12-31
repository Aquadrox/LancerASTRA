import { useState } from "react";
import { Check, Save, LockKeyhole } from "lucide-react";
import {
  configuration,
  applyConfiguration,
  remember,
  part,
  slotIds,
  slots,
} from "../flight/equipment";
import type { Craft } from "../flight/fleet";
import type { Legacy } from "../flight/expedition";

export function Presets({
  bank,
  craft,
  invest,
}: {
  bank: Legacy;
  craft: Craft;
  invest: (b: Legacy) => void;
}) {
  const [confirm, ask] = useState<"A" | "B">();
  return (
    <div className="plans">
      <p>
        Enregistre les pièces actuellement montées. Rappeler un montage est
        gratuit et laisse les autres vaisseaux intacts.
      </p>
      <div className="shop-grid">
        {(["A", "B", "Série"] as const).map((name) => {
          const plan = configuration(bank, craft, name);
          const active = plan?.changes.length === 0;
          const title = name === "Série" ? "Série" : "Montage " + name;
          return (
            <div key={name}>
              <h2>
                {title}
                {active && (
                  <small>
                    <Check size={16} /> En place
                  </small>
                )}
              </h2>
              {plan ? (
                slotIds.map((slot) => (
                  <div
                    className={
                      "plan-part" +
                      (plan.changes.includes(slot) ? " change" : "")
                    }
                    key={slot}
                  >
                    <span>{slots[slot]}</span>
                    <strong>{part(plan.kit[slot]).name}</strong>
                  </div>
                ))
              ) : (
                <div className="plan-empty">
                  <Save size={24} />
                  Emplacement libre
                </div>
              )}
              <div className="plan-actions">
                {plan?.reason && (
                  <div role="status" className="loss">
                    <LockKeyhole size={14} /> {plan.reason}
                  </div>
                )}
                {confirm === name ? (
                  <>
                    <button
                      className="engage"
                      onClick={() => {
                        invest(remember(bank, craft, name));
                        ask(undefined);
                      }}
                    >
                      Remplacer {name}
                    </button>
                    <button onClick={() => ask(undefined)}>Annuler</button>
                  </>
                ) : (
                  <>
                    {plan && !active && (
                      <button
                        className="engage"
                        disabled={!!plan.reason}
                        onClick={() => {
                          invest(applyConfiguration(bank, craft, name));
                          ask(undefined);
                        }}
                      >
                        Monter · {name}
                      </button>
                    )}
                    {name !== "Série" && !active && (
                      <button
                        className={plan ? "" : "engage"}
                        onClick={() => {
                          if (plan) ask(name);
                          else {
                            invest(remember(bank, craft, name));
                            ask(undefined);
                          }
                        }}
                      >
                        {plan
                          ? "Écraser avec le montage actuel"
                          : "Enregistrer en " + name}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
