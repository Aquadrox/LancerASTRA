import { signalLevels, type PassageSignal } from "../flight/passage";
import { useText } from "./language";
import { Undo2 } from "lucide-react";

export function EchoCompass({ signal }: { signal: PassageSignal }) {
  const t = useText();
  return (
    <div className="echo-bearing">
      <svg
        viewBox="-20 -20 40 40"
        aria-hidden="true"
        stroke="currentColor"
        fill="none"
      >
        <circle
          r="16"
          opacity=".46"
          strokeDasharray="10 2.57"
          transform="rotate(5.85)"
        />
        <path d="M0 -19v5 M0 19v-5 M-19 0h5 M19 0h-5" strokeWidth="2" />
        {signal.turn !== undefined ? (
          <path
            transform={`rotate(${signal.turn})`}
            d="M0 -12L7 8 0 4 -7 8Z"
            fill="currentColor"
          />
        ) : signal.direction === "Devant" ? (
          <>
            <circle r="8" strokeWidth="2" />
            <circle r="3" fill="currentColor" />
          </>
        ) : (
          <Undo2 x="-11" y="-11" width="22" height="22" strokeWidth="2.5" />
        )}
      </svg>
      <div>
        <div className="echo-strength">
          <b>{t("Écho instable")}</b>
          <span
            role="meter"
            aria-label={t("Intensité de l’écho")}
            aria-valuemin={0}
            aria-valuemax={signalLevels}
            aria-valuenow={signal.level}
          >
            {Array.from({ length: signalLevels }, (_, i) => (
              <i
                key={i}
                style={{
                  height: 40 + i * 15 + "%",
                  opacity: i < signal.level ? 1 : 0.2,
                }}
              />
            ))}
          </span>
        </div>
        <span>
          {t(signal.trend)} · {t(signal.direction)}
        </span>
      </div>
    </div>
  );
}
