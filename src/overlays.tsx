// 2D layer: logo, hook card, warnings, tip checklist, phone inserts, subtitles, subscribe CTA.
import React from 'react';
import { AbsoluteFill, interpolate, spring, staticFile } from 'remotion';
import { clamp, easeOutBack } from './anim';

const C = { night: '#0E1A2B', teal: '#19D3C5', yellow: '#FFC83D', red: '#FF4D5E', violet: '#6B3FA0', green: '#3DDC84' };
export const Fonts: React.FC = () => (
  <style>{`
    @font-face { font-family: 'Lucky'; src: url('${staticFile('fonts/LuckiestGuy.ttf')}'); }
    @font-face { font-family: 'Baloo'; src: url('${staticFile('fonts/Baloo2.ttf')}'); font-weight: 400 800; }
  `}</style>
);
// Per-episode accent (episode.style.theme) so hooks and subtitles don't always look the same.
const THEMES: Record<string, { hook: string; hookText: string; hi: string }> = {
  red: { hook: '#FF4D5E', hookText: '#FFC83D', hi: '#FFC83D' },
  teal: { hook: '#19D3C5', hookText: '#FFFFFF', hi: '#19D3C5' },
  violet: { hook: '#6B3FA0', hookText: '#FFC83D', hi: '#FF8CF0' },
  orange: { hook: '#FF8C42', hookText: '#FFFFFF', hi: '#FFB347' },
  green: { hook: '#3DDC84', hookText: '#0E1A2B', hi: '#7CFF6B' },
  blue: { hook: '#2B6CB0', hookText: '#FFC83D', hi: '#5EC8F2' },
};
let TH = THEMES.red;
export const setTheme = (t?: string) => { TH = THEMES[t ?? 'red'] ?? THEMES.red; };
const stroke = (w: number, c = '#0E1A2B') => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as const });

export const Logo: React.FC = () => (
  <div style={{ position: 'absolute', left: 54, top: 165, display: 'flex', alignItems: 'center', gap: 14 }}>
    <svg width="78" height="88" viewBox="0 0 78 88">
      <path d="M39 3 L74 15 V42 C74 63 59 78 39 85 C19 78 4 63 4 42 V15 Z" fill={C.teal} stroke={C.night} strokeWidth="5" />
      <ellipse cx="39" cy="42" rx="22" ry="13" fill="#fff" stroke={C.night} strokeWidth="4" />
      <circle cx="39" cy="42" r="7" fill={C.night} />
      <path d="M22 50 L33 60 L58 30" fill="none" stroke={C.yellow} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <div style={{ fontFamily: 'Lucky', fontSize: 50, color: '#fff', ...stroke(10), letterSpacing: 1, lineHeight: 1 }}>PAS <span style={{ color: C.teal }}>DUPE</span></div>
  </div>
);

export const Hook: React.FC<{ text: string; f: number; len: number }> = ({ text, f, len }) => {
  const s = easeOutBack(f / 9); const out = clamp((len - f) / 8); const shake = f < 20 ? Math.sin(f * 2.2) * (20 - f) * 0.3 : 0;
  return (
    <div style={{ position: 'absolute', top: 300, width: '100%', display: 'flex', justifyContent: 'center', opacity: out }}>
      <div style={{ transform: `scale(${s}) rotate(${-4 + shake * 0.2}deg) translateX(${shake}px)`, background: TH.hook, border: `8px solid ${C.night}`, borderRadius: 26, padding: '18px 40px', boxShadow: '0 14px 0 rgba(0,0,0,.35)', maxWidth: 820 }}>
        <div style={{ fontFamily: 'Lucky', fontSize: text.length > 14 ? 76 : 104, color: TH.hookText, ...stroke(12), textAlign: 'center', lineHeight: 1.05 }}>⚠ {text}</div>
      </div>
    </div>
  );
};

export const Warn: React.FC<{ text: string; f: number; len: number }> = ({ text, f, len }) => {
  const s = easeOutBack(f / 8); const out = clamp((len - f) / 6);
  return (
    <div style={{ position: 'absolute', top: 320, left: 60, opacity: out, transform: `scale(${s}) rotate(-3deg)`, transformOrigin: 'left center' }}>
      <div style={{ background: '#fff', border: `7px solid ${C.red}`, borderRadius: 22, padding: '12px 30px', display: 'flex', gap: 18, alignItems: 'center', boxShadow: '0 10px 0 rgba(0,0,0,.3)' }}>
        <div style={{ width: 70, height: 70, borderRadius: 35, background: C.red, color: '#fff', fontFamily: 'Lucky', fontSize: 58, display: 'grid', placeItems: 'center' }}>✕</div>
        <div style={{ fontFamily: 'Lucky', fontSize: 64, color: C.red }}>{text}</div>
      </div>
    </div>
  );
};

export const Tips: React.FC<{ items: string[]; f: number; len: number }> = ({ items, f, len }) => (
  <div style={{ position: 'absolute', top: 290, left: 56, display: 'flex', flexDirection: 'column', gap: 16 }}>
    {items.map((it, i) => {
      const at = len * (0.14 + i * 0.25); const s = easeOutBack((f - at) / 8);
      if (f < at) return null;
      return (
        <div key={i} style={{ transform: `translateX(${(1 - s) * -400}px)`, display: 'flex', alignItems: 'center', gap: 16, background: '#fff', border: `6px solid ${C.night}`, borderRadius: 20, padding: '8px 26px 8px 10px', boxShadow: '0 8px 0 rgba(0,0,0,.28)' }}>
          <div style={{ width: 62, height: 62, borderRadius: 16, background: C.green, display: 'grid', placeItems: 'center', fontFamily: 'Lucky', fontSize: 50, color: '#fff', ...stroke(6) }}>✓</div>
          <div style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: 50, color: C.night }}>{it}</div>
        </div>
      );
    })}
  </div>
);

export const Subscribe: React.FC<{ f: number; fps: number }> = ({ f, fps }) => {
  const s = spring({ frame: f, fps, config: { damping: 9 } }); const click = clamp((f - 18) / 6); const press = f > 18 && f < 26 ? 0.92 : 1; const done = f > 22;
  return (
    <div style={{ position: 'absolute', top: 340, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, transform: `scale(${s})` }}>
      <div style={{ fontFamily: 'Lucky', fontSize: 62, color: '#fff', ...stroke(10), textAlign: 'center' }}>Une arnaque décryptée<br />chaque jour !</div>
      <div style={{ position: 'relative', transform: `scale(${press})` }}>
        <div style={{ background: done ? '#555' : '#FF0033', color: '#fff', fontFamily: 'Baloo', fontWeight: 800, fontSize: 60, padding: '14px 46px', borderRadius: 60, border: `6px solid ${C.night}`, display: 'flex', gap: 16, alignItems: 'center' }}>
          {done ? '✓ ABONNÉ' : "S'ABONNER"} <span style={{ fontSize: 52 }}>🔔</span>
        </div>
        <div style={{ position: 'absolute', right: -40 + (1 - click) * 120, bottom: -60 + (1 - click) * 120, fontSize: 90, opacity: f > 8 ? 1 : 0 }}>👆</div>
      </div>
    </div>
  );
};

// ---------- phone / browser inserts (all marked "exemple fictif")
const Phone: React.FC<{ children: React.ReactNode; tint?: string }> = ({ children, tint = '#fff' }) => (
  <div style={{ width: 380, height: 720, background: '#14121F', borderRadius: 56, padding: 16, boxShadow: '0 24px 0 rgba(0,0,0,.35)', border: `6px solid ${C.night}` }}>
    <div style={{ width: '100%', height: '100%', borderRadius: 42, background: tint, overflow: 'hidden', position: 'relative', fontFamily: 'Baloo' }}>
      <div style={{ position: 'absolute', top: 10, left: '50%', marginLeft: -50, width: 100, height: 26, borderRadius: 13, background: '#14121F', zIndex: 3 }} />
      {children}
    </div>
  </div>
);
const Fictif: React.FC<{ dark?: boolean }> = ({ dark }) => <div style={{ position: 'absolute', bottom: 14, width: '100%', textAlign: 'center', fontSize: 22, color: dark ? '#fff' : '#667', fontWeight: 600 }}>exemple fictif</div>;

const UrlBar: React.FC<{ url: string; danger?: number }> = ({ url, danger = 0 }) => (
  <div style={{ margin: '50px 16px 0', background: danger ? `rgba(255,77,94,${0.15 + danger * 0.25})` : '#EEF1F6', border: danger ? `4px solid ${C.red}` : '4px solid transparent', borderRadius: 18, padding: '8px 14px', fontSize: 25, fontWeight: 700, color: danger ? C.red : '#556', transform: `scale(${1 + danger * 0.08})` }}>🔒 {url}</div>
);

export const Insert: React.FC<{ type: string; f: number; len: number; fps: number; side?: string; data?: any }> = ({ type, f, len, fps, side = 'right', data = {} }) => {
  const s = spring({ frame: f, fps, config: { damping: 14 } }); const out = clamp((len - f) / 7);
  let body: React.ReactNode = null, tint = '#fff';
  const typed = (txt: string, start: number, cps = 14) => txt.slice(0, Math.max(0, Math.floor(((f - start) / fps) * cps)));
  if (type === 'fake-pay' || type === 'url-zoom') {
    const danger = type === 'url-zoom' ? clamp(f / 8) : 0;
    body = (<>
      <UrlBar url="park-pa1ement-rapide.xyz" danger={danger} />
      <div style={{ padding: '20px 26px', opacity: type === 'url-zoom' ? 0.5 : 1 }}>
        <div style={{ fontSize: 40, fontWeight: 800, color: '#19446E' }}>🅿 Paiement<br />stationnement</div>
        <div style={{ fontSize: 26, color: '#556', marginTop: 6 }}>Montant : 2,40 €</div>
        {['N° de carte', 'Expiration', 'Cryptogramme'].map((l, i) => (
          <div key={l} style={{ marginTop: 16 }}>
            <div style={{ fontSize: 22, color: '#778' }}>{l}</div>
            <div style={{ height: 52, border: '3px solid #ccd', borderRadius: 12, fontSize: 28, padding: '6px 12px', fontWeight: 700, color: '#223' }}>{i === 0 ? typed('4973 1182 66', 30) : ''}</div>
          </div>
        ))}
        <div style={{ marginTop: 22, background: '#19446E', color: '#fff', borderRadius: 14, textAlign: 'center', fontSize: 32, fontWeight: 800, padding: 10 }}>PAYER</div>
      </div>
      <Fictif />
    </>);
  } else if (type === 'safe') {
    body = (<>
      <UrlBar url={data.url ?? "appli officielle de ta ville"} />
      <div style={{ display: 'grid', placeItems: 'center', height: 520 }}>
        <div style={{ width: 200, height: 200, borderRadius: 100, background: C.green, display: 'grid', placeItems: 'center', fontSize: 130, color: '#fff', fontFamily: 'Lucky', transform: `scale(${easeOutBack(f / 10)})` }}>✓</div>
        <div style={{ fontSize: 38, fontWeight: 800, color: C.night, textAlign: 'center', padding: '0 20px' }}>{data.label ?? <>Paiement<br />sécurisé</>}</div>
      </div>
    </>);
  } else if (type === 'incoming-call' || type === 'hangup') {
    tint = '#1F2A44'; const pulse = 1 + Math.sin(f / 3) * 0.06;
    body = (<div style={{ color: '#fff', textAlign: 'center', paddingTop: 120 }}>
      <div style={{ fontSize: 28, opacity: 0.8 }}>{type === 'hangup' ? 'Appel terminé' : 'Appel entrant…'}</div>
      <div style={{ width: 150, height: 150, borderRadius: 75, background: '#3A4A6B', margin: '30px auto', display: 'grid', placeItems: 'center', fontSize: 80 }}>{data.icon ?? '🏦'}</div>
      <div style={{ fontSize: 46, fontWeight: 800 }}>{data.caller ?? 'Ma Banque'}</div>
      <div style={{ fontSize: 28, opacity: 0.8 }}>{data.number ?? '01 XX XX XX XX'}</div>
      {type === 'incoming-call' ? (
        <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 120 }}>
          <div style={{ width: 100, height: 100, borderRadius: 50, background: C.red, fontSize: 50, display: 'grid', placeItems: 'center' }}>✕</div>
          <div style={{ width: 100, height: 100, borderRadius: 50, background: C.green, fontSize: 50, display: 'grid', placeItems: 'center', transform: `scale(${pulse})` }}>📞</div>
        </div>
      ) : <div style={{ marginTop: 110, fontSize: 90, transform: `scale(${easeOutBack(f / 8)})` }}>📵</div>}
      <Fictif dark />
    </div>);
  } else if (type === 'sms-code') {
    tint = '#F2F2F7';
    body = (<div style={{ paddingTop: 70 }}>
      <div style={{ textAlign: 'center', fontSize: 26, color: '#667' }}>Messages · maintenant</div>
      <div style={{ margin: '24px 18px', background: '#E5E5EA', borderRadius: 26, padding: '18px 22px', fontSize: 30, color: '#111', transform: `scale(${easeOutBack(f / 8)})`, transformOrigin: 'left top' }}>
        Code de validation pour le paiement de <b>900,00 €</b> : <b style={{ fontSize: 44, color: C.red }}>482 913</b>.<br />Ne le communiquez à personne.
      </div>
      <Fictif />
    </div>);
  } else if (type === 'message') {
    // Generic SMS / WhatsApp / e-mail: data = { app, sender, text, link, time }
    const wa = data.app === 'whatsapp', mail = data.app === 'mail';
    tint = wa ? '#ECE5DD' : '#F2F2F7';
    body = (<div style={{ paddingTop: 54 }}>
      <div style={{ background: wa ? '#075E54' : mail ? '#2B5DCC' : '#F2F2F7', color: wa || mail ? '#fff' : '#111', padding: '18px 22px 12px', fontSize: 30, fontWeight: 800, borderBottom: '2px solid #ddd' }}>
        {wa ? '🟢 ' : mail ? '✉️ ' : '💬 '}{data.sender ?? 'Inconnu'}<div style={{ fontSize: 20, fontWeight: 500, opacity: 0.8 }}>{data.sub ?? (wa ? 'en ligne' : mail ? 'À : moi' : data.time ?? 'maintenant')}</div>
      </div>
      <div style={{ margin: '22px 18px', background: wa ? '#fff' : '#E5E5EA', borderRadius: 26, padding: '18px 22px', fontSize: 29, lineHeight: 1.25, color: '#111', transform: `scale(${easeOutBack(f / 8)})`, transformOrigin: 'left top', boxShadow: wa ? '0 2px 0 rgba(0,0,0,.12)' : 'none' }}>
        {typed(data.text ?? '', 4, 40)}
        {data.link && f > 18 && <div style={{ marginTop: 10, color: C.red, fontWeight: 800, textDecoration: 'underline', wordBreak: 'break-all' }}>{data.link}</div>}
      </div>
      <Fictif />
    </div>);
  } else if (type === 'web') {
    // Generic fake web page: data = { url, title, icon, text, fields, button, danger }
    const danger = data.danger ? clamp(f / 8) : 0;
    body = (<>
      <UrlBar url={data.url ?? 'site-officiel.xyz'} danger={danger} />
      <div style={{ padding: '18px 26px', opacity: data.danger ? 0.55 : 1 }}>
        <div style={{ fontSize: 38, fontWeight: 800, color: data.color ?? '#19446E', lineHeight: 1.05 }}>{data.icon ?? ''} {data.title ?? ''}</div>
        {data.text && <div style={{ fontSize: 25, color: '#445', marginTop: 8, lineHeight: 1.2 }}>{data.text}</div>}
        {(data.fields ?? []).map((l: string, i: number) => (
          <div key={l} style={{ marginTop: 12 }}>
            <div style={{ fontSize: 21, color: '#778' }}>{l}</div>
            <div style={{ height: 48, border: '3px solid #ccd', borderRadius: 12, fontSize: 26, padding: '5px 12px', fontWeight: 700, color: '#223' }}>{i === 0 && data.typed ? typed(data.typed, 30) : ''}</div>
          </div>
        ))}
        {data.button && <div style={{ marginTop: 18, background: data.color ?? '#19446E', color: '#fff', borderRadius: 14, textAlign: 'center', fontSize: 30, fontWeight: 800, padding: 10 }}>{data.button}</div>}
      </div>
      <Fictif />
    </>);
  } else if (type === 'alert') {
    tint = '#C8102E'; const blink = Math.floor(f / 6) % 2;
    body = (<div style={{ color: '#fff', textAlign: 'center', paddingTop: 90 }}>
      <div style={{ fontSize: 120, opacity: blink ? 1 : 0.6 }}>⚠️</div>
      <div style={{ fontSize: 50, fontWeight: 800, lineHeight: 1.05 }}>VIRUS<br />DÉTECTÉ !</div>
      <div style={{ fontSize: 26, marginTop: 14, padding: '0 24px' }}>Ne redémarrez pas. Appelez immédiatement le support :</div>
      <div style={{ margin: '24px 20px', background: '#FFE14D', color: '#C8102E', borderRadius: 16, fontSize: 38, fontWeight: 800, padding: 12 }}>☎ 01 XX XX XX XX</div>
      <Fictif dark />
    </div>);
  } else if (type === 'remote') {
    tint = '#E9EDF3'; const prog = clamp((f - 10) / (len * 0.7));
    body = (<div style={{ paddingTop: 110, textAlign: 'center' }}>
      <div style={{ fontSize: 90 }}>🖥️</div>
      <div style={{ fontSize: 34, fontWeight: 800, color: C.night }}>Installer<br />« SupportRapide.exe » ?</div>
      <div style={{ margin: '30px 30px 10px', height: 30, borderRadius: 15, background: '#ccd' }}><div style={{ width: `${prog * 100}%`, height: '100%', borderRadius: 15, background: C.violet }} /></div>
      <div style={{ fontSize: 26, color: C.red, fontWeight: 800 }}>Contrôle à distance : {Math.round(prog * 100)} %</div>
      <Fictif />
    </div>);
  }
  return (
    <div style={{ position: 'absolute', ...(side === 'left' ? { left: 60 } : { right: 180 }), top: 470, transform: `translateX(${(1 - s) * (side === 'left' ? -700 : 700)}px) rotate(${(1 - s) * 12 + (side === 'left' ? -3 : 3)}deg) scale(0.92)`, opacity: out, transformOrigin: 'center' }}>
      <Phone tint={tint}>{body}</Phone>
    </div>
  );
};

// ---------- word-synced subtitles (chunks of up to 4 words, current word in yellow)
type W = { w: string; start: number; end: number; speaker: string };
export const Subtitles: React.FC<{ words: W[]; t: number }> = ({ words, t }) => {
  const idx = words.findIndex((w) => t >= w.start - 0.05 && t < (words[words.indexOf(w) + 1]?.start ?? w.end + 0.4));
  if (idx < 0) return null;
  // build chunk boundaries: break after punctuation or every 4 words
  const chunks: number[][] = []; let cur: number[] = [];
  words.forEach((w, i) => { cur.push(i); const brk = /[.!?…,:;]$/.test(w.w) || cur.length >= 4 || (words[i + 1] && words[i + 1].start - w.end > 0.35); if (brk) { chunks.push(cur); cur = []; } });
  if (cur.length) chunks.push(cur);
  const chunk = chunks.find((c) => c.includes(idx))!;
  const villain = words[idx].speaker === 'villain';
  const pop = clamp((t - words[chunk[0]].start) / 0.12);
  return (
    <div style={{ position: 'absolute', top: 1235, left: 60, right: 190, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 26px', transform: `scale(${0.85 + pop * 0.15})` }}>
      {chunk.map((i) => {
        const on = i === idx; const w = words[i].w.toUpperCase();
        return <span key={i} style={{ fontFamily: 'Lucky', fontSize: 72, lineHeight: 1.12, color: on ? (villain ? '#B98CFF' : TH.hi) : '#fff', ...stroke(14), transform: on ? 'scale(1.08) translateY(-4px)' : 'none', margin: on ? '0 4px' : 0, display: 'inline-block', textShadow: '0 6px 0 rgba(0,0,0,.35)' }}>{w}</span>;
      })}
    </div>
  );
};

// ---------- Format overlays (quiz / stamp / numbered signs / rewind / POV)
export const Quiz: React.FC<{ data: any; f: number; len: number; fps: number }> = ({ data, f, len, fps }) => {
  const s = spring({ frame: f, fps, config: { damping: 12 } }); const reveal = f >= len * (data.reveal ?? 0.72);
  const timer = clamp(1 - f / (len * (data.reveal ?? 0.72)));
  const btn = (label: string, good: boolean, color: string) => {
    const win = reveal && !good; const dim = reveal && good;
    return <div style={{ flex: 1, background: color, border: `7px solid ${C.night}`, borderRadius: 24, padding: '14px 0', textAlign: 'center', fontFamily: 'Lucky', fontSize: 64, color: '#fff', ...stroke(10), opacity: dim ? 0.35 : 1, transform: `scale(${win ? 1.12 + Math.sin(f / 3) * 0.03 : 1})`, boxShadow: '0 10px 0 rgba(0,0,0,.3)' }}>{label}{win ? ' ✓' : ''}</div>;
  };
  return (
    <div style={{ position: 'absolute', top: 280, left: 60, right: 60, transform: `translateY(${(1 - s) * -400}px)` }}>
      <div style={{ fontFamily: 'Lucky', fontSize: 58, color: '#fff', ...stroke(11), textAlign: 'center', lineHeight: 1.05, marginBottom: 18 }}>{data.question ?? 'VRAI OU ARNAQUE ?'}</div>
      <div style={{ display: 'flex', gap: 26 }}>{btn('VRAI', true, C.green)}{btn('ARNAQUE', false, C.red)}</div>
      <div style={{ marginTop: 18, height: 22, borderRadius: 11, background: 'rgba(14,26,43,.5)', border: `4px solid ${C.night}` }}><div style={{ width: `${timer * 100}%`, height: '100%', borderRadius: 8, background: C.yellow }} /></div>
    </div>
  );
};
export const Stamp: React.FC<{ text: string; f: number; len: number }> = ({ text, f, len }) => {
  const k = clamp(f / 6); const sc = 2.4 - 1.4 * k; const out = clamp((len - f) / 6); const shake = f > 5 && f < 14 ? Math.sin(f * 3) * (14 - f) : 0;
  return (
    <div style={{ position: 'absolute', top: 360, width: '100%', display: 'flex', justifyContent: 'center', opacity: k * out }}>
      <div style={{ transform: `scale(${sc}) rotate(-12deg) translateX(${shake}px)`, border: `12px solid ${C.red}`, borderRadius: 20, padding: '6px 34px', background: 'rgba(255,255,255,.88)' }}>
        <div style={{ fontFamily: 'Lucky', fontSize: 120, color: C.red, letterSpacing: 4 }}>{text}</div>
      </div>
    </div>
  );
};
export const Sign: React.FC<{ n: number; total?: number; text: string; f: number; len: number }> = ({ n, total = 3, text, f, len }) => {
  const s = easeOutBack(f / 9); const out = clamp((len - f) / 6);
  return (
    <div style={{ position: 'absolute', top: 290, left: 56, right: 56, display: 'flex', alignItems: 'center', gap: 22, opacity: out, transform: `translateX(${(1 - s) * 900}px)` }}>
      <div style={{ minWidth: 170, height: 170, borderRadius: 30, background: TH.hook, border: `8px solid ${C.night}`, display: 'grid', placeItems: 'center', boxShadow: '0 12px 0 rgba(0,0,0,.3)' }}>
        <div style={{ fontFamily: 'Lucky', fontSize: 110, color: '#fff', ...stroke(12), lineHeight: 1 }}>{n}</div>
      </div>
      <div style={{ background: '#fff', border: `7px solid ${C.night}`, borderRadius: 24, padding: '10px 24px', boxShadow: '0 10px 0 rgba(0,0,0,.28)' }}>
        <div style={{ fontFamily: 'Baloo', fontWeight: 800, fontSize: 26, color: '#778' }}>SIGNE {n}/{total}</div>
        <div style={{ fontFamily: 'Lucky', fontSize: 54, color: C.night, lineHeight: 1.05 }}>{text}</div>
      </div>
    </div>
  );
};
export const Rewind: React.FC<{ f: number; len: number }> = ({ f, len }) => {
  const lines = Array.from({ length: 40 });
  const jitter = Math.sin(f * 7) * 14;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'rgba(40,10,80,.28)', mixBlendMode: 'multiply' }} />
      {lines.map((_, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * 48 + ((f * 9) % 48), height: 6, background: 'rgba(255,255,255,.10)' }} />)}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 820 + jitter, height: 26, background: 'rgba(255,255,255,.35)' }} />
      <div style={{ position: 'absolute', top: 300, width: '100%', textAlign: 'center', fontFamily: 'Lucky', fontSize: 92, color: '#fff', ...stroke(12), opacity: Math.floor(f / 8) % 2 ? 1 : 0.75 }}>◀◀ ON REMBOBINE</div>
      <div style={{ position: 'absolute', top: 410, width: '100%', textAlign: 'center', fontFamily: 'Baloo', fontWeight: 800, fontSize: 40, color: C.yellow, ...stroke(6) }}>et on refait, mais bien !</div>
    </AbsoluteFill>
  );
};
export const Pov: React.FC<{ text: string; f: number; len: number }> = ({ text, f, len }) => {
  const s = clamp(f / 8); const out = clamp((len - f) / 6);
  return (
    <div style={{ position: 'absolute', top: 290, left: 56, right: 56, opacity: s * out, transform: `translateY(${(1 - s) * -30}px)` }}>
      <div style={{ display: 'inline-block', background: C.night, color: '#fff', borderRadius: 18, padding: '10px 26px', fontFamily: 'Baloo', fontWeight: 800, fontSize: 46, lineHeight: 1.15, boxShadow: `0 8px 0 ${TH.hook}` }}>
        <span style={{ color: TH.hi }}>POV :</span> {text}
      </div>
    </div>
  );
};
