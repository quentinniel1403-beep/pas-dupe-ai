"""Kokoro TTS (Apache-2.0, free, local) for PAS DUPE. Reads a JSON job list on stdin:
[{"text":..., "speaker":"narrator|villain|hero", "out":"/abs/path.wav"}] and writes 24 kHz wavs.
Casting: narrator = ff_siwis (native French); villain = siwis/onyx blend (deeper, sly); hero = siwis, a bit brighter."""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

D = os.environ.get('KOKORO_DIR', '/opt/kokoro')
k = Kokoro(os.path.join(D, 'models', 'kokoro-v1.0.onnx'), os.path.join(D, 'models', 'voices-v1.0.bin'))
siwis = k.get_voice_style('ff_siwis')
CAST = {
    'narrator': (siwis, 1.08),
    'villain': (0.55 * siwis + 0.45 * k.get_voice_style('am_onyx'), 0.98),
    'hero': (siwis, 1.12),
}
for job in json.load(sys.stdin):
    voice, speed = CAST[job['speaker']]
    audio, sr = k.create(job['text'], voice=voice, speed=speed, lang='fr-fr')
    sf.write(job['out'], audio, sr)
    print(job['out'], round(len(audio) / sr, 2), flush=True)
