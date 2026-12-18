// Render an episode: stills (QA contact sheet) or full video, then mux the mix.
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { ROOT, buildDir, readJSON, sh, log, loadEpisode, safeTitle } from './lib.mjs';

const browserExecutable = process.env.REMOTION_BROWSER || (fs.existsSync('/opt/pw-browsers/chromium') ? undefined : undefined);
const chromiumOptions = { gl: 'swangle', headless: true };
let serveUrl;
const getBundle = async () => (serveUrl ??= await bundle({ entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public') }));

const props = (id) => ({ timeline: readJSON(path.join(buildDir(id), 'timeline.json')), mouths: readJSON(path.join(buildDir(id), 'mouths.json')) });

export async function stills(id, frames) {
  const inputProps = props(id); const url = await getBundle();
  const comp = await selectComposition({ serveUrl: url, id: 'PasDupe', inputProps, chromiumOptions, browserExecutable });
  const dir = path.join(buildDir(id), 'stills'); fs.mkdirSync(dir, { recursive: true });
  frames ??= inputProps.timeline.scenes.map((s) => Math.round((s.startFrame + s.endFrame) / 2));
  const out = [];
  for (const frame of frames) {
    const output = path.join(dir, `f${String(frame).padStart(4, '0')}.png`);
    await renderStill({ composition: comp, serveUrl: url, inputProps, frame, output, chromiumOptions, browserExecutable, scale: 0.5 });
    out.push(output);
  }
  if (out.length === 1) fs.copyFileSync(out[0], path.join(dir, 'sheet.png'));
  else sh('ffmpeg', ['-y', '-v', 'error', ...out.flatMap((o) => ['-i', o]), '-filter_complex', `hstack=inputs=${out.length}`, path.join(dir, 'sheet.png')]);
  log('contact sheet', path.join(dir, 'sheet.png'));
  return out;
}

export async function video(id, { scale = 1 } = {}) {
  const inputProps = props(id); const url = await getBundle(); const ep = loadEpisode(id);
  const comp = await selectComposition({ serveUrl: url, id: 'PasDupe', inputProps, chromiumOptions, browserExecutable });
  const silent = path.join(buildDir(id), 'silent.mp4');
  let last = 0;
  await renderMedia({ composition: comp, serveUrl: url, codec: 'h264', outputLocation: silent, inputProps, chromiumOptions, browserExecutable, scale, muted: true,
    concurrency: Number(process.env.RENDER_CONCURRENCY || 4), crf: 18, imageFormat: 'jpeg', jpegQuality: 92,
    onProgress: ({ progress }) => { if (progress - last > 0.1) { last = progress; log(`render ${Math.round(progress * 100)}%`); } } });
  const outDir = path.join(ROOT, 'out'); fs.mkdirSync(outDir, { recursive: true });
  const final = path.join(outDir, `${id}.mp4`);
  sh('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', path.join(buildDir(id), 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', final]);
  // SRT export (YouTube can also ingest it as a caption track)
  const srt = inputProps.timeline.words.reduce((acc, w, i, all) => { if (i % 5 === 0) acc.push(all.slice(i, i + 5)); return acc; }, [])
    .map((c, i) => { const f = (s) => new Date(s * 1000).toISOString().slice(11, 23).replace('.', ','); return `${i + 1}\n${f(c[0].start)} --> ${f(c[c.length - 1].end)}\n${c.map((w) => w.w).join(' ')}\n`; }).join('\n');
  fs.writeFileSync(path.join(outDir, `${id}.srt`), srt);
  log('final', final, '—', safeTitle(ep.youtube.title));
  return final;
}

if (process.argv[1]?.endsWith('render.mjs')) {
  const [, , id, mode = 'stills', ...rest] = process.argv;
  (mode === 'stills' ? stills(id, rest.length ? rest.map(Number) : undefined) : video(id)).catch((e) => { console.error(e); process.exit(1); });
}
