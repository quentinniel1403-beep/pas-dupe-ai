"""Every voice (narrator, hero, le Filou) = the channel creator's own voice, cloned with Chatterbox Multilingual (Resemble AI, MIT licence,
built-in Perth watermark marking the audio as synthetic). Used only with the creator's consent and recording.
Reads [{"text","speaker","out"}] JSON on stdin; writes 24 kHz wavs. Reference recording: $PASDUPE_VOICE_REF (wav).
Quality gate: every take is transcribed (faster-whisper) and compared with the script; up to 4 takes, best kept.
A line that never reaches MIN_SCORE is NOT written: tts.mjs then marks the episode 'clone-partial' and it is never published.\nCharacters differ by acting (exaggeration / pacing here) and by a light pitch shift applied in tts.mjs.
Run with the dedicated venv python ($CLONE_PYTHON)."""
import difflib, json, os, re, sys, unicodedata
import librosa, soundfile as sf, torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

MIN_SCORE, TAKES = 0.6, 5  # best take kept unless unintelligible: every voice is always the creator's
# Acting per role: (exaggeration, cfg_weight). Higher exaggeration = more expressive, lower cfg = slower, more deliberate.
STYLE = {'narrator': (0.55, 0.4), 'hero': (0.5, 0.45), 'villain': (0.8, 0.3)}
# Spellings that read better for the voice model (subtitles keep the original text).
SAY = [(r'\bQR codes?\b', lambda m: 'ku-erre code' + ('s' if m.group(0).endswith('s') else '')), (r'\bSMS\b', 'S M S'), (r'\b17Cyber\b', 'dix-sept cyber')]

def norm(t):
    t = unicodedata.normalize('NFKD', t.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9 ]+', ' ', t.replace('ku-erre', 'qr')).split()

def score(a, b):
    return difflib.SequenceMatcher(None, norm(a), norm(b)).ratio()

ref = os.environ['PASDUPE_VOICE_REF']
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
m.prepare_conditionals(ref, exaggeration=0.55)
asr = WhisperModel(os.environ.get('CLONE_ASR', 'small'), device='cpu', compute_type='int8')
for job in json.load(sys.stdin):
    text = job['text']
    for pat, rep in SAY: text = re.sub(pat, rep, text)
    ex, cfg = STYLE.get(job.get('speaker'), STYLE['narrator'])
    best = (-1, None)
    for take in range(TAKES):
        torch.manual_seed(1000 + take)
        w = m.generate(text, language_id='fr', exaggeration=ex, cfg_weight=cfg, temperature=0.7 if take == 0 else 0.6)
        a = librosa.resample(w.squeeze(0).numpy(), orig_sr=m.sr, target_sr=16000)
        heard = ' '.join(s.text for s in asr.transcribe(a, language='fr')[0])
        sc = score(job['text'], heard)
        print(f'  take {take + 1}: {sc:.2f}', flush=True)
        if sc > best[0]: best = (sc, w)
        if sc >= 0.92: break  # good enough: saves retakes
    if best[0] >= MIN_SCORE:
        sf.write(job['out'], best[1].squeeze(0).cpu().numpy(), m.sr)  # soundfile: no torchcodec needed
        print(job['out'], f'score {best[0]:.2f}', flush=True)
    else:
        print(job['out'], f'REFUSED score {best[0]:.2f} -> episode not publishable', flush=True)
