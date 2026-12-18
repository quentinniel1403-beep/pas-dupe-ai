---
name: pas-dupe-voice
description: PAS DUPE natural, human-sounding French voice-over — free neural voices with no API key (Microsoft neural voices via edge-tts, default; Kokoro local fallback) with a fixed cast (narrator, Le Filou, Léo), loudness and mouth-sync ready output. Use to voice an episode, change or audition voices, fix pronunciation, or install the voice engine on a new machine. ElevenLabs is optional (only with a user-provided key).
---

# PAS DUPE — voix off française naturelle (gratuite)

Engine order in `pipeline/tts.mjs`: **ElevenLabs** (only if `ELEVENLABS_API_KEY` is set) → **edge** (default: human-sounding
Microsoft neural voices, free, no key, `pip install edge-tts`, needs network to speech.platform.bing.com) → **Kokoro** (local,
automatic fallback if edge fails) → Piper → espeak-ng (draft only, never published: `publish.mjs` refuses it).
Force an engine with `TTS_ENGINE=edge|kokoro|piper`.

## Edge cast (default) — `config/voices.json`
| Speaker | Voice | Rate | Pitch |
|---|---|---|---|
| narrator | `fr-FR-VivienneMultilingualNeural` | +25 % | 0 |
| villain (le Filou) | `fr-FR-HenriNeural` | +5 % | -12 Hz |
| hero (Léo) | `fr-FR-RemyMultilingualNeural` | +20 % | 0 |
Word timings come from the service (`WordBoundary`), so subtitles and lip sync are exact. The ~0.7 s silence the service
adds after each line is trimmed. Keep episodes ≤ 45 s: if too long, raise the narrator rate in `config/voices.json`.
Caveat: edge-tts uses Microsoft's free read-aloud service unofficially; it can change or stop. The Kokoro fallback keeps
the pipeline running if it does. Behind a proxy, set `SSL_CERT_FILE` to the proxy CA bundle.

## Kokoro (fallback)

## Install (once per machine; no API key, no account)
```bash
pip install kokoro-onnx soundfile
mkdir -p /opt/kokoro/models && cd /opt/kokoro/models
curl -sSfLO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -sSfLO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
sha256sum kokoro-v1.0.onnx voices-v1.0.bin
# 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5  kokoro-v1.0.onnx
# bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  voices-v1.0.bin
```
`KOKORO_DIR` (default `/opt/kokoro`) must contain `models/`. GitHub Actions installs and caches it (`.github/workflows/daily.yml`).

## Cast (locked — same voices in every episode)
| Speaker | Kokoro voice | Speed | Post |
|---|---|---|---|
| narrator | `ff_siwis` (native French) | 1.08 | compress, -16 LUFS |
| villain (le Filou) | 55 % `ff_siwis` + 45 % `am_onyx` | 0.98 | pitch -10 % (`asetrate 0.9` + `atempo 1.11`) = deeper, sly |
| hero (Léo) | `ff_siwis` | 1.12 | — |
Change the cast only in `pipeline/tts_kokoro.py` (+ the villain filter in `tts.mjs`), and re-voice every unpublished episode.

## Writing for the voice
- Short sentences, one idea each; numbers in words when they matter (« neuf cents euros »).
- Avoid acronyms the model spells badly; write them as spoken (« Q R code » if needed, test with a sample).
- Audition: `echo '[{"text":"…","speaker":"narrator","out":"/tmp/t.wav"}]' | python3 pipeline/tts_kokoro.py`.
- Word timings for subtitles are estimated from text length (±0.15 s). ElevenLabs gives exact timings.

## Licences
Kokoro model: Apache-2.0 (commercial use OK). Phonemizer espeak-ng: GPL-3.0 (tool only, audio output is ours).
Description line used on YouTube: « Voix : synthèse vocale Kokoro (open source). »
