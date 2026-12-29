import * as THREE from "three";
import {
  LANE_WIDTH,
  MAX_SPEED,
  START_SPEED,
  isAirborne,
  speedAt,
  type ObstacleKind,
  type RunnerState,
} from "../engine/index.ts";
import { createEffects, type BURSTS } from "./effects.ts";
import {
  DASH_SPACING,
  createBuilding,
  createBus,
  createCharacter,
  createCloud,
  createHighBarrier,
  createLaneDashes,
  createLowBarrier,
  createRoad,
  createStreetDetails,
} from "./models.ts";

export interface SceneOptions {
  lowGraphics: boolean;
  reducedMotion: boolean;
}

export interface RunnerScene {
  /**
   * Draws between two engine steps; `blend` is 0 at `previous` and 1 at `state`.
   * `fall` goes from 0 to 1 while the character falls after a crash.
   */
  draw(
    previous: RunnerState,
    state: RunnerState,
    blend: number,
    seconds: number,
    fall: number,
  ): void;
  burst(kind: keyof typeof BURSTS, state: RunnerState): void;
  clearEffects(): void;
  setOptions(options: SceneOptions): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

const VIEW_DISTANCE = 150;
const BUILDING_SPACING = 8.6;
const BUILDING_SLOTS = Math.ceil(VIEW_DISTANCE / BUILDING_SPACING) + 2;
const BUS_COLORS = [0xe8483a, 0x2f9fb3, 0xf4b235, 0x7a5bd0];
const DETAIL_SPACING = 45;
const DETAIL_COUNT = Math.ceil(VIEW_DISTANCE / DETAIL_SPACING) + 1;
const COIN_LIMIT = 80;
const FOG_COLOR = 0xffdcb8;

function createSky(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, "#4b93dc");
    gradient.addColorStop(0.5, "#ffdcb8");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 2, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Throws when the browser cannot create a WebGL context. */
export function createRunnerScene(
  canvas: HTMLCanvasElement,
  initialOptions: SceneOptions,
): RunnerScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let options = initialOptions;
  let size = { width: 1, height: 1 };

  const scene = new THREE.Scene();
  scene.background = createSky();
  scene.fog = new THREE.Fog(FOG_COLOR, 55, 140);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight(0xe6f1ff, 0xd9b795, 2.3));
  const sun = new THREE.DirectionalLight(0xffecd0, 2.4);
  sun.position.set(-9, 26, 14);
  sun.target.position.set(0, 0, -16);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 34, bottom: -34, far: 90 });
  scene.add(sun, sun.target);

  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const geometries = new Set<THREE.BufferGeometry>();
  const own = <T extends THREE.BufferGeometry>(geometry: T): T => {
    geometries.add(geometry);
    return geometry;
  };
  const addMesh = (geometry: THREE.BufferGeometry, castShadow: boolean) => {
    const mesh = new THREE.Mesh(own(geometry), material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  addMesh(createRoad(VIEW_DISTANCE + 40), false);
  const dashes = addMesh(createLaneDashes(VIEW_DISTANCE), false);

  const detailModel = createStreetDetails();
  const details = Array.from({ length: DETAIL_COUNT }, () => addMesh(detailModel, false));

  const buildingModels = [
    createBuilding(0xf2705a, 0xffffff, 4),
    createBuilding(0xf6b54a, 0x2f8f86, 6),
    createBuilding(0x57b8b0, 0xd8433a, 3),
    createBuilding(0x6d8fd6, 0xffffff, 7),
    createBuilding(0xf4e3c8, 0xd8433a, 5),
    createBuilding(0xe58aa0, 0x2f8f86, 6),
  ].map(own);
  const buildings = Array.from({ length: BUILDING_SLOTS * 2 }, (_, index) => {
    const mesh = addMesh(buildingModels[0], false);
    const side = index % 2 ? 1 : -1;
    mesh.position.x = side * 8.4;
    // Turning the right side around keeps every street front facing the road.
    mesh.rotation.y = side === 1 ? Math.PI : 0;
    return { mesh, slot: Math.floor(index / 2), side };
  });

  const cloudModel = own(createCloud());
  const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0xfff7ec, fog: false });
  for (const [x, y, scale] of [[-34, 44, 6], [30, 52, 7], [4, 66, 5]]) {
    const cloud = new THREE.Mesh(cloudModel, cloudMaterial);
    cloud.position.set(x, y, -170);
    cloud.scale.setScalar(scale);
    scene.add(cloud);
  }

  const models: Record<ObstacleKind, THREE.BufferGeometry[]> = {
    low: [own(createLowBarrier())],
    high: [own(createHighBarrier())],
    bus: BUS_COLORS.map((color) => own(createBus(color))),
  };
  const obstacleMeshes: THREE.Mesh[] = [];

  const coinModel = own(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 18));
  coinModel.rotateX(Math.PI / 2);
  const coinMaterial = new THREE.MeshLambertMaterial({
    color: 0xffc62e,
    emissive: 0xb87400,
    emissiveIntensity: 0.55,
  });
  const coins = new THREE.InstancedMesh(coinModel, coinMaterial, COIN_LIMIT);
  coins.frustumCulled = false;
  coins.castShadow = true;
  scene.add(coins);
  const placement = new THREE.Object3D();
  const effects = createEffects(scene);
  let lastSeconds = 0;

  const character = createCharacter(material);
  character.root.traverse((part) => {
    if (part instanceof THREE.Mesh) own(part.geometry);
  });
  scene.add(character.root);

  // A soft spot under the feet makes jump height readable without shadows.
  const spotMaterial = new THREE.MeshBasicMaterial({
    color: 0x1c2742,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const spot = new THREE.Mesh(own(new THREE.CircleGeometry(0.62, 20)), spotMaterial);
  spot.rotation.x = -Math.PI / 2;
  scene.add(spot);

  function applyOptions() {
    const { lowGraphics } = options;
    renderer.setPixelRatio(lowGraphics ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size.width, size.height, false);
    sun.castShadow = !lowGraphics;
    renderer.shadowMap.enabled = !lowGraphics;
    material.needsUpdate = true;
    coinMaterial.needsUpdate = true;
    camera.aspect = size.width / size.height;
  }

  function drawObstacles(state: RunnerState, distance: number) {
    const { obstacles } = state.track;
    obstacles.forEach((obstacle, index) => {
      const mesh = (obstacleMeshes[index] ??= addMesh(models[obstacle.kind][0], true));
      const choices = models[obstacle.kind];
      mesh.geometry = choices[obstacle.id % choices.length];
      mesh.position.set((obstacle.lane - 1) * LANE_WIDTH, 0, distance - obstacle.start);
      mesh.visible = true;
    });
    for (let index = obstacles.length; index < obstacleMeshes.length; index += 1) {
      obstacleMeshes[index].visible = false;
    }
  }

  function drawCoins(state: RunnerState, distance: number, seconds: number) {
    const visible = state.track.coins.slice(0, COIN_LIMIT);
    visible.forEach((coin, index) => {
      placement.position.set((coin.lane - 1) * LANE_WIDTH, coin.height, distance - coin.distance);
      placement.rotation.y = options.reducedMotion ? 0.5 : seconds * 3 + coin.id * 0.4;
      placement.updateMatrix();
      coins.setMatrixAt(index, placement.matrix);
    });
    coins.count = visible.length;
    coins.instanceMatrix.needsUpdate = true;
  }

  function drawCharacter(
    state: RunnerState,
    x: number,
    height: number,
    distance: number,
    fall: number,
  ) {
    const { root, body, legs, arms } = character;
    const crashed = state.status === "crashed";
    const sliding = state.slideTicks > 0 && !crashed;
    root.position.set(x, height, 0);
    root.rotation.z = crashed ? 0 : (state.lanePosition - state.targetLane) * 0.22;
    const hop = Math.sin(fall * Math.PI) * 0.7;
    body.rotation.x = crashed ? -0.1 + fall * 1.5 : sliding ? 1.25 : -0.1;
    body.position.set(
      0,
      crashed ? fall * 0.24 + hop : sliding ? 0.24 : 0,
      crashed ? fall * -0.7 : sliding ? -1.3 : 0,
    );

    const stride = isAirborne(state) ? 0.9 : Math.sin(distance * 0.85) * 0.95;
    const still = sliding || crashed;
    legs[0].rotation.x = still ? 0.15 : stride;
    legs[1].rotation.x = still ? -0.15 : -stride;
    arms[0].rotation.x = still ? -2.4 : -stride;
    arms[1].rotation.x = still ? -2.4 : stride;

    spot.position.set(x, 0.03, 0);
    spot.scale.setScalar(Math.max(0.45, 1 - height * 0.25));
  }

  function placeCamera(x: number, height: number, distance: number) {
    const aspect = size.width / size.height;
    // Narrow screens need a wider view to keep all three lanes visible.
    const base = aspect >= 1.2 ? 56 : Math.min(74, 56 + (1.2 - aspect) * 30);
    const progress = (speedAt(distance) - START_SPEED) / (MAX_SPEED - START_SPEED);
    camera.fov = base + (options.reducedMotion ? 0 : progress * 8);
    const follow = options.reducedMotion ? 0 : 1;
    camera.position.set(x * 0.62 * follow, 5 + height * 0.15 * follow, 7.8);
    camera.lookAt(x * 0.5 * follow, 0.7, -10);
    camera.updateProjectionMatrix();
  }

  applyOptions();

  return {
    draw(previous, state, blend, seconds, fall) {
      const mix = (from: number, to: number) => from + (to - from) * blend;
      const distance = mix(previous.distance, state.distance);
      const x = (mix(previous.lanePosition, state.lanePosition) - 1) * LANE_WIDTH;
      const height = mix(previous.height, state.height);

      dashes.position.z = distance % DASH_SPACING;
      details.forEach((mesh, index) => {
        mesh.position.z = (distance % DETAIL_SPACING) + 10 - index * DETAIL_SPACING;
      });
      const firstSlot = Math.floor(distance / BUILDING_SPACING) - 1;
      for (const { mesh, slot, side } of buildings) {
        const place = firstSlot + slot;
        mesh.geometry =
          buildingModels[(((place * 5 + (side > 0 ? 2 : 0)) % 6) + 6) % 6];
        mesh.position.z = distance - place * BUILDING_SPACING;
      }
      drawObstacles(state, distance);
      drawCoins(state, distance, seconds);
      drawCharacter(state, x, height, distance, fall);
      // Capped so that effects do not jump after a pause.
      effects.update(Math.min(Math.max(0, seconds - lastSeconds), 0.05), distance);
      lastSeconds = seconds;
      placeCamera(x, height, distance);
      renderer.render(scene, camera);
    },
    burst(kind, state) {
      if (options.lowGraphics || options.reducedMotion) return;
      const x = (state.lanePosition - 1) * LANE_WIDTH;
      const y = state.height + (kind === "landing" ? 0.1 : 1);
      effects.burst(kind, x, y, state.distance);
    },
    clearEffects: effects.clear,
    setOptions(next) {
      options = next;
      if (next.lowGraphics || next.reducedMotion) effects.clear();
      applyOptions();
    },
    resize(width, height) {
      size = { width: Math.max(1, width), height: Math.max(1, height) };
      applyOptions();
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const item of [material, cloudMaterial, coinMaterial, spotMaterial]) item.dispose();
      if (scene.background instanceof THREE.Texture) scene.background.dispose();
      coins.dispose();
      effects.dispose();
      sun.dispose();
      renderer.dispose();
    },
  };
}
