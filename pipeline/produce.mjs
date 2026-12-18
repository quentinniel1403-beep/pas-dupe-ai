// End-to-end production of one episode: voice -> timeline -> audio -> render -> QA.
import { tts } from './tts.mjs';
import { timeline } from './timeline.mjs';
import { stills, video } from './render.mjs';
import { qa } from './qa.mjs';
import { ROOT, log, appendHistory } from './lib.mjs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

export async function produce(id, { mode = 'video' } = {}) {
  const engine = await tts(id);
  const tl = timeline(id); log(`${id}: ${tl.duration.toFixed(1)} s`);
  execFileSync('python3', [path.join(ROOT, 'pipeline/audio.py'), id], { stdio: 'inherit' });
  if (mode === 'stills') return stills(id);
  const file = await video(id);
  const report = qa(id, file);
  appendHistory({ type: 'produced', id, file: path.relative(ROOT, file), voice: engine, duration: tl.duration, qa: report.ok });
  return { file, report };
}
if (process.argv[1]?.endsWith('produce.mjs')) {
  const [, , id, mode] = process.argv;
  produce(id, { mode }).then((r) => console.log(JSON.stringify(r?.report ?? r, null, 1))).catch((e) => { console.error(e); appendHistory({ type: 'error', step: 'produce', id, error: String(e) }); process.exit(1); });
}
