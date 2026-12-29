import * as THREE from "three";

const PARTICLE_LIMIT = 90;
const FALL = 14;

interface Particle {
  x: number;
  y: number;
  /** Position along the road, so bursts stay behind as the runner moves on. */
  distance: number;
  speedX: number;
  speedY: number;
  speedForward: number;
  age: number;
  life: number;
  size: number;
}

interface Burst {
  colors: readonly number[];
  count: number;
  /** Sideways and upward speed in m/s. */
  spread: number;
  lift: number;
  size: number;
  life: number;
}

export const BURSTS = {
  coin: { colors: [0xffc62e, 0xfff0a8], count: 7, spread: 2.6, lift: 3.6, size: 0.15, life: 0.45 },
  landing: { colors: [0xe9dcc8, 0xcdbfa8], count: 6, spread: 2.4, lift: 1.3, size: 0.17, life: 0.35 },
  crash: {
    colors: [0xffffff, 0xffc62e, 0xe8483a],
    count: 26,
    spread: 6,
    lift: 6,
    size: 0.26,
    life: 0.8,
  },
} as const satisfies Record<string, Burst>;

export interface Effects {
  burst(kind: keyof typeof BURSTS, x: number, y: number, distance: number): void;
  update(seconds: number, distance: number): void;
  clear(): void;
  dispose(): void;
}

/** Short-lived confetti drawn in one call. It never affects the run. */
export function createEffects(scene: THREE.Scene): Effects {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(geometry, material, PARTICLE_LIMIT);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const particles: (Particle & { color: number })[] = [];
  const placement = new THREE.Object3D();
  const color = new THREE.Color();

  return {
    burst(kind, x, y, distance) {
      const { colors, count, spread, lift, size, life } = BURSTS[kind];
      for (let index = 0; index < count; index += 1) {
        if (particles.length >= PARTICLE_LIMIT) particles.shift();
        particles.push({
          x,
          y,
          distance,
          speedX: (Math.random() - 0.5) * 2 * spread,
          speedY: (0.4 + Math.random() * 0.6) * lift,
          speedForward: (Math.random() - 0.5) * spread,
          age: 0,
          life: life * (0.7 + Math.random() * 0.3),
          size,
          color: colors[index % colors.length],
        });
      }
    },
    update(seconds, distance) {
      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.age += seconds;
        if (particle.age >= particle.life) {
          particles.splice(index, 1);
          continue;
        }
        particle.speedY -= FALL * seconds;
        particle.x += particle.speedX * seconds;
        particle.y = Math.max(0.05, particle.y + particle.speedY * seconds);
        particle.distance += particle.speedForward * seconds;
      }
      particles.forEach((particle, index) => {
        placement.position.set(particle.x, particle.y, distance - particle.distance);
        placement.rotation.set(particle.age * 9, particle.age * 7, 0);
        placement.scale.setScalar(particle.size * (1 - particle.age / particle.life));
        placement.updateMatrix();
        mesh.setMatrixAt(index, placement.matrix);
        mesh.setColorAt(index, color.setHex(particle.color));
      });
      mesh.count = particles.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    clear() {
      particles.length = 0;
      mesh.count = 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
