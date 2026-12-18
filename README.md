# PAS DUPE AI 🛡️ — agent autonome de prévention des arnaques

Chaîne YouTube **PAS DUPE** : *une arnaque décryptée chaque jour.* Ce dépôt contient l'agent complet :
veille → scénario vérifié → animation Cartoon 3D → voix → musique et bruitages → sous-titres → contrôle qualité → publication YouTube → statistiques → amélioration.
**Tout est gratuit** : rendu 3D maison (three.js + Remotion), voix neuronale open source Kokoro (skill `pas-dupe-voice`), musique et bruitages synthétisés (aucun droit tiers), GitHub Actions, API YouTube.

## Ce qui est prêt
| Élément | Fichier(s) |
|---|---|
| Skill 1 — agent autonome | `.claude/skills/pas-dupe-agent/SKILL.md` |
| Skill 2 — Cartoon 3D video creator | `.claude/skills/pas-dupe-cartoon/SKILL.md` (+ skill installé `cartoon-3d-short`) |
| Identité graphique + personnages | `brand/BRAND.md`, `src/characters.tsx` (Léo, le Filou) |
| 3 premiers épisodes | `episodes/ep001…003/episode.json` → `out/*.mp4` + `.srt` |
| Pipeline | `pipeline/` (tts, timeline, audio, render, qa, publish, youtube, research, daily) |
| Automatisation | `.github/workflows/daily.yml` ; option `automation/n8n-workflow.json` |

## Connexion YouTube (OAuth Google officiel — à faire une fois, par toi)
1. https://console.cloud.google.com → créer un projet « PAS DUPE AI » (gratuit).
2. *API et services → Bibliothèque* : activer **YouTube Data API v3** et **YouTube Analytics API**.
3. *Écran de consentement OAuth* : type **Externe**, ajoute ton adresse Google comme **utilisateur test**.
4. *Identifiants → Créer → ID client OAuth → Application de bureau*. Note l'ID client et le secret.
5. Sur un ordinateur : `npm install` puis `YT_CLIENT_ID=… YT_CLIENT_SECRET=… EXPECTED_GOOGLE_EMAIL=… npm run yt:auth`.
   Connecte-toi avec le compte de la chaîne, accepte, copie le jeton affiché.
6. GitHub → *Settings → Secrets and variables → Actions* : `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `EXPECTED_GOOGLE_EMAIL`.
7. Lance `npm run yt:verify` : il affiche l'ID de ta chaîne → ajoute-le en secret `EXPECTED_CHANNEL_ID`. **Sans lui, rien n'est publié.**

Autorisations demandées (minimum) : `youtube.upload`, `youtube.force-ssl` (métadonnées et sous-titres), `yt-analytics.readonly`, `openid email` (vérifier le compte).

⚠️ **Règle YouTube** : les vidéos envoyées par un projet API **non audité** restent **privées**. Tant que l'audit gratuit
(*YouTube API Services – Audit and Quota Extension Form*) n'est pas validé, l'agent téléverse en privé et tu passes la vidéo en public dans Studio en 1 clic.
Variable `PUBLISH_MODE` : `private` (défaut) → `scheduled` (programmée le lendemain 18:30) → `public`.

## Commandes
```bash
node pipeline/produce.mjs ep001-qr-code-piege stills   # planche de contrôle
node pipeline/produce.mjs ep001-qr-code-piege          # vidéo finale + QA
node pipeline/publish.mjs ep001-qr-code-piege          # vérif identité + upload confirmé
npm run research | npm run yt:analytics | npm run daily
```

## Sécurité
Jetons uniquement dans les secrets GitHub ou `.env` (ignoré par git). Publication bloquée si : QA échouée, voix brouillon,
compte Google ou chaîne différents de ceux verrouillés. Historique complet : `data/history.jsonl` et `data/publications.json`.
