// Lock picture timing from the voice: each scene lasts as long as its lines + breathing room.
import path from 'node:path';
import { buildDir, loadEpisode, readJSON, writeJSON, FPS } from './lib.mjs';

export function timeline(id) {
  const ep = loadEpisode(id);
  const voice = readJSON(path.join(buildDir(id), 'voice.json'));
  const GAP = 0.12, TAIL = { '6-conclusion': 1.6 };
  let t = 0; const scenes = [], words = [], lines = [];
  for (const sc of ep.scenes) {
    const start = t; t += sc.id.startsWith('1-') ? 0.05 : GAP;
    for (const l of voice.lines.filter((x) => x.scene === sc.id)) {
      lines.push({ speaker: l.speaker, file: l.file, start: t, end: t + l.duration });
      l.words.forEach((w) => words.push({ w: w.w, start: t + w.start, end: t + w.end, speaker: l.speaker }));
      t += l.duration + 0.1;
    }
    t += TAIL[sc.id] ?? 0.3;
    scenes.push({ ...sc, start, end: t, startFrame: Math.round(start * FPS), endFrame: Math.round(t * FPS) });
  }
  const tl = { id, fps: FPS, cast: ep.cast ?? {}, style: ep.style ?? {}, duration: t, durationInFrames: Math.round(t * FPS), voiceEngine: voice.engine, scenes, lines, words };
  writeJSON(path.join(buildDir(id), 'timeline.json'), tl);
  return tl;
}
if (process.argv[1]?.endsWith('timeline.mjs')) console.log(timeline(process.argv[2]).duration.toFixed(2), 's');
