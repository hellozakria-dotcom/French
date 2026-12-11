'use strict';
// French in Action — clip-based French app. Clips, French lines and stills live only on this device (IndexedDB),
// imported once from a private pack. This file, the dictionary and the explanations are public.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const MIN = 60e3, DAY = 864e5;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const EPISODES = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16]; // episodes whose public content exists in content/
const epOf = cid => +String(cid).slice(1, 3);
const S = {view: 'home', eps: {}, lex: null, priv: {}, prog: null, clipId: null, epId: 7, urls: {}};

const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  clips: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/></svg>',
  words: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h6M8 11h6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>',
  loop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 13l-3-3M9 2h6"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>'
};
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

// ================= sounds (made in the browser, same as the Russian app) =================
let AC = null;
function sfx(kind) {
  if (S.prog && S.prog.prefs.sound === false) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t0 = AC.currentTime, out = AC.createGain(); out.gain.value = 0.18; out.connect(AC.destination);
    const tone = (f, at, dur, type = 'sine', vol = 1) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0 + at);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.02); };
    if (kind === 'tap') tone(880, 0, 0.05, 'triangle', 0.35);
    else if (kind === 'flip') { tone(520, 0, 0.07, 'triangle', 0.5); tone(780, 0.05, 0.08, 'triangle', 0.4); }
    else if (kind === 'good') { tone(784, 0, 0.12); tone(1175, 0.09, 0.2); }
    else if (kind === 'easy') { tone(784, 0, 0.1); tone(988, 0.08, 0.1); tone(1319, 0.16, 0.24); }
    else if (kind === 'hard') tone(440, 0, 0.16, 'triangle', 0.6);
    else if (kind === 'bad') { tone(220, 0, 0.18, 'square', 0.25); tone(165, 0.12, 0.22, 'square', 0.25); }
    else if (kind === 'done') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3));
  } catch (e) {}
}
// French speech. Never let the browser fall back to an English voice:
// 1) a real French voice on the device, best one first; 2) otherwise an online French voice (Google Translate audio).
const TTS = {voice: null, loaded: false, audio: null, warned: false};
function pickFrVoice() {
  if (!('speechSynthesis' in window)) return null;
  const all = speechSynthesis.getVoices(); if (all.length) TTS.loaded = true;
  const fr = all.filter(x => /^fr([-_]|$)/i.test(x.lang));
  const good = /google|natural|online|neural|premium|enhanced|amélie|amelie|thomas|audrey|aurélie|marie|denise|henri|eloise|vivienne|rémi|remi/i;
  TTS.voice = fr.find(x => /fr[-_]FR/i.test(x.lang) && good.test(x.name)) || fr.find(x => /fr[-_]FR/i.test(x.lang)) || fr.find(x => good.test(x.name)) || fr[0] || null;
  return TTS.voice;
}
if ('speechSynthesis' in window) { pickFrVoice(); speechSynthesis.addEventListener('voiceschanged', pickFrVoice); setTimeout(() => { TTS.loaded = true; pickFrVoice(); }, 1500); }
function ttsMode() { try { return localStorage.getItem('fia-tts') || 'auto'; } catch (e) { return 'auto'; } }
function stopFr() {
  try { speechSynthesis.cancel(); } catch (e) {}
  if (TTS.audio) { TTS.audio.onended = TTS.audio.onerror = null; TTS.audio.pause(); TTS.audio = null; }
}
function chunksOf(text) {
  const out = []; let cur = '';
  for (const w of text.split(/\s+/)) { if ((cur + ' ' + w).trim().length > 180) { if (cur) out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur); return out;
}
function onlineFr(text, rate, onend) {
  const parts = chunksOf(text); let i = 0;
  const playNext = () => {
    if (i >= parts.length) { TTS.audio = null; if (onend) onend(); return; }
    const a = new Audio('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fr&q=' + encodeURIComponent(parts[i++]));
    a.playbackRate = rate < 0.85 ? 0.85 : 1; TTS.audio = a;
    a.onended = playNext;
    a.onerror = () => { TTS.audio = null; toast('No French voice found. Add a French voice to your device (see More → French voice).'); if (onend) onend(); };
    a.play().catch(() => a.onerror && a.onerror());
  };
  playNext();
}
function speakFr(text, rate = 0.9, onend) {
  text = String(text).replace(/[«»"“”]/g, '').trim(); if (!text) return false;
  stopFr();
  const mode = ttsMode();
  const v = mode === 'online' ? null : (TTS.voice || pickFrVoice());
  if (v) {
    try {
      const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = rate;
      u.onend = () => { if (onend) onend(); };
      u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled') return; onlineFr(text, rate, onend); };
      speechSynthesis.speak(u); return true;
    } catch (e) {}
  }
  if (mode === 'device' && !v) { toast('This device has no French voice yet.'); return false; }
  onlineFr(text, rate, onend); return true;
}
function sayFr(text, rate = 0.9) { return speakFr(text, rate); }

// ================= storage =================
const DB = {
  db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((ok, no) => { const r = indexedDB.open('fia', 1); r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(this.db = r.result); r.onerror = () => no(r.error); }); },
  async tx(store, mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction(store, mode); const st = t.objectStore(store); const res = fn(st); t.oncomplete = () => ok(res && 'result' in res ? res.result : res); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); },
  get(store, k) { return this.tx(store, 'readonly', s => s.get(k)); },
  put(store, k, v) { return this.tx(store, 'readwrite', s => s.put(v, k)); },
  keys(store) { return this.tx(store, 'readonly', s => s.getAllKeys()); },
  del(store, k) { return this.tx(store, 'readwrite', s => s.delete(k)); }
};
async function fileURL(path) {
  if (S.urls[path]) return S.urls[path];
  const b = await DB.get('files', path); if (!b) return null;
  return S.urls[path] = URL.createObjectURL(b);
}
const PROG_LS = 'fia-prog-v1';
function loadProg() {
  let p = null; try { p = JSON.parse(localStorage.getItem(PROG_LS) || 'null'); } catch (e) {}
  p = Object.assign({days: {}, clips: {}, cards: {}, cardData: {}, words: {}, prefs: {sound: true, goal: 40, newPerDay: 15}, usedStills: {}}, p || {});
  p.prefs = Object.assign({sound: true, goal: 40, newPerDay: 15}, p.prefs);
  return p;
}
function saveProg() { try { localStorage.setItem(PROG_LS, JSON.stringify(S.prog)); } catch (e) { toast('Could not save progress'); } }
const dayStats = (d = today()) => S.prog.days[d] || (S.prog.days[d] = {xp: 0, clips: 0, new: 0, rev: 0});
function addXP(n) { dayStats().xp += n; saveProg(); }
function streak() {
  let s = 0; const d = new Date();
  const key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (!(S.prog.days[key(d)] && S.prog.days[key(d)].xp > 0)) d.setDate(d.getDate() - 1); // today not done yet: count up to yesterday
  for (;;) { const k = key(d); if (S.prog.days[k] && S.prog.days[k].xp > 0) { s++; d.setDate(d.getDate() - 1); } else break; }
  return s;
}

// ================= dictionary =================
const SPLIT_TAIL = ['là', 'ci', 'il', 'elle', 'ils', 'elles', 'moi', 'toi', 'nous', 'vous', 'le', 'la', 'les', 'on', 'tu', 'je'];
const ELIS = /^(c|l|d|n|qu|j|s|m|t|puisqu|jusqu)'(.+)$/;
function tokenize(text) { // -> [{t: shown text, k: lookup key or null}]
  const out = []; const re = /aujourd'hui|quelqu'un|c'est-à-dire|[A-Za-zÀ-ÿœŒ]+(?:-[A-Za-zÀ-ÿœŒ]+)*'?|[^A-Za-zÀ-ÿœŒ]+/gi;
  for (const m of text.replace(/’/g, "'").matchAll(re)) {
    const w = m[0]; const lw = w.toLowerCase();
    if (!/[a-zà-ÿœ]/i.test(w)) { out.push({t: w, k: null}); continue; }
    if (S.lex.forms[lw]) { out.push({t: w, k: lw}); continue; }
    const e = lw.match(ELIS);
    if (e) { out.push({t: w.slice(0, e[1].length + 1), k: e[1] + "'"}); out.push({t: w.slice(e[1].length + 1), k: e[2]}); continue; }
    if (lw.includes('-')) { const p = lw.split('-'); if (SPLIT_TAIL.includes(p[p.length - 1])) { const a = w.slice(0, w.lastIndexOf('-')); out.push({t: a, k: a.toLowerCase()}); out.push({t: w.slice(a.length), k: p[p.length - 1]}); continue; } }
    out.push({t: w, k: lw});
  }
  return out;
}
const formOf = k => S.lex.forms[k] || null;
const lemmaOf = k => { const f = formOf(k); return f ? S.lex.lemmas[f.k] : null; };
const CONTENT_POS0 = new Set(['n', 'adj', 'v', 'adv']), GAP_POS = new Set(['n', 'adj', 'v']);
const STOPW = new Set(['pas', 'ne', 'très', 'plus', 'moins', 'aussi', 'non', 'oui', 'si', 'bien', 'alors', 'là', 'peu', 'tout#adv', 'pis', 'etc', 'fait']);
const CONTENT_POS = {has: p => CONTENT_POS0.has(p)};
const isContent = k => { const e = S.lex.lemmas[k]; return e && CONTENT_POS0.has(e.p) && !STOPW.has(k); };
function wordsHTML(text) {
  return tokenize(text).map(t => {
    if (!t.k || !formOf(t.k)) return esc(t.t);
    const st = S.prog.words[formOf(t.k).k];
    return `<span class="w${st === 'learning' ? ' k-learn' : ''}" data-w="${esc(t.k)}">${esc(t.t)}</span>`;
  }).join('');
}
const POS = {n: 'noun', adj: 'adjective', v: 'verb', adv: 'adverb', prep: 'preposition', pron: 'pronoun', det: 'article', conj: 'conjunction', intj: 'interjection', num: 'number', name: 'name', expr: 'expression'};
const PERS = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];

// ================= pack import (a plain "stored" zip) =================
async function readZip(file) {
  const tailLen = Math.min(file.size, 66000);
  const tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
  let eocd = -1; for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('This is not a zip file');
  const n = tail.getUint16(eocd + 10, true), cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true);
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()); const dec = new TextDecoder();
  const entries = []; let p = 0;
  for (let i = 0; i < n; i++) {
    const method = cd.getUint16(p + 10, true), size = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), off = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, p + 46, nl)); p += 46 + nl + xl + cl;
    if (method !== 0) throw new Error('The pack must be an uncompressed zip');
    const lh = new DataView(await file.slice(off, off + 30).arrayBuffer());
    const start = off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    entries.push({name, start, size});
  }
  return entries;
}
async function importPack(file) {
  const box = $('#importStatus'); const say = t => { if (box) box.textContent = t; };
  try {
    say('Reading the pack…');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const entries = await readZip(file);
    const js = entries.find(e => /^e\d+\.private\.json$/.test(e.name)); if (!js) throw new Error('No episode data in this pack');
    const priv = JSON.parse(await file.slice(js.start, js.start + js.size).text());
    let k = 0;
    for (const e of entries) {
      if (e === js || e.name.endsWith('/')) continue;
      const type = e.name.endsWith('.mp4') ? 'video/mp4' : e.name.endsWith('.jpg') ? 'image/jpeg' : '';
      const blob = new Blob([await file.slice(e.start, e.start + e.size).arrayBuffer()], {type});
      await DB.put('files', e.name, blob);
      if (++k % 20 === 0) say(`Saving clips… ${Math.round(k / entries.length * 100)}%`);
    }
    await DB.put('kv', 'priv-' + priv.episode, priv);
    S.priv[priv.episode] = priv; S.epId = priv.episode; S.prog.lastEp = priv.episode; saveProg(); sfx('done');
    toast(`Episode ${priv.episode} imported: ${Object.keys(priv.clips).length} clips`);
    go('episode');
  } catch (e) { say(''); toast('Import failed: ' + (e.message || e)); }
}
const hasPack = ep => !!S.priv[ep];

// ================= navigation =================
const TABS = [['home', 'Home', I.home], ['episode', 'Clips', I.clips], ['read', 'Read', I.book], ['review', 'Cards', I.cards], ['words', 'Words', I.words], ['more', 'More', I.more]];
function go(view, extra = {}) { Object.assign(S, extra); S.view = view; stopMedia(); stopReadAloud(); hidePop(); window.scrollTo(0, 0); render(); }
function navHTML(cls) {
  return TABS.map(([v, l, ic]) => `<button class="${S.view === v || (v === 'episode' && ['clip', 'ex'].includes(S.view)) ? 'on' : ''}" data-go="${v}">${ic}<span>${l}</span>${v === 'review' && dueCount() ? `<span class="tag" style="background:var(--red)">${dueCount()}</span>` : ''}</button>`).join('');
}
function renderNav() {
  $('#tabbar').innerHTML = navHTML();
  $('#side').innerHTML = `<div class="logo"><b>français</b><span>in Action</span></div><nav>${navHTML()}</nav>
    <div class="mini">Streak<b>🔥 ${streak()}</b>${dayStats().xp} XP today</div>`;
}
function render() {
  document.body.dataset.view = S.view === 'ex' && EX.i >= EX.items.length ? 'exdone' : S.view; renderNav();
  const v = {home: viewHome, episode: viewEpisode, clip: viewClip, ex: viewEx, review: viewReview, words: viewWords, more: viewMore, read: viewRead}[S.view] || viewHome;
  $('#app').innerHTML = v();
  if (S.view === 'clip') mountPlayer();
  if (S.view === 'ex') mountEx();
}

// ================= HOME =================
function ring(p) {
  const r = 30, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 74 74"><circle cx="37" cy="37" r="${r}" fill="none" stroke="#E5E5E5" stroke-width="9"/><circle cx="37" cy="37" r="${r}" fill="none" stroke="#FFC800" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c * Math.min(1, p)} ${c}" transform="rotate(-90 37 37)"/><text x="37" y="43" text-anchor="middle" font-weight="900" font-size="17" fill="#3C3C3C">${Math.round(Math.min(1, p) * 100)}%</text></svg>`;
}
function nextClip(ep = S.epId) { const e = S.eps[ep]; return e && (e.clips.find(c => !S.prog.clips[c.id]) || e.clips[0]); }
function importBox(ep) {
  return `<div class="import"><div style="font-size:40px">🎬</div><div style="font-weight:900;font-size:18px;color:var(--ink);margin:4px 0">Import your episode ${ep} clip pack</div>
   <div class="small muted" style="margin-bottom:12px">Choose <b>FIA-${String(ep).padStart(2, '0')}-pack.zip</b> (any episode's pack works here). The clips are saved inside this app on this device only — they are never uploaded anywhere.</div>
   <label class="btn" style="display:inline-flex;margin:0;color:#fff;letter-spacing:.06em">Choose pack<input type="file" accept=".zip,application/zip" data-import="1" hidden></label>
   <div id="importStatus" class="small" style="margin-top:10px;font-weight:800;color:var(--blue-d)"></div></div>`;
}
function curEpisode() { return EPISODES.find(n => hasPack(n) && S.eps[n].clips.some(c => !S.prog.clips[c.id])) || EPISODES.find(n => !hasPack(n)) || EPISODES[0]; }
function viewHome() {
  if (!S.homeEpSet) { S.epId = S.prog.lastEp && S.eps[S.prog.lastEp] ? S.prog.lastEp : curEpisode(); S.homeEpSet = true; }
  const ds = dayStats(), goal = S.prog.prefs.goal, e = S.eps[S.epId], nc = nextClip();
  const doneN = e ? e.clips.filter(c => S.prog.clips[c.id]).length : 0;
  return `<div class="topstats"><span class="pill fire">🔥 ${streak()}</span><span class="pill xp">⚡ ${ds.xp} XP</span><span class="pill gem">🧠 ${knownCount()} words</span></div>
  <div class="hdr"><div class="grow"><div class="kicker">Bonjour, Zakria</div><h1>French in Action</h1></div></div>
  <div class="card row">${ring(ds.xp / goal)}<div class="grow"><div style="font-weight:900;color:var(--ink);font-size:17px">Daily goal: ${goal} XP</div><div class="small muted">A clip with its exercises ≈ 15–20 XP. Cards: 1 XP each.</div></div></div>
  ${!hasPack(S.epId) ? importBox(S.epId) : `<div class="hero"><div class="kicker" style="color:rgba(255,255,255,.85)">Episode ${S.epId} · ${doneN}/${e.clips.length} clips</div><h2>${esc(nc.fr)}</h2><div style="opacity:.9">${esc(nc.en)}</div>
    <button class="btn light" data-clip="${nc.id}">${doneN ? 'Continue' : 'Start'} ▸</button></div>`}
  ${dueCount() ? `<div class="card row" style="cursor:pointer" data-go="review"><div style="font-size:34px">🃏</div><div class="grow"><div style="font-weight:900;color:var(--ink)">${dueCount()} cards to review</div><div class="small muted">Again · Hard · Good · Easy</div></div><button class="btn sm">Review</button></div>` : ''}
  <div class="sec">Episodes</div>
  ${EPISODES.map(n => { const ep = S.eps[n]; const d = ep.clips.filter(c => S.prog.clips[c.id]).length;
    return `<div class="card row" style="cursor:pointer" data-ep="${n}"><div style="font:900 30px var(--font);color:var(--blue);width:48px;text-align:center">${n}</div><div class="grow"><div style="font-weight:900;color:var(--ink)">${esc(ep.title)}</div><div class="small muted">${esc(ep.en)} · ${ep.clips.length} clips${hasPack(n) ? '' : ' · <b style="color:var(--blue-d)">import pack</b>'}</div><div class="progressbar" style="margin-top:8px;height:10px"><i style="width:${d / ep.clips.length * 100}%"></i></div></div></div>`; }).join('')}
  <div class="card small muted">More episodes: send Claude the next episode files and it will add their clips, words and exercises.</div>`;
}

// ================= EPISODE (clip list) =================
function viewEpisode() {
  const e = S.eps[S.epId]; if (!hasPack(S.epId)) return `<div class="hdr"><div class="grow"><div class="kicker">Episode ${e.id} · ${esc(e.en)}</div><h1>${esc(e.title)}</h1></div></div><div class="chips">${EPISODES.map(n => `<button class="chip ${n === S.epId ? 'on' : ''}" data-ep="${n}">Ep. ${n}</button>`).join('')}</div>${importBox(S.epId)}`;
  const nc = nextClip();
  return `<div class="hdr"><div class="grow"><div class="kicker">Episode ${e.id} · ${esc(e.en)}</div><h1>${esc(e.title)}</h1><div class="sub">${e.clips.length} clips · tap one to watch, then do its exercises</div></div></div>
  <div class="chips">${EPISODES.map(n => `<button class="chip ${n === S.epId ? 'on' : ''}" data-ep="${n}">Ep. ${n}</button>`).join('')}</div>
  <div class="clipgrid">${e.clips.map((c, i) => { const p = S.priv[S.epId].clips[c.id]; const kl = p.find(l => l.n === c.key) || p[0];
    return `<div class="clipcard${c.id === nc.id ? ' next' : ''}" data-clip="${c.id}"><img data-still="stills/${c.id}_${String(kl.n).padStart(3, '0')}.jpg" alt=""><span class="num">${i + 1}</span>${S.prog.clips[c.id] ? `<span class="done">${I.check}</span>` : ''}
    <div class="in"><div class="t">${esc(c.fr)}</div><div class="e">${esc(c.en)} · ${Math.round(c.dur)} s</div></div></div>`; }).join('')}</div>`;
}
async function fillStills(root = document) {
  for (const img of root.querySelectorAll('img[data-still]')) { const u = await fileURL(img.dataset.still); if (u) img.src = u; }
}

// ================= CLIP PLAYER =================
const P = {pin: (() => { try { return localStorage.getItem('fia-pin') === '1'; } catch (e) { return false; } })(), v: null, line: -1, loop: false, rate: 1, stopAt: null, subs: true, en: false, raf: 0};
const clipMeta = id => S.eps[epOf(id)] && S.eps[epOf(id)].clips.find(c => c.id === id);
const clipLines = id => S.priv[epOf(id)] && S.priv[epOf(id)].clips[id];
const spkName = (k, ep = S.epId) => (S.eps[ep] && S.eps[ep].speakers[k]) || k;
const stillPath = (cid, n) => `stills/${cid}_${String(n).padStart(3, '0')}.jpg`;
function viewClip() {
  const c = clipMeta(S.clipId), L = clipLines(S.clipId), idx = S.eps[S.epId].clips.indexOf(c);
  const kl = L.find(l => l.n === c.key);
  return `<div class="row" style="margin-bottom:12px"><button class="iconbtn" data-go="episode" aria-label="Back">${I.back}</button><div class="grow"><div class="kicker">Clip ${idx + 1} of ${S.eps[S.epId].clips.length}</div><div style="font:900 22px/1.2 var(--font);color:var(--ink)">${esc(c.fr)}</div></div></div>
  <div class="cv${P.pin ? ' pin' : ''}" id="cv"><div class="cv-left">
  <div class="player" id="player"><video id="vid" playsinline preload="auto"></video><div class="sub" id="sub"></div><button class="big" id="bigplay" aria-label="Play"><i>${I.play}</i></button></div>
  <input type="range" class="seek" id="seek" min="0" max="${c.dur}" step="0.1" value="0">
  <div class="ctrls">
    <button class="ctrl main" data-p="toggle" id="ptoggle">${I.play}<span>Play</span></button>
    <button class="ctrl" data-p="prev" aria-label="Previous line">${I.prev}</button>
    <button class="ctrl" data-p="replay" aria-label="Replay line">↺ Line</button>
    <button class="ctrl" data-p="next" aria-label="Next line">${I.next}</button>
    <button class="ctrl ${P.rate < 1 ? 'on' : ''}" data-p="slow">${I.slow}<span id="rateLbl">${P.rate === 1 ? 'Slow' : P.rate + '×'}</span></button>
    <button class="ctrl ${P.loop ? 'on' : ''}" data-p="loop">${I.loop}<span>Loop line</span></button>
    <button class="ctrl ${P.subs ? 'on' : ''}" data-p="subs">FR</button>
    <button class="ctrl ${P.en ? 'on' : ''}" data-p="en">EN</button>
    <button class="ctrl pinbtn ${P.pin ? 'on' : ''}" data-p="pin" aria-label="Keep the video at the top">📌 Pin</button>
  </div>
  <div class="why2"><span class="kicker">⭐ Why it's like this</span><div class="kl">${wordsHTML(kl.fr)}</div>${md(c.note)}</div>
  </div><div class="cv-right">
  <div class="lines ${P.subs ? '' : 'hidesub'}" id="lines">${L.map((l, i) => `<div class="ln${l.n === c.key ? ' key' : ''}" data-li="${i}">
    <button class="pl" data-play="${i}" aria-label="Play line">${I.play}</button>
    <div class="grow"><div class="who">${esc(spkName(l.spk))}${l.n === c.key ? ' <span class="star">★ key line</span>' : ''}</div><div class="fr">${wordsHTML(l.fr)}</div>
    <div class="enx" ${P.en ? '' : 'hidden'}>${esc(l.en)}</div>${P.en ? '' : `<button class="entog" data-entog="${i}">English</button>`}</div></div>`).join('')}</div>
  <div style="margin:18px 0 8px"><button class="btn brand wide" data-startex="${c.id}">Exercises on this clip ▸</button></div>
  <div class="row" style="justify-content:space-between">${idx > 0 ? `<button class="btn soft sm" data-clip="${S.eps[S.epId].clips[idx - 1].id}">◂ Previous clip</button>` : '<span></span>'}${idx < S.eps[S.epId].clips.length - 1 ? `<button class="btn soft sm" data-clip="${S.eps[S.epId].clips[idx + 1].id}">Next clip ▸</button>` : ''}</div></div></div>`;
}
async function mountPlayer() {
  const v = $('#vid'); P.v = v; P.line = -1; P.stopAt = null;
  const url = await fileURL(`clips/${S.clipId}.mp4`);
  if (!url) { toast('Clip not found: import the pack again'); return; }
  v.src = url; v.playbackRate = P.rate;
  const L = clipLines(S.clipId);
  const sync = () => {
    const t = v.currentTime;
    if (P.stopAt != null && t >= P.stopAt) {
      if (P.loop && P.line >= 0) { v.currentTime = L[P.line].s; }
      else { v.pause(); P.stopAt = null; }
    }
    let i = L.findIndex(l => t >= l.s && t < l.e);
    if (i < 0 && P.stopAt == null) { i = -1; }
    if (P.loop && P.line >= 0 && !v.paused && t > L[P.line].e) v.currentTime = L[P.line].s;
    if (i !== P.line && i >= 0) setLine(i); else if (i < 0 && P.line >= 0 && !P.loop) setLine(-1, true);
    const sk = $('#seek'); if (sk && document.activeElement !== sk) sk.value = t;
    P.raf = requestAnimationFrame(sync);
  };
  cancelAnimationFrame(P.raf); P.raf = requestAnimationFrame(sync);
  v.onplay = v.onpause = () => { const b = $('#ptoggle'); if (b) b.innerHTML = (v.paused ? I.play : I.pause) + `<span>${v.paused ? 'Play' : 'Pause'}</span>`; const bp = $('#bigplay'); if (bp) bp.style.display = v.paused ? 'flex' : 'none'; };
  v.onended = () => { P.stopAt = null; };
}
function setLine(i, keepIdx) {
  const L = clipLines(S.clipId);
  if (!keepIdx) P.line = i;
  $$('.ln.cur').forEach(x => x.classList.remove('cur'));
  const sub = $('#sub');
  if (i < 0) { if (sub) sub.innerHTML = ''; return; }
  const row = $(`.ln[data-li="${i}"]`); if (row) { row.classList.add('cur'); const r = row.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) row.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
  if (sub) sub.innerHTML = (P.subs ? `<span data-subline="${i}">${esc(L[i].fr)}</span>` : '') + (P.en ? `<div class="en"><span>${esc(L[i].en)}</span></div>` : '');
}
function playLine(i) {
  const v = P.v, L = clipLines(S.clipId); if (!v || i < 0 || i >= L.length) return;
  P.line = i; setLine(i); v.currentTime = L[i].s; P.stopAt = L[i].e; v.play().catch(() => {});
}
function stopMedia() { cancelAnimationFrame(P.raf); if (P.v) { try { P.v.pause(); } catch (e) {} } P.v = null; if (EX.audio) { try { EX.audio.pause(); } catch (e) {} } stopRec(); }
function playerCmd(cmd) {
  const v = P.v; if (!v) return; const L = clipLines(S.clipId);
  const curI = P.line >= 0 ? P.line : Math.max(0, L.findIndex(l => l.e > v.currentTime));
  if (cmd === 'toggle') { if (v.paused) { if (!P.loop) P.stopAt = null; v.play().catch(() => {}); } else v.pause(); }
  else if (cmd === 'replay') playLine(curI);
  else if (cmd === 'prev') playLine(Math.max(0, curI - 1));
  else if (cmd === 'next') playLine(Math.min(L.length - 1, curI + 1));
  else if (cmd === 'slow') { P.rate = P.rate === 1 ? 0.75 : P.rate === 0.75 ? 0.5 : 1; v.playbackRate = P.rate; $('#rateLbl').textContent = P.rate === 1 ? 'Slow' : P.rate + '×'; $('[data-p=slow]').classList.toggle('on', P.rate < 1); }
  else if (cmd === 'loop') { P.loop = !P.loop; $('[data-p=loop]').classList.toggle('on', P.loop); if (P.loop) { if (P.line < 0) P.line = curI; P.stopAt = L[P.line].e; toast('Looping: ' + L[P.line].fr.slice(0, 40)); } else P.stopAt = null; }
  else if (cmd === 'subs') { P.subs = !P.subs; $('[data-p=subs]').classList.toggle('on', P.subs); $('#lines').classList.toggle('hidesub', !P.subs); setLine(P.line); }
  else if (cmd === 'pin') { P.pin = !P.pin; try { localStorage.setItem('fia-pin', P.pin ? '1' : ''); } catch (e) {} $('#cv').classList.toggle('pin', P.pin); $('[data-p=pin]').classList.toggle('on', P.pin); }
  else if (cmd === 'en') { P.en = !P.en; $('[data-p=en]').classList.toggle('on', P.en); $$('.ln .enx').forEach(x => x.hidden = !P.en); $$('.ln .entog').forEach(x => x.hidden = P.en); setLine(P.line); }
}

// ================= WORD SHEET =================
function showWord(k, ctx) {
  const f = formOf(k); if (!f) return;
  const e = S.lex.lemmas[f.k]; const st = S.prog.words[f.k];
  const g = e.g ? `<span class="tag t-${e.g === 'm' ? 'm' : 'f'}">${e.g === 'm' ? 'masculine' : 'feminine'}</span>` : '';
  const forms = [];
  if (e.p === 'n' && e.pl) forms.push(['plural', e.pl]);
  if (e.p === 'n' && e.f) forms.push(['feminine', e.f]);
  if (e.p === 'adj' || e.p === 'det') { forms.push(['masculine', e.l]); if (e.f) forms.push(['feminine', e.f]); if (e.pl) forms.push(['masc. plural', e.pl]); if (e.fpl || e.f) forms.push(['fem. plural', e.fpl || (e.f ? (/[sx]$/.test(e.f) ? e.f : e.f + 's') : '')]); }
  const conj = e.p === 'v' && S.lex.conj[e.conj || e.l];
  const p = $('#pop');
  p.dataset.k = k; p.dataset.ctx = ctx ? JSON.stringify(ctx) : '';
  const word = ctx && ctx.shown ? ctx.shown : k;
  p.innerHTML = `<div class="row"><div class="w">${esc(word)}</div><button class="iconbtn" data-sayw="${esc(word)}" aria-label="Say it">${I.spk}</button></div>
   <div class="pr">${e.l.toLowerCase() !== String(word).toLowerCase() ? `${esc(e.l)}: ` : ''}[ ${esc(e.pr)} ]${e.l.toLowerCase() !== String(word).toLowerCase() ? ' <span class="muted small">· tap 🔊 to hear this form</span>' : ''}</div>
   <div class="tags"><span class="tag t-${e.p === 'v' ? 'verb' : e.p === 'adj' ? 'adj' : 'x'}">${POS[e.p] || e.p}</span>${g}</div>
   <div class="mean">${esc(e.en)}</div>
   ${f.k !== k && e.l.toLowerCase() !== k ? `<div class="ctx">from <b>${esc(e.l)}</b>${f.i ? ' — ' + esc(f.i) : ''}</div>` : f.i ? `<div class="ctx">${esc(f.i)}</div>` : ''}
   ${forms.length ? `<table>${forms.map(([a, b]) => `<tr><td>${a}</td><td><b>${esc(b)}</b></td><td class="saycell">${sayBtn(b)}</td></tr>`).join('')}</table>` : ''}
   ${conj ? `<div class="kicker" style="margin-top:12px">Present tense <button class="sayall" data-sayall="${esc(conj.filter(x => x !== '—').join(', '))}">${I.spk} all</button></div><table>${conj.map((x, i) => `<tr><td>${PERS[i]}</td><td><b>${esc(x)}</b></td><td class="saycell">${x === '—' ? '' : sayBtn(x)}</td></tr>`).join('')}</table>` : ''}
   ${e.nb ? `<div class="wnote"><span class="kicker">⚠️ Worth knowing</span>${md(e.nb)}</div>` : ''}
   ${e.ex && e.ex.length ? `<div class="kicker" style="margin-top:12px">Everyday examples</div><div class="wex">${e.ex.map(([fr, en]) => `<div class="wexr">${sayBtn(fr)}<div><b>${esc(fr)}</b><br><span>${esc(en)}</span></div></div>`).join('')}</div>` : ''}
   ${ctx && ctx.fr ? `<div class="ctx">In the clip: <b>${esc(ctx.fr)}</b><br>${esc(ctx.en || '')}</div>` : ''}
   <div class="acts"><button class="btn sm brand" data-addcard="${esc(f.k)}">${S.prog.cards['w:' + f.k] ? '✓ In your cards' : '+ Add to cards'}</button>
   <button class="btn sm soft" data-known="${esc(f.k)}">${st === 'known' ? '✓ Known' : 'I know it'}</button>
   <button class="btn sm soft" data-askword="1">💬 Ask AI</button></div>`;
  p.className = 'sheet'; p.style.display = 'block'; $('#scrim').style.display = 'block'; document.body.classList.add('popopen');
  sayFr(word);
}
const sayBtn = t => `<button class="say" data-sayw="${esc(t)}" aria-label="Say it">${I.spk}</button>`;
function hidePop() { document.body.classList.remove('popopen'); const p = $('#pop'); if (p) p.style.display = 'none'; const s = $('#scrim'); if (s) s.style.display = 'none'; $$('.w.tap').forEach(x => x.classList.remove('tap')); }

// ================= CARDS (SRS, same schedule as the Russian app) =================
function schedule(prev, grade, now) {
  const c = Object.assign({state: 'new', step: 0, ivl: 0, ease: 2.5, due: 0, reps: 0, lapses: 0}, prev || {});
  if (c.state !== 'review') {
    const steps = c.state === 'relearn' ? [10] : [1, 10];
    const graduate = days => { c.state = 'review'; c.ivl = days; c.due = now + days * DAY; c.step = 0; };
    if (grade === 1) { c.step = 0; c.due = now + steps[0] * MIN; if (c.state === 'new') c.state = 'learn'; }
    else if (grade === 2) { if (c.state === 'new') c.state = 'learn'; c.due = now + Math.round(steps[Math.min(c.step, steps.length - 1)] * 1.5) * MIN; }
    else if (grade === 3) { if (c.state === 'new') c.state = 'learn'; c.step++; if (c.step >= steps.length) graduate(c.state === 'relearn' ? Math.max(1, c.ivl) : 1); else c.due = now + steps[c.step] * MIN; }
    else graduate(c.state === 'relearn' ? Math.max(1, c.ivl) + 1 : 4);
  } else {
    if (grade === 1) { c.lapses++; c.ease = Math.max(1.3, c.ease - .2); c.ivl = Math.max(1, Math.round(c.ivl * .5)); c.state = 'relearn'; c.step = 0; c.due = now + 10 * MIN; }
    else {
      if (grade === 2) { c.ivl = Math.max(c.ivl + 1, Math.round(c.ivl * 1.2)); c.ease = Math.max(1.3, c.ease - .15); }
      if (grade === 3) c.ivl = Math.max(c.ivl + 1, Math.round(c.ivl * c.ease));
      if (grade === 4) { c.ivl = Math.max(c.ivl + 2, Math.round(c.ivl * c.ease * 1.3)); c.ease += .15; }
      c.due = now + c.ivl * DAY;
    }
  }
  c.reps++; c.last = now; c.ease = Math.round(c.ease * 100) / 100;
  return c;
}
function fmtIvl(ms) { const m = Math.round(ms / MIN); if (m < 60) return m + ' min'; const h = Math.round(m / 60); if (h < 24) return h + ' h'; const d = Math.round(ms / DAY); if (d < 31) return d + ' d'; const mo = Math.round(d / 30); return mo < 12 ? mo + ' mo' : (d / 365).toFixed(1) + ' y'; }
function unusedStill(cid, prefer, lemmaKey) { // every card gets its own picture: never reuse a still
  const ep = epOf(cid), P = S.priv[ep]; const take = (c, n) => { const p = stillPath(c, n); if (S.prog.usedStills[p]) return null; S.prog.usedStills[p] = 1; return p; };
  const L = clipLines(cid) || [];
  const has = l => lemmaKey && tokenize(l.fr).some(t => t.k && formOf(t.k) && formOf(t.k).k === lemmaKey);
  // 1) the line itself, 2) another line of this clip with the word, 3) any line of the episode with the word, 4) this clip, 5) the episode
  for (const l of L.filter(l => l.n === prefer)) { const p = take(cid, l.n); if (p) return p; }
  for (const l of L.filter(has)) { const p = take(cid, l.n); if (p) return p; }
  if (P) for (const [c, LL] of Object.entries(P.clips)) for (const l of LL.filter(has)) { const p = take(c, l.n); if (p) return p; }
  for (const l of L) { const p = take(cid, l.n); if (p) return p; }
  if (P) for (const [c, LL] of Object.entries(P.clips)) for (const l of LL) { const p = take(c, l.n); if (p) return p; }
  return null;
}
function addWordCard(lemmaKey, ctx) {
  const id = 'w:' + lemmaKey; if (S.prog.cards[id]) return false;
  const e = S.lex.lemmas[lemmaKey]; if (!e) return false;
  let still = null, line = null;
  if (ctx && ctx.cid) { const L = clipLines(ctx.cid); const withWord = L.filter(l => tokenize(l.fr).some(t => t.k && formOf(t.k) && formOf(t.k).k === lemmaKey)); line = (withWord.find(l => l.n === ctx.n) || withWord[0] || null); still = unusedStill(ctx.cid, line ? line.n : null, lemmaKey); }
  S.prog.cards[id] = {state: 'new', due: 0, added: Date.now()};
  S.prog.cardData[id] = {type: 'w', k: lemmaKey, still, cid: ctx && ctx.cid, n: line && line.n};
  if (!S.prog.words[lemmaKey]) S.prog.words[lemmaKey] = 'learning';
  saveProg(); return true;
}
function addSentenceCard(cid, n, why) {
  const id = `s:${cid}:${n}`; if (S.prog.cards[id]) return false;
  S.prog.cards[id] = {state: 'new', due: 0, added: Date.now()};
  S.prog.cardData[id] = {type: 's', cid, n, still: unusedStill(cid, n), why};
  saveProg(); return true;
}
function dueList() {
  const now = Date.now(), eod = new Date(); eod.setHours(23, 59, 59, 999);
  const all = Object.entries(S.prog.cards); const ds = dayStats();
  const due = all.filter(([, c]) => c.state !== 'new' && c.due <= (c.state === 'review' ? eod.getTime() : now)).sort((a, b) => a[1].due - b[1].due);
  const newLeft = Math.max(0, S.prog.prefs.newPerDay - ds.new);
  const fresh = all.filter(([, c]) => c.state === 'new').sort((a, b) => a[1].added - b[1].added).slice(0, newLeft);
  return [...due, ...fresh].map(([id]) => id).filter(id => cardReady(id));
}
const cardReady = id => { const d = S.prog.cardData[id]; return d && (d.type === 'w' ? !!S.lex.lemmas[d.k] : !!clipLines(d.cid)); };
const dueCount = () => S.prog && S.lex ? dueList().length : 0;
let RV = {id: null, shown: false};
function viewReview() {
  const list = dueList(); const total = Object.keys(S.prog.cards).length;
  if (!list.length) return `<div class="hdr"><h1>Cards</h1></div><div class="card empty"><div style="font-size:54px">🎉</div><div style="font-weight:900;color:var(--ink);font-size:20px;margin:8px 0">All done for now</div>
    ${total ? `You have ${total} cards. New ones come from the clips you finish and the words you add.` : 'Finish a clip (watch + exercises) and its key sentence and new words become cards automatically. You can also tap any word and press “Add to cards”.'}</div>`;
  if (!RV.id || !list.includes(RV.id)) { RV.id = list[0]; RV.shown = false; }
  const id = RV.id, d = S.prog.cardData[id], c = S.prog.cards[id], now = Date.now();
  const labels = [1, 2, 3, 4].map(g => fmtIvl(schedule(c.state === 'new' ? null : c, g, now).due - now));
  let front = '', back = '', meta = '';
  if (d.type === 'w') {
    const e = S.lex.lemmas[d.k];
    const g = e.g ? `<span class="tag t-${e.g}">${e.g === 'm' ? 'le / un' : 'la / une'}</span>` : '';
    const L = d.cid ? clipLines(d.cid) : null; const line = L && L.find(l => l.n === d.n);
    meta = 'Word';
    front = `<div class="row" style="justify-content:center"><div class="fr">${esc(e.l)}</div><button class="iconbtn spk" data-sayw="${esc(e.l)}">${I.spk}</button></div>${g}`;
    back = `<div class="pr" style="font-size:17px">[ ${esc(e.pr)} ]</div><div style="font-size:22px;font-weight:800;color:var(--ink)">${esc(e.en)}</div>
      ${e.f ? `<div class="small">feminine: <b>${esc(e.f)}</b></div>` : ''}${e.p === 'n' && e.pl ? `<div class="small">plural: <b>${esc(e.pl)}</b></div>` : ''}
      ${e.p === 'v' && S.lex.conj[e.conj || e.l] ? `<div class="small" style="max-width:420px">${S.lex.conj[e.conj || e.l].map(esc).join(' · ')}</div>` : ''}
      ${line ? `<div class="why" style="max-width:520px"><span class="kicker">In the clip</span><div class="wl"><b>${esc(line.fr)}</b><br>${esc(line.en)}</div></div>` : ''}`;
  } else {
    const L = clipLines(d.cid); const line = L.find(l => l.n === d.n); const cm = clipMeta(d.cid);
    meta = 'Sentence · ' + cm.fr;
    front = `<div class="row" style="justify-content:center"><div class="fr" style="font-size:25px">${wordsHTML(line.fr)}</div><button class="iconbtn spk" data-cardline="${esc(d.cid)}|${d.n}">${I.spk}</button></div>`;
    back = `<div style="font-size:20px;font-weight:800;color:var(--ink)">${esc(line.en)}</div>${line.n === cm.key ? `<div class="why" style="max-width:560px"><span class="kicker">Why it's like this</span><div class="wl">${md(cm.note)}</div></div>` : ''}`;
  }
  return `<div class="hdr"><div class="grow"><h1>Cards</h1><div class="sub">${list.length} to go today</div></div></div>
  <div class="card flash">${d.still ? `<img class="flashph" data-still="${esc(d.still)}" alt="" style="object-fit:cover;width:100%">` : ''}
   <div class="meta"><span>${esc(meta)}</span>${c.state === 'new' ? '<span class="tag t-adj">NEW</span>' : ''}</div>
   ${front}
   ${RV.shown ? `<div class="ans">${back}<button class="btn soft sm" data-askcard="1" style="margin-top:4px">💬 Ask about this</button></div>` : `<button class="btn wide" id="show" style="max-width:420px">Show answer</button>`}
   <div class="grades">${['Again', 'Hard', 'Good', 'Easy'].map((l, i) => `<button class="g${i + 1}" data-grade="${i + 1}">${l}<small>${labels[i]}</small></button>`).join('')}</div>
  </div><div class="kbd">Keyboard: space = show · 1 2 3 4 = grade · P = play</div>`;
}
function grade(g) {
  const id = RV.id; if (!id) return;
  if (!RV.shown) { RV.shown = true; }
  sfx(['bad', 'hard', 'good', 'easy'][g - 1]);
  const prev = S.prog.cards[id], wasNew = prev.state === 'new', ds = dayStats();
  if (wasNew) ds.new++; else ds.rev++;
  S.prog.cards[id] = schedule(wasNew ? null : prev, g, Date.now());
  const d = S.prog.cardData[id];
  if (d.type === 'w') S.prog.words[d.k] = (wasNew && g === 4) || S.prog.cards[id].ivl >= 21 ? 'known' : 'learning';
  ds.xp += 1; saveProg(); RV = {id: null, shown: false}; render(); fillStills(); setTimeout(autoplayCard, 80);
}
async function playCardLine(cid, n) {
  const L = clipLines(cid); const l = L.find(x => x.n === n); const url = await fileURL(`clips/${cid}.mp4`); if (!l || !url) return;
  playSegment(url, l.s, l.e);
}
function autoplayCard() { if (S.view === 'review') { const b = $('.flash .spk'); if (b) b.click(); } }

// one hidden <video> for playing a single line (cards, exercises)
function playSegment(url, s, e, rate = 1) {
  let a = EX.audio; if (!a) { a = EX.audio = document.createElement('video'); a.playsInline = true; a.style.display = 'none'; document.body.appendChild(a); }
  return new Promise(res => {
    const go = () => { a.currentTime = s; a.playbackRate = rate; a.play().catch(() => {}); const tick = () => { if (a.currentTime >= e || a.paused) { a.pause(); res(); } else requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
    if (a.src !== url) { a.src = url; a.onloadedmetadata = () => { a.onloadedmetadata = null; go(); }; } else go();
  });
}

// ================= EXERCISES =================
const EX = {cid: null, items: [], i: 0, ok: 0, state: null, audio: null};
const norm = s => s.toLowerCase().replace(/’/g, "'").replace(/[«»"“”.,!?;:…–—()]/g, ' ').replace(/\s+/g, ' ').trim();
const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const wordCount = s => norm(s).split(' ').filter(Boolean).length;
const isNumbers = s => (s.match(/\d/g) || []).length > 4;
function buildExercises(cid) {
  const c = clipMeta(cid), L = clipLines(cid);
  const usable = L.filter(l => wordCount(l.fr) >= 3 && !isNumbers(l.fr));
  const items = [];
  // 1) what did they say? fill the missing word (2 items)
  const pool = {}; // distractors by part of speech, from the whole episode
  for (const [id, lines] of Object.entries(S.priv[epOf(cid)].clips)) for (const l of lines) for (const t of tokenize(l.fr)) { const f = t.k && formOf(t.k); if (f) { const e = S.lex.lemmas[f.k]; if (GAP_POS.has(e.p) && t.t.length > 2) (pool[e.p] ||= new Set()).add(t.t.toLowerCase()); } }
  const gapLines = shuffle(usable).slice(0, 2);
  for (const l of gapLines) {
    const toks = tokenize(l.fr); const cand = toks.map((t, i) => ({t, i})).filter(({t}) => { const f = t.k && formOf(t.k); return f && GAP_POS.has(S.lex.lemmas[f.k].p) && t.t.length > 2; });
    if (!cand.length) continue;
    const {t, i} = pick(cand); const pos = S.lex.lemmas[formOf(t.k).k].p;
    const wrong = shuffle([...(pool[pos] || [])].filter(w => noAcc(w) !== noAcc(t.t.toLowerCase()))).slice(0, 3);
    items.push({type: 'gap', l, toks, gi: i, answer: t.t, opts: shuffle([t.t, ...wrong])});
  }
  // 2) who said it? (only when the clip has more than one speaker)
  const spks = [...new Set(L.map(l => l.spk))];
  if (spks.length > 1) {
    const l = pick(L.filter(x => wordCount(x.fr) >= 1)); const others = shuffle(Object.keys(S.eps[epOf(cid)].speakers).filter(k => k !== l.spk));
    const opts = shuffle([l.spk, ...shuffle(spks.filter(k => k !== l.spk)).slice(0, 2), ...others].filter((v, i, a) => a.indexOf(v) === i).slice(0, 3));
    if (!opts.includes(l.spk)) opts[0] = l.spk;
    items.push({type: 'who', l, answer: l.spk, opts: shuffle(opts)});
  }
  // 3) put the lines in order
  const ordLines = L.filter(l => wordCount(l.fr) >= 2);
  if (ordLines.length >= 3) { const st = Math.floor(Math.random() * (ordLines.length - 2)); const seq = ordLines.slice(st, st + Math.min(4, ordLines.length - st)); if (new Set(seq.map(x => x.fr)).size === seq.length) items.push({type: 'order', seq, pool: shuffle(seq.map((_, i) => i)), ans: []}); }
  // 4) listen and type (dictation): a short line
  const dl = shuffle(usable.filter(l => wordCount(l.fr) <= 9))[0] || usable[0];
  if (dl) items.push({type: 'dict', l: dl});
  // 5) comprehension questions written for the clip
  for (const q of c.qs) items.push({type: 'mcq', q: q.q, answer: q.a, opts: shuffle([q.a, ...q.w])});
  // 6) shadowing: repeat the key line
  const kl = L.find(l => l.n === c.key) || usable[0];
  items.push({type: 'shadow', l: kl});
  return items;
}
function startEx(cid) { EX.cid = cid; EX.items = buildExercises(cid); EX.i = 0; EX.ok = 0; EX.state = null; EX.sel = null; go('ex'); }
const exURL = () => fileURL(`clips/${EX.cid}.mp4`);
async function exPlay(l, rate = 1) { const u = await exURL(); if (u) return playSegment(u, l.s, l.e, rate); }
function viewEx() {
  if (EX.i >= EX.items.length) return viewExDone();
  const it = EX.items[EX.i]; const pct = EX.i / EX.items.length * 100;
  const top = `<div class="ex-top"><button class="iconbtn" data-exquit="1" aria-label="Quit">✕</button><div class="progressbar"><i style="width:${pct}%"></i></div><span class="pill xp">${EX.ok}</span></div>`;
  const playBtns = l => `<div class="bigplay"><button class="btn" data-explay="1">${I.spk} Play</button><button class="btn soft" data-explay="0.7">🐢 Slow</button></div>`;
  let body = '';
  if (it.type === 'gap') body = `<div class="kicker">What did they say?</div><div class="ex-q">Fill in the missing word</div><img class="ex-photo" data-still="${stillPath(EX.cid, it.l.n)}" alt="">${playBtns(it.l)}
    <div class="ex-line">${it.toks.map((t, i) => i === it.gi ? `<span class="gap">${EX.state ? esc(it.answer) : EX.sel != null ? esc(it.opts[EX.sel]) : '&nbsp;'}</span>` : esc(t.t)).join('')}</div>
    <div class="opts">${it.opts.map((o, i) => `<button class="opt${optCls(it, i)}" data-opt="${i}" ${EX.state ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  else if (it.type === 'who') body = `<div class="kicker">Who said it?</div><div class="ex-q">« ${esc(it.l.fr)} »</div>${playBtns(it.l)}
    <div class="opts">${it.opts.map((o, i) => `<button class="opt${optCls(it, i)}" data-opt="${i}" ${EX.state ? 'disabled' : ''}>${esc(spkName(o))}</button>`).join('')}</div>`;
  else if (it.type === 'order') body = `<div class="kicker">Put the lines in order</div><div class="ex-q">Tap the lines in the order they're said</div>
    <div class="bigplay"><button class="btn" data-exorderplay="1">${I.spk} Play these lines</button></div>
    <div class="order-ans">${it.ans.map((k, p) => `<button class="opt${EX.state ? (k === p ? ' right' : ' wrong') : ''}" data-pos="${p + 1}" data-unord="${p}" ${EX.state ? 'disabled' : ''}>${esc(it.seq[k].fr)}</button>`).join('') || '<div class="small muted" style="padding:10px">Your order appears here</div>'}</div>
    <div class="order-pool">${it.pool.filter(k => !it.ans.includes(k)).map(k => `<button class="opt" data-ord="${k}" ${EX.state ? 'disabled' : ''}>${esc(it.seq[k].fr)}</button>`).join('')}</div>`;
  else if (it.type === 'dict') body = `<div class="kicker">Listen and type</div><div class="ex-q">Write what you hear</div>${playBtns(it.l)}
    <textarea class="dict" id="dictIn" placeholder="Type in French…" autocomplete="off" autocapitalize="off" spellcheck="false" ${EX.state ? 'disabled' : ''}>${esc(EX.typed || '')}</textarea>
    <div class="small muted" style="margin-top:6px">Accents: é è ê à ç ô û î — <span id="acc">${['é', 'è', 'ê', 'à', 'ç', 'ô', 'û', 'î', 'ë', 'œ'].map(a => `<button class="chip" style="display:inline-block;padding:3px 9px;margin:2px" data-acc="${a}">${a}</button>`).join('')}</span></div>
    ${EX.state ? `<div class="diff">${EX.diff}</div>` : ''}`;
  else if (it.type === 'mcq') body = `<div class="kicker">Did you understand?</div><div class="ex-q">${esc(it.q)}</div>
    <div class="opts">${it.opts.map((o, i) => `<button class="opt${optCls(it, i)}" data-opt="${i}" ${EX.state ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  else if (it.type === 'shadow') body = `<div class="kicker">Shadowing</div><div class="ex-q">Listen, then say it the same way</div><img class="ex-photo" data-still="${stillPath(EX.cid, it.l.n)}" alt="">
    <div class="ex-line" style="text-align:center">${wordsHTML(it.l.fr)}</div><div class="small muted" style="text-align:center;margin-top:-8px">${esc(it.l.en)}</div>
    ${playBtns(it.l)}
    <button class="rec${EX.recOn ? ' on' : ''}" data-rec="1" aria-label="Record">${I.mic}</button>
    <div class="small muted" style="text-align:center;margin-top:8px">${EX.recOn ? 'Recording… tap to stop' : 'Tap the microphone and repeat the line'}</div>
    ${EX.recURL ? `<div class="bigplay" style="margin-top:12px"><button class="btn soft" data-compare="1">▶ Original, then me</button></div>` : ''}
    ${EX.heard != null ? `<div class="card" style="margin-top:10px"><div class="kicker">I heard</div><div style="font-weight:800">${esc(EX.heard || '(nothing recognised)')}</div><div class="score">${EX.shScore}%</div></div>` : ''}`;
  const canCheck = it.type === 'order' ? it.ans.length === it.seq.length : it.type === 'dict' ? true : it.type === 'shadow' ? !!EX.recURL : EX.sel != null;
  const fb = EX.state ? `<div class="feedback ${EX.state}"><div class="in"><div class="msg">${EX.state === 'good' ? pick(['Excellent !', 'Bravo !', 'Très bien !', 'Parfait !']) : 'Pas tout à fait…'}</div>${EX.sol ? `<div class="sol">${EX.sol}</div>` : ''}<button class="btn ${EX.state === 'good' ? 'brand' : ''} wide" data-exnext="1" style="${EX.state === 'bad' ? 'background:var(--red);box-shadow:0 4px 0 var(--red-d)' : ''}">Continue</button></div></div>`
    : `<div class="feedback"><div class="in">${it.type === 'shadow' ? `<div class="row"><button class="btn soft grow" data-exskip="1">Skip</button><button class="btn brand grow" data-excheck="1" ${canCheck ? '' : 'disabled'}>Done</button></div>` : `<button class="btn brand wide" data-excheck="1" ${canCheck ? '' : 'disabled'}>Check</button>`}</div></div>`;
  return top + body + fb;
}
function optCls(it, i) {
  if (!EX.state) return EX.sel === i ? ' sel' : '';
  const right = it.type === 'who' ? it.opts[i] === it.answer : it.opts[i] === it.answer;
  return right ? ' right' : EX.sel === i ? ' wrong' : '';
}
function mountEx() { fillStills(); const it = EX.items[EX.i]; if (it && !EX.state && !EX.autoplayed && ['gap', 'who', 'dict', 'shadow'].includes(it.type)) { EX.autoplayed = true; exPlay(it.l); } const t = $('#dictIn'); if (t && !EX.state) { t.focus(); t.oninput = () => EX.typed = t.value; } }
function exCheck() {
  const it = EX.items[EX.i]; let ok = false; EX.sol = '';
  if (it.type === 'gap' || it.type === 'mcq') { ok = it.opts[EX.sel] === it.answer; if (!ok) EX.sol = it.type === 'gap' ? `Answer: <b>${esc(it.answer)}</b> — ${esc(it.l.fr)}<br><span class="small">${esc(it.l.en)}</span>` : `Answer: <b>${esc(it.answer)}</b>`; else if (it.type === 'gap') EX.sol = `<span class="small">${esc(it.l.en)}</span>`; }
  else if (it.type === 'who') { ok = it.opts[EX.sel] === it.answer; EX.sol = `<b>${esc(spkName(it.answer))}</b> says it.${ok ? '' : ''}`; }
  else if (it.type === 'order') { ok = it.ans.every((k, p) => k === p); if (!ok) EX.sol = 'Right order:<br>' + it.seq.map((l, i) => `${i + 1}. ${esc(l.fr)}`).join('<br>'); }
  else if (it.type === 'dict') {
    const dn = x => norm(x).replace(/'/g, ' ').replace(/\s+/g, ' ').trim();
    const want = dn(it.l.fr).split(' '), got = dn(EX.typed || '').split(' ').filter(Boolean);
    const eq = (a, b) => noAcc(a) === noAcc(b);
    const T = Array.from({length: want.length + 1}, () => new Array(got.length + 1).fill(0));
    for (let i = want.length - 1; i >= 0; i--) for (let j = got.length - 1; j >= 0; j--) T[i][j] = eq(want[i], got[j]) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    let i = 0, j = 0, good = 0; const out = [];
    while (i < want.length || j < got.length) {
      if (i < want.length && j < got.length && eq(want[i], got[j])) { if (want[i] === got[j]) { good++; out.push(`<span class="ok">${esc(want[i])}</span>`); } else { good += .5; out.push(`<span class="acc" title="check the accent">${esc(want[i])}</span>`); } i++; j++; }
      else if (j < got.length && (i >= want.length || T[i][j + 1] >= T[i + 1][j])) { out.push(`<span class="bad">${esc(got[j])}</span>`); j++; }
      else { out.push(`<span class="miss">${esc(want[i])}</span>`); i++; }
    }
    const sc = Math.round(good / want.length * 100); ok = sc >= 80;
    EX.diff = out.join(' ') + `<div class="small muted" style="margin-top:6px">${sc}% · green = right, orange = missing or accent, red = wrong</div>`;
    EX.sol = `${esc(it.l.fr)}<br><span class="small">${esc(it.l.en)}</span>`;
  }
  else if (it.type === 'shadow') { ok = true; }
  if (ok) EX.ok++;
  EX.state = ok ? 'good' : 'bad'; sfx(ok ? 'good' : 'bad'); render();
}
function exNext() { EX.i++; EX.state = null; EX.sel = null; EX.typed = ''; EX.diff = ''; EX.autoplayed = false; EX.recURL = null; EX.heard = null; stopRec(); render(); window.scrollTo(0, 0); }
// every new word of a finished clip becomes a card (photo = a still from a line that uses it)
function addClipWordCards(cid) {
  const L = clipLines(cid); if (!L) return 0; let added = 0; const seen = new Set();
  for (const l of L) for (const t of tokenize(l.fr)) {
    const f = t.k && formOf(t.k); if (!f || seen.has(f.k)) continue; seen.add(f.k);
    if (!isContent(f.k) || S.prog.words[f.k] === 'known' || S.prog.cards['w:' + f.k]) continue;
    if (addWordCard(f.k, {cid, n: l.n})) added++;
  }
  return added;
}
function viewExDone() {
  const c = clipMeta(EX.cid), n = EX.items.length; const xp = 10 + EX.ok;
  if (!EX.saved) {
    EX.saved = true; const first = !S.prog.clips[EX.cid];
    S.prog.clips[EX.cid] = {done: Date.now(), score: Math.round(EX.ok / n * 100)}; dayStats().clips++; addXP(xp);
    let added = 0;
    if (first) {
      if (addSentenceCard(EX.cid, c.key)) added++;
      added += addClipWordCards(EX.cid);
    }
    EX.added = added; sfx('done');
  }
  const idx = S.eps[S.epId].clips.indexOf(c), nx = S.eps[S.epId].clips[idx + 1];
  return `<div class="done-hero"><div class="big">🏆</div><h1>Clip done!</h1><div class="muted">${esc(c.fr)} · ${esc(c.en)}</div></div>
   <div class="statrow"><div><b style="color:var(--yellow-d)">+${xp}</b><small>XP</small></div><div><b style="color:var(--green)">${Math.round(EX.ok / n * 100)}%</b><small>correct</small></div><div><b style="color:var(--orange)">🔥 ${streak()}</b><small>streak</small></div></div>
   ${EX.added ? `<div class="card row"><div style="font-size:30px">🃏</div><div class="grow"><b>${EX.added} new cards</b> made from this clip (key sentence + every new word)</div></div>` : ''}
   <div class="opts" style="margin-top:14px">${nx ? `<button class="btn brand wide" data-clip="${nx.id}">Next clip ▸</button>` : ''}<button class="btn ghost wide" data-clip="${c.id}">Watch again</button><button class="btn soft wide" data-go="episode">All clips</button></div>`;
}
// shadowing: record + (if the browser supports it) speech recognition
let REC = null;
async function toggleRec() {
  if (REC) return stopRec(true);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    const mr = new MediaRecorder(stream); const chunks = [];
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); EX.recURL = URL.createObjectURL(new Blob(chunks, {type: mr.mimeType})); EX.recOn = false; render(); };
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let sr = null;
    if (SR) { sr = new SR(); sr.lang = 'fr-FR'; sr.interimResults = false; sr.onresult = e => { EX.heard = [...e.results].map(r => r[0].transcript).join(' '); scoreShadow(); render(); }; sr.onerror = () => {}; try { sr.start(); } catch (e) { sr = null; } }
    REC = {mr, sr}; mr.start(); EX.recOn = true; EX.heard = null; render();
    const it = EX.items[EX.i]; setTimeout(() => { if (REC && REC.mr === mr) stopRec(true); }, Math.max(4000, (it.l.e - it.l.s) * 1000 * 2 + 1500));
  } catch (e) { toast('Microphone not available'); }
}
function stopRec(keep) { if (!REC) return; const r = REC; REC = null; try { r.mr.state !== 'inactive' && r.mr.stop(); } catch (e) {} try { r.sr && r.sr.stop(); } catch (e) {} if (!keep) EX.recOn = false; }
function scoreShadow() {
  const it = EX.items[EX.i]; const want = noAcc(norm(it.l.fr)).split(' '), got = new Set(noAcc(norm(EX.heard || '')).split(' '));
  EX.shScore = Math.round(want.filter(w => got.has(w)).length / want.length * 100);
}
async function compareShadow() { const it = EX.items[EX.i]; await exPlay(it.l); if (EX.recURL) { const a = new Audio(EX.recURL); a.play().catch(() => {}); } }

// ================= READ (stories and conversations built on each episode) =================
const READ = {on: false, i: 0, list: []};
const readText = id => (S.read || []).find(t => t.id === id);
function readWords(text) { // like wordsHTML, coloured by status: blue = new, yellow = learning, plain = known
  return tokenize(text).map(t => {
    const f = t.k && formOf(t.k); if (!f) return esc(t.t);
    const st = isContent(f.k) ? lemmaStatus(f.k) : 'known';
    return `<span class="w rw-${st}" data-w="${esc(t.k)}">${esc(t.t)}</span>`;
  }).join('');
}
function textStats(t) {
  const ks = new Set(); for (const p of t.panels) for (const sn of p.s) for (const x of tokenize(sn.fr)) { const f = x.k && formOf(x.k); if (f && isContent(f.k)) ks.add(f.k); }
  let known = 0, learning = 0; for (const k of ks) { const st = lemmaStatus(k); if (st === 'known') known++; else if (st === 'learning') learning++; }
  return {total: ks.size, known, learning, keys: ks};
}
function viewRead() {
  S.prog.read = S.prog.read || {};
  if (S.textOpen && readText(S.textOpen)) {
    const t = readText(S.textOpen), p = textStats(t), conv = t.kind === 'conversation';
    const spkName2 = k => (S.eps[t.ep] && S.eps[t.ep].speakers[k]) || ({R: 'Robert', M: 'Mireille', H: 'Hubert', ML: 'Marie-Laure', G: 'Georges', Y: 'Yvonne', JP: 'Jean-Pierre'}[k] || k);
    const firstSp = conv ? t.panels[0].s[0].sp : null;
    const sent = (sn, pi, si) => conv
      ? `<div class="bub ${sn.sp === firstSp ? '' : 'me'}"><div class="who">${esc(spkName2(sn.sp))}</div><div class="rs" data-rs="${pi}.${si}">${readWords(sn.fr)}</div><div class="trline" data-trl="${pi}.${si}">${esc(sn.en)}</div>
         <div class="rctl"><button class="say2" data-rsay="${pi}.${si}" aria-label="Listen">${I.spk}</button><button class="chip" data-rtr="${pi}.${si}">EN</button></div></div>`
      : `<div class="ptxt"><span class="rs" data-rs="${pi}.${si}">${readWords(sn.fr)}</span> <button class="say2" data-rsay="${pi}.${si}" aria-label="Listen">${I.spk}</button><span class="trline" data-trl="${pi}.${si}">${esc(sn.en)}</span></div>`;
    const body = t.panels.map((pn, pi) => `<div class="panel ${conv ? 'cpanel' : ''}">${pn.still && hasPack(t.ep) ? `<img class="pph" data-still="${esc(pn.still)}" alt="">` : ''}<div class="pbody">${pn.s.map((sn, si) => sent(sn, pi, si)).join('')}</div></div>`).join('');
    return `<div class="toolbar"><button class="iconbtn" data-closetext="1" aria-label="Back">${I.back}</button>
      <button class="chip ${S.showTr ? 'on' : ''}" data-togtr="1" style="margin:0">English</button><span class="grow"></span>
      <button class="btn sm" data-playall="1" id="playall">${READ.on ? I.pause + ' Stop' : I.play + ' Listen'}</button></div>
    <div class="texthead2"><div class="kicker">${conv ? 'Conversation' : 'Story'} · Episode ${t.ep}</div><h1>${esc(t.fr)}</h1><div class="sub">${esc(t.en)}</div></div>
    <div class="legend2"><span><i class="rw-new"></i>new</span><span><i class="rw-learning"></i>learning</span><span><i class="rw-known"></i>known</span><span class="grow"></span><span>${p.known} known · ${p.learning} learning · ${p.total - p.known - p.learning} new</span></div>
    <div class="reader ${S.showTr ? 'showtr' : ''}" id="reader">${body}</div>
    <p class="small muted" style="text-align:center">Tap a word to see what it means · 🔊 to hear a sentence · EN for its English</p>
    <button class="btn brand wide" data-finish="${t.id}">${I.check} Finish: mark the blue words as known</button>
    ${S.prog.read[t.id] ? `<p class="small muted" style="text-align:center">Finished on ${esc(S.prog.read[t.id])}</p>` : ''}`;
  }
  const card = t => { const p = textStats(t); const cov = t.panels[0] && t.panels[0].still; return `<div class="book" data-text="${t.id}">
    <div class="tile">${cov && hasPack(t.ep) ? `<img data-still="${esc(cov)}" alt="">` : `<span class="ep">${t.ep}</span>`}</div>
    <div class="grow"><div class="kicker">${t.kind === 'conversation' ? 'Conversation' : 'Story'} · Episode ${t.ep}</div><div class="t">${esc(t.fr)}</div><div class="small muted">${esc(t.en)}${S.prog.read[t.id] ? ' · ✓ finished' : ''}</div>
    <div class="bar2"><i style="width:${100 * p.known / Math.max(1, p.total)}%;background:#8fc6a5"></i><i style="width:${100 * p.learning / Math.max(1, p.total)}%;background:#f1d57a"></i></div><div class="small muted" style="margin-top:3px">${Math.round(100 * (p.known + p.learning) / Math.max(1, p.total))}% familiar</div></div></div>`; };
  const stories = (S.read || []).filter(t => t.kind !== 'conversation'), conv = (S.read || []).filter(t => t.kind === 'conversation');
  return `<div class="hdr"><div class="grow"><h1>Read</h1><div class="sub">A story for each episode and an everyday conversation with its words. Tap any word.</div></div></div>
    <div class="sec" style="margin-top:4px">Stories</div><div class="lib">${stories.map(card).join('')}</div>
    <div class="sec">Everyday conversations</div><div class="lib">${conv.map(card).join('')}</div>`;
}
function readAloud() {
  const t = readText(S.textOpen); if (!t) return;
  READ.list = []; t.panels.forEach((p, pi) => p.s.forEach((sn, si) => READ.list.push([pi, si, sn.fr])));
  READ.on = true; READ.i = 0; const b = $('#playall'); if (b) b.innerHTML = I.pause + ' Stop';
  const next = () => {
    $$('.rs.speaking').forEach(x => x.classList.remove('speaking'));
    if (!READ.on || READ.i >= READ.list.length) return stopReadAloud();
    const [pi, si, fr] = READ.list[READ.i++]; const el = $(`[data-rs="${pi}.${si}"]`);
    if (el) { el.classList.add('speaking'); const r = el.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 90) el.scrollIntoView({block: 'center', behavior: 'smooth'}); }
    if (!speakFr(fr, 0.9, () => { if (READ.on) setTimeout(next, 250); })) stopReadAloud();
  };
  stopFr(); next();
}
function stopReadAloud() { if (!READ.on) return; READ.on = false; stopFr(); $$('.rs.speaking').forEach(x => x.classList.remove('speaking')); const b = $('#playall'); if (b) b.innerHTML = I.play + ' Listen'; }
function finishText(id) {
  const t = readText(id); const p = textStats(t); let n = 0;
  for (const k of p.keys) if (lemmaStatus(k) === 'new') { S.prog.words[k] = 'known'; n++; }
  const first = !S.prog.read[id]; S.prog.read[id] = today(); if (first) addXP(10 + Math.min(10, Math.round(p.total / 10))); else saveProg();
  sfx('done'); toast(n ? `${n} words marked as known` : 'Finished!'); stopReadAloud(); S.textOpen = null; render();
}

// ================= WORDS =================
function lemmaStatus(k) { const c = S.prog.cards['w:' + k]; if (S.prog.words[k] === 'known' || (c && c.ivl >= 21)) return 'known'; if (S.prog.words[k] === 'learning' || c) return 'learning'; return 'new'; }
function seenLemmas() { // dictionary words met in the clips you have watched or done
  const out = new Map();
  for (const [cid, L] of Object.values(S.priv).flatMap(p => Object.entries(p.clips))) { if (!S.prog.clips[cid] && !S.prog.watched?.[cid]) continue; for (const l of L) for (const t of tokenize(l.fr)) { const f = t.k && formOf(t.k); if (f && isContent(f.k) && !out.has(f.k)) out.set(f.k, {cid, n: l.n}); } }
  return out;
}
const knownCount = () => S.lex ? Object.keys(S.lex.lemmas).filter(k => isContent(k) && lemmaStatus(k) === 'known').length : 0;
let WF = 'all';
function viewWords() {
  const seen = seenLemmas(); const all = [...new Set([...seen.keys(), ...Object.keys(S.prog.words).filter(k => S.lex.lemmas[k] && (isContent(k) || S.prog.cards['w:' + k]))])];
  const learning = all.filter(k => lemmaStatus(k) === 'learning').length;
  const list = all.filter(k => WF === 'all' || lemmaStatus(k) === WF).sort((a, b) => a.localeCompare(b, 'fr'));
  return `<div class="hdr"><div class="grow"><h1>Words</h1><div class="sub">One word = one dictionary word: <i>grand, grande, grands</i> count once.</div></div></div>
  <div class="card row"><div class="counter">${knownCount()}</div><div class="grow"><div style="font-weight:900;color:var(--ink)">words you know</div><div class="small muted">${learning} learning · ${all.length} met in your clips</div></div></div>
  <div class="chips">${[['all', 'All'], ['new', 'New'], ['learning', 'Learning'], ['known', 'Known']].map(([v, l]) => `<button class="chip ${WF === v ? 'on' : ''}" data-wf="${v}">${l}</button>`).join('')}</div>
  <div class="card">${list.length ? list.map(k => { const e = S.lex.lemmas[k], st = lemmaStatus(k); return `<div class="wl-row"><div class="grow" data-w="${esc(e.l.toLowerCase())}" style="cursor:pointer"><span class="fw">${esc(e.l)}</span> ${e.g ? `<span class="tag t-${e.g}">${e.g}</span>` : ''}<div class="small muted">${esc(e.en)}</div></div><button class="st ${st}" data-cyc="${esc(k)}">${st}</button></div>`; }).join('') : '<div class="empty">Watch a clip: its words appear here.</div>'}</div>`;
}

// ================= MORE (settings, backup) =================
function voiceInfo() {
  const v = TTS.voice || pickFrVoice();
  const m = ttsMode();
  if (m === 'online') return '<div class="small">Using the online French voice.</div>';
  return v ? `<div class="small">✓ Using <b>${esc(v.name)}</b> (${esc(v.lang)}) on this device.</div>` : `<div class="small">⚠️ No French voice on this device${m === 'auto' ? ', so the app uses the online French voice' : ''}.</div>`;
}
function viewMore() {
  const p = S.prog.prefs;
  return `<div class="hdr"><h1>More</h1></div>
  <div class="card"><div class="sec" style="margin-top:0">Clip packs</div>${EPISODES.map(n => `<div class="row" style="margin-bottom:8px"><div class="grow"><b>Episode ${n}</b> — ${hasPack(n) ? '✓ imported on this device' : 'not imported'}</div></div>`).join('')}
   <label class="btn soft sm" style="display:inline-flex;margin:6px 0 0">Import a pack<input type="file" accept=".zip" data-import="1" hidden></label><div id="importStatus" class="small"></div></div>
  <div class="card"><div class="sec" style="margin-top:0">Settings</div>
   <label>Daily goal (XP)</label><select data-pref="goal">${[20, 40, 60, 100].map(g => `<option ${p.goal === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
   <label>New cards per day</label><select data-pref="newPerDay">${[5, 10, 15, 20, 30].map(g => `<option ${p.newPerDay === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
   <label>Sounds</label><select data-pref="sound"><option value="1" ${p.sound ? 'selected' : ''}>On</option><option value="0" ${p.sound ? '' : 'selected'}>Off</option></select></div>
  <div class="card" id="voiceCard"><div class="sec" style="margin-top:0">French voice</div>${voiceInfo()}
   <label>Use</label><select data-tts="1"><option value="auto" ${ttsMode() === 'auto' ? 'selected' : ''}>Best French voice on this device, else online</option><option value="online" ${ttsMode() === 'online' ? 'selected' : ''}>Online French voice (needs internet)</option><option value="device" ${ttsMode() === 'device' ? 'selected' : ''}>Device voice only (offline)</option></select>
   <button class="btn soft sm" style="margin-top:10px" data-ttstest="1">🔊 Test: « Bonjour, je m'appelle Mireille. »</button>
   <div class="small muted" style="margin-top:10px">For a better offline voice, add French to your device: <b>Android</b> Settings → Text-to-speech → Google → Install voice data → Français. <b>iPhone</b> Settings → Accessibility → Spoken Content → Voices → French. <b>Windows</b> Settings → Time &amp; language → Speech → Add voices → Français (France). <b>Mac</b> System Settings → Accessibility → Spoken Content → System voice → Manage voices → French. Then reopen the app.</div></div>
  <div class="card"><div class="sec" style="margin-top:0">Backup</div><div class="small muted">Progress and cards live on this device. Save a backup to move them to another device (clips are not included: import the pack there too).</div>
   <div class="row" style="margin-top:12px"><button class="btn soft grow" data-backup="1">Save backup</button><label class="btn soft grow" style="margin:0">Load backup<input type="file" accept=".json" data-restore="1" hidden></label></div></div>
  <div class="card small muted">Pronunciation guide: CAPS = the stressed (last) syllable · (n) = nasal vowel, don't say the n · zh = s in "measure" · ü = say "ee" with rounded lips · uh = the e in "the".</div>`;
}

// ================= AI helper (from the Russian app, adapted to French) =================
const AI_LS = 'fia-ai-v1';
const AI = {open: false, view: 'chat', busy: false, msgs: [], cfg: {provider: 'gemini', key: '', model: ''}};
try { const s = JSON.parse(localStorage.getItem(AI_LS) || 'null'); if (s) { AI.msgs = s.msgs || []; AI.cfg = {...AI.cfg, ...(s.cfg || {})}; } } catch (e) {}
const AI_MODELS = {gemini: 'gemini-3.6-flash', claude: 'claude-haiku-5-5'};
function aiSave() { try { localStorage.setItem(AI_LS, JSON.stringify({msgs: AI.msgs.slice(-40), cfg: AI.cfg})); } catch (e) {} }
function aiSystem() {
  return `You are a friendly, patient French tutor inside a learning app built on the TV course "French in Action" (Robert, a young American, and Mireille, a young Parisian). The learner is a university student (native Arabic speaker, fluent English), a beginner in French. They are on episode ${S.epId}: ${S.eps[S.epId] ? S.eps[S.epId].en : ''}.
Rules:
- Answer in English (add Arabic only if the learner asks or writes in Arabic). Be brief: usually 3–6 short lines or a small list. Start with the answer, no greetings.
- After French words or sentences, give a simple pronunciation in English letters in brackets, with the stressed (last) syllable in CAPITALS and (n) for nasal vowels, e.g. bonjour (boh(n)-ZHOOR).
- For nouns always give the gender (le/la). For grammar, say WHY the form is like this and give 1–2 short example sentences with translations. Stay at the learner's level.
- If the learner asks about something from the app (a clip line, a card, a word), use the context they give you.
- If you are not sure about something, say so honestly.`;
}
function aiMd(t) {
  const lines = esc(t).split(/\n/); let html = '', inList = false;
  for (let l of lines) {
    l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<b>$1</b>');
    const li = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
    if (li) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${li[1]}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (l.trim()) html += `<p>${l}</p>`;
  }
  if (inList) html += '</ul>';
  return html;
}
function aiLocalAnswer(q) {
  const out = [];
  for (const t of tokenize(q)) { const f = t.k && formOf(t.k); if (!f || out.some(o => o.k === f.k)) continue; const e = S.lex.lemmas[f.k]; if (!CONTENT_POS.has(e.p) && e.p !== 'name') continue;
    out.push({k: f.k, text: `**${e.l}** [${e.pr}]${e.g ? ' (' + (e.g === 'm' ? 'masculine' : 'feminine') + ')' : ''}: ${e.en}${f.i ? '\n*' + t.t + '*: ' + f.i : ''}`}); }
  return out.length ? out.map(o => o.text).join('\n\n') : null;
}
async function readSSE(res, onData) {
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
  for (;;) {
    const {value, done} = await reader.read(); if (done) break;
    buf += dec.decode(value, {stream: true}); let i;
    while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line.startsWith('data:')) { const d = line.slice(5).trim(); if (d && d !== '[DONE]') { try { onData(JSON.parse(d)); } catch (e) {} } } }
  }
}
async function aiCall(messages, onDelta) {
  const cfg = AI.cfg, model = cfg.model || AI_MODELS[cfg.provider]; let text = '';
  const push = t => { if (t) { text += t; onDelta && onDelta(text); } };
  if (cfg.provider === 'claude') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {method: 'POST', headers: {'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json'},
      body: JSON.stringify({model, max_tokens: 700, stream: true, system: aiSystem(), messages: messages.map(m => ({role: m.r === 'u' ? 'user' : 'assistant', content: m.t}))})});
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); }
    await readSSE(r, d => { if (d.type === 'content_block_delta' && d.delta && d.delta.text) push(d.delta.text); });
    return text.trim();
  }
  const body = (thinking) => JSON.stringify({systemInstruction: {parts: [{text: aiSystem()}]}, contents: messages.map(m => ({role: m.r === 'u' ? 'user' : 'model', parts: [{text: m.t}]})),
    generationConfig: {maxOutputTokens: 700, temperature: .4, ...(thinking ? {thinkingConfig: {thinkingLevel: thinking}} : {})}});
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(cfg.key)}`;
  let r = await fetch(url, {method: 'POST', headers: {'content-type': 'application/json'}, body: body(cfg.speed === 'smart' ? 'low' : 'minimal')});
  if (r.status === 400) { const j = await r.json().catch(() => ({})); const msg = (j.error && j.error.message) || ''; if (/think/i.test(msg)) r = await fetch(url, {method: 'POST', headers: {'content-type': 'application/json'}, body: body(null)}); else throw new Error(msg || 'HTTP 400'); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error((j.error && j.error.message) || ('HTTP ' + r.status)); }
  await readSSE(r, d => { const c = d.candidates && d.candidates[0]; ((c && c.content && c.content.parts) || []).forEach(p => { if (!p.thought) push(p.text); }); });
  return text.trim() || '(no answer)';
}
function aiRender() {
  const p = $('#aiPanel'); p.classList.toggle('on', AI.open); $('#aiFab').style.display = AI.open ? 'none' : 'flex';
  if (!AI.open) return;
  const head = `<div class="ai-head"><div class="av">AI</div><div class="grow"><div style="font-weight:800">French helper</div><div class="small muted">${AI.cfg.key ? (AI.cfg.provider === 'claude' ? 'Claude' : 'Gemini') + ' · ask anything' : 'Dictionary mode · add a key for full answers'}</div></div>
    <button class="iconbtn" style="width:36px;height:36px" data-ai="set" aria-label="Settings">${I.gear}</button><button class="iconbtn" style="width:36px;height:36px" data-ai="close" aria-label="Close">✕</button></div>`;
  if (AI.view === 'set') {
    p.innerHTML = head + `<div class="ai-set">
      <p class="small" style="margin-top:0">The helper needs an AI service. <b>Gemini is free</b>: get a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and paste it here. Or use a paid Claude key from console.anthropic.com.</p>
      <label>Service</label><select id="aiProv"><option value="gemini" ${AI.cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini (free tier)</option><option value="claude" ${AI.cfg.provider === 'claude' ? 'selected' : ''}>Anthropic Claude (paid)</option></select>
      <label>API key</label><input id="aiKey" type="password" autocomplete="off" placeholder="paste your key" value="${esc(AI.cfg.key)}">
      <label>Answers</label><select id="aiSpeed"><option value="fast" ${AI.cfg.speed !== 'smart' ? 'selected' : ''}>Fast (recommended)</option><option value="smart" ${AI.cfg.speed === 'smart' ? 'selected' : ''}>More careful, slower</option></select>
      <label>Model (optional)</label><input id="aiModel" placeholder="${esc(AI_MODELS[AI.cfg.provider])}" value="${esc(AI.cfg.model)}">
      <p class="small muted">The key is stored only on this device and sent only to the service you choose. Without a key, the helper answers from the app's dictionary.</p>
      <div class="row"><button class="btn brand grow" data-ai="savecfg">Save</button><button class="btn ghost grow" data-ai="clear">Clear chat</button></div></div>`;
    return;
  }
  const msgs = AI.msgs.length ? AI.msgs.map(m => m.r === 'c' ? `<div class="ai-m ctx">${esc(m.t)}</div>` : `<div class="ai-m ${m.r}">${m.r === 'u' ? esc(m.t).replace(/\n/g, '<br>') : aiMd(m.t)}</div>`).join('')
    : `<div class="ai-m a">${aiMd('Bonjour ! I can help with any word, line or grammar point.\n- Tap a word and press **Ask AI**, or **Ask about this** on a card.\n- Or just type: *Why is it "pas de barbe" and not "pas une barbe"?*')}</div>`;
  p.innerHTML = head + `<div class="ai-msgs" id="aiMsgs">${msgs}${AI.busy ? '<div class="ai-m a ai-typing"><span></span><span></span><span></span></div>' : ''}</div>
    <div class="ai-quick">${['Explain more', 'More examples', 'How do I say…?', 'Quiz me'].map(q => `<button data-aiq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="ai-in"><textarea id="aiText" placeholder="Ask about a word, line, grammar…" rows="1"></textarea><button data-ai="send" aria-label="Send"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
  const box = $('#aiMsgs'); box.scrollTop = box.scrollHeight;
}
function aiOpen(context, prefill) {
  AI.open = true; AI.view = 'chat';
  if (context) { AI.msgs.push({r: 'c', t: context}); aiSave(); }
  hidePop(); aiRender();
  const t = $('#aiText'); if (t) { if (prefill) t.value = prefill; t.focus(); }
}
async function aiSend(text) {
  text = (text || '').trim(); if (!text || AI.busy) return;
  AI.msgs.push({r: 'u', t: text}); aiSave();
  if (!AI.cfg.key) {
    const ctx = [...AI.msgs].reverse().find(m => m.r === 'c');
    const local = aiLocalAnswer(text) || (ctx ? aiLocalAnswer(ctx.t) : null);
    AI.msgs.push({r: 'a', t: local ? local + '\n\n*Dictionary mode. For full explanations, add a free Gemini key in ⚙️ (top right).*' : 'Without a key I can look up French words from the episodes: type a French word. To ask anything, add a free Gemini key in ⚙️ (top right).'});
    aiSave(); return aiRender();
  }
  AI.busy = true; aiRender();
  const conv = []; let pending = '';
  for (const m of AI.msgs.slice(-10)) { if (m.r === 'c') { pending += m.t + '\n'; continue; } conv.push({r: m.r, t: m.r === 'u' && pending ? pending + '\n' + m.t : m.t}); if (m.r === 'u') pending = ''; }
  while (conv.length && conv[0].r !== 'u') conv.shift();
  let live = null;
  const onDelta = t => { if (!live) { AI.busy = false; aiRender(); const box = $('#aiMsgs'); live = document.createElement('div'); live.className = 'ai-m a'; box && box.appendChild(live); }
    live.innerHTML = aiMd(t); const box = $('#aiMsgs'); if (box) box.scrollTop = box.scrollHeight; };
  try { const ans = await aiCall(conv, onDelta); AI.msgs.push({r: 'a', t: ans}); }
  catch (e) { AI.msgs.push({r: 'a', t: `**Couldn't reach the AI.** ${e.message || e}\nCheck your internet connection and your key in ⚙️.`}); }
  AI.busy = false; aiSave(); aiRender();
}
function aiContextCard() {
  const d = RV.id && S.prog.cardData[RV.id]; if (!d) return '';
  if (d.type === 'w') { const e = S.lex.lemmas[d.k]; return `Card: ${e.l} [${e.pr}] = ${e.en}`; }
  const l = clipLines(d.cid).find(x => x.n === d.n); const cm = clipMeta(d.cid);
  return `Card (episode ${epOf(d.cid)}, clip "${cm.fr}"): ${l.fr} = ${l.en}${l.n === cm.key ? '\nNote in the app: ' + cm.note.replace(/\*/g, '') : ''}`;
}
function aiContextWord() {
  const p = $('#pop'); const k = p.dataset.k; const f = formOf(k); if (!f) return ''; const e = S.lex.lemmas[f.k];
  let ctx = {}; try { ctx = JSON.parse(p.dataset.ctx || '{}'); } catch (x) {}
  return `Word “${ctx.shown || k}” (dictionary form ${e.l}, ${e.en})${ctx.fr ? ` in the line: ${ctx.fr} = ${ctx.en}` : ''}`;
}

// ================= events =================
document.addEventListener('click', e => {
  const t = e.target;
  const w = t.closest('.w,[data-w]');
  if (w && !t.closest('#pop')) {
    e.stopPropagation(); sfx('tap'); $$('.w.tap').forEach(x => x.classList.remove('tap')); w.classList.add('tap');
    let ctx = {shown: w.textContent};
    const row = w.closest('.ln'); if (row && S.view === 'clip') { const l = clipLines(S.clipId)[+row.dataset.li]; ctx = {...ctx, fr: l.fr, en: l.en, cid: S.clipId, n: l.n}; }
    else if (S.view === 'clip' && w.closest('.why2')) { const c = clipMeta(S.clipId); const l = clipLines(S.clipId).find(x => x.n === c.key); ctx = {...ctx, fr: l.fr, en: l.en, cid: S.clipId, n: l.n}; }
    else if (S.view === 'ex') { const it = EX.items[EX.i]; if (it && it.l) ctx = {...ctx, fr: it.l.fr, en: it.l.en, cid: EX.cid, n: it.l.n}; }
    else if (S.view === 'review') { const d = S.prog.cardData[RV.id]; if (d && d.type === 's') { const l = clipLines(d.cid).find(x => x.n === d.n); ctx = {...ctx, fr: l.fr, en: l.en, cid: d.cid, n: d.n}; } }
    else if (S.view === 'words') ctx.shown = w.dataset.w;
    else if (S.view === 'read') { const se = w.closest('[data-rs]'); if (se) { const [pi, si] = se.dataset.rs.split('.').map(Number); const t = readText(S.textOpen); const sn = t.panels[pi].s[si]; ctx = {...ctx, fr: sn.fr, en: sn.en}; const m = (t.panels[pi].still || '').match(/stills\/(e\d+c\d+)_(\d+)\.jpg/); if (m) { ctx.cid = m[1]; ctx.n = +m[2]; } } }
    showWord(w.dataset.w, ctx); return;
  }
  if (t.id === 'scrim') return hidePop();
  const b = t.closest('button,[data-go],[data-clip],[data-ep],[data-cyc],[data-subline],[data-text]'); if (!b) return;
  const d = b.dataset;
  if (d.go) { sfx('tap'); return go(d.go); }
  if (d.ep) { S.epId = +d.ep; S.prog.lastEp = S.epId; saveProg(); return go('episode'); }
  if (d.clip) { sfx('tap'); S.epId = epOf(d.clip); S.prog.lastEp = S.epId; S.prog.watched = S.prog.watched || {}; S.prog.watched[d.clip] = 1; saveProg(); return go('clip', {clipId: d.clip}); }
  if (d.p) return playerCmd(d.p);
  if (b.id === 'bigplay') return playerCmd('toggle');
  if (d.play != null) return playLine(+d.play);
  if (d.subline != null) { P.en = !P.en; $('[data-p=en]') && $('[data-p=en]').classList.toggle('on', P.en); return setLine(+d.subline); }
  if (d.entog != null) { const row = b.closest('.ln'); row.querySelector('.enx').hidden = false; b.hidden = true; row.classList.add('reveal'); return; }
  if (d.startex) return startEx(d.startex);
  if (d.sayw) { sayFr(d.sayw, 0.85); return; }
  if (d.ttstest) { speakFr("Bonjour, je m'appelle Mireille.", 0.9); return; }
  if (d.sayall) { sayFr(d.sayall, 0.8); return; }
  if (d.addcard) { const ctx = JSON.parse($('#pop').dataset.ctx || '{}'); if (addWordCard(d.addcard, ctx)) { sfx('good'); toast('Added to your cards'); b.textContent = '✓ In your cards'; } else toast('Already in your cards'); renderNav(); return; }
  if (d.known) { S.prog.words[d.known] = S.prog.words[d.known] === 'known' ? 'learning' : 'known'; saveProg(); b.textContent = S.prog.words[d.known] === 'known' ? '✓ Known' : 'I know it'; sfx('tap'); return; }
  if (d.askword) return aiOpen(aiContextWord(), 'Explain this word here');
  if (d.askcard) return aiOpen(aiContextCard(), 'Explain this to me');
  if (b.id === 'show') { RV.shown = true; sfx('flip'); render(); fillStills(); return; }
  if (d.grade) return grade(+d.grade);
  if (d.cardline) { const [cid, n] = d.cardline.split('|'); return playCardLine(cid, +n); }
  if (d.wf) { WF = d.wf; return render(); }
  if (d.text) { S.textOpen = d.text; window.scrollTo(0, 0); return render(); }
  if (d.closetext) { stopReadAloud(); S.textOpen = null; return render(); }
  if (d.togtr) { S.showTr = !S.showTr; $('#reader').classList.toggle('showtr', S.showTr); b.classList.toggle('on', S.showTr); return; }
  if (d.rsay) { const [pi, si] = d.rsay.split('.').map(Number); const sn = readText(S.textOpen).panels[pi].s[si]; stopReadAloud(); sayFr(sn.fr, 0.9); return; }
  if (d.rtr) { const el = $(`[data-trl="${d.rtr}"]`); if (el) el.classList.toggle('on'); return; }
  if (d.playall) { READ.on ? stopReadAloud() : readAloud(); return; }
  if (d.finish) { finishText(d.finish); return; }
  if (d.cyc) { const k = d.cyc, st = lemmaStatus(k); S.prog.words[k] = st === 'known' ? 'learning' : 'known'; saveProg(); return render(); }
  // exercises
  if (d.exquit) { return go('clip', {clipId: EX.cid}); }
  if (d.explay) { const it = EX.items[EX.i]; return exPlay(it.l, +d.explay); }
  if (d.exorderplay) { const it = EX.items[EX.i]; (async () => { for (const l of it.seq) { await exPlay(l); await new Promise(r => setTimeout(r, 250)); } })(); return; }
  if (d.opt != null && !EX.state) { EX.sel = +d.opt; sfx('tap'); return render(); }
  if (d.ord != null && !EX.state) { EX.items[EX.i].ans.push(+d.ord); sfx('tap'); return render(); }
  if (d.unord != null && !EX.state) { EX.items[EX.i].ans.splice(+d.unord, 1); return render(); }
  if (d.acc) { const ta = $('#dictIn'); if (ta) { const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + d.acc + ta.value.slice(ta.selectionEnd); EX.typed = ta.value; ta.focus(); ta.selectionStart = ta.selectionEnd = p + 1; } return; }
  if (d.excheck) { if (EX.items[EX.i].type === 'dict') EX.typed = $('#dictIn').value; return exCheck(); }
  if (d.exskip) { EX.state = 'good'; EX.sol = 'Skipped — try it next time.'; return render(); }
  if (d.exnext) return exNext();
  if (d.rec) return toggleRec();
  if (d.compare) return compareShadow();
  if (d.backup) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.prog)], {type: 'application/json'})); a.download = `french-backup-${today()}.json`; a.click(); return; }
});
document.addEventListener('click', e => { // AI panel (capture phase, like the Russian app)
  const b = e.target.closest('#aiFab,[data-ai],[data-aiq]'); if (!b) return;
  e.stopPropagation(); e.preventDefault();
  if (b.id === 'aiFab') return aiOpen();
  if (b.dataset.aiq) {
    const q = b.dataset.aiq;
    if (q === 'How do I say…?') { const t = $('#aiText'); t.value = 'How do I say "" in French?'; t.focus(); t.setSelectionRange(17, 17); return; }
    return aiSend({'Explain more': 'Explain that in more detail, please.', 'More examples': 'Give me 3 more simple example sentences with it.', 'Quiz me': 'Give me a short 3-question quiz on what we just talked about. Wait for my answers.'}[q]);
  }
  const a = b.dataset.ai;
  if (a === 'close') { AI.open = false; return aiRender(); }
  if (a === 'set') { AI.view = AI.view === 'set' ? 'chat' : 'set'; return aiRender(); }
  if (a === 'send') { const t = $('#aiText'); const v = t.value; t.value = ''; return aiSend(v); }
  if (a === 'clear') { AI.msgs = []; aiSave(); AI.view = 'chat'; return aiRender(); }
  if (a === 'savecfg') { AI.cfg = {provider: $('#aiProv').value, key: $('#aiKey').value.trim(), model: $('#aiModel').value.trim(), speed: $('#aiSpeed').value}; aiSave(); AI.view = 'chat'; toast(AI.cfg.key ? 'Saved' : 'Saved: dictionary mode'); return aiRender(); }
}, true);
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.import) { const f = t.files[0]; if (f) importPack(f); }
  if (t.dataset.restore) { const f = t.files[0]; if (!f) return; f.text().then(s => { const b = JSON.parse(s); const p = S.prog;
    for (const k of ['clips', 'cards', 'cardData', 'words', 'usedStills', 'watched']) p[k] = Object.assign({}, b[k] || {}, p[k] || {});
    for (const [d, v] of Object.entries(b.days || {})) if (!p.days[d] || p.days[d].xp < v.xp) p.days[d] = v;
    saveProg(); toast('Backup loaded (merged)'); render(); }).catch(() => toast('Not a backup file')); }
  if (t.dataset.tts) { try { localStorage.setItem('fia-tts', t.value); } catch (e) {} stopFr(); const c = $('#voiceCard .small'); if (c) c.outerHTML = voiceInfo(); toast('Saved'); }
  if (t.dataset.pref) { const k = t.dataset.pref; S.prog.prefs[k] = k === 'sound' ? t.value === '1' : +t.value; saveProg(); toast('Saved'); }
  if (t.id === 'aiProv') { const m = $('#aiModel'); if (m) m.placeholder = AI_MODELS[t.value]; }
  if (t.id === 'seek' && P.v) { P.v.currentTime = +t.value; P.stopAt = null; }
});
document.addEventListener('input', e => { if (e.target.id === 'seek' && P.v) P.v.currentTime = +e.target.value; });
document.addEventListener('keydown', e => {
  if (e.target.id === 'aiText' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const v = e.target.value; e.target.value = ''; return aiSend(v); }
  if (e.key === 'Escape') { if (AI.open) { AI.open = false; aiRender(); } hidePop(); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (S.view === 'ex' && e.key === 'Enter' && !e.shiftKey && e.target.id === 'dictIn') { e.preventDefault(); EX.state ? exNext() : (EX.typed = e.target.value, exCheck()); } return; }
  if (S.view === 'review') {
    if (e.key === ' ') { e.preventDefault(); if (!RV.shown) { RV.shown = true; sfx('flip'); render(); fillStills(); } }
    else if ('1234'.includes(e.key)) grade(+e.key);
    else if (e.key.toLowerCase() === 'p') { const b = $('.flash .spk'); b && b.click(); }
  } else if (S.view === 'clip') {
    if (e.key === ' ') { e.preventDefault(); playerCmd('toggle'); } else if (e.key === 'ArrowLeft') playerCmd('prev'); else if (e.key === 'ArrowRight') playerCmd('next'); else if (e.key.toLowerCase() === 'r') playerCmd('replay'); else if (e.key.toLowerCase() === 'l') playerCmd('loop');
  } else if (S.view === 'ex' && e.key === 'Enter') { EX.state ? exNext() : ($('[data-excheck]:not([disabled])') && exCheck()); }
  else if (S.view === 'ex' && '1234'.includes(e.key) && !EX.state) { const it = EX.items[EX.i]; if (it.opts && it.opts[+e.key - 1] != null) { EX.sel = +e.key - 1; render(); } }
});
const _render = render;
render = function () { _render(); fillStills(); };

// ================= start =================
(async () => {
  S.prog = loadProg();
  try {
    const [lex, read, ...eps] = await Promise.all([fetch('content/lex.json').then(r => r.json()), fetch('content/read.json').then(r => r.json()).catch(() => ({texts: []})), ...EPISODES.map(n => fetch(`content/e${String(n).padStart(2, '0')}.json`).then(r => r.json()))]);
    S.lex = lex; S.read = read.texts || []; eps.forEach(e => S.eps[e.id] = e);
    for (const n of EPISODES) { const p = await DB.get('kv', 'priv-' + n).catch(() => null); if (p) S.priv[n] = p; }
  } catch (e) { $('#app').innerHTML = `<div class="empty">Could not load the app data. ${esc(e.message)}</div>`; return; }
  if (!S.prog.allWordsV1) { // one-time: add the words left out of clips finished before every word became a card
    let n = 0, missing = 0; for (const cid of Object.keys(S.prog.clips)) { if (clipLines(cid)) n += addClipWordCards(cid); else missing++; }
    if (!missing) S.prog.allWordsV1 = true; saveProg(); if (n) setTimeout(() => toast(`${n} more word cards added from clips you finished`), 600);
  }
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
