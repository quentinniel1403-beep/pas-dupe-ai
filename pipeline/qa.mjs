// Automatic pre-publication checks. A video that fails any blocking check is never uploaded.
import fs from 'node:fs';
import path from 'node:path';
import { buildDir, loadEpisode, readJSON, sh, writeJSON } from './lib.mjs';

export function qa(id, file) {
  const ep = loadEpisode(id); const tl = readJSON(path.join(buildDir(id), 'timeline.json'));
  const probe = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]));
  const v = probe.streams.find((s) => s.codec_type === 'video'); const a = probe.streams.find((s) => s.codec_type === 'audio');
  const dur = parseFloat(probe.format.duration);
  const loud = sh('ffmpeg', ['-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let lufs = null; try { lufs = parseFloat(/I:\s+(-?[\d.]+) LUFS\s*\n\s*Threshold/.exec(sh('bash', ['-c', `ffmpeg -nostats -i "${file}" -af ebur128 -f null - 2>&1 | tail -12`]))[1]); } catch {}
  const firstWordAt = tl.words[0]?.start ?? 99;
  const checks = [
    { name: 'vertical 9:16', ok: v && v.height / v.width > 1.7, value: `${v?.width}x${v?.height}`, blocking: true },
    { name: 'duration 30-45 s', ok: dur >= 30 && dur <= 45.5, value: dur.toFixed(1), blocking: true },
    { name: 'audio track', ok: !!a, blocking: true },
    { name: 'hook spoken within 2 s', ok: firstWordAt < 0.5 && (tl.scenes[0].end <= 6), value: `first word ${firstWordAt.toFixed(2)} s`, blocking: true },
    { name: '6-part structure', ok: tl.scenes.length === 6, blocking: true },
    { name: 'subscribe call to action', ok: /abonne/i.test(tl.scenes.at(-1).lines.map((l) => l.text).join(' ')), blocking: true },
    { name: 'official sources listed', ok: (ep.youtube.sources ?? []).length >= 1 && ep.youtube.sources.every((s) => /^https:\/\//.test(s.url)), blocking: true },
    { name: 'loudness -18..-12 LUFS', ok: lufs !== null && lufs > -18 && lufs < -12, value: lufs, blocking: false },
    { name: 'voice is final quality (not espeak draft)', ok: tl.voiceEngine !== 'espeak-provisional', value: tl.voiceEngine, blocking: false },
  ];
  const report = { id, file, ok: checks.every((c) => c.ok || !c.blocking), checks };
  writeJSON(path.join(buildDir(id), 'qa.json'), report);
  return report;
}
