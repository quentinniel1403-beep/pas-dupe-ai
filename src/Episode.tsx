import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Character } from './characters';
import { Street, Home, Lair, Office } from './sets';
import { charState, ease, lerp3, clamp } from './anim';
import { Fonts, Logo, Hook, Warn, Tips, Subscribe, Insert, Subtitles } from './overlays';

const DPR = 0.62; // 3D drawn at ~670x1190 then upscaled; 2D overlays stay full-res (software GL is the bottleneck)
export type EpisodeProps = { timeline: any; mouths: Record<string, number[]> };

const SKY: Record<string, string> = { street: '#8FD3FF', home: '#F6E7C8', lair: '#1A1228', office: '#E6EEF7' };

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
  const ins = scene.insert ? seg(scene.insert) : null; const ov = scene.overlay ? seg(scene.overlay) : null;
  const cutFlash = !clean && scene.startFrame > 0 ? clamp(1 - sf / 5) : 0;
  const set = scene.set;
  return (
    <AbsoluteFill style={{ background: SKY[set] }}>
      <Fonts />
      {!no3d && <ThreeCanvas width={width} height={height} shadows camera={{ fov: 38, near: 0.1, far: 80 }} gl={{ antialias: !!clean }} dpr={dpr ?? DPR}>
        <color attach="background" args={[SKY[set]]} />
        {set === 'street' && <fog attach="fog" args={['#BFE6FF', 9, 26]} />}
        <Cam cam={scene.camera} u={u} f={frame} />
        <hemisphereLight args={[set === 'lair' ? '#7F6AB0' : '#FFFFFF', set === 'lair' ? '#1a1028' : '#8A7A66', set === 'lair' ? 1.1 : 1.7]} />
        <directionalLight position={[3, 6, 5]} intensity={set === 'lair' ? 1.2 : 2.4} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}
          shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0005} />
        <directionalLight position={[-4, 3, -3]} intensity={set === 'lair' ? 1.4 : 0.8} color={set === 'lair' ? '#B98CFF' : '#BFD9FF'} />
        {set === 'street' && <Street peel={scene.stickerPeel ? clamp((u - scene.stickerPeel) / 0.2) : 0} />}
        {set === 'home' && <Home />}
        {set === 'lair' && <Lair f={frame} />}
        {set === 'office' && <Office screen={screen} f={frame} />}
        {scene.hero && <Character kind="leo" st={charState(scene.hero, u, secs, frame)} f={frame} mouth={mouthAt('hero')} blinkSeed={0} />}
        {scene.villain && <Character kind="filou" st={charState(scene.villain, u, secs, frame)} f={frame} mouth={mouthAt('villain')} blinkSeed={1.7} headset={set === 'lair'} />}
      </ThreeCanvas>}
      {/* vignette + grade */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(14,26,43,.45) 100%)' }} />
      {set === 'lair' && <AbsoluteFill style={{ background: 'rgba(107,63,160,.12)' }} />}
      {!clean && <Logo />}
      {!clean && ov?.on && scene.overlay.type === 'hook' && <Hook text={scene.overlay.text} f={ov.f} len={ov.len} />}
      {!clean && ov?.on && scene.overlay.type === 'warn' && <Warn text={scene.overlay.text} f={ov.f} len={ov.len} />}
      {!clean && ov?.on && scene.overlay.type === 'tips' && <Tips items={scene.overlay.items} f={ov.f} len={ov.len} />}
      {!clean && ov?.on && scene.overlay.type === 'subscribe' && <Subscribe f={ov.f} fps={fps} />}
      {!clean && ins?.on && <Insert type={scene.insert.type} f={ins.f} len={ins.len} fps={fps} side={scene.insert.side} />}
      {!clean && <Subtitles words={timeline.words} t={t} />}
      {cutFlash > 0 && <AbsoluteFill style={{ background: '#fff', opacity: cutFlash * 0.55 }} />}
    </AbsoluteFill>
  );
};
