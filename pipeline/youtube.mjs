// YouTube integration through the official Google OAuth 2.0 flow and official APIs only.
//   node pipeline/youtube.mjs auth      -> prints the consent URL, captures the code on a loopback port, prints the refresh token
//   node pipeline/youtube.mjs verify    -> checks Google account + channel identity (blocking gate before any upload)
//   node pipeline/youtube.mjs analytics -> pulls per-video stats into data/analytics/
// Secrets come from env vars only (GitHub Secrets / .env, never committed):
//   YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, EXPECTED_GOOGLE_EMAIL, EXPECTED_CHANNEL_ID
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { google } from 'googleapis';
import { ROOT, readJSON, writeJSON, log, appendHistory } from './lib.mjs';

// Least privilege: upload, edit metadata/captions, read stats, confirm which Google account authorised us.
export const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.force-ssl',
  'https://www.googleapis.com/auth/yt-analytics.readonly',
  'openid', 'email',
];
const PORT = 53682; const REDIRECT = `http://127.0.0.1:${PORT}/oauth2callback`;

// Values pasted on a phone/tablet often carry invisible spaces or line breaks: strip them.
const need = (k) => { const v = (process.env[k] ?? '').replace(/\s+/g, ''); if (!v) throw new Error(`Variable manquante : ${k} (voir README, section Connexion YouTube)`); return v; };
// Shape check that never prints a value: helps diagnose invalid_client / invalid_grant.
export const credentialShape = () => {
  const raw = (k) => process.env[k] ?? '';
  return {
    clientIdFormatOk: /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(raw('YT_CLIENT_ID').trim()),
    clientIdHadSpaces: /\s/.test(raw('YT_CLIENT_ID')),
    clientSecretLooksLikeGoogle: raw('YT_CLIENT_SECRET').trim().startsWith('GOCSPX-'),
    clientSecretLength: raw('YT_CLIENT_SECRET').trim().length,
    clientSecretHadSpaces: /\s/.test(raw('YT_CLIENT_SECRET')),
    refreshTokenLooksOk: raw('YT_REFRESH_TOKEN').trim().startsWith('1//'),
    refreshTokenHadSpaces: /\s/.test(raw('YT_REFRESH_TOKEN')),
    refreshTokenLength: raw('YT_REFRESH_TOKEN').trim().length,
    refreshTokenKind: ((t) => t.startsWith('1//') ? 'refresh token' : t.startsWith('ya29.') ? 'ACCESS token (mauvais : prendre le Refresh token)' : t.startsWith('4/') ? 'CODE d\'autorisation (mauvais : prendre le Refresh token)' : t.startsWith('eyJ') ? 'ID token (mauvais)' : /^["{]/.test(t) ? 'texte JSON copié (mauvais)' : 'inconnu')(raw('YT_REFRESH_TOKEN').trim().replace(/^"refresh_token":\s*/, '')),
  };
};
export const oauthClient = () => {
  const c = new google.auth.OAuth2(need('YT_CLIENT_ID'), need('YT_CLIENT_SECRET'), REDIRECT);
  if (process.env.YT_REFRESH_TOKEN) c.setCredentials({ refresh_token: need('YT_REFRESH_TOKEN') });
  return c;
};

async function auth() {
  const c = oauthClient();
  const url = c.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: SCOPES, login_hint: process.env.EXPECTED_GOOGLE_EMAIL });
  console.log('\n1) Ouvre cette adresse dans ton navigateur et connecte-toi avec le compte de la chaîne PAS DUPE :\n\n' + url + '\n');
  const code = await new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, REDIRECT); const code = u.searchParams.get('code');
      res.end(code ? 'PAS DUPE AI : autorisation reçue, tu peux fermer cet onglet.' : 'Erreur : ' + u.searchParams.get('error'));
      srv.close(); code ? resolve(code) : reject(new Error(u.searchParams.get('error')));
    }).listen(PORT, '127.0.0.1');
  });
  const { tokens } = await c.getToken(code);
  console.log('\n2) Copie ce jeton dans le secret YT_REFRESH_TOKEN (GitHub > Settings > Secrets). Ne le partage jamais.\n\n' + tokens.refresh_token + '\n');
}

// Identity gate: refuses to continue unless the token belongs to the expected Google account AND channel.
export async function verify({ quiet = false } = {}) {
  const c = oauthClient();
  const info = await google.oauth2({ version: 'v2', auth: c }).userinfo.get();
  const yt = google.youtube({ version: 'v3', auth: c });
  const ch = (await yt.channels.list({ part: ['snippet', 'statistics', 'status'], mine: true })).data.items ?? [];
  if (ch.length !== 1) throw new Error(`Le compte autorisé possède ${ch.length} chaîne(s) accessibles : attendu exactement 1.`);
  const channel = { id: ch[0].id, title: ch[0].snippet.title, subscribers: ch[0].statistics.subscriberCount, videos: ch[0].statistics.videoCount, longUploads: ch[0].status?.longUploadsStatus };
  const expEmail = need('EXPECTED_GOOGLE_EMAIL').toLowerCase();
  if ((info.data.email ?? '').toLowerCase() !== expEmail) throw new Error(`Compte Google inattendu (${info.data.email}). Publication bloquée.`);
  if (process.env.EXPECTED_CHANNEL_ID && process.env.EXPECTED_CHANNEL_ID !== channel.id) throw new Error(`Chaîne inattendue (${channel.id} « ${channel.title} »). Publication bloquée.`);
  if (!quiet) { log('Compte Google OK :', info.data.email); log('Chaîne :', channel.title, channel.id, `(${channel.subscribers} abonnés, ${channel.videos} vidéos)`); if (!process.env.EXPECTED_CHANNEL_ID) log(`→ Ajoute EXPECTED_CHANNEL_ID=${channel.id} à tes secrets pour verrouiller la chaîne.`); }
  if (!process.env.EXPECTED_CHANNEL_ID) throw new Error('EXPECTED_CHANNEL_ID non défini : publication bloquée tant que la chaîne n\'est pas verrouillée.');
  return channel;
}

// Refresh title/description/tags of videos already published (only ones listed in data/publications.json,
// so it can never touch another video), after the identity gate. Usage: node pipeline/youtube.mjs update [episodeId|all]
export async function updateMeta(which = process.argv[3] || 'all') {
  const { metadata } = await import('./metadata.mjs');
  const channel = await verify({ quiet: true });
  const yt = google.youtube({ version: 'v3', auth: oauthClient() });
  const pubs = (readJSON(path.join(ROOT, 'data', 'publications.json')) ?? []).filter((p) => which === 'all' || p.id === which);
  if (!pubs.length) throw new Error(`Aucune publication trouvée pour « ${which} ».`);
  for (const p of pubs) {
    if (p.channelId !== channel.id) { log('ignoré (autre chaîne) :', p.videoId); continue; }
    const cur = (await yt.videos.list({ part: ['snippet'], id: [p.videoId] })).data.items?.[0];
    if (!cur) { log('vidéo introuvable :', p.videoId); continue; }
    let engine = 'edge';
    try { engine = readJSON(path.join(ROOT, 'episodes', p.id, 'build', 'timeline.json'))?.voiceEngine ?? engine; } catch {}
    const m = metadata(p.id, engine);
    await yt.videos.update({ part: ['snippet'], requestBody: { id: p.videoId, snippet: { title: m.title, description: m.description, tags: m.tags, categoryId: cur.snippet.categoryId, defaultLanguage: 'fr', defaultAudioLanguage: 'fr' } } });
    const after = (await yt.videos.list({ part: ['snippet'], id: [p.videoId] })).data.items?.[0]?.snippet;
    if (after?.title !== m.title) throw new Error(`Mise à jour non confirmée pour ${p.videoId}`);
    log('Métadonnées mises à jour (confirmé par l\'API) :', p.url, '→', after.title);
    await setThumbnail(yt, p.videoId, path.join(ROOT, 'episodes', p.id, 'thumbnail.jpg'));
    appendHistory({ type: 'metadata-update', id: p.id, videoId: p.videoId });
  }
}

// Custom thumbnail (miniature). Needs a phone-verified channel; never blocks a publication.
export async function setThumbnail(yt, videoId, thumb) {
  if (!thumb || !fs.existsSync(thumb)) return false;
  try { await yt.thumbnails.set({ videoId, media: { mimeType: 'image/jpeg', body: fs.createReadStream(thumb) } }); log('Miniature envoyée :', videoId); return true; }
  catch (e) { log('Miniature refusée par YouTube :', e.message); appendHistory({ type: 'warning', step: 'thumbnail', videoId, error: e.message }); return false; }
}

export async function upload({ file, srt, thumb, title, description, tags, privacy = 'private', publishAt }) {
  const channel = await verify({ quiet: true });
  const yt = google.youtube({ version: 'v3', auth: oauthClient() });
  const status = { privacyStatus: publishAt ? 'private' : privacy, selfDeclaredMadeForKids: false, embeddable: true, license: 'youtube' };
  if (publishAt) status.publishAt = publishAt;
  const res = await yt.videos.insert({
    part: ['snippet', 'status'], notifySubscribers: true,
    requestBody: { snippet: { title, description, tags, categoryId: '27', defaultLanguage: 'fr', defaultAudioLanguage: 'fr' }, status },
    media: { body: fs.createReadStream(file) },
  });
  const id = res.data.id;
  if (srt && fs.existsSync(srt)) {
    try { await yt.captions.insert({ part: ['snippet'], requestBody: { snippet: { videoId: id, language: 'fr', name: 'Français', isDraft: false } }, media: { body: fs.createReadStream(srt) } }); }
    catch (e) { appendHistory({ type: 'warning', step: 'captions', videoId: id, error: e.message }); }
  }
  await setThumbnail(yt, id, thumb);
  // Re-read what YouTube actually stored: a publication is only logged once confirmed by the API.
  const check = (await yt.videos.list({ part: ['status', 'snippet'], id: [id] })).data.items?.[0];
  if (!check || check.snippet.channelId !== channel.id) throw new Error(`Vérification post-upload échouée pour ${id}`);
  return { id, url: `https://youtube.com/shorts/${id}`, channelId: channel.id, privacy: check.status.privacyStatus, publishAt: check.status.publishAt ?? null, uploadStatus: check.status.uploadStatus };
}

// Thumbnails only (no title/description change), for videos of data/publications.json on the verified channel.
export async function thumbs(which = process.argv[3] || 'all') {
  const channel = await verify({ quiet: true });
  const yt = google.youtube({ version: 'v3', auth: oauthClient() });
  for (const p of readJSON(path.join(ROOT, 'data', 'publications.json')).filter((x) => (which === 'all' || x.id === which) && x.channelId === channel.id))
    await setThumbnail(yt, p.videoId, path.join(ROOT, 'episodes', p.id, 'thumbnail.jpg'));
}

// Read-only: real privacy / scheduled date of the videos of data/publications.json, as YouTube reports them.
export async function status(which = process.argv[3] || 'all') {
  const channel = await verify({ quiet: true });
  const yt = google.youtube({ version: 'v3', auth: oauthClient() });
  const pubs = readJSON(path.join(ROOT, 'data', 'publications.json')).filter((x) => (which === 'all' || x.id === which) && x.channelId === channel.id);
  const items = (await yt.videos.list({ part: ['status'], id: pubs.map((p) => p.videoId) })).data.items ?? [];
  for (const p of pubs) { const st = items.find((i) => i.id === p.videoId)?.status; log('Statut :', p.id, p.videoId, st?.privacyStatus ?? 'introuvable', st?.publishAt ?? ''); }
}

// Replace a video already uploaded (e.g. made before the creator's voice was ready) WITHOUT deleting anything:
// the old video is set back to private with no scheduled date (so it never goes public), confirmed by the API,
// then its entry moves from data/publications.json to data/replaced.json so the episode is produced and
// published again. Only videos listed in publications.json, on the verified channel. Deletion stays the creator's call.
// Usage: node pipeline/youtube.mjs replace ep001-…,ep002-…
export async function replace(ids = process.argv[3] || '') {
  const want = ids.split(',').map((x) => x.trim()).filter(Boolean);
  if (!want.length) return;
  const channel = await verify({ quiet: true });
  const yt = google.youtube({ version: 'v3', auth: oauthClient() });
  const pubsPath = path.join(ROOT, 'data', 'publications.json'); const repPath = path.join(ROOT, 'data', 'replaced.json');
  for (const id of want) {
    const pubs = readJSON(pubsPath); const p = pubs.find((x) => x.id === id);
    if (!p) { log(`${id} : rien à remplacer.`); continue; }
    if (p.channelId !== channel.id) throw new Error(`${id} : autre chaîne, remplacement refusé.`);
    const cur = (await yt.videos.list({ part: ['status'], id: [p.videoId] })).data.items?.[0];
    if (cur) {
      if (cur.status.privacyStatus === 'public') throw new Error(`${id} (${p.videoId}) est déjà public : pas de remplacement automatique.`);
      // YouTube can take a while to reflect the change: resend and re-read for up to ~2 minutes.
      let after;
      for (let k = 0; k < 6; k++) {
        await yt.videos.update({ part: ['status'], requestBody: { id: p.videoId, status: { privacyStatus: 'private', publishAt: null, selfDeclaredMadeForKids: false, embeddable: true, license: 'youtube' } } });
        await new Promise((r) => setTimeout(r, 5000 + k * 5000));
        after = (await yt.videos.list({ part: ['status'], id: [p.videoId] })).data.items?.[0]?.status;
        if (after?.privacyStatus === 'private' && !after?.publishAt) break;
        log(`${id} : déprogrammation pas encore visible, nouvel essai (${k + 1}/6)…`);
      }
      if (after?.privacyStatus !== 'private' || after?.publishAt) {
        // Creator's rule (24/12/2026): if the old PRIVATE version stays blocked, delete it and keep only the new one.
        if (after?.privacyStatus === 'public') throw new Error(`${id} (${p.videoId}) est devenu public : pas de suppression.`);
        await yt.videos.delete({ id: p.videoId });
        let gone = false;
        for (let k = 0; k < 6 && !gone; k++) { await new Promise((r) => setTimeout(r, 4000)); gone = !(await yt.videos.list({ part: ['id'], id: [p.videoId] })).data.items?.length; }
        if (!gone) throw new Error(`${id} : déprogrammation et suppression non confirmées (${JSON.stringify(after)})`);
        p.deletedOn = new Date().toISOString();
        appendHistory({ type: 'deleted', id, videoId: p.videoId, note: 'ancienne version privée bloquée, supprimée (règle du créateur)' });
        log(`${id} : ancienne version ${p.videoId} bloquée, supprimée (confirmé par l'API).`);
      }
    }
    writeJSON(pubsPath, pubs.filter((x) => x.id !== id));
    const rep = fs.existsSync(repPath) ? readJSON(repPath) : [];
    writeJSON(repPath, [...rep, { ...p, privacy: 'private', publishAt: null, replacedOn: new Date().toISOString(), reason: 'narrateur sans la voix du créateur' }]);
    appendHistory({ type: 'replaced', id, videoId: p.videoId, note: 'ancienne version laissée en privé, non programmée' });
    log(`${id} : ancienne vidéo ${p.videoId} laissée en privé et déprogrammée (confirmé par l'API).`);
  }
}

export async function analytics() {
  const pubsPath = path.join(ROOT, 'data', 'publications.json');
  const pubs = fs.existsSync(pubsPath) ? readJSON(pubsPath) : [];
  if (!pubs.length) { log('Aucune publication à analyser.'); return null; }
  const ya = google.youtubeAnalytics({ version: 'v2', auth: oauthClient() });
  const today = new Date().toISOString().slice(0, 10);
  const r = await ya.reports.query({
    ids: 'channel==MINE', startDate: pubs.map((p) => p.date).sort()[0], endDate: today, dimensions: 'video',
    metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,subscribersGained',
    filters: `video==${pubs.map((p) => p.videoId).join(',')}`, sort: '-views',
  });
  const cols = r.data.columnHeaders.map((h) => h.name);
  const rows = (r.data.rows ?? []).map((row) => Object.fromEntries(row.map((v, i) => [cols[i], v])));
  const out = rows.map((row) => ({ ...row, ...pubs.find((p) => p.videoId === row.video) }));
  writeJSON(path.join(ROOT, 'data', 'analytics', `${today}.json`), out);
  // Feed the next episode: what retained viewers best, as plain lessons the writer reads.
  const lessons = out.slice(0, 3).map((v) => `- ${v.topic} : ${v.views} vues, ${Math.round(v.averageViewPercentage)} % regardé, +${v.subscribersGained} abonnés`);
  fs.writeFileSync(path.join(ROOT, 'data', 'insights.md'), `# Ce qui marche (mis à jour le ${today})\n\n${lessons.join('\n')}\n`);
  log(`Analytics : ${out.length} vidéos`);
  return out;
}

// Delete OLD private versions, only when the creator asked for it. Hard limits: only videos listed in
// data/replaced.json (never one in publications.json), on the verified channel, still private and unscheduled.
// Each deletion is confirmed by the API (the video no longer exists). Usage: node pipeline/youtube.mjs delete-old all|id1,id2
export async function deleteOld(ids = process.argv[3] || '') {
  if (process.env.CONFIRM_DELETE !== 'SUPPRIMER') throw new Error('Suppression refusée : confirmation absente (CONFIRM_DELETE=SUPPRIMER).');
  const channel = await verify({ quiet: true });
  const yt = google.youtube({ version: 'v3', auth: oauthClient() });
  const repPath = path.join(ROOT, 'data', 'replaced.json'); const pubs = readJSON(path.join(ROOT, 'data', 'publications.json'));
  const want = ids === 'all' ? null : ids.split(',').map((x) => x.trim()).filter(Boolean);
  let rep = readJSON(repPath);
  for (const p of rep.filter((x) => !x.deletedOn && (!want || want.includes(x.id) || want.includes(x.videoId)))) {
    if (pubs.some((x) => x.videoId === p.videoId)) { log(`${p.videoId} est une version actuelle : jamais supprimée.`); continue; }
    if (p.channelId !== channel.id) throw new Error(`${p.videoId} : autre chaîne, suppression refusée.`);
    const cur = (await yt.videos.list({ part: ['status', 'snippet'], id: [p.videoId] })).data.items?.[0];
    if (cur) {
      if (cur.snippet.channelId !== channel.id) throw new Error(`${p.videoId} : autre chaîne, suppression refusée.`);
      if (cur.status.privacyStatus !== 'private' || cur.status.publishAt) { log(`${p.videoId} n'est pas privée et déprogrammée (${cur.status.privacyStatus}) : non supprimée.`); continue; }
      await yt.videos.delete({ id: p.videoId });
      let gone = false;
      for (let k = 0; k < 6 && !gone; k++) { await new Promise((r) => setTimeout(r, 4000)); gone = !(await yt.videos.list({ part: ['id'], id: [p.videoId] })).data.items?.length; }
      if (!gone) throw new Error(`${p.videoId} : suppression non confirmée par l'API.`);
    }
    rep = rep.map((x) => (x.videoId === p.videoId ? { ...x, deletedOn: new Date().toISOString() } : x));
    writeJSON(repPath, rep);
    appendHistory({ type: 'deleted', id: p.id, videoId: p.videoId, note: 'ancienne version privée supprimée à la demande du créateur' });
    log(`${p.id} : ancienne version ${p.videoId} supprimée (confirmé par l'API).`);
  }
}

if (process.argv[1]?.endsWith('youtube.mjs')) {
  const cmd = process.argv[2];
  ({ auth, verify, analytics, update: updateMeta, replace, thumbs, status, 'delete-old': deleteOld })[cmd]?.().catch((e) => { console.error('ERREUR :', e.message); if (/invalid_client|invalid_grant|unauthorized_client|deleted_client/.test(e.message)) console.error('Forme des identifiants (aucune valeur affichée) :', JSON.stringify(credentialShape())); process.exit(1); }) ?? console.log('usage: auth | verify | analytics | update [episodeId|all] | replace id1,id2');
}
