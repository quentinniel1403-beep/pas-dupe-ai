// Shared helpers for the PAS DUPE pipeline.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FPS = 30;
export const epDir = (id) => path.join(ROOT, 'episodes', id);
export const buildDir = (id) => { const d = path.join(epDir(id), 'build'); fs.mkdirSync(d, { recursive: true }); return d; };
export const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const writeJSON = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2)); };
export const loadEpisode = (id) => readJSON(path.join(epDir(id), 'episode.json'));
export const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts }).toString();
export const probeDuration = (file) => parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
export const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

// Append-only event log (publication history, errors) — never rewritten.
export const appendHistory = (event) => {
  const p = path.join(ROOT, 'data', 'history.jsonl');
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.appendFileSync(p, JSON.stringify({ ts: new Date().toISOString(), ...event }) + '\n');
};

export const safeTitle = (t) => t.replace(/[#][^\s]+/g, '').replace(/[<>:"/\\|?*\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
