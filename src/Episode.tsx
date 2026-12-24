import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Character } from './characters';
import { setStyle } from './toon';
import { Street, Home, Lair, Office, Cafe, Station, Park, Shop } from './sets';
import { charState, ease, lerp3, clamp } from './anim';
import { Fonts, Logo, Hook, Warn, Tips, Subscribe, Insert, Subtitles, Quiz, Stamp, Sign, Rewind, Pov, setTheme } from './overlays';

const DPR = 0.62; // 3D drawn at ~670x1190 then upscaled; 2D overlays stay full-res (software GL is the bottleneck)
export type EpisodeProps = { timeline: any; mouths: Record<string, number[]> };

const SKY: Record<string, string> = { street: '#8FD3FF', home: '#F6E7C8', lair: '#1A1228', office: '#E6EEF7', cafe: '#8FD3FF', station: '#AFC8E0', park: '#8FD3FF', shop: '#F7F3E8' };
const OUTDOOR = new Set(['street', 'cafe', 'station', 'park']);
// Lighting moods (episode.style.mood) so episodes don't all look alike. The lair keeps its own purple mood.
type Mood = { sky?: string; hemi: [string, string, number]; key: [string, number, [number, number, number]]; fill: [string, number]; fog?: string; grade?: string };
const MOODS: Record<string, Mood> = {
  day: { hemi: ['#FFFFFF', '#8A7A66', 1.7], key: ['#FFFFFF', 2.4, [3, 6, 5]], fill: ['#BFD9FF', 0.8], fog: '#BFE6FF' },
  sunset: { sky: '#FFB98A', hemi: ['#FFE3C8', '#6E4F66', 1.45], key: ['#FFB070', 2.7, [5, 3, 4]], fill: ['#8FA8FF', 0.75], fog: '#FFC9A3', grade: 'rgba(255,120,60,.10)' },
  night: { sky: '#1B2A4A', hemi: ['#9DB4EA', '#1a1a2a', 1.05], key: ['#C9DAFF', 1.5, [3, 6, 5]], fill: ['#FFC83D', 1.1], fog: '#22355C', grade: 'rgba(20,30,90,.16)' },
  overcast: { sky: '#B8C7D6', hemi: ['#F0F4F8', '#7A7A80', 2.0], key: ['#FFFFFF', 1.3, [2, 7, 4]], fill: ['#DDE6F0', 1.0], fog: '#C9D4DE', grade: 'rgba(90,110,130,.08)' },
};

const Cam: React.FC<{ cam: any; u: number; f: number }> = ({ cam, u, f }) => {
  const { camera } = useThree();
  const t = ease(u);
  const l = lerp3(cam.look, cam.look2 ?? cam.look, t); const k = cam.dist ?? 1.75;
  const p = lerp3(cam.pos, cam.pos2 ?? cam.pos, t).map((v, i) => l[i] + (v - l[i]) * k);
  l[1] += 0.12; // keep heads in the middle band, overlays above, subtitles below
  const hx = Math.sin(f / 23) * 0.012 + Math.sin(f / 9.7) * 0.004, hy = Math.cos(f / 19) * 0.01;
  camera.position.set(p[0] + hx, p[1] + hy, p[2]); camera.lookAt(l[0], l[1], l[2]);
  (camera as any).fov = cam.fov ?? 38; camera.updateProjectionMatrix();
  return null;
};

export const Episode: React.FC<EpisodeProps> = ({ timeline, mouths, no3d, clean, dpr }: any) => {
  // clean = thumbnail mode: no subtitles / overlays / cut flash, full-resolution 3D.
  const frame = useCurrentFrame(); const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const scene = timeline.scenes.find((s: any) => frame >= s.startFrame && frame < s.endFrame) ?? timeline.scenes[timeline.scenes.length - 1];
  const sf = frame - scene.startFrame; const len = scene.endFrame - scene.startFrame; const u = clamp(sf / len); const secs = len / fps;
  const mouthAt = (who: string) => mouths[who]?.[frame] ?? 0;
  let screen = scene.screen ?? 'desktop';
  for (const k of scene.screenAt ?? []) if (u >= k.t) screen = k.screen;
  const seg = (o: any) => { const a = Math.round((o?.from ?? 0) * len), b = Math.round((o?.to ?? 1) * len); return { on: sf >= a && sf < b, f: sf - a, len: b - a }; };
  const ins = scene.insert ? seg(scene.insert) : null;
  const cutFlash = !clean && scene.startFrame > 0 ? clamp(1 - sf / 5) : 0;
  const set = scene.set;
  setStyle(timeline.style);
  const lair = set === 'lair'; const M = MOODS[timeline.style?.mood ?? 'day'] ?? MOODS.day;
  const sky = lair ? SKY.lair : OUTDOOR.has(set) ? M.sky ?? SKY[set] : SKY[set];
  setTheme(timeline.style?.theme);
  return (
    <AbsoluteFill style={{ background: sky }}>
      <Fonts />
      {!no3d && <ThreeCanvas width={width} height={height} shadows camera={{ fov: 38, near: 0.1, far: 80 }} gl={{ antialias: !!clean }} dpr={dpr ?? DPR}>
        <color attach="background" args={[sky]} />
        {OUTDOOR.has(set) && <fog attach="fog" args={[M.fog ?? '#BFE6FF', 9, 26]} />}
        <Cam cam={scene.camera} u={u} f={frame} />
        <hemisphereLight args={lair ? ['#7F6AB0', '#1a1028', 1.1] : M.hemi} />
        <directionalLight position={lair ? [3, 6, 5] : M.key[2]} color={lair ? '#FFFFFF' : M.key[0]} intensity={lair ? 1.2 : M.key[1]} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}
          shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0005} />
        <directionalLight position={[-4, 3, -3]} intensity={lair ? 1.4 : M.fill[1]} color={lair ? '#B98CFF' : M.fill[0]} />
        {set === 'street' && <Street peel={scene.stickerPeel ? clamp((u - scene.stickerPeel) / 0.2) : 0} />}
        {set === 'home' && <Home />}
        {set === 'lair' && <Lair f={frame} />}
        {set === 'office' && <Office screen={screen} f={frame} />}
        {set === 'cafe' && <Cafe />}
        {set === 'station' && <Station f={frame} />}
        {set === 'park' && <Park />}
        {set === 'shop' && <Shop />}
        {scene.hero && <Character kind="leo" look={timeline.cast?.hero} st={charState(scene.hero, u, secs, frame)} f={frame} mouth={mouthAt('hero')} blinkSeed={0} />}
        {scene.villain && <Character kind="filou" look={timeline.cast?.villain} st={charState(scene.villain, u, secs, frame)} f={frame} mouth={mouthAt('villain')} blinkSeed={1.7} headset={set === 'lair'} />}
      </ThreeCanvas>}
      {/* vignette + grade */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(14,26,43,.45) 100%)' }} />
      {set === 'lair' && <AbsoluteFill style={{ background: 'rgba(107,63,160,.12)' }} />}
      {!lair && M.grade && <AbsoluteFill style={{ background: M.grade }} />}
      {!clean && <Logo />}
      {!clean && [scene.overlay, ...(scene.overlays ?? [])].filter(Boolean).map((o: any, i: number) => {
        const g = seg(o); if (!g.on) return null;
        if (o.type === 'hook') return <Hook key={i} text={o.text} f={g.f} len={g.len} />;
        if (o.type === 'warn') return <Warn key={i} text={o.text} f={g.f} len={g.len} />;
        if (o.type === 'tips') return <Tips key={i} items={o.items} f={g.f} len={g.len} />;
        if (o.type === 'subscribe') return <Subscribe key={i} f={g.f} fps={fps} />;
        if (o.type === 'quiz') return <Quiz key={i} data={o} f={g.f} len={g.len} fps={fps} />;
        if (o.type === 'stamp') return <Stamp key={i} text={o.text} f={g.f} len={g.len} />;
        if (o.type === 'sign') return <Sign key={i} n={o.n} total={o.total} text={o.text} f={g.f} len={g.len} />;
        if (o.type === 'rewind') return <Rewind key={i} f={g.f} len={g.len} />;
        if (o.type === 'pov') return <Pov key={i} text={o.text} f={g.f} len={g.len} />;
        return null;
      })}
      {!clean && ins?.on && <Insert type={scene.insert.type} f={ins.f} len={ins.len} fps={fps} side={scene.insert.side} data={scene.insert} />}
      {!clean && <Subtitles words={timeline.words} t={t} />}
      {cutFlash > 0 && <AbsoluteFill style={{ background: '#fff', opacity: cutFlash * 0.55 }} />}
    </AbsoluteFill>
  );
};
