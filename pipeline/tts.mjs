// Voice generation, best available engine first:
// ElevenLabs (if ELEVENLABS_API_KEY) > edge (free natural neural voices, config/voices.json)
// > Kokoro (local, open source) > Piper > espeak-ng PROVISIONAL (drafts only, never published).
// Force one with TTS_ENGINE=edge|kokoro|piper. If edge fails (service down), falls back to Kokoro.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildDir, loadEpisode, writeJSON, sh, probeDuration, log } from './lib.mjs';

const VOICES = {
  // Override with your own French voices from the ElevenLabs Voice Library.
  narrator: process.env.ELEVEN_VOICE_NARRATOR || 'ErXwobaYiN019PkySvjV',
  villain: process.env.ELEVEN_VOICE_VILLAIN || 'pNInz6obpgDQGcFmaJgB',
  hero: process.env.ELEVEN_VOICE_HERO || 'TxGEqnHWrfWFTfGW9XjX',
};
const SETTINGS = {
  narrator: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true, speed: 1.08 },
  villain: { stability: 0.35, similarity_boost: 0.75, style: 0.6, use_speaker_boost: true, speed: 1.0 },
  hero: { stability: 0.5, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true, speed: 1.05 },
};
const ESPEAK = { narrator: ['-v', 'fr+m3', '-s', '178', '-p', '48'], villain: ['-v', 'fr+m7', '-s', '160', '-p', '28'], hero: ['-v', 'fr+m1', '-s', '175', '-p', '60'] };

const wordsFromChars = (text, chars, starts, ends) => {
  const words = []; let cur = null;
  chars.forEach((c, i) => {
    if (/\s/.test(c)) { if (cur) { words.push(cur); cur = null; } return; }
    if (!cur) cur = { w: '', start: starts[i], end: ends[i] };
    cur.w += c; cur.end = ends[i];
  });
  if (cur) words.push(cur);
  return words;
};
const estimateWords = (text, dur) => {
  const toks = text.split(/\s+/).filter(Boolean);
  const weights = toks.map((t) => t.length + 2 + (/[.,!?…:;]$/.test(t) ? 4 : 0));
  const total = weights.reduce((a, b) => a + b, 0); const lead = 0.08, usable = dur - 0.16;
  let t = lead;
  return toks.map((w, i) => { const d = (weights[i] / total) * usable; const o = { w, start: t, end: t + d * 0.9 }; t += d; return o; });
};

async function eleven(text, speaker, outMp3) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[speaker]}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: process.env.ELEVEN_MODEL || 'eleven_multilingual_v2', language_code: 'fr', voice_settings: SETTINGS[speaker] }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  fs.writeFileSync(outMp3, Buffer.from(j.audio_base64, 'base64'));
  const a = j.alignment;
  return wordsFromChars(text, a.characters, a.character_start_times_seconds, a.character_end_times_seconds);
}

export async function tts(id) {
  const ep = loadEpisode(id);
  const dir = path.join(buildDir(id), 'voice'); fs.mkdirSync(dir, { recursive: true });
  const kokoro = fs.existsSync(path.join(process.env.KOKORO_DIR || '/opt/kokoro', 'models', 'kokoro-v1.0.onnx'));
  const piper = process.env.PIPER_BIN && process.env.PIPER_MODEL && fs.existsSync(process.env.PIPER_MODEL);
  const edgeOk = (() => { try { execFileSync('python3', ['-c', 'import edge_tts'], { stdio: 'ignore' }); return true; } catch { return false; } })();
  let engine = process.env.TTS_ENGINE || (process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : edgeOk ? 'edge' : kokoro ? 'kokoro' : piper ? 'piper' : 'espeak-provisional');
  const out = [];
  const pyDir = path.dirname(new URL(import.meta.url).pathname);
  if (engine === 'edge') {
    const jobs = ep.scenes.flatMap((sc) => sc.lines.map((line, i) => ({ text: line.text, speaker: line.speaker, look: ep.cast?.hero, out: path.join(dir, `${sc.id}-${i}.edge.mp3`) })));
    try {
      execFileSync('python3', [path.join(pyDir, 'tts_edge.py')], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'], timeout: 300000 });
    } catch (e) {
      log(`edge voice failed (${e.message.split('\n')[0]}), falling back`);
      engine = kokoro ? 'kokoro' : piper ? 'piper' : 'espeak-provisional';
    }
  }
  // EVERY voice (narrator, hero, le Filou) = the creator's cloned voice (Chatterbox, MIT) when the private
  // reference + engine are available. Edge only provides a fallback that is never published (engine 'clone-partial').
  let cloned = false;
  const ref = process.env.PASDUPE_VOICE_REF; const clonePy = process.env.CLONE_PYTHON;
  if (engine === 'edge' && ref && clonePy && fs.existsSync(ref) && process.env.TTS_CLONE !== '0') {
    const jobs = ep.scenes.flatMap((sc) => sc.lines.map((line, i) => ({ text: line.text, speaker: line.speaker, out: path.join(dir, `${sc.id}-${i}.clone.wav`) })));
    try {
      execFileSync(clonePy, [path.join(pyDir, 'tts_clone.py')], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'], timeout: 2400000 });
      cloned = true;
    } catch (e) { log(`cloned voice failed (${e.message.split('\n')[0]})`); }
  }
  log(`TTS ${id} via ${engine}${cloned ? ' + voix clonée du créateur' : ''}`);
  let allCloned = cloned;
  if (engine === 'kokoro') {
    // One Python process for the whole episode (model loads once).
    const jobs = ep.scenes.flatMap((sc) => sc.lines.map((line, i) => ({ text: line.text, speaker: line.speaker, out: path.join(dir, `${sc.id}-${i}.raw.wav`) })));
    execFileSync('python3', [path.join(pyDir, 'tts_kokoro.py')], { input: JSON.stringify(jobs), stdio: ['pipe', 'inherit', 'inherit'] });
  }
  for (const sc of ep.scenes) {
    for (const [i, line] of sc.lines.entries()) {
      const base = path.join(dir, `${sc.id}-${i}`); const wav = `${base}.wav`;
      let words;
      if (engine === 'elevenlabs') {
        words = await eleven(line.text, line.speaker, `${base}.mp3`);
        sh('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.mp3`, '-ar', '48000', '-ac', '1', wav]);
      } else if (cloned && fs.existsSync(`${base}.clone.wav`)) {
        // Trim leading/trailing silence, add a 120 ms lead-in, light polish; timings estimated from the text.
        // Same voice for every role; le Filou a little deeper, the hero a little brighter (pitch only, same tempo).
        const pitch = { villain: 'asetrate=24000*0.89,aresample=24000,atempo=1.1236,', hero: 'asetrate=24000*1.06,aresample=24000,atempo=0.9434,' }[line.speaker] ?? '';
        sh('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.clone.wav`, '-af', pitch + 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,adelay=120,apad=pad_dur=0.12,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5,loudnorm=I=-16', '-ar', '48000', '-ac', '1', wav]);
        fs.rmSync(`${base}.clone.wav`);
        for (const x of [`${base}.edge.mp3`, `${base}.edge.mp3.words.json`]) if (fs.existsSync(x)) fs.rmSync(x);
      } else if (engine === 'edge') {
        if (cloned) { allCloned = false; log(`ligne non clonée (${sc.id}-${i}) : épisode non publiable`); }
        // 120 ms lead-in so the first word never starts on frame 0; shift word timings by the same amount.
        sh('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.edge.mp3`, '-af', 'adelay=120,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5,loudnorm=I=-16', '-ar', '48000', '-ac', '1', wav]);
        words = JSON.parse(fs.readFileSync(`${base}.edge.mp3.words.json`, 'utf8')).map((w) => ({ w: w.w, start: w.start + 0.12, end: w.end + 0.12 }));
        if (!words.length) words = undefined;
        else { // the service pads ~0.7 s of silence at the end: cut it, keep a short natural tail
          const cut = words.at(-1).end + 0.2;
          sh('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-t', cut.toFixed(3), '-af', `afade=t=out:st=${(cut - 0.08).toFixed(3)}:d=0.08`, `${base}.trim.wav`]);
          fs.renameSync(`${base}.trim.wav`, wav);
        }
        fs.rmSync(`${base}.edge.mp3`); fs.rmSync(`${base}.edge.mp3.words.json`);
      } else if (engine === 'kokoro') {
        const villain = line.speaker === 'villain';
        sh('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.raw.wav`, '-af', (villain ? 'asetrate=24000*0.9,aresample=24000,atempo=1.11,' : '') + 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5,loudnorm=I=-16', '-ar', '48000', '-ac', '1', wav]);
        fs.rmSync(`${base}.raw.wav`);
      } else if (engine === 'piper') {
        // Free, open-source neural French voice. Villain = slower + lower pitch for contrast.
        const villain = line.speaker === 'villain';
        execFileSync(process.env.PIPER_BIN, ['--model', process.env.PIPER_MODEL, '--length_scale', villain ? '1.05' : '0.92', '--output_file', `${base}.raw.wav`], { input: line.text });
        sh('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.raw.wav`, '-af', (villain ? 'asetrate=22050*0.88,aresample=48000,atempo=1.08,' : '') + 'highpass=f=80,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-16', '-ar', '48000', '-ac', '1', wav]);
        fs.rmSync(`${base}.raw.wav`);
      } else {
        sh('espeak-ng', [...ESPEAK[line.speaker], '-w', `${base}.raw.wav`, line.text]);
        sh('ffmpeg', ['-y', '-v', 'error', '-i', `${base}.raw.wav`, '-af', 'highpass=f=90,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-16', '-ar', '48000', '-ac', '1', wav]);
        fs.rmSync(`${base}.raw.wav`);
      }
      const duration = probeDuration(wav);
      if (!words) words = estimateWords(line.text, duration);
      out.push({ scene: sc.id, line: i, speaker: line.speaker, text: line.text, file: path.relative(buildDir(id), wav), duration, words });
    }
  }
  if (cloned) engine = allCloned ? 'clone' : 'clone-partial';
  writeJSON(path.join(buildDir(id), 'voice.json'), { engine, lines: out });
  return engine;
}

if (process.argv[1]?.endsWith('tts.mjs')) tts(process.argv[2]).catch((e) => { console.error(e); process.exit(1); });
