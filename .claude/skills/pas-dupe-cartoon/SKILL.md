---
name: pas-dupe-cartoon
description: PAS DUPE Cartoon 3D video creator — 30-45 s vertical 9:16 cartoon-3D scam-prevention Shorts with the recurring characters Léo and Le Filou, rendered with three.js in Remotion (toon shading, ink outlines, cinematic camera moves, lip sync, word-synced animated subtitles, original music and SFX). Use to stage, render, fix or extend PAS DUPE episodes (new sets, poses, props, inserts). Builds on the installed cartoon-3d-short skill's method.
---

# PAS DUPE — Cartoon 3D video creator

Brand bible: `brand/BRAND.md` (palette, fonts, logo, character sheets). Code: `src/`. Method inherited from the
installed `cartoon-3d-short` skill (stills before renders, characters never frozen, Shorts safe zone, sound locked to picture),
with PAS DUPE overrides: **30-45 s**, **subtitles burned in** (word-synced), French, 1080×1920 30 fps.

## Pipeline
`node pipeline/produce.mjs <id> stills` (contact sheet, one still per scene) → fix → `node pipeline/produce.mjs <id>`
1. `tts.mjs` voice per line (skill `pas-dupe-voice`: Kokoro by default, free; ElevenLabs if key) + word timings.
2. `timeline.mjs` locks picture timing to the voice (scene = its lines + breathing room).
3. `audio.py` original music (A minor → C major at the protection scene, resolves at the end), SFX, ducking, -16 LUFS, mouth envelopes.
4. `render.mjs` Remotion render + mux → `out/<id>.mp4` + `out/<id>.srt`. 5. `qa.mjs`.

## Staging vocabulary (episode.json)
- **set** : `street` (parcmètre, immeubles, lampadaire), `home` (salon, canapé turquoise), `lair` (repaire du Filou, écrans verts, casque), `office` (bureau debout + écran : `screen` = `desktop` | `alert`, `screenAt` pour changer en cours de scène).
- **camera** : `pos`/`look` → `pos2`/`look2` (eased glide over the scene), optional `dist` (default 1.75 pull-back factor), `fov`.
- **hero / villain** : `pos`, `rot` (rad), `pose`, `expr`, `keys` [{t (0-1 of the scene), pose, expr, rot}], `walkTo`+`walkEnd`, `enter: "rise"`+`enterAt`, `exit: "poof"`+`exitAt`.
- **poses** : idle, walk, phoneLook, phoneEar, typing, shock, stop, point, thumbsUp, wave, rub, headset.
- **expressions** : neutral, happy, curious, worried, shock, suspicious, determined, sly, angry.
- **insert** (phone card, `from`/`to`, `side` left|right) : fake-pay, url-zoom, safe, incoming-call, hangup, sms-code, alert, remote.
- **overlay** : hook {text}, warn {text}, tips {items[3]}, subscribe.
- **sfx** {at (0-1), name} : sting, alarm, beep, whoosh, villain, typing, steps, buzz, peel, poof, ding, success, pop, ring, hangup, click.
- `stickerPeel` (street) : the fake QR sticker peels off at that fraction.

## Framing rules (learned on ep001-003)
- Faces in the middle band (35-60 % height); overlays top band (15-30 %); subtitles at 64-70 %; nothing below 75 % (Shorts UI).
- An insert must never cover the character who is talking or the villain's reveal: use `side`.
- Hero must face the camera at least 3/4 (office: camera front-left, `rot` ≈ -0.5).
- Keep cameras out of props (the meter, the car): check the stills sheet after every camera change.
- One idea per scene; a camera glide or a pose change at least every ~2 s.

## Extending
New pose → `POSES` in `src/anim.ts`. New expression → `EXPRS`. New set → component in `src/sets.tsx` + `SKY` in `src/Episode.tsx`.
New insert → `Insert` in `src/overlays.tsx` (always add `<Fictif/>` to scam UIs). New SFX → `sfx_<name>` in `pipeline/audio.py`.
Never change Léo's or the Filou's look without updating `brand/BRAND.md`: they must stay identical across all episodes.
