// Canvas textures for in-world screens (monitor, QR stickers, lair screens).
import * as THREE from 'three';
const cache = new Map<string, THREE.CanvasTexture>();
const mk = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  if (cache.has(key)) return cache.get(key)!;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!; draw(c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
};
const rand = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const qrTexture = (seed: number, label?: string) => mk(`qr${seed}${label}`, 256, 300, (c) => {
  const r = rand(seed); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 300); const n = 21, s = 10, o = 23;
  c.fillStyle = '#111';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() > 0.5) c.fillRect(o + x * s, o + y * s, s, s);
  for (const [fx, fy] of [[0, 0], [14, 0], [0, 14]]) {
    c.fillStyle = '#111'; c.fillRect(o + fx * s, o + fy * s, 7 * s, 7 * s); c.fillStyle = '#fff'; c.fillRect(o + (fx + 1) * s, o + (fy + 1) * s, 5 * s, 5 * s);
    c.fillStyle = '#111'; c.fillRect(o + (fx + 2) * s, o + (fy + 2) * s, 3 * s, 3 * s);
  }
  if (label) { c.fillStyle = '#111'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText(label, 128, 284); }
});
export const monitorTexture = (kind: string) => mk(`mon${kind}`, 640, 400, (c) => {
  if (kind === 'alert') {
    c.fillStyle = '#C8102E'; c.fillRect(0, 0, 640, 400); c.fillStyle = '#fff'; c.textAlign = 'center';
    c.font = 'bold 90px sans-serif'; c.fillText('⚠', 320, 120); c.font = 'bold 48px sans-serif'; c.fillText('VIRUS DÉTECTÉ !', 320, 190);
    c.font = '28px sans-serif'; c.fillText('Votre ordinateur est bloqué', 320, 240); c.fillStyle = '#FFE14D'; c.fillRect(110, 270, 420, 70);
    c.fillStyle = '#C8102E'; c.font = 'bold 34px sans-serif'; c.fillText('☎ 01 XX XX XX XX', 320, 318);
    c.fillStyle = '#fff'; c.font = '18px sans-serif'; c.fillText('exemple fictif', 320, 385);
  } else {
    const g = c.createLinearGradient(0, 0, 640, 400); g.addColorStop(0, '#1B6CA8'); g.addColorStop(1, '#19D3C5'); c.fillStyle = g; c.fillRect(0, 0, 640, 400);
    c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(60, 50, 520, 290); c.fillStyle = '#e4e8ef'; c.fillRect(60, 50, 520, 34);
    c.fillStyle = '#0E1A2B'; c.font = 'bold 30px sans-serif'; c.fillText('Recettes de crêpes', 90, 140);
    c.fillStyle = '#9aa5b4'; for (let i = 0; i < 6; i++) c.fillRect(90, 165 + i * 26, 420 - (i % 3) * 60, 12);
    c.fillStyle = '#0E1A2B'; c.fillRect(0, 368, 640, 32);
  }
});
export const lairScreen = (i: number) => mk(`lair${i}`, 320, 200, (c) => {
  c.fillStyle = '#061209'; c.fillRect(0, 0, 320, 200); c.fillStyle = '#7CFF6B'; c.font = '16px monospace'; const r = rand(i + 3);
  for (let y = 18; y < 200; y += 20) { let s = ''; for (let k = 0; k < 26; k++) s += r() > 0.5 ? '1' : '0'; c.fillText(s, 12, y); }
  c.fillStyle = '#FF4D5E'; c.font = 'bold 22px monospace'; c.fillText(i % 2 ? '€€€ +900' : 'CODE ?', 180, 100);
});
