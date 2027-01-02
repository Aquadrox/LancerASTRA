import { useText } from "./language";
import { RotateCw } from "lucide-react";

export function TurnIndicator({ degrees }: { degrees: number }) {
  const t = useText();
  return (
    <span className="turn-indicator">
      <RotateCw size={14} aria-hidden="true" />
      {t("Alignement")} · {degrees}°
      <span aria-hidden="true">
        <i style={{ transform: "scaleX(" + (1 - degrees / 180) + ")" }} />
      </span>
    </span>
  );
}
