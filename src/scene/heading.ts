import {
  Quaternion as Q,
  Vector3 as V,
} from "@babylonjs/core/Maths/math.vector";

// Mesh noses and beam lengths are aligned with local +Z. This remains exact
// for steep shots where the world up vector is not orthogonal to the shot.
export function heading(direction: V, roll = 0) {
  const { x, y, z } = direction;
  return Q.RotationYawPitchRoll(
    Math.atan2(x, z),
    -Math.atan2(y, Math.hypot(x, z)),
    roll,
  );
}
