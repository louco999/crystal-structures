import * as THREE from 'three';

export interface CameraSyncPayload {
  quaternion: THREE.Quaternion;
  pixelsPerAngstrom: number;
}

type CameraSyncListener = (payload: CameraSyncPayload) => void;
const listeners = new Set<CameraSyncListener>();

let lastPayload: CameraSyncPayload | null = null;
const cachedQuat = new THREE.Quaternion();

export function subscribeCameraSync(fn: CameraSyncListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getLastCameraSync(): CameraSyncPayload | null {
  return lastPayload;
}

export function emitCameraSync(payload: CameraSyncPayload) {
  cachedQuat.copy(payload.quaternion);
  lastPayload = {
    quaternion: cachedQuat,
    pixelsPerAngstrom: payload.pixelsPerAngstrom,
  };
  for (const fn of listeners) fn(lastPayload);
}
