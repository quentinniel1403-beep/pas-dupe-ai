// Daily runner (GitHub Actions / n8n / local). Produces and publishes every episode not yet published,
// then refreshes analytics. Each step is retried once; every outcome is appended to data/history.jsonl.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, appendHistory, log } from './lib.mjs';
import { produce } from './produce.mjs';
import { publish, publications } from './publish.mjs';
import { analytics } from './youtube.mjs';
import { research } from './research.mjs';

const retry = async (name, fn) => { try { return await fn(); } catch (e) { log(`${name} échec, nouvel essai…`, e.message); return await fn(); } };

async function main() {
  const report = { date: new Date().toISOString(), produced: [], published: [], errors: [] };
  await research().catch((e) => report.errors.push({ step: 'research', error: e.message }));
  const done = new Set(publications().map((p) => p.id));
  const pending = fs.readdirSync(path.join(ROOT, 'episodes')).filter((d) => fs.existsSync(path.join(ROOT, 'episodes', d, 'episode.json')) && !done.has(d)).sort();
  const max = Number(process.env.MAX_PER_RUN || 1);
  // A video rendered ahead of time (batch workflow artifact) is published as is, without rendering again.
  const prepared = (id) => ['out/' + id + '.mp4', 'out/' + id + '.srt', `episodes/${id}/build/qa.json`, `episodes/${id}/build/timeline.json`].every((f) => fs.existsSync(path.join(ROOT, f)));
  // Ready videos all go (cheap); MAX_PER_RUN only caps how many are rendered in this run.
  const queue = [...pending.filter(prepared), ...(process.env.PUBLISH_ONLY === '1' ? [] : pending.filter((x) => !prepared(x)).slice(0, max))].sort();
  for (const id of queue) {
    try {
      const { report: qa } = prepared(id)
        ? (log(`${id} : vidéo déjà prête, publication directe.`), { report: JSON.parse(fs.readFileSync(path.join(ROOT, 'episodes', id, 'build', 'qa.json'), 'utf8')) })
        : await retry(`produce ${id}`, () => produce(id));
      report.produced.push({ id, qa: qa.ok });
      if (!qa.ok) throw new Error('QA bloquante échouée');
      if (process.env.YT_REFRESH_TOKEN) report.published.push(await retry(`publish ${id}`, () => publish(id)));
      else log('YouTube non connecté : vidéo produite, publication en attente.');
    } catch (e) {
      report.errors.push({ id, error: e.message }); appendHistory({ type: 'error', step: 'daily', id, error: e.message });
      if (/quota/i.test(e.message)) { log('Quota YouTube du jour atteint : la suite partira au prochain run.'); report.quota = true; break; }
    }
  }
  if (process.env.YT_REFRESH_TOKEN) await analytics().catch((e) => report.errors.push({ step: 'analytics', error: e.message }));
  appendHistory({ type: 'daily-run', ...report });
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length && !report.quota) process.exitCode = 1; // makes the failure visible (red run + e-mail from GitHub)
}
main();
