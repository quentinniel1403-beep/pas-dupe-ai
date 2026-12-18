import React, { useMemo } from 'react';
import * as THREE from 'three';

// Cel ramp shared by every material (the PAS DUPE "toon" look). Episodes can pick a variant (episode.style.ramp)
// so the channel's videos don't all look identical: 'classic' 3 hard steps, 'soft' 4 steps, 'punchy' high contrast.
const RAMPS: Record<string, number[]> = { classic: [90, 175, 255], soft: [80, 140, 200, 255], punchy: [60, 255] };
let rampName = 'classic'; let ramp: THREE.DataTexture | null = null;
export let INK_SCALE = 1;
export const setStyle = (style?: { ramp?: string; ink?: number }) => {
  const r = style?.ramp && RAMPS[style.ramp] ? style.ramp : 'classic';
  if (r !== rampName) { rampName = r; ramp = null; matCache.clear(); }
  INK_SCALE = style?.ink ?? 1;
};
export const gradient = () => {
  if (ramp) return ramp;
  const steps = RAMPS[rampName]; const d = new Uint8Array(steps.flatMap((v) => [v, v, v, 255]));
  ramp = new THREE.DataTexture(d, steps.length, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; return ramp;
};
const matCache = new Map<string, THREE.Material>();
export const toonMat = (color: string, emissive = '#000000', side: THREE.Side = THREE.FrontSide) => {
  const k = color + emissive + side;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color, emissive, gradientMap: gradient(), side }));
  return matCache.get(k)!;
};
const inkMat = new THREE.MeshBasicMaterial({ color: '#141022', side: THREE.BackSide });

type TP = { geo: THREE.BufferGeometry; color: string; emissive?: string; ink?: number; position?: any; rotation?: any; scale?: any; cast?: boolean; receive?: boolean; side?: THREE.Side; opacity?: number };
// Mesh + inverted-hull ink outline.
export const T: React.FC<TP> = ({ geo, color, emissive, ink = 0.025, position, rotation, scale, cast = true, receive = false, side, opacity }) => {
  const mat = useMemo(() => {
    const m = toonMat(color, emissive, side);
    if (opacity !== undefined && opacity < 1) { const c = m.clone() as THREE.MeshToonMaterial; c.transparent = true; c.opacity = opacity; return c; }
    return m;
  }, [color, emissive, side, opacity]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={mat} castShadow={cast} receiveShadow={receive} />
      {ink > 0 && (opacity ?? 1) > 0.5 && <mesh geometry={geo} material={inkMat} scale={1 + ink * 2 * INK_SCALE} />}
    </group>
  );
};

// Geometry cache
const g = new Map<string, THREE.BufferGeometry>();
const geo = <G extends THREE.BufferGeometry>(k: string, make: () => G): G => { if (!g.has(k)) g.set(k, make()); return g.get(k) as G; };
export const sphere = (r: number, ...a: number[]) => geo(`s${r}${a}`, () => new THREE.SphereGeometry(r, 22, 16, ...a));
export const box = (x: number, y: number, z: number) => geo(`b${x}${y}${z}`, () => new THREE.BoxGeometry(x, y, z));
export const rbox = (x: number, y: number, z: number, r = 0.04) => geo(`rb${x}${y}${z}${r}`, () => {
  const s = new THREE.Shape(); const w = x / 2 - r, h = y / 2 - r;
  s.moveTo(-w, -y / 2); s.lineTo(w, -y / 2); s.quadraticCurveTo(x / 2, -y / 2, x / 2, -h); s.lineTo(x / 2, h); s.quadraticCurveTo(x / 2, y / 2, w, y / 2);
  s.lineTo(-w, y / 2); s.quadraticCurveTo(-x / 2, y / 2, -x / 2, h); s.lineTo(-x / 2, -h); s.quadraticCurveTo(-x / 2, -y / 2, -w, -y / 2);
  const e = new THREE.ExtrudeGeometry(s, { depth: z - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 6 });
  e.translate(0, 0, -(z - r * 2) / 2); return e;
});
export const cyl = (rt: number, rb: number, h: number, ...a: any[]) => geo(`c${rt}${rb}${h}${a}`, () => new THREE.CylinderGeometry(rt, rb, h, 24, 1, ...a));
export const capsule = (r: number, l: number) => geo(`cap${r}${l}`, () => new THREE.CapsuleGeometry(r, l, 8, 24));
export const cone = (r: number, h: number) => geo(`co${r}${h}`, () => new THREE.ConeGeometry(r, h, 24));
export const torus = (r: number, t: number, arc: number) => geo(`t${r}${t}${arc}`, () => new THREE.TorusGeometry(r, t, 10, 32, arc));
export const plane = (x: number, y: number) => geo(`p${x}${y}`, () => new THREE.PlaneGeometry(x, y));
