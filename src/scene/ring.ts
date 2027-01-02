import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";

// Thin architecture needs many divisions along a ring, few around its tube.
type Ring = { diameter: number; thickness: number; tessellation: number };
export function ringMesh(name: string, opts: Ring, scene: Scene) {
  const mesh = new Mesh(name, scene);
  ringData(opts).applyToMesh(mesh);
  return mesh;
}
export function ringData(opts: Ring) {
  const data = new VertexData();
  const positions: number[] = [],
    indices: number[] = [],
    normals: number[] = [],
    uvs: number[] = [];
  const steps = opts.tessellation,
    sides = opts.thickness > 5 ? 12 : 6;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2,
      x = Math.cos(a),
      z = Math.sin(a);
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * Math.PI * 2,
        c = Math.cos(b),
        s = Math.sin(b);
      const r = (opts.diameter + opts.thickness * c) * 0.5;
      positions.push(x * r, opts.thickness * 0.5 * s, z * r);
      normals.push(x * c, s, z * c);
      uvs.push(i / steps, j / sides);
      const k = i * (sides + 1) + j;
      if (i && j)
        indices.push(k - sides - 2, k - 1, k, k - sides - 2, k, k - sides - 1);
    }
  }
  data.positions = positions;
  data.indices = indices;
  data.normals = normals;
  data.uvs = uvs;
  return data;
}
