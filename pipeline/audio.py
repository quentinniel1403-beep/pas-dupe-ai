"""PAS DUPE audio: original synthesized music + SFX (no third-party samples => no copyright claims),
voice placement, ducking, loudness, and per-frame mouth envelopes for lip sync.
Usage: python pipeline/audio.py <episode-id>"""
import json, sys, os, wave
import numpy as np
from scipy import signal

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(7)

def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
    return x

def write_wav(p, x):
    x = np.clip(x, -1, 1)
    st = (x * 32767).astype(np.int16)
    with wave.open(p, 'wb') as w:
        w.setnchannels(2 if st.ndim == 2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())

t_ = lambda d: np.arange(int(d * SR)) / SR
def env(d, a=0.005, r=0.1):
    n = int(d * SR); e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def expdec(d, k): return np.exp(-t_(d) * k)
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2)); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, lo, hi): b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
noise = lambda d: rng.standard_normal(int(d * SR))
m2f = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- SFX (all synthesized here)
def sfx_beep():
    o = np.zeros(int(.35 * SR));
    for k in (0, .16): s = np.sin(2*np.pi*1320*t_(.1)) * env(.1, .002, .03); o[int(k*SR):int(k*SR)+len(s)] += s
    return o * .5
def sfx_alarm():
    d = .9; t = t_(d); f = np.where((t * 6).astype(int) % 2 == 0, 880, 660)
    return signal.square(2*np.pi*np.cumsum(f)/SR) * .18 * env(d, .01, .1) + np.sin(2*np.pi*np.cumsum(f)/SR) * .25 * env(d, .01, .1)
def sfx_whoosh():
    d = .55; x = noise(d); fc = np.linspace(300, 4000, len(x)) ** 1; y = np.zeros_like(x)
    for i in range(0, len(x), 1200):
        y[i:i+1200] = bp(x[i:i+1200], max(100, fc[i]*.5), min(20000, fc[i]*1.5))
    return y * np.sin(np.linspace(0, np.pi, len(y))) ** 2 * .6
def sfx_sting():
    d = 1.4; t = t_(d)
    boom = np.sin(2*np.pi*(55 + 40*np.exp(-t*8))*t) * expdec(d, 3)
    hit = lp(noise(d), 2500) * expdec(d, 9) * .4
    chord = sum(np.sin(2*np.pi*m2f(m)*t) for m in (57, 60, 64, 69)) * expdec(d, 2.5) * .08
    return (boom * .8 + hit + chord) * .8
def sfx_villain():
    d = 1.6; t = t_(d); vib = 1 + .006*np.sin(2*np.pi*5*t)
    x = sum(signal.sawtooth(2*np.pi*m2f(m)*vib*t) for m in (45, 48, 51, 54)) * .06
    return lp(x, 1400) * env(d, .15, .6)
def sfx_typing():
    d = 1.4; o = np.zeros(int(d * SR)); k = 0.0
    while k < d - .05:
        c = hp(noise(.025), 2000) * expdec(.025, 250) * rng.uniform(.3, .6); i = int(k*SR); o[i:i+len(c)] += c; k += rng.uniform(.07, .14)
    return o
def sfx_steps():
    d = 1.6; o = np.zeros(int(d * SR))
    for k in np.arange(0, d - .2, .34):
        s = lp(noise(.12), 400) * expdec(.12, 40) * .9 + np.sin(2*np.pi*90*t_(.12)) * expdec(.12, 35) * .5; i = int(k*SR); o[i:i+len(s)] += s
    return o * .7
def sfx_buzz():
    d = .5; return lp(signal.square(2*np.pi*140*t_(d)), 1800) * env(d, .005, .08) * .22
def sfx_peel():
    d = .6; x = hp(noise(d), 1500) * (rng.random(int(d*SR)) > .7) * np.linspace(.2, 1, int(d*SR)); return x * env(d, .02, .1) * .35
def sfx_poof():
    d = .7; return lp(noise(d), 1200) * expdec(d, 7) * .7 + np.sin(2*np.pi*np.linspace(400, 80, int(d*SR)).cumsum()/SR) * expdec(d, 6) * .3
def bell(f, d=1.0, g=1.0):
    t = t_(d); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r, a, k in ((1, 1, 4), (2.76, .45, 7), (5.4, .2, 11))) * g
def sfx_ding(): return bell(1568, 1.0, .35)
def sfx_success():
    o = np.zeros(int(1.3 * SR))
    for i, m in enumerate((72, 76, 79, 84)): b = bell(m2f(m), .9, .25); j = int(i*.09*SR); o[j:j+len(b)] += b
    return o
def sfx_pop():
    d = .15; t = t_(d); return np.sin(2*np.pi*np.linspace(300, 900, len(t)).cumsum()/SR) * expdec(d, 30) * .5
def sfx_ring():
    d = 1.2; t = t_(d); trill = (np.sin(2*np.pi*20*t) > 0); g = ((t % .6) < .45)
    return (np.sin(2*np.pi*1200*t) + .6*np.sin(2*np.pi*1500*t)) * trill * g * .18 * env(d, .01, .05)
def sfx_hangup():
    o = np.zeros(int(.8 * SR))
    for k in (0, .3): s = np.sin(2*np.pi*425*t_(.18)) * env(.18, .005, .02) * .35; o[int(k*SR):int(k*SR)+len(s)] += s
    return o
def sfx_click(): return hp(noise(.03), 1000) * expdec(.03, 200) * .6
SFX = {k[4:]: v for k, v in globals().items() if k.startswith('sfx_')}

# ---------------------------------------------------------------- MUSIC (original, ~100 bpm, A minor -> C major)
def music(dur, bright_at):
    bpm = 100; beat = 60 / bpm; n = int(dur * SR); L = np.zeros(n); R = np.zeros(n)
    prog_dark = [(57, 60, 64), (53, 57, 60), (50, 53, 57), (52, 56, 59)]   # Am F Dm E
    prog_bright = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]  # C G Am F
    bar = 4 * beat; nb = int(np.ceil(dur / bar)) + 1
    for b in range(nb):
        t0 = b * bar; bright = t0 >= bright_at; ch = (prog_bright if bright else prog_dark)[b % 4]
        # pad
        d = bar; t = t_(d); pad = sum(np.sin(2*np.pi*m2f(m)*t + .3*np.sin(2*np.pi*.5*t)) for m in ch) * .025 * env(d, .3, .4)
        # bass (root, eighth pulse)
        bass = np.zeros(len(t))
        for k in range(8):
            s = signal.sawtooth(2*np.pi*m2f(ch[0]-24)*t_(beat/2)) * env(beat/2, .005, .05); i = int(k*beat/2*SR); bass[i:i+len(s)] += s
        bass = lp(bass, 500) * .09
        # pluck arpeggio (sixteenths)
        arp = np.zeros(len(t)); notes = [ch[0]+12, ch[1]+12, ch[2]+12, ch[1]+12]
        for k in range(16):
            f = m2f(notes[k % 4] + (12 if bright and k % 8 == 7 else 0)); dd = beat/4
            s = (np.sin(2*np.pi*f*t_(dd*2)) + .3*np.sin(4*np.pi*f*t_(dd*2))) * expdec(dd*2, 14); i = int(k*dd*SR)
            seg = arp[i:i+len(s)]; arp[i:i+len(s)] += s[:len(seg)]
        arp *= .035
        # drums
        dr = np.zeros(len(t))
        for k in range(4):
            kk = np.sin(2*np.pi*(50+90*np.exp(-t_(.25)*30))*t_(.25)) * expdec(.25, 14) * .35; i = int(k*beat*SR); dr[i:i+len(kk)] += kk[:len(dr[i:i+len(kk)])]
            hh = hp(noise(.05), 7000) * expdec(.05, 80) * .05; i2 = int((k+.5)*beat*SR); seg = dr[i2:i2+len(hh)]; dr[i2:i2+len(hh)] += hh[:len(seg)]
        i = int(t0 * SR); j = min(n, i + len(t)); m = j - i
        if m <= 0: continue
        L[i:j] += (pad + bass + arp * .7 + dr)[:m]; R[i:j] += (pad + bass + arp * 1.3 * .7 + dr)[:m]
    fade = np.ones(n); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo); fade[:int(.3*SR)] = np.linspace(0, 1, int(.3*SR))
    return np.stack([L * fade, R * fade], 1)

def main(eid):
    bd = os.path.join(ROOT, 'episodes', eid, 'build')
    tl = json.load(open(os.path.join(bd, 'timeline.json')))
    fps = tl['fps']; dur = tl['duration']; n = int(dur * SR)
    voice = np.zeros(n); spk = {k: np.zeros(n) for k in ('narrator', 'villain', 'hero')}
    for l in tl['lines']:
        x = read_wav(os.path.join(bd, l['file'])); i = int(l['start'] * SR); j = min(n, i + len(x))
        voice[i:j] += x[:j-i]; spk[l['speaker']][i:j] += x[:j-i]
    sfx = np.zeros(n)
    for sc in tl['scenes']:
        for s in sc.get('sfx', []):
            x = SFX[s['name']](); at = sc['start'] + s['at'] * (sc['end'] - sc['start']); i = int(at * SR); j = min(n, i + len(x))
            if j > i: sfx[i:j] += x[:j-i]
    bright = next((sc['start'] for sc in tl['scenes'] if sc['id'].startswith('5-')), dur)
    mus = music(dur, bright)
    # ducking: music -9 dB under voice, smooth
    venv = np.abs(voice); venv = lp(venv, 6, 1); venv = venv / (venv.max() + 1e-9)
    duck = 1 - .65 * np.clip(venv * 4, 0, 1)
    mix = mus * duck[:, None] * .9 + (voice * 1.0)[:, None] + (sfx * .55)[:, None]
    # loudness: target ~ -14 LUFS approximated by RMS on voiced parts, then peak limit
    rms = np.sqrt(np.mean(mix[np.abs(voice) > .02] ** 2)) if np.any(np.abs(voice) > .02) else .1
    mix *= (10 ** (-16 / 20)) / rms
    peak = np.max(np.abs(mix));
    if peak > .95: mix = np.tanh(mix / peak * 1.2) * .95 / np.tanh(1.2)
    write_wav(os.path.join(bd, 'mix.wav'), mix)
    # mouth envelopes per frame per speaker (0..1)
    nf = tl['durationInFrames']; mouths = {}
    for k, x in spk.items():
        hop = SR // fps; v = np.array([np.sqrt(np.mean(x[f*hop:(f+1)*hop] ** 2)) if f*hop < n else 0 for f in range(nf)])
        v = v / (np.percentile(v[v > 0], 95) + 1e-9) if np.any(v > 0) else v
        mouths[k] = [round(float(min(1, a)), 3) for a in v]
    json.dump(mouths, open(os.path.join(bd, 'mouths.json'), 'w'))
    print('mix.wav', round(dur, 2), 's')

if __name__ == '__main__': main(sys.argv[1])
