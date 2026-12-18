// Thumbnail (miniature) for an episode: a clean 3D still (no subtitles/overlays) at the most dramatic moment,
// then big brand text composed by thumbnail.py. Output: episodes/<id>/thumbnail.jpg (1080x1920, < 2 MB).
// Config in episode.json → youtube.thumbnail = { scene, at (0-1 within the scene), lines: [..], stamp }.
// Usage: node pipeline/thumbnail.mjs <id> [frame ...]   (several frames = candidates to compare)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { ROOT, buildDir, readJSON, loadEpisode, log } from './lib.mjs';

export async function thumbnail(id, frames) {
  const ep = loadEpisode(id); const th = ep.youtube.thumbnail ?? {};
  const timeline = readJSON(path.join(buildDir(id), 'timeline.json'));
  const mouths = readJSON(path.join(buildDir(id), 'mouths.json'));
  if (!frames?.length) {
    const sc = timeline.scenes.find((s) => s.id === th.scene) ?? timeline.scenes[2];
    frames = [Math.round(sc.startFrame + (th.at ?? 0.5) * (sc.endFrame - sc.startFrame))];
  }
  const inputProps = { timeline, mouths, clean: true, dpr: 1 };
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public') });
  const chromiumOptions = { gl: 'swangle', headless: true };
  const comp = await selectComposition({ serveUrl, id: 'PasDupe', inputProps, chromiumOptions });
  const outs = [];
  for (const frame of frames) {
    const bg = path.join(buildDir(id), `thumb-bg-${frame}.png`);
    await renderStill({ composition: comp, serveUrl, inputProps, frame, output: bg, chromiumOptions });
    const out = frames.length === 1 ? path.join(ROOT, 'episodes', id, 'thumbnail.jpg') : path.join(buildDir(id), `thumb-${frame}.jpg`);
    execFileSync('python3', [path.join(ROOT, 'pipeline/thumbnail.py'), bg, out, JSON.stringify(th)], { stdio: 'inherit' });
    outs.push(out); log('miniature', out);
  }
  return outs;
}

if (process.argv[1]?.endsWith('thumbnail.mjs')) {
  const [, , id, ...f] = process.argv;
  thumbnail(id, f.map(Number)).catch((e) => { console.error(e); process.exit(1); });
}
