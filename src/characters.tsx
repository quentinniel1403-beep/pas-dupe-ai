// PAS DUPE characters. Two roles: the hero (the person targeted by the scam) and le Filou (the scammer).
// The brand DNA is locked (toon shading, ink outline, big round head, Filou = black domino mask + green eyes),
// but each episode can cast a different hero and dress le Filou differently (episode.cast) so videos vary.
import React from 'react';
import * as THREE from 'three';
import { T, sphere, capsule, cyl, box, rbox, cone, torus, plane, toonMat } from './toon';
import { CharState, clamp } from './anim';

export const LOOKS = {
  leo: { skin: '#F2C29B', top: '#19D3C5', pants: '#2F4A7A', shoes: '#FFFFFF', sole: '#19D3C5', hair: '#5A3A22', pupil: '#1B1B2F', badge: '#FFC83D' },
  filou: { skin: '#E9B892', top: '#6B3FA0', pants: '#2A2140', shoes: '#15111F', sole: '#7CFF6B', hair: '#2A2140', pupil: '#163A12', badge: '#7CFF6B' },
};
type Kind = keyof typeof LOOKS;
type Look = typeof LOOKS.leo & { hairStyle?: string; glasses?: boolean; beard?: boolean; cap?: string; outfit?: string; tie?: string; cheeks?: boolean };
// Heroes (victims) — same proportions as Léo, different hair, clothes, skin, accessories.
export const HEROES: Record<string, Partial<Look>> = {
  leo: { hairStyle: 'spiky' },
  ines: { skin: '#C98E6B', top: '#FFC83D', pants: '#2B2B3A', shoes: '#FFFFFF', sole: '#FF4D5E', hair: '#1E1410', badge: '#19D3C5', hairStyle: 'ponytail' },
  mamie: { skin: '#F3CFB3', top: '#E07A9B', pants: '#5A5F7A', shoes: '#6B4A3A', sole: '#3A2A20', hair: '#E4E4EC', badge: '#FFC83D', hairStyle: 'bun', glasses: true },
  karim: { skin: '#A86F4C', top: '#3DDC84', pants: '#2F3B52', shoes: '#FFFFFF', sole: '#3DDC84', hair: '#1A1410', badge: '#FFC83D', hairStyle: 'short', beard: true },
  jules: { skin: '#F5D2B8', top: '#FF4D5E', pants: '#253047', shoes: '#FFFFFF', sole: '#FF4D5E', hair: '#C46A2B', badge: '#FFC83D', hairStyle: 'curly' },
  lina: { skin: '#E3A985', top: '#4DA3FF', pants: '#33304A', shoes: '#FFFFFF', sole: '#4DA3FF', hair: '#3A2A20', badge: '#FFC83D', hairStyle: 'bob', glasses: true },
  paul: { skin: '#EEC3A0', top: '#8C9BAE', pants: '#3A3F4F', shoes: '#4A3426', sole: '#2A1E16', hair: '#B8B8C4', badge: '#FFC83D', hairStyle: 'short', beard: true, glasses: true },
};
// Le Filou's disguises — the mask and green eyes always stay.
export const DISGUISES: Record<string, Partial<Look>> = {
  hood: { outfit: 'hood' },
  livreur: { top: '#F08A24', pants: '#3A2E26', outfit: 'cap', cap: '#7A4A1E' },
  costume: { top: '#2B2F3A', pants: '#22252E', shoes: '#111', outfit: 'suit', tie: '#FF4D5E' },
  casquette: { top: '#55318A', outfit: 'cap', cap: '#1B1B2F' },
};

const Arm: React.FC<{ side: 1 | -1; s: [number, number]; e: number; color: string; skin: string; children?: React.ReactNode }> = ({ side, s, e, color, skin, children }) => (
  <group position={[side * 0.36, 1.2, 0]} rotation={[s[0], 0, s[1]]}>
    <T geo={capsule(0.085, 0.22)} color={color} position={[0, -0.16, 0]} />
    <group position={[0, -0.33, 0]} rotation={[e, 0, 0]}>
      <T geo={capsule(0.075, 0.2)} color={color} position={[0, -0.13, 0]} />
      <T geo={sphere(0.085)} color={skin} position={[0, -0.32, 0]} />
      <group position={[0, -0.36, 0.02]}>{children}</group>
    </group>
  </group>
);

const Phone: React.FC<{ glow?: string }> = ({ glow = '#19D3C5' }) => (
  <group rotation={[Math.PI / 2 - 0.2, 0, 0]} position={[0, -0.02, 0.06]}>
    <T geo={rbox(0.13, 0.24, 0.025, 0.01)} color="#1A1A2E" ink={0.04} />
    <mesh position={[0, 0, 0.014]} geometry={plane(0.11, 0.2)} material={toonMat(glow, glow)} />
  </group>
);

const Hair: React.FC<{ L: Look }> = ({ L }) => {
  const c = L.hair; const st = L.hairStyle ?? 'spiky';
  const cap = (theta: number) => <T geo={sphere(0.42, 0, Math.PI * 2, 0, theta)} color={c} scale={[1.08, 1, 1]} position={[0, 0.02, -0.02]} side={THREE.DoubleSide} />;
  if (st === 'ponytail') return <group>{cap(1.25)}<T geo={sphere(0.13)} color={c} position={[0, 0.18, -0.45]} /><T geo={capsule(0.09, 0.28)} color={c} position={[0, -0.08, -0.5]} rotation={[0.25, 0, 0]} /></group>;
  if (st === 'bun') return <group>{cap(1.2)}<T geo={sphere(0.17)} color={c} position={[0, 0.45, -0.1]} /></group>;
  if (st === 'bob') return <group><T geo={sphere(0.45, Math.PI * 0.62, Math.PI * 1.76, 0, 1.9)} color={c} scale={[1.08, 1, 1.02]} position={[0, 0.0, -0.03]} side={THREE.DoubleSide} />{cap(1.2)}</group>;
  if (st === 'short') return cap(1.0);
  if (st === 'curly') return <group>{cap(1.15)}{[[-0.2, 0.36, 0.12], [0, 0.42, 0.16], [0.2, 0.36, 0.12], [-0.28, 0.25, -0.1], [0.28, 0.25, -0.1], [0, 0.38, -0.2]].map((p, i) => <T key={i} geo={sphere(0.13)} color={c} position={p} />)}</group>;
  return <group>{cap(1.2)}<T geo={cone(0.09, 0.26)} color={c} position={[0.06, 0.45, 0.14]} rotation={[0.6, 0, -0.35]} /><T geo={cone(0.07, 0.2)} color={c} position={[-0.1, 0.42, 0.2]} rotation={[0.8, 0, 0.4]} /></group>;
};

export const Character: React.FC<{ kind: Kind; st: CharState; f: number; mouth: number; blinkSeed?: number; headset?: boolean; look?: string }> = ({ kind, st, f, mouth, blinkSeed = 0, headset = false, look }) => {
  if (!st.visible) return null;
  const L: Look = { ...LOOKS[kind], ...(kind === 'leo' ? HEROES[look ?? 'leo'] ?? {} : DISGUISES[look ?? 'hood'] ?? {}) };
  const outfit = kind === 'filou' ? L.outfit ?? 'hood' : 'hoodie'; const p = st.pose; const e = st.expr;
  const breathe = Math.sin(f / 18 + blinkSeed) * 0.012;
  const sway = Math.sin(f / 37 + blinkSeed) * 0.03;
  const walk = st.walking ? Math.sin(f / 4.2) : 0;
  const bounce = st.walking ? Math.abs(Math.cos(f / 4.2)) * 0.05 : 0;
  // blink every ~3 s, 4 frames
  const bf = (f + blinkSeed * 40) % 95; const blink = bf < 4 ? Math.abs(bf - 2) / 2 : 1;
  const eyeY = clamp(e.eye * blink, 0.08, 1.4);
  const open = clamp(Math.max(mouth * 0.9, e.open), 0, 1);
  const scale = st.rise * (1 - st.poof * 0.6);
  const lS: [number, number] = st.walking ? [walk * 0.5, p.lS[1]] : p.lS;
  const rS: [number, number] = st.walking ? [-walk * 0.5, p.rS[1]] : p.rS;
  const wave = Math.abs(p.rS[1]) > 2.2 && p.phone === 'none' ? Math.sin(f / 3.5) * 0.35 : 0;
  const rub = kind === 'filou' && Math.abs(p.lE) > 1.5 && p.phone === 'none' && p.lS[1] < 0.6 ? Math.sin(f / 2.5) * 0.12 : 0;
  const skinFace = L.skin;
  return (
    <group position={[st.pos[0], st.pos[1] + bounce, st.pos[2]]} rotation={[0, st.rot, 0]} scale={[scale, scale, scale]}>
      {/* contact shadow blob */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}><circleGeometry args={[0.42, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.22} /></mesh>
      {/* legs */}
      {[1, -1].map((s) => (
        <group key={s} position={[s * 0.15, 0.62, 0]} rotation={[s * walk * 0.55, 0, 0]}>
          <T geo={capsule(0.1, 0.34)} color={L.pants} position={[0, -0.25, 0]} />
          <T geo={rbox(0.2, 0.12, 0.3, 0.05)} color={L.shoes} position={[0, -0.55, 0.06]} />
          <T geo={box(0.2, 0.03, 0.3)} color={L.sole} position={[0, -0.6, 0.06]} ink={0} />
        </group>
      ))}
      <group rotation={[p.lean, sway * 0.3, 0]} position={[0, 0, 0]}>
        {/* torso */}
        <group scale={[1, 1 + breathe, 1]}>
          <T geo={capsule(kind === 'filou' ? 0.3 : 0.34, 0.42)} color={L.top} position={[0, 0.98, 0]} />
          {/* hoodie pocket + badge */}
          {outfit !== 'suit' && <T geo={rbox(0.34, 0.14, 0.05, 0.03)} color={L.top} position={[0, 0.82, 0.31]} ink={0.03} />}
          {kind === 'leo' ? (
            <group position={[0.15, 1.12, 0.31]}>
              <T geo={cyl(0.07, 0.07, 0.02)} rotation={[Math.PI / 2, 0, 0]} color={L.badge} ink={0.04} />
              <mesh position={[0, 0, 0.012]}><circleGeometry args={[0.03, 24]} /><meshBasicMaterial color="#19D3C5" /></mesh>
            </group>
          ) : (
            <T geo={sphere(0.05)} color={L.badge} emissive="#2a6a22" position={[0.14, 1.12, 0.3]} ink={0.04} />
          )}
          {/* hood collar, or shirt + tie for a suit */}
          {outfit === 'suit' ? (
            <group>
              <T geo={cone(0.11, 0.3)} color="#F4F4F8" position={[0, 1.27, 0.27]} rotation={[Math.PI, 0, 0]} ink={0.015} />
              <T geo={box(0.07, 0.3, 0.03)} color={L.tie ?? '#FF4D5E'} position={[0, 1.12, 0.33]} ink={0.015} />
            </group>
          ) : (
            <T geo={torus(0.24, 0.07, Math.PI * 2)} color={L.top} position={[0, 1.36, -0.02]} rotation={[Math.PI / 2, 0, 0]} />
          )}
        </group>
        {/* arms */}
        <Arm side={1} s={[lS[0] + rub, lS[1]]} e={p.lE + rub} color={L.top} skin={L.skin} />
        <Arm side={-1} s={[rS[0] - rub, rS[1] + wave * 0.3]} e={p.rE + wave} color={L.top} skin={L.skin}>
          {p.phone === 'hand' && <Phone glow={kind === 'filou' ? '#7CFF6B' : '#19D3C5'} />}
          {p.phone === 'ear' && <group rotation={[0, 0, 0.3]}><Phone /></group>}
        </Arm>
        {/* head */}
        <group position={[0, 1.72, 0]} rotation={[p.head[0], p.head[1] + sway * 0.4, 0]}>
          <T geo={sphere(0.4)} color={skinFace} scale={[1.08, 1, 1]} ink={0.02} />
          {/* ears */}
          {[1, -1].map((s) => <T key={s} geo={sphere(0.08)} color={skinFace} position={[s * 0.43, -0.02, 0]} scale={[0.6, 1, 1]} />)}
          {kind === 'leo' ? <Hair L={L} /> : (
            <group>
              {outfit === 'hood' && <>
                {/* hood, open towards the face */}
                <T geo={sphere(0.5, Math.PI / 2 + 1.05, Math.PI * 2 - 2.1, 0, 2.3)} color={L.top === LOOKS.filou.top ? '#55318A' : L.top} position={[0, 0.04, -0.1]} scale={[1.02, 1.0, 1.0]} side={THREE.DoubleSide} />
                <T geo={cone(0.12, 0.3)} color={L.top} position={[0, 0.3, -0.42]} rotation={[-2.0, 0, 0]} />
              </>}
              {outfit === 'cap' && <>
                <T geo={sphere(0.42, 0, Math.PI * 2, 0, 1.25)} color={L.cap ?? '#1B1B2F'} scale={[1.08, 1, 1.05]} position={[0, 0.04, 0]} side={THREE.DoubleSide} />
                <T geo={box(0.42, 0.04, 0.26)} color={L.cap ?? '#1B1B2F'} position={[0, 0.2, 0.42]} rotation={[0.15, 0, 0]} />
              </>}
              {outfit === 'suit' && <T geo={sphere(0.42, 0, Math.PI * 2, 0, 1.15)} color="#15111F" scale={[1.08, 1, 1.02]} position={[0, 0.03, -0.02]} side={THREE.DoubleSide} />}
              {/* domino mask (always: brand DNA) */}
              <mesh position={[0, 0.07, 0]} scale={[1.09, 1, 1.01]}><cylinderGeometry args={[0.405, 0.405, 0.16, 32, 1, true, -1.15, 2.3]} /><meshBasicMaterial color="#111" side={THREE.DoubleSide} /></mesh>
            </group>
          )}
          {kind === 'leo' && L.beard && <T geo={sphere(0.36, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45)} color={L.hair} scale={[1.08, 1, 1.02]} position={[0, -0.02, 0.02]} side={THREE.DoubleSide} />}
          {kind === 'leo' && L.glasses && [1, -1].map((g) => <T key={g} geo={torus(0.11, 0.014, Math.PI * 2)} color="#1B1B2F" position={[g * 0.14, 0.07, 0.4]} ink={0} />)}
          {kind === 'leo' && L.glasses && <T geo={box(0.08, 0.02, 0.02)} color="#1B1B2F" position={[0, 0.09, 0.41]} ink={0} />}
          {/* eyes */}
          {[1, -1].map((s) => {
            const a = 1 + (s === 1 ? e.asym * 0.25 : -e.asym * 0.15);
            return (
              <group key={s} position={[s * 0.14, 0.07, 0.34]} scale={[1, eyeY * a, 1]}>
                <mesh geometry={sphere(0.095)} material={toonMat('#ffffff', '#555555')} scale={[1, 1.15, 0.55]} />
                <mesh geometry={sphere(0.05)} material={kind === 'filou' ? toonMat('#2FBF2A', '#145a10') : toonMat(L.pupil)} position={[e.pupil[0] * 0.03, e.pupil[1] * 0.03 + 0.005, 0.045]} scale={[1, 1.1, 0.5]} />
                <mesh geometry={sphere(0.016)} material={toonMat('#ffffff', '#ffffff')} position={[e.pupil[0] * 0.03 + 0.018, 0.03, 0.068]} />
              </group>
            );
          })}
          {/* brows */}
          {[1, -1].map((s) => (
            <mesh key={s} geometry={box(0.15, 0.035, 0.03)} material={toonMat(kind === 'leo' ? L.hair : '#111')}
              position={[s * 0.14, 0.21 + e.browY + (s === 1 ? e.asym * 0.03 : 0), 0.37]} rotation={[0, 0, -s * e.brow * 0.5]} />
          ))}
          {/* mouth: arc when closed, open ellipse when talking / shocked */}
          <group position={[0, -0.14, 0.37]}>
            {open > 0.08 ? (
              <group scale={[0.85 + open * 0.2, 0.25 + open * 0.95, 1]}>
                <mesh geometry={sphere(0.085)} material={toonMat('#5B1F2B')} scale={[1, 1, 0.35]} />
                <mesh geometry={sphere(0.05)} material={toonMat('#FF7A8A')} position={[0, -0.04, 0.02]} scale={[1, 0.5, 0.3]} />
              </group>
            ) : (
              <mesh geometry={torus(0.08, 0.016, Math.PI)} material={toonMat('#5B1F2B')}
                rotation={[0, 0, e.smile >= 0 ? Math.PI : 0]} scale={[1 + e.asym * 0.1, Math.max(0.2, Math.abs(e.smile)), 1]}
                position={[e.asym * 0.03, e.smile >= 0 ? 0.03 : -0.03, 0]} />
            )}
          </group>
          {/* cheeks */}
          {kind === 'leo' && !L.beard && [1, -1].map((s) => <mesh key={s} position={[s * 0.25, -0.08, 0.3]}><circleGeometry args={[0.05, 20]} /><meshBasicMaterial color="#FF9C8A" transparent opacity={0.55} /></mesh>)}
          {/* headset */}
          {headset && (
            <group>
              <T geo={torus(0.44, 0.02, Math.PI)} color="#222" position={[0, 0.05, 0]} />
              <T geo={cyl(0.07, 0.07, 0.05)} color="#222" position={[0.44, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
              <T geo={cyl(0.01, 0.01, 0.3)} color="#222" position={[0.38, -0.16, 0.14]} rotation={[0.9, 0, 0.4]} />
              <T geo={sphere(0.03)} color="#7CFF6B" emissive="#2a6a22" position={[0.28, -0.26, 0.27]} />
            </group>
          )}
        </group>
      </group>
      {/* poof cloud */}
      {st.poof > 0 && st.poof < 1 && [0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos(i) * 0.5 * st.poof, 1 + Math.sin(i * 2) * 0.6 * st.poof, Math.sin(i) * 0.3]} scale={0.3 + st.poof * 0.6}>
          <sphereGeometry args={[0.35, 12, 10]} /><meshBasicMaterial color="#B38BE0" transparent opacity={1 - st.poof} />
        </mesh>
      ))}
    </group>
  );
};
