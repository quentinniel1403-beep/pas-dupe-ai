// YouTube title + description from the episode file and the channel identity.
import { loadEpisode } from './lib.mjs';

const IDENTITY = `Pas Dupe : une arnaque décryptée chaque jour. Abonne-toi pour ne plus te faire avoir.
Contenu informatif, ne remplace pas un conseil juridique.`;

export function metadata(id, voiceEngine) {
  const ep = loadEpisode(id); const y = ep.youtube;
  const voice = voiceEngine === 'elevenlabs' ? 'Voix : ElevenLabs.' : voiceEngine === 'edge' ? 'Voix : synthèse vocale neuronale Microsoft.' : voiceEngine === 'kokoro' ? 'Voix : synthèse vocale Kokoro (open source).' : voiceEngine === 'piper' ? 'Voix : synthèse vocale Piper (open source).' : 'Voix : synthèse vocale.';
  const body = [
    ep.hook,
    '',
    IDENTITY + ' ' + voice,
    'Animation 3D, musique et bruitages originaux créés pour Pas Dupe. Les écrans d\'arnaque montrés sont des exemples fictifs.',
    '',
    '🛡 Victime ou doute ? 17Cyber (diagnostic officiel) et Info Escroqueries : 0 805 805 817 (gratuit).',
    '',
    '📚 Sources officielles consultées :',
    ...y.sources.map((s) => `• ${s.name} — ${s.url}`),
    '',
    y.hashtags.join(' '),
  ].join('\n');
  return { title: y.title.slice(0, 100), description: body.slice(0, 4900), tags: y.tags };
}
