import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Vector = readonly [number, number, number];

/** Gives a shape one flat color so that many parts share a material and draw call. */
function paint(
  geometry: THREE.BufferGeometry,
  color: number,
  [x, y, z]: Vector,
): THREE.BufferGeometry {
  const shape = geometry.index ? geometry.toNonIndexed() : geometry;
  if (shape !== geometry) geometry.dispose();
  shape.deleteAttribute("uv");
  shape.translate(x, y, z);
  shape.computeVertexNormals();
  const { r, g, b } = new THREE.Color(color);
  const count = shape.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) colors.set([r, g, b], index * 3);
  shape.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return shape;
}

export function box(size: Vector, color: number, position: Vector) {
  return paint(new THREE.BoxGeometry(...size), color, position);
}

export function ball(radius: number, color: number, position: Vector) {
  return paint(new THREE.IcosahedronGeometry(radius, 1), color, position);
}

function wheel(position: Vector) {
  const shape = new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12);
  shape.rotateZ(Math.PI / 2);
  return paint(shape, 0x222831, position);
}

export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

// Road models have their near edge at z = 0 and extend toward negative z.

export function createLowBarrier() {
  const stripes = Array.from({ length: 6 }, (_, index) =>
    box([0.44, 0.5, 0.16], index % 2 ? 0xffffff : 0xee4b3a, [-1.1 + index * 0.44, 0.75, -0.15]),
  );
  const posts = [-1.15, 1.15].map((x) =>
    box([0.18, 1, 0.24], 0x59616e, [x, 0.5, -0.15]),
  );
  return merge([...stripes, ...posts]);
}

export function createHighBarrier() {
  const stripes = Array.from({ length: 6 }, (_, index) =>
    box([0.46, 1.5, 0.2], index % 2 ? 0x24304a : 0xffc62e, [-1.15 + index * 0.46, 2.05, -0.15]),
  );
  const posts = [-1.42, 1.42].map((x) =>
    box([0.16, 2.9, 0.24], 0x59616e, [x, 1.45, -0.15]),
  );
  return merge([...stripes, ...posts]);
}

export function createBus(color: number) {
  const parts = [
    box([2.6, 2.7, 8], color, [0, 1.75, -4]),
    box([2.2, 1.1, 0.1], 0x27415c, [0, 2.3, 0.01]),
    box([2.64, 0.9, 6.8], 0x27415c, [0, 2.3, -4]),
    box([2.64, 0.22, 8.04], 0xfff3dc, [0, 1.25, -4]),
    box([2.3, 0.16, 7.4], 0xfff3dc, [0, 3.16, -4]),
    box([1.5, 0.3, 1.8], 0xd9d2c2, [0, 3.36, -5]),
    box([1.6, 0.26, 0.1], 0xffc62e, [0, 2.95, 0.02]),
    box([2.62, 0.24, 0.2], 0x27304a, [0, 0.52, 0]),
  ];
  for (const side of [-1, 1]) {
    parts.push(box([0.42, 0.28, 0.1], 0xfff0a8, [side * 0.9, 0.85, 0.02]));
    parts.push(box([0.1, 0.5, 0.24], 0x27304a, [side * 1.42, 2.3, -0.1]));
    for (const z of [-1.5, -6.5]) parts.push(wheel([side * 1.2, 0.55, z]));
  }
  return merge(parts);
}

/** A building beside a tree. Its street side faces positive x. */
export function createBuilding(color: number, awning: number, floors: number) {
  const height = floors * 2.6 + 1.6;
  const parts = [
    box([8, height, 8], color, [-4, height / 2, 0]),
    box([8.5, 0.6, 8.4], 0xfff4e2, [-4, height, 0]),
    box([1.3, 0.18, 6.4], awning, [0.6, 2.4, 0]),
    box([0.1, 1.9, 5.8], 0x33506e, [0.03, 1.1, 0]),
    box([0.26, 2, 0.26], 0x7a5238, [2.3, 1, 4.2]),
    ball(1.05, 0x4aa564, [2.3, 2.8, 4.2]),
    ball(0.7, 0x5cb874, [2.6, 3.4, 4.5]),
    box([1.1, 0.12, 1.1], 0xb9a98f, [2.3, 0.26, 4.2]),
    box([0.12, 1.8, 1.1], 0xfff4e2, [0.07, 1.1, -1.2]),
    box([0.14, 0.12, 0.12], 0x33506e, [0.12, 1.1, -0.9]),
  ];
  for (let floor = 1; floor < floors; floor += 1) {
    for (const z of [-2.5, 0, 2.5]) {
      // A few lit windows keep the walls from looking uniform.
      const isLit = (floor * 3 + z * 2 + floors) % 4 === 0;
      const y = floor * 2.6 + 1.5;
      parts.push(box([0.14, 1.3, 1.2], isLit ? 0xffe3a0 : 0x33506e, [0.04, y, z]));
      parts.push(box([0.3, 0.12, 1.5], 0xfff4e2, [0.1, y - 0.72, z]));
    }
  }
  return merge(parts);
}

export function createRoad(length: number) {
  const center = -length / 2 + 20;
  const parts = [box([9.6, 0.4, length], 0x566076, [0, -0.2, center])];
  for (const side of [-1, 1]) {
    parts.push(box([3.6, 0.6, length], 0xe9dcc8, [side * 6.6, -0.1, center]));
    parts.push(box([40, 0.2, length], 0xcdbfa8, [side * 28, -0.2, center]));
  }
  return merge(parts);
}

export const DASH_SPACING = 5;

export function createLaneDashes(length: number) {
  const parts: THREE.BufferGeometry[] = [];
  for (let z = 15; z > -length; z -= DASH_SPACING) {
    for (const x of [-1.6, 1.6]) {
      parts.push(box([0.16, 0.03, 2.4], 0xf7f1e3, [x, 0.01, z]));
    }
  }
  return merge(parts);
}

/** Lamps on both sides and a crossing, placed as one repeating piece of street. */
export function createStreetDetails() {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    parts.push(
      box([0.16, 5.6, 0.16], 0x3b4660, [side * 5.3, 2.8, 0]),
      box([1.5, 0.12, 0.14], 0x3b4660, [side * 4.65, 5.55, 0]),
      box([0.7, 0.14, 0.34], 0xfff0a8, [side * 4.1, 5.44, 0]),
      box([0.4, 0.5, 0.4], 0x3b4660, [side * 5.3, 0.45, 0]),
    );
  }
  for (let x = -4.2; x <= 4.21; x += 1.2) {
    parts.push(box([0.62, 0.03, 3], 0xf7f1e3, [x, 0.012, -8]));
  }
  return merge(parts);
}

export function createCloud() {
  return merge(
    [0.7, 1, 1.15, 0.9, 0.65].map((radius, index) =>
      ball(radius, 0xffffff, [(index - 2) * 0.95, (index % 2) * 0.25, 0]),
    ),
  );
}

export interface Character {
  root: THREE.Group;
  /** Tilts and lowers as one piece while the root stays on the ground. */
  body: THREE.Group;
  legs: readonly [THREE.Group, THREE.Group];
  arms: readonly [THREE.Group, THREE.Group];
}

export function createCharacter(material: THREE.Material): Character {
  const add = (parent: THREE.Object3D, parts: THREE.BufferGeometry[]) => {
    const mesh = new THREE.Mesh(merge(parts), material);
    mesh.castShadow = true;
    parent.add(mesh);
  };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  add(body, [
    box([0.82, 0.85, 0.48], 0x2458c9, [0, 1.05, 0]),
    box([0.62, 0.68, 0.32], 0xffc62e, [0, 1.1, 0.38]),
    box([0.42, 0.28, 0.1], 0xf0a800, [0, 0.95, 0.57]),
    box([0.2, 0.08, 0.1], 0x26304a, [0, 1.46, 0.42]),
    box([0.84, 0.16, 0.5], 0x26304a, [0, 0.66, 0]),
    ball(0.36, 0xf3c09a, [0, 1.76, 0]),
    ball(0.4, 0xe8483a, [0, 1.86, 0.05]),
    box([0.5, 0.08, 0.34], 0xc93428, [0, 1.84, -0.4]),
  ]);
  const limb = (x: number, y: number, length: number, color: number, end: number) => {
    const group = new THREE.Group();
    group.position.set(x, y, 0);
    add(group, [
      box([0.25, length, 0.25], color, [0, -length / 2, 0]),
      box([0.28, 0.18, 0.36], end, [0, -length, -0.05]),
    ]);
    body.add(group);
    return group;
  };
  return {
    root,
    body,
    legs: [
      limb(-0.22, 0.7, 0.61, 0x26304a, 0xffffff),
      limb(0.22, 0.7, 0.61, 0x26304a, 0xffffff),
    ],
    arms: [
      limb(-0.54, 1.4, 0.6, 0x2458c9, 0xf3c09a),
      limb(0.54, 1.4, 0.6, 0x2458c9, 0xf3c09a),
    ],
  };
}
