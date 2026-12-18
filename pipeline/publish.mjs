// Publish one produced episode: QA gate -> identity gate -> upload -> confirmed log.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, buildDir, readJSON, writeJSON, appendHistory, log, loadEpisode } from './lib.mjs';
import { upload } from './youtube.mjs';
import { metadata } from './metadata.mjs';

const pubsPath = path.join(ROOT, 'data', 'publications.json');
export const publications = () => (fs.existsSync(pubsPath) ? readJSON(pubsPath) : []);

// Next publish slot: 16:30 UTC (17:30 Paris in winter, 18:30 in summer) today if at least 1 h away, else tomorrow.
// Only used in PUBLISH_MODE=scheduled: the video stays private until YouTube makes it public at that time.
const nextSlot = () => { const d = new Date(); d.setUTCHours(16, 30, 0, 0); if (d - Date.now() < 3600e3) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString(); };

export async function publish(id) {
  if (publications().some((p) => p.id === id)) { log(`${id} déjà publié, ignoré.`); return null; }
  const qa = readJSON(path.join(buildDir(id), 'qa.json'));
  if (!qa.ok) throw new Error(`QA bloquante échouée pour ${id} : ${qa.checks.filter((c) => !c.ok && c.blocking).map((c) => c.name).join(', ')}`);
  const tl = readJSON(path.join(buildDir(id), 'timeline.json'));
  if (tl.voiceEngine === 'espeak-provisional' && process.env.ALLOW_DRAFT_VOICE !== '1') throw new Error('Voix provisoire espeak : publication refusée (installe Piper ou ElevenLabs).');
  const mode = process.env.PUBLISH_MODE || 'private'; // private | scheduled | public
  const meta = metadata(id, tl.voiceEngine);
  const res = await upload({ file: path.join(ROOT, 'out', `${id}.mp4`), srt: path.join(ROOT, 'out', `${id}.srt`), thumb: path.join(ROOT, 'episodes', id, 'thumbnail.jpg'), ...meta,
    privacy: mode === 'public' ? 'public' : 'private', publishAt: mode === 'scheduled' ? nextSlot() : undefined });
  const entry = { id, topic: loadEpisode(id).topic, title: meta.title, videoId: res.id, url: res.url, channelId: res.channelId, privacy: res.privacy, publishAt: res.publishAt, date: new Date().toISOString().slice(0, 10) };
  writeJSON(pubsPath, [...publications(), entry]);
  appendHistory({ type: 'published', ...entry });
  log('Publié (confirmé par l\'API) :', res.url, res.privacy, res.publishAt ?? '');
  return entry;
}
if (process.argv[1]?.endsWith('publish.mjs')) publish(process.argv[2]).catch((e) => { appendHistory({ type: 'error', step: 'publish', id: process.argv[2], error: e.message }); console.error(e.message); process.exit(1); });
