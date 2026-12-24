// The four PAS DUPE sets. Each lives at its own world origin; cameras are set-relative.
import React from 'react';
import * as THREE from 'three';
import { T, box, rbox, cyl, sphere, cone, plane, toonMat } from './toon';
import { qrTexture, monitorTexture, lairScreen } from './screens';
import { ease, clamp } from './anim';

const Ground: React.FC<{ color: string; size?: number }> = ({ color, size = 40 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={plane(size, size)} material={toonMat(color)} />
);
const Tree: React.FC<{ p: number[]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p as any} scale={s}>
    <T geo={cyl(0.08, 0.12, 1.2)} color="#7A4E2D" position={[0, 0.6, 0]} />
    <T geo={sphere(0.6)} color="#3FAE5A" position={[0, 1.55, 0]} />
    <T geo={sphere(0.42)} color="#4CC46A" position={[0.35, 1.85, 0.1]} />
  </group>
);
const Building: React.FC<{ p: number[]; w: number; h: number; color: string }> = ({ p, w, h, color }) => (
  <group position={p as any}>
    <T geo={box(w, h, 2)} color={color} position={[0, h / 2, 0]} receive ink={0.01} />
    {Array.from({ length: Math.floor(h / 1.1) }).flatMap((_, r) => Array.from({ length: Math.floor(w / 0.9) }).map((__, c) => (
      <mesh key={`${r}-${c}`} geometry={box(0.5, 0.6, 0.04)} material={toonMat((r + c) % 3 ? '#9FD8F5' : '#FFE9A8', (r + c) % 3 ? '#1d3a4a' : '#5a4a20')}
        position={[-w / 2 + 0.55 + c * 0.9, 1.0 + r * 1.1, 1.01]} />
    )))}
  </group>
);

export const Street: React.FC<{ peel: number }> = ({ peel }) => (
  <group>
    <Ground color="#8E98A8" />
    {/* sidewalk + kerb + road */}
    <T geo={box(30, 0.12, 3.2)} color="#C9CED8" position={[0, 0.06, 0]} receive ink={0} />
    <T geo={box(30, 0.14, 0.2)} color="#E8EBF0" position={[0, 0.07, 1.65]} receive ink={0} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 4]} geometry={plane(30, 4.5)} material={toonMat('#3B4252')} receiveShadow />
    {[-6, -3, 0, 3, 6].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, 4]} geometry={plane(1.4, 0.12)} material={toonMat('#F5F5F5')} />)}
    {/* parking meter: hero prop */}
    <group position={[0.9, 0.12, 0]}>
      <T geo={cyl(0.06, 0.08, 1.0)} color="#5C6474" position={[0, 0.5, 0]} />
      <T geo={rbox(0.42, 0.62, 0.3, 0.06)} color="#19446E" position={[0, 1.25, 0]} />
      <mesh position={[0, 1.42, 0.152]} geometry={plane(0.3, 0.12)} material={toonMat('#7CE0D8', '#2a6a66')} />
      <T geo={rbox(0.2, 0.06, 0.04, 0.015)} color="#FFC83D" position={[0, 1.02, 0.15]} ink={0.04} />
      {/* genuine QR underneath, fake sticker on top that peels off */}
      <mesh position={[0, 1.22, 0.153]} geometry={plane(0.2, 0.235)}><meshBasicMaterial map={qrTexture(11, 'OFFICIEL')} /></mesh>
      <group position={[0.1, 1.22 - 0.117, 0.158]} rotation={[0, 0, ease(peel) * -0.9]} >
        <group position={[-0.1, 0.117 - ease(peel) * 0.3, ease(peel) * 0.05]}>
          <mesh geometry={plane(0.215, 0.25)}><meshBasicMaterial map={qrTexture(77)} transparent opacity={1 - clamp(peel * 1.5 - 0.5)} /></mesh>
        </group>
      </group>
    </group>
    {/* background */}
    <Building p={[-4.5, 0, -3]} w={4} h={7} color="#F3B562" />
    <Building p={[0, 0, -3.4]} w={4.6} h={9} color="#E07A8C" />
    <Building p={[4.8, 0, -3]} w={4.2} h={6.5} color="#7FB3D5" />
    <Building p={[-9, 0, -3.2]} w={4} h={8} color="#A28CD6" />
    <Tree p={[-2.4, 0.12, -1]} />
    <Tree p={[3.2, 0.12, -1.1]} s={1.1} />
    {/* lamp post */}
    <group position={[-1.6, 0.12, 1.2]}>
      <T geo={cyl(0.05, 0.07, 3.2)} color="#2E3440" position={[0, 1.6, 0]} />
      <T geo={sphere(0.18)} color="#FFF3B0" emissive="#806a2a" position={[0, 3.25, 0]} />
    </group>
    {/* parked car */}
    <group position={[-5.5, 0, 3.0]}>
      <T geo={rbox(2.4, 0.6, 1.2, 0.2)} color="#FF4D5E" position={[0, 0.55, 0]} />
      <T geo={rbox(1.4, 0.5, 1.1, 0.18)} color="#FF4D5E" position={[-0.1, 1.05, 0]} />
      <mesh geometry={box(1.25, 0.36, 1.12)} material={toonMat('#9FD8F5', '#1d3a4a')} position={[-0.1, 1.07, 0]} />
      {[[-0.8, 0.6], [0.8, 0.6], [-0.8, -0.6], [0.8, -0.6]].map(([x, z]) => <T key={`${x}${z}`} geo={cyl(0.24, 0.24, 0.2)} color="#222" position={[x, 0.24, z]} rotation={[Math.PI / 2, 0, 0]} />)}
    </group>
  </group>
);

export const Home: React.FC = () => (
  <group>
    <Ground color="#C99E72" />
    {/* floor boards hint */}
    {[-3, -1.5, 0, 1.5, 3].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.002, 0]} geometry={plane(0.03, 20)} material={toonMat('#a97f55')} />)}
    <T geo={box(12, 5, 0.2)} color="#F6E7C8" position={[0, 2.5, -2]} receive ink={0} />
    <T geo={box(0.2, 5, 12)} color="#EBD6AE" position={[-3.5, 2.5, 2]} receive ink={0} />
    {/* window */}
    <group position={[1.6, 2.1, -1.88]}>
      <T geo={box(1.8, 1.4, 0.08)} color="#FFFFFF" />
      <mesh position={[0, 0, 0.05]} geometry={plane(1.6, 1.2)} material={toonMat('#9FD8F5', '#3a6a8a')} />
      <mesh position={[0, 0, 0.06]} geometry={box(0.05, 1.2, 0.01)} material={toonMat('#fff')} />
    </group>
    {/* sofa */}
    <group position={[-1.8, 0, -1.2]}>
      <T geo={rbox(2.2, 0.45, 0.9, 0.12)} color="#19D3C5" position={[0, 0.35, 0]} />
      <T geo={rbox(2.2, 0.8, 0.25, 0.12)} color="#14B3A7" position={[0, 0.75, -0.38]} />
      <T geo={rbox(0.25, 0.6, 0.9, 0.1)} color="#14B3A7" position={[-1.1, 0.55, 0]} />
      <T geo={rbox(0.25, 0.6, 0.9, 0.1)} color="#14B3A7" position={[1.1, 0.55, 0]} />
      <T geo={rbox(0.5, 0.4, 0.15, 0.08)} color="#FFC83D" position={[-0.5, 0.75, -0.2]} rotation={[0, 0, 0.2]} />
    </group>
    {/* plant + lamp + frame */}
    <group position={[2.9, 0, -1.3]}>
      <T geo={cyl(0.22, 0.17, 0.45)} color="#E07A5F" position={[0, 0.23, 0]} />
      <T geo={sphere(0.35)} color="#3FAE5A" position={[0, 0.75, 0]} />
      <T geo={cone(0.15, 0.6)} color="#4CC46A" position={[0.15, 1.05, 0]} rotation={[0, 0, -0.3]} />
    </group>
    <group position={[-3.0, 0, 0.4]}>
      <T geo={cyl(0.03, 0.03, 1.6)} color="#333" position={[0, 0.8, 0]} />
      <T geo={cone(0.3, 0.35)} color="#FFE9A8" emissive="#6a5a20" position={[0, 1.7, 0]} />
    </group>
    <group position={[-1.8, 2.3, -1.88]}><T geo={box(1.0, 0.7, 0.05)} color="#6B3FA0" /><mesh position={[0, 0, 0.03]} geometry={plane(0.85, 0.55)} material={toonMat('#FFC83D')} /></group>
  </group>
);

export const Lair: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Ground color="#231A35" />
    <T geo={box(12, 5, 0.2)} color="#2F2347" position={[0, 2.5, -1.6]} receive ink={0} />
    {/* screens wall */}
    {[[-1.1, 2.2], [0, 2.4], [1.1, 2.2], [-0.55, 1.5], [0.55, 1.5]].map(([x, y], i) => (
      <group key={i} position={[x, y, -1.45]}>
        <T geo={box(1.0, 0.65, 0.08)} color="#111" ink={0.01} />
        <mesh position={[0, 0, 0.045]} geometry={plane(0.92, 0.57)}><meshBasicMaterial map={lairScreen(i)} /></mesh>
      </group>
    ))}
    {/* desk */}
    <T geo={box(2.4, 0.08, 0.9)} color="#3A2C55" position={[0, 0.85, -0.65]} />
    <T geo={box(0.08, 0.85, 0.8)} color="#2A2040" position={[-1.1, 0.42, -0.65]} />
    <T geo={box(0.08, 0.85, 0.8)} color="#2A2040" position={[1.1, 0.42, -0.65]} />
    <T geo={rbox(0.5, 0.04, 0.2, 0.015)} color="#222" position={[0.4, 0.91, -0.55]} />
    {/* stacks of "cards", a money bag */}
    <T geo={sphere(0.22)} color="#C9A45C" position={[-0.8, 1.08, -0.7]} scale={[1, 1.1, 1]} />
    <T geo={cone(0.08, 0.12)} color="#C9A45C" position={[-0.8, 1.35, -0.7]} />
    <pointLight position={[0, 2, 0.5]} color="#7CFF6B" intensity={3 + Math.sin(f / 6) * 0.8} distance={6} />
  </group>
);

export const Office: React.FC<{ screen: string; f: number }> = ({ screen, f }) => (
  <group>
    <Ground color="#B7C4D6" />
    <T geo={box(12, 5, 0.2)} color="#E6EEF7" position={[0, 2.5, -2]} receive ink={0} />
    <T geo={box(0.2, 5, 12)} color="#D7E2EF" position={[-3.2, 2.5, 2]} receive ink={0} />
    {/* standing desk with monitor, angled toward the hero */}
    <group position={[-0.75, 0, -0.35]} rotation={[0, 0.65, 0]}>
      <T geo={box(1.5, 0.07, 0.75)} color="#F2F2F2" position={[0, 1.05, 0]} />
      <T geo={box(0.08, 1.05, 0.08)} color="#5C6474" position={[-0.65, 0.52, 0]} />
      <T geo={box(0.08, 1.05, 0.08)} color="#5C6474" position={[0.65, 0.52, 0]} />
      <T geo={box(0.1, 0.35, 0.06)} color="#333" position={[0, 1.25, -0.2]} />
      <group position={[0, 1.65, -0.18]}>
        <T geo={rbox(1.15, 0.74, 0.06, 0.02)} color="#1A1A2E" ink={0.015} />
        <mesh position={[0, 0, 0.032]} geometry={plane(1.07, 0.66)}>
          <meshBasicMaterial map={monitorTexture(screen)} color={screen === 'alert' ? (Math.floor(f / 8) % 2 ? '#ffffff' : '#ffb3b3') : '#ffffff'} />
        </mesh>
      </group>
      <T geo={rbox(0.55, 0.03, 0.18, 0.01)} color="#ddd" position={[0, 1.1, 0.12]} />
      {screen === 'alert' && <pointLight position={[0, 1.6, 0.5]} color="#ff3b3b" intensity={4 + Math.sin(f / 3) * 2} distance={4} />}
    </group>
    {/* shelf + plant + poster */}
    <group position={[1.9, 0, -1.6]}>
      <T geo={box(1.2, 1.6, 0.4)} color="#FFC83D" position={[0, 0.8, 0]} />
      {[0.4, 0.8, 1.2].map((y) => <T key={y} geo={box(1.1, 0.05, 0.38)} color="#E0A82E" position={[0, y, 0.02]} ink={0} />)}
      <T geo={sphere(0.3)} color="#3FAE5A" position={[0.2, 1.9, 0]} />
    </group>
    <group position={[0.4, 2.6, -1.88]}><T geo={box(1.1, 0.8, 0.04)} color="#19D3C5" /><mesh position={[0, 0, 0.03]} geometry={plane(0.9, 0.6)} material={toonMat('#0E1A2B')} /></group>
  </group>
);

// ---------- New worlds (Dec 2026): café terrace, train platform, park, supermarket aisle.
const Chair: React.FC<{ p: number[]; r?: number; c?: string }> = ({ p, r = 0, c = '#2E3440' }) => (
  <group position={p as any} rotation={[0, r, 0]}>
    <T geo={box(0.42, 0.05, 0.42)} color={c} position={[0, 0.46, 0]} />
    <T geo={box(0.42, 0.45, 0.05)} color={c} position={[0, 0.7, -0.19]} />
    {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([x, z]) => <T key={`${x}${z}`} geo={cyl(0.02, 0.02, 0.46)} color={c} position={[x, 0.23, z]} ink={0.012} />)}
  </group>
);
const CafeTable: React.FC<{ p: number[]; cup?: boolean; umbrella?: string }> = ({ p, cup, umbrella }) => (
  <group position={p as any}>
    <T geo={cyl(0.38, 0.38, 0.04)} color="#F2F2F2" position={[0, 0.75, 0]} />
    <T geo={cyl(0.03, 0.03, 0.75)} color="#2E3440" position={[0, 0.37, 0]} />
    <T geo={cyl(0.2, 0.2, 0.03)} color="#2E3440" position={[0, 0.015, 0]} />
    {cup && <group position={[0.1, 0.8, 0.05]}><T geo={cyl(0.06, 0.05, 0.09)} color="#FFFFFF" /><T geo={cyl(0.12, 0.12, 0.01)} color="#FFFFFF" position={[0, -0.045, 0]} /></group>}
    {umbrella && <group><T geo={cyl(0.025, 0.025, 2.2)} color="#EEE" position={[0, 1.1, 0]} /><T geo={cone(1.3, 0.45)} color={umbrella} position={[0, 2.3, 0]} /></group>}
  </group>
);
export const Cafe: React.FC = () => (
  <group>
    <Ground color="#B9A58C" />
    {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.002, 0]} geometry={plane(0.03, 20)} material={toonMat('#9C8A73')} />)}
    {/* storefront */}
    <T geo={box(12, 5, 0.3)} color="#2F5D50" position={[0, 2.5, -2.6]} receive ink={0} />
    <mesh position={[-1.2, 1.4, -2.44]} geometry={plane(2.6, 1.9)} material={toonMat('#FFE3A8', '#5a4520')} />
    <mesh position={[2.2, 1.4, -2.44]} geometry={plane(1.6, 1.9)} material={toonMat('#FFE3A8', '#5a4520')} />
    <mesh position={[0.6, 3.3, -2.43]} geometry={plane(3.4, 0.5)} material={toonMat('#F5EBD8')} />
    {/* striped awning */}
    {Array.from({ length: 12 }).map((_, i) => <T key={i} geo={box(0.5, 0.06, 1.3)} color={i % 2 ? '#FFFFFF' : '#E63946'} position={[-2.75 + i * 0.5, 2.75, -1.9]} rotation={[0.35, 0, 0]} ink={0.008} />)}
    <CafeTable p={[-1.0, 0, -0.4]} cup />
    <Chair p={[-1.55, 0, -0.4]} r={Math.PI / 2} />
    <CafeTable p={[1.6, 0, -1.0]} umbrella="#FFC83D" />
    <Chair p={[2.1, 0, -1.0]} r={-Math.PI / 2} c="#6B3FA0" />
    <CafeTable p={[-2.8, 0, 0.6]} />
    {/* plants in pots */}
    {[[-3.4, -1.6], [3.4, -1.6]].map(([x, z]) => <group key={x} position={[x, 0, z]}><T geo={box(0.5, 0.5, 0.5)} color="#C46A3A" position={[0, 0.25, 0]} /><T geo={sphere(0.42)} color="#3FAE5A" position={[0, 0.8, 0]} /></group>)}
  </group>
);

export const Station: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Ground color="#5B6070" />
    {/* platform + yellow safety line */}
    <T geo={box(30, 0.5, 4)} color="#AEB4C0" position={[0, -0.25, 0.4]} receive ink={0} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -1.35]} geometry={plane(30, 0.14)} material={toonMat('#FFD23F')} />
    {/* train behind the hero, slowly sliding */}
    <group position={[-2 + ((f * 0.01) % 2), 0, -3.0]}>
      <T geo={rbox(16, 2.3, 2.2, 0.3)} color="#E9EEF5" position={[0, 0.9, 0]} receive />
      <T geo={box(16.1, 0.35, 2.25)} color="#2B6CB0" position={[0, 0.2, 0]} ink={0.008} />
      <T geo={box(16.1, 0.12, 2.25)} color="#E63946" position={[0, 1.55, 0]} ink={0} />
      {Array.from({ length: 10 }).map((_, i) => <mesh key={i} position={[-7 + i * 1.55, 1.15, 1.115]} geometry={plane(1.0, 0.55)} material={toonMat('#9FD8F5', '#1d3a4a')} />)}
    </group>
    {/* canopy pillars + roof */}
    {[-3, 3].map((x) => <T key={x} geo={cyl(0.1, 0.1, 3.4)} color="#3B4252" position={[x, 1.7, -0.9]} />)}
    <T geo={box(12, 0.15, 3)} color="#3B4252" position={[0, 3.45, -0.6]} ink={0.01} />
    {/* departures board */}
    <group position={[1.6, 2.7, -0.9]}>
      <T geo={box(1.6, 0.6, 0.12)} color="#14121F" />
      {[0, 1, 2].map((r) => <mesh key={r} position={[0, 0.17 - r * 0.17, 0.065]} geometry={plane(1.4, 0.1)} material={toonMat(r === 0 ? '#FFC83D' : '#F2F2F2', r === 0 ? '#6a5010' : '#555')} />)}
    </group>
    {/* bench */}
    <group position={[-1.7, 0, -0.6]}>
      <T geo={box(1.4, 0.07, 0.4)} color="#C46A3A" position={[0, 0.45, 0]} />
      <T geo={box(1.4, 0.35, 0.05)} color="#C46A3A" position={[0, 0.72, -0.18]} />
      {[-0.6, 0.6].map((x) => <T key={x} geo={box(0.06, 0.45, 0.35)} color="#2E3440" position={[x, 0.22, 0]} />)}
    </group>
    {/* clock */}
    <group position={[-3, 2.9, -0.78]}><T geo={cyl(0.28, 0.28, 0.08)} color="#FFFFFF" rotation={[Math.PI / 2, 0, 0]} /><T geo={box(0.03, 0.2, 0.02)} color="#111" position={[0, 0.07, 0.05]} /></group>
  </group>
);

export const Park: React.FC = () => (
  <group>
    <Ground color="#79C267" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.2]} geometry={plane(30, 1.8)} material={toonMat('#E3CFA4')} receiveShadow />
    <Tree p={[-2.6, 0, -1.8]} s={1.4} />
    <Tree p={[2.8, 0, -2.4]} s={1.6} />
    <Tree p={[-5.5, 0, -4]} s={1.8} />
    <Tree p={[5.5, 0, -4.5]} s={1.5} />
    <Tree p={[0.6, 0, -5]} s={2} />
    {/* bench */}
    <group position={[1.4, 0, -0.8]} rotation={[0, -0.25, 0]}>
      <T geo={box(1.5, 0.07, 0.45)} color="#8B5A2B" position={[0, 0.45, 0]} />
      <T geo={box(1.5, 0.4, 0.06)} color="#8B5A2B" position={[0, 0.75, -0.2]} />
      {[-0.65, 0.65].map((x) => <T key={x} geo={box(0.06, 0.45, 0.4)} color="#2E3440" position={[x, 0.22, 0]} />)}
    </group>
    {/* fountain */}
    <group position={[-1.9, 0, -0.9]}>
      <T geo={cyl(0.75, 0.8, 0.35)} color="#C9CED8" position={[0, 0.17, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.36, 0]} geometry={plane(1.2, 1.2)} material={toonMat('#5EC8F2', '#1d4a6a')} />
      <T geo={cyl(0.08, 0.1, 0.8)} color="#C9CED8" position={[0, 0.6, 0]} />
      <T geo={sphere(0.18)} color="#9FD8F5" position={[0, 1.05, 0]} />
    </group>
    {/* flowers */}
    {[[-0.9, 1.3, '#FF4D5E'], [-0.6, 1.4, '#FFC83D'], [0.9, 1.35, '#B98CFF'], [1.2, 1.25, '#FF4D5E'], [-3.2, 0.5, '#FFC83D']].map(([x, z, c]: any) => <T key={`${x}${z}`} geo={sphere(0.08)} color={c} position={[x, 0.12, z]} ink={0.01} />)}
    <group position={[3.2, 0, 0.6]}>
      <T geo={cyl(0.05, 0.07, 2.8)} color="#2E3440" position={[0, 1.4, 0]} />
      <T geo={sphere(0.16)} color="#FFF3B0" emissive="#806a2a" position={[0, 2.85, 0]} />
    </group>
  </group>
);

const PRODUCT = ['#E63946', '#FFC83D', '#19D3C5', '#6B3FA0', '#3DDC84', '#FF8C42', '#2B6CB0'];
const Shelf: React.FC<{ p: number[]; r: number; seed: number }> = ({ p, r, seed }) => (
  <group position={p as any} rotation={[0, r, 0]}>
    <T geo={box(3.2, 2.2, 0.6)} color="#DDE3EA" position={[0, 1.1, -0.05]} ink={0.01} />
    {[0, 1, 2, 3].flatMap((row) => Array.from({ length: 8 }).map((_, i) => {
      const c = PRODUCT[(i * 3 + row * 5 + seed) % PRODUCT.length]; const h = 0.28 + ((i + row + seed) % 3) * 0.06;
      return <mesh key={`${row}-${i}`} geometry={box(0.3, h, 0.25)} material={toonMat(c)} position={[-1.4 + i * 0.4, 0.25 + row * 0.52 + h / 2, 0.3]} />;
    }))}
    <mesh position={[0, 2.35, 0.26]} geometry={plane(1.2, 0.28)} material={toonMat('#FF4D5E', '#5a1010')} />
  </group>
);
export const Shop: React.FC = () => (
  <group>
    <Ground color="#E8ECF1" />
    {[-3, -1.5, 0, 1.5, 3].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.002, 0]} geometry={plane(0.025, 20)} material={toonMat('#C8CED6')} />)}
    <T geo={box(14, 5, 0.2)} color="#F7F3E8" position={[0, 2.5, -3.2]} receive ink={0} />
    <Shelf p={[-2.3, 0, -1.6]} r={0.5} seed={0} />
    <Shelf p={[2.3, 0, -1.6]} r={-0.5} seed={3} />
    <Shelf p={[0, 0, -3.0]} r={0} seed={5} />
    {/* hanging promo sign */}
    <group position={[0, 3.9, -2.6]}>
      <T geo={box(2.2, 0.6, 0.06)} color="#FFC83D" />
      <mesh position={[0, 0, 0.035]} geometry={plane(1.9, 0.38)} material={toonMat('#E63946', '#5a1010')} />
    </group>
    {/* shopping cart */}
    <group position={[-1.3, 0, 0.4]} rotation={[0, 0.6, 0]}>
      <T geo={box(0.7, 0.45, 0.45)} color="#AEB4C0" position={[0, 0.75, 0]} ink={0.012} />
      <T geo={cyl(0.015, 0.015, 0.5)} color="#E63946" position={[-0.38, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {[[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]].map(([x, z]) => <T key={`${x}${z}`} geo={cyl(0.06, 0.06, 0.04)} color="#222" position={[x, 0.06, z]} rotation={[Math.PI / 2, 0, 0]} />)}
      <T geo={box(0.2, 0.18, 0.2)} color="#19D3C5" position={[0.1, 1.02, 0]} />
    </group>
  </group>
);
