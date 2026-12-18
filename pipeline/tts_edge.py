"""Natural French neural voices via the free Microsoft Edge read-aloud service (edge-tts, no API key).
Reads [{"text","speaker","out"}] JSON on stdin, writes one mp3 per line plus <out>.words.json
(word timings in seconds, used for subtitles and lip sync). Casting lives in config/voices.json.
Exits non-zero on any failure so tts.mjs can fall back to the local Kokoro voice."""
import asyncio, json, os, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAST = json.load(open(os.path.join(ROOT, 'config', 'voices.json')))['edge']
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None

async def one(job):
    c = CAST[job['speaker']]
    com = edge_tts.Communicate(job['text'], c['voice'], rate=c['rate'], pitch=c['pitch'], boundary='WordBoundary', proxy=PROXY)
    words = []
    with open(job['out'], 'wb') as f:
        async for ch in com.stream():
            if ch['type'] == 'audio':
                f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                s = ch['offset'] / 1e7
                words.append({'w': ch['text'], 'start': s, 'end': s + ch['duration'] / 1e7})
    if os.path.getsize(job['out']) < 2000:
        raise RuntimeError('audio vide pour ' + job['out'])
    json.dump(words, open(job['out'] + '.words.json', 'w'), ensure_ascii=False)
    print(job['out'], len(words), 'mots', flush=True)

async def main():
    for job in json.load(sys.stdin):
        for attempt in range(3):
            try:
                await one(job); break
            except Exception as e:
                if attempt == 2: raise
                print('retry', attempt + 1, e, file=sys.stderr); await asyncio.sleep(3 * (attempt + 1))

asyncio.run(main())
