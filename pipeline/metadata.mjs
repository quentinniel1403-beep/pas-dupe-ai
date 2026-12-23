// YouTube title + description built for Shorts reach, from the episode file and the channel identity.
// Layout: the first 2 lines (shown in the feed/search) = hook + pitch; then the 3 reflexes (saves/shares),
// a comment question (engagement), a share line, subscribe, help numbers, sources, credits, hashtags.
// The first 3 hashtags appear above the title: keep the strongest first (#arnaque, topic, #shorts).
import { loadEpisode } from './lib.mjs';

const IDENTITY = `Pas Dupe : une arnaque décryptée chaque jour. Abonne-toi pour ne plus te faire avoir.
Contenu informatif, ne remplace pas un conseil juridique.`;

const voiceLine = (e) => ({
  elevenlabs: 'Voix : ElevenLabs.', clone: 'Voix : toutes les voix (narrateur et personnages) sont celle du créateur de Pas Dupe, recréée par IA avec son accord (Chatterbox, open source).', 'clone+edge': 'Voix du narrateur : voix du créateur de Pas Dupe recréée par IA avec son accord (Chatterbox, open source) ; autres personnages : synthèse vocale neuronale Microsoft.', edge: 'Voix : synthèse vocale neuronale Microsoft.',
  kokoro: 'Voix : synthèse vocale Kokoro (open source).', piper: 'Voix : synthèse vocale Piper (open source).',
})[e] ?? 'Voix : synthèse vocale.';

export function metadata(id, voiceEngine) {
  const ep = loadEpisode(id); const y = ep.youtube;
  const tags = (y.hashtags ?? []).slice(0, 12); // YouTube ignores every hashtag above 60; 10-12 is plenty
  const body = [
    `${ep.hook} 👀`,
    y.pitch,
    '',
    ...(y.reflexes?.length ? ['✅ Les bons réflexes :', ...y.reflexes.map((r, i) => `${i + 1}. ${r}`), ''] : []),
    ...(y.question ? [`💬 ${y.question}`] : []),
    ...(y.share ? [`📲 ${y.share}`] : []),
    '🔔 Abonne-toi : une arnaque décryptée chaque jour pour ne plus te faire avoir.',
    '',
    '🛡 Victime ou doute ? 17Cyber (diagnostic officiel) et Info Escroqueries : 0 805 805 817 (gratuit).',
    '',
    '📚 Sources officielles :',
    ...y.sources.map((s) => `• ${s.name} — ${s.url}`),
    '',
    `${IDENTITY} ${voiceLine(voiceEngine)}`,
    'Animation 3D, musique et bruitages originaux créés pour Pas Dupe. Les écrans d\'arnaque montrés sont des exemples fictifs.',
    '',
    tags.join(' '),
  ].filter((l) => l !== undefined).join('\n');
  return { title: y.title.slice(0, 100), description: body.slice(0, 4900), tags: y.tags };
}
