// Animation maths: easing, poses, expressions, per-frame character state.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOutBack = (x: number) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t));
const D = Math.PI / 180;

export type Pose = { lS: [number, number]; lE: number; rS: [number, number]; rE: number; head: [number, number]; lean: number; phone: 'none' | 'hand' | 'ear' };
const P = (lS: [number, number], lE: number, rS: [number, number], rE: number, head: [number, number] = [0, 0], lean = 0, phone: Pose['phone'] = 'none'): Pose =>
  ({ lS: [lS[0] * D, lS[1] * D], lE: lE * D, rS: [rS[0] * D, rS[1] * D], rE: rE * D, head: [head[0] * D, head[1] * D], lean: lean * D, phone });

export const POSES: Record<string, Pose> = {
  idle: P([-4, 10], -12, [-4, -10], -12),
  walk: P([0, 8], -15, [0, -8], -15, [0, 0], 4),
  phoneLook: P([-4, 10], -12, [-35, 8], -95, [14, 0], 3, 'hand'),
  phoneEar: P([-4, 10], -12, [-25, -48], -140, [0, -8], 0, 'ear'),
  typing: P([-42, 4], -48, [-42, -4], -48, [10, 0], 6),
  shock: P([-15, 125], -45, [-15, -125], -45, [-10, 0], -6),
  stop: P([-4, 10], -12, [-88, -8], -8, [-4, 0], -3),
  point: P([-4, 10], -12, [-118, -18], -2, [-6, 0], 0),
  thumbsUp: P([-4, 12], -12, [-55, -18], -95, [-4, 0], -2),
  wave: P([-4, 10], -12, [-10, -150], -30, [-4, 6], 0),
  rub: P([-48, 22], -95, [-48, -22], -95, [6, 0], 8),
  headset: P([-28, 55], -140, [-40, -6], -45, [4, 10], 4),
};

export type Expr = { brow: number; browY: number; eye: number; smile: number; open: number; pupil: [number, number]; asym: number };
export const EXPRS: Record<string, Expr> = {
  neutral: { brow: 0, browY: 0, eye: 1, smile: 0.25, open: 0, pupil: [0, 0], asym: 0 },
  happy: { brow: -0.15, browY: 0.02, eye: 0.9, smile: 1, open: 0.15, pupil: [0, 0], asym: 0 },
  curious: { brow: 0.1, browY: 0.03, eye: 1.08, smile: 0.4, open: 0, pupil: [0.3, -0.4], asym: 0.4 },
  worried: { brow: 0.5, browY: 0.02, eye: 1.05, smile: -0.6, open: 0, pupil: [0, 0], asym: 0 },
  shock: { brow: 0.35, browY: 0.07, eye: 1.3, smile: 0, open: 0.85, pupil: [0, 0], asym: 0 },
  suspicious: { brow: -0.45, browY: -0.02, eye: 0.6, smile: -0.2, open: 0, pupil: [0.4, -0.2], asym: 0.8 },
  determined: { brow: -0.55, browY: -0.02, eye: 0.85, smile: 0.5, open: 0, pupil: [0, 0], asym: 0 },
  sly: { brow: -0.5, browY: 0, eye: 0.7, smile: 0.9, open: 0, pupil: [-0.4, 0], asym: 0.9 },
  angry: { brow: -0.8, browY: -0.03, eye: 0.9, smile: -0.8, open: 0.3, pupil: [0, 0], asym: 0 },
};

const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  lS: [lerp(a.lS[0], b.lS[0], t), lerp(a.lS[1], b.lS[1], t)], lE: lerp(a.lE, b.lE, t),
  rS: [lerp(a.rS[0], b.rS[0], t), lerp(a.rS[1], b.rS[1], t)], rE: lerp(a.rE, b.rE, t),
  head: [lerp(a.head[0], b.head[0], t), lerp(a.head[1], b.head[1], t)], lean: lerp(a.lean, b.lean, t), phone: t < 0.5 ? a.phone : b.phone,
});
const mixExpr = (a: Expr, b: Expr, t: number): Expr => ({
  brow: lerp(a.brow, b.brow, t), browY: lerp(a.browY, b.browY, t), eye: lerp(a.eye, b.eye, t), smile: lerp(a.smile, b.smile, t),
  open: lerp(a.open, b.open, t), pupil: [lerp(a.pupil[0], b.pupil[0], t), lerp(a.pupil[1], b.pupil[1], t)], asym: lerp(a.asym, b.asym, t),
});

export type CharSpec = { pos: number[]; rot: number; pose: string; expr?: string; keys?: { t: number; pose?: string; expr?: string; rot?: number }[]; walkTo?: number[]; walkEnd?: number; enter?: string; enterAt?: number; exit?: string; exitAt?: number };
export type CharState = { pos: number[]; rot: number; pose: Pose; expr: Expr; walking: boolean; visible: number; poof: number; rise: number };

// Resolve a character's state at local scene time u (0..1), sceneLen in seconds.
export function charState(spec: CharSpec, u: number, sceneLen: number, f: number): CharState {
  const trans = Math.min(0.25, 0.3 / sceneLen); // ~0.3 s pose transitions (snappy, cartoon)
  let pose = POSES[spec.pose] ?? POSES.idle, expr = EXPRS[spec.expr ?? 'neutral'], rot = spec.rot;
  for (const k of spec.keys ?? []) {
    const t = ease((u - k.t) / trans);
    if (t <= 0) continue;
    if (k.pose) pose = mixPose(pose, POSES[k.pose], t);
    if (k.expr) expr = mixExpr(expr, EXPRS[k.expr], t);
    if (k.rot !== undefined) rot = lerp(rot, k.rot, t);
  }
  let pos = spec.pos, walking = false;
  if (spec.walkTo) {
    const we = spec.walkEnd ?? 0.5; const t = clamp(u / we);
    pos = lerp3(spec.pos, spec.walkTo, t); walking = t > 0 && t < 1;
    if (!walking && t >= 1 && spec.pose === 'walk' && !(spec.keys ?? []).length) pose = POSES.idle;
  }
  let visible = 1, poof = 0, rise = 1;
  if (spec.enter) { const t = (u - (spec.enterAt ?? 0)) / Math.min(0.3, 0.5 / sceneLen); visible = t > 0 ? 1 : 0; rise = easeOutBack(t); }
  if (spec.exit) { const t = (u - (spec.exitAt ?? 0)) / Math.min(0.3, 0.45 / sceneLen); poof = clamp(t); if (t >= 1) visible = 0; }
  return { pos, rot, pose, expr, walking, visible, poof, rise };
}
