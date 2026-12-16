import * as THREE from 'three';
import { planets, type PlanetData } from '@/data/portfolio';

/** 'space': flying. 'gate': alone with a planet's gate. 'room': inside its control room. */
export type Phase = 'space' | 'gate' | 'room';

/** Planet models are 35 units tall and at most 15.2 from centre to edge. */
export const PLANET_SCALE = 35;
/** The ship is stopped here, far enough out that the camera behind it stays outside too. */
export const SHIP_CLEARANCE = 24;
const CAMERA_CLEARANCE = 17.5;
const EXIT_DISTANCE = 30;
/** Edge of the flyable galaxy, just inside the asteroid belt */
const FLIGHT_RADIUS = 124;

/** The gate and the control room are separate places, beyond the camera's range from the galaxy. */
export const GATE_ORIGIN = new THREE.Vector3(0, 2500, 0);
export const GATE_SCALE = 16;
export const GATE_START_Z = 14.5;

export const ROOM_ORIGIN = new THREE.Vector3(0, -2500, 0);
export const ROOM_CAMERA = new THREE.Vector3(0, 4, 1.5);
export const SCREEN_Z = -5.2;
/** Depth at which the robot and the planet hologram stand */
export const SIDE_Z = -2.8;

/** Per-frame state shared by the ship, the gate and the camera. Never read while rendering. */
export const transit = {
  gateReady: false,
  /** Direction the camera follows the ship from */
  heading: 0,
  /** Where the ship reappears after leaving the room, and its heading there */
  exit: new THREE.Vector3(),
  exitYaw: 0
};

export function planExit(planet: PlanetData, from: THREE.Vector3) {
  const [x, , z] = planet.position;
  const away = new THREE.Vector3(from.x - x, 0, from.z - z);
  if (away.lengthSq() < 1) away.set(0, 0, 1);
  away.normalize();
  transit.exit.set(x, 0, z).addScaledVector(away, EXIT_DISTANCE);
  keepShipInBounds(transit.exit);
  // Facing away from the planet, out to the rest of the galaxy
  transit.exitYaw = Math.atan2(away.x, away.z) + Math.PI;
}

/** Moves a point sideways out of any planet it is inside. Returns true if it had to move. */
function pushOut(point: THREE.Vector3, clearance: number) {
  let moved = false;
  for (const { position: [x, , z] } of planets) {
    const dx = point.x - x;
    const dz = point.z - z;
    const distance = Math.hypot(dx, dz);
    if (distance >= clearance) continue;
    const scale = clearance / Math.max(distance, 0.001);
    point.x = x + dx * scale;
    point.z = z + dz * scale;
    moved = true;
  }
  return moved;
}

/** Planets and the asteroid belt are solid to the ship. Returns true if it touched one. */
export function keepShipInBounds(point: THREE.Vector3) {
  const touched = pushOut(point, SHIP_CLEARANCE);
  const distance = Math.hypot(point.x, point.z);
  if (distance <= FLIGHT_RADIUS) return touched;
  point.x *= FLIGHT_RADIUS / distance;
  point.z *= FLIGHT_RADIUS / distance;
  return true;
}
export const keepCameraOutside = (point: THREE.Vector3) => pushOut(point, CAMERA_CLEARANCE);

export function nearestPlanet(point: THREE.Vector3) {
  let nearest = planets[0];
  let distance = Infinity;
  for (const planet of planets) {
    const d = Math.hypot(point.x - planet.position[0], point.z - planet.position[2]);
    if (d < distance) {
      distance = d;
      nearest = planet;
    }
  }
  return { planet: nearest, distance };
}

/** Sizes the wall screen to the viewport so its text renders at one CSS pixel per pixel. */
export function roomLayout(width: number, height: number) {
  const portrait = width < height;
  const distance = ROOM_CAMERA.z - SCREEN_Z;
  const visibleHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(75 / 2));
  const visibleWidth = visibleHeight * (width / height);
  const screenHeight = visibleHeight * (portrait ? 0.7 : 0.58);
  const screenWidth = portrait ? visibleWidth * 0.92 : Math.min(visibleWidth * 0.6, 10.4);
  // Midway between the screen's edge and the viewport's edge, as seen at SIDE_Z
  const sideX = ((screenWidth + visibleWidth) / 4) * ((ROOM_CAMERA.z - SIDE_Z) / distance);
  return { portrait, screenWidth, screenHeight, pixelsPerUnit: height / visibleHeight, sideX };
}
