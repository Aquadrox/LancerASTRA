import { apertureRadius, crossingSpeed } from "../flight/atlas";
import type { GateAim } from "../flight/gateAim";
import { sectorText, useText } from "./language";

export function GateSight({
  aim,
  brake,
  forward,
}: {
  aim: GateAim;
  brake: string;
  forward: string;
}) {
  const t = useText();
  const { action, margin, angle } = aim;
  const inside = margin >= 0;
  const radius = 13 * (1 - margin / apertureRadius);
  return (
    <div className="gate-sight" data-gate={action}>
      <svg
        viewBox="-21 -21 42 42"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
      >
        <path d="M-18 0H18 M0 -18V18" opacity=".4" />
        <circle
          r="13"
          strokeWidth="1.6"
          strokeDasharray="18.42 2"
          transform="rotate(5)"
        />
        <g
          transform={`rotate(${action === "brake" ? 0 : (angle * 180) / Math.PI})`}
        >
          {inside ? (
            <circle cx={radius} r="3" fill="currentColor" />
          ) : action === "brake" ? (
            <path d="M-6 -6L6 6M-6 6L6 -6" strokeWidth="3" />
          ) : (
            <path d="M-4 0H18M12 -6L18 0L12 6" strokeWidth="3" />
          )}
        </g>
      </svg>
      <div>
        <b>{sectorText(aim.name, t)}</b> · {Math.round(aim.distance)} m
        <div>
          {action === "pass" && (
            <>
              {t("Dans l’axe")} · {t("Marge")} {Math.floor(margin)} m
            </>
          )}
          {action === "accelerate" && (
            <>
              {t("Dans l’axe")} · <kbd>{forward}</kbd> ≥ {crossingSpeed} m/s
            </>
          )}
          {action === "brake" && (
            <>
              {t("Hors axe")} · <kbd>{brake}</kbd> {t("Freiner")}
            </>
          )}
          {action === "correct" && (
            <>
              {t("Hors axe")} · {t(aim.side)} {Math.ceil(-margin)} m
            </>
          )}
        </div>
      </div>
    </div>
  );
}
