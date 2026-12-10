import type * as THREE from 'three';

export interface CameraSyncPayload {
  quaternion: THREE.Quaternion;
  pixelsPerAngstrom: number;
}

type CameraSyncListener = (payload: CameraSyncPayload) => void;
const listeners = new Set<CameraSyncListener>();

export function subscribeCameraSync(fn: CameraSyncListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitCameraSync(payload: CameraSyncPayload) {
  for (const fn of listeners) fn(payload);
}
