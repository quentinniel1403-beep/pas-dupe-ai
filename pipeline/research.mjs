// Daily scam watch from official sources. Output: data/research/<date>.json (candidates not yet covered).
// The writer (Claude) must still open and cite the official page for every claim before writing a script.
import fs from 'node:fs';
import path from 'node:path';
import Parser from 'rss-parser';
import { ROOT, readJSON, writeJSON, log, appendHistory } from './lib.mjs';

export const SOURCES = readJSON(path.join(ROOT, 'config', 'sources.json'));

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ');
export const coveredTopics = () => fs.readdirSync(path.join(ROOT, 'episodes')).filter((d) => fs.existsSync(path.join(ROOT, 'episodes', d, 'episode.json')))
  .map((d) => readJSON(path.join(ROOT, 'episodes', d, 'episode.json')).topic);

export async function research() {
  const parser = new Parser({ timeout: 15000, headers: { 'user-agent': 'PasDupeAI/1.0 (veille prevention)' } });
  const items = []; const failed = [];
  for (const s of SOURCES.feeds) {
    try { const f = await parser.parseURL(s.url); f.items.slice(0, 15).forEach((i) => items.push({ source: s.name, title: i.title, url: i.link, date: i.isoDate ?? i.pubDate })); }
    catch (e) { failed.push({ source: s.name, error: e.message }); }
  }
  const kw = SOURCES.scamKeywords.map(norm);
  const covered = coveredTopics().map(norm);
  const candidates = items.filter((i) => kw.some((k) => norm(i.title).includes(k)))
    .filter((i) => !covered.some((c) => c.split(' ').filter((w) => w.length > 4).filter((w) => norm(i.title).includes(w)).length >= 2));
  const out = { date: new Date().toISOString(), candidates, allItems: items.length, failed, covered: coveredTopics(), evergreenBacklog: SOURCES.evergreen.filter((t) => !covered.some((c) => norm(c).includes(norm(t).split(' ')[0]))) };
  writeJSON(path.join(ROOT, 'data', 'research', `${out.date.slice(0, 10)}.json`), out);
  if (failed.length) appendHistory({ type: 'warning', step: 'research', failed });
  log(`Veille : ${items.length} articles, ${candidates.length} candidats, ${failed.length} source(s) en échec`);
  return out;
}
if (process.argv[1]?.endsWith('research.mjs')) research().catch((e) => { console.error(e); process.exit(1); });
