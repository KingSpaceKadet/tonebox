/* Tonebox 0.1.0 — an ad-free music player. Your files, the Audius catalog, live radio. */
'use strict';
const VERSION = '0.9.0';
const APP = 'tonebox';
const AUD = 'https://api.audius.co/v1';
const RADIO = 'https://de1.api.radio-browser.info/json';

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => { if (!isFinite(s) || s < 0) return '0:00'; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const shuffleArr = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const online = () => navigator.onLine !== false;

const I = {
  play: '<svg viewBox="0 0 24 24"><path class="fill" d="M7 4.5v15l12.5-7.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect class="fill" x="6" y="4.5" width="4" height="15" rx="1"/><rect class="fill" x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24"><path class="fill" d="M12 20s-7-4.4-9.2-9A5 5 0 0 1 12 6a5 5 0 0 1 9.2 5c-2.2 4.6-9.2 9-9.2 9z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle class="fill" cx="5" cy="12" r="1.6"/><circle class="fill" cx="12" cy="12" r="1.6"/><circle class="fill" cx="19" cy="12" r="1.6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M16 4h4v4M4 20L20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/></svg>',
  down: '<svg class="badge-off" viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M5 12h12M13 6l6 6-6 6"/></svg>',
  queue: '<svg viewBox="0 0 24 24"><path d="M4 6h12M4 12h12M4 18h8M18 15v6M15 18h6"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  disc: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  radio: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  dn: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
  add: '<svg viewBox="0 0 24 24"><path d="M12 8v8M8 12h8"/><rect x="3" y="3" width="18" height="18" rx="4"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
  folder: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13h6"/></svg>',
};

/* ---------- storage (IndexedDB with in-memory fallback) ---------- */
const DB = {
  db: null, mem: {},
  stores: ['tracks', 'files', 'art', 'playlists', 'stations', 'meta'],
  async open() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('tonebox', 1);
        r.onupgradeneeded = () => this.stores.forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); });
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
    } catch (e) { this.db = null; this.stores.forEach(n => this.mem[n] = new Map()); console.warn('IndexedDB unavailable, using memory', e); }
  },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode), s = t.objectStore(store), r = fn(s);
      t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  async get(store, k) { if (!this.db) return this.mem[store].get(k); try { return await this.tx(store, 'readonly', s => s.get(k)); } catch { return undefined; } },
  async put(store, k, v) { if (!this.db) return this.mem[store].set(k, v); return this.tx(store, 'readwrite', s => s.put(v, k)); },
  async del(store, k) { if (!this.db) return this.mem[store].delete(k); return this.tx(store, 'readwrite', s => s.delete(k)); },
  async all(store) { if (!this.db) return [...this.mem[store].values()]; try { return await this.tx(store, 'readonly', s => s.getAll()) || []; } catch { return []; } },
  async keys(store) { if (!this.db) return [...this.mem[store].keys()]; try { return await this.tx(store, 'readonly', s => s.getAllKeys()) || []; } catch { return []; } },
  async clear(store) { if (!this.db) return this.mem[store].clear(); return this.tx(store, 'readwrite', s => s.clear()); },
};

/* ---------- state ---------- */
const S = {
  tracks: new Map(),     // library: local + saved online tracks
  cat: new Map(),        // online tracks seen this session (not saved)
  playlists: new Map(),
  stations: new Map(),   // favourite radio stations
  offline: new Set(),    // ids with audio stored on the phone
  artUrls: new Map(),    // artKey -> object URL
  tab: 'home', stack: [{ v: 'home' }],
  queue: [], unshuffled: null, qi: -1, ctxName: '', shuffle: false, repeat: 'off',
  current: null, counted: false, srcUrl: null,
  sleepAt: null, sleepEndOfTrack: false,
  ctx: {}, dl: [], dlBusy: false, dlNow: null,
  explore: { genre: 'All', q: '', mode: 'tracks' }, radio: { tag: 'Top', q: '' },
  colorCache: new Map(), follows: new Map(), newCache: null, sc: new Map(),
};
const audio = $('#audio');
const getT = id => S.tracks.get(id) || S.cat.get(id);
const isPlayable = t => t && (t.src === 'local' || S.offline.has(t.id) || online());

async function loadAll() {
  await DB.open();
  const [tracks, pls, sts, fileKeys, artKeys, prefs] = await Promise.all([DB.all('tracks'), DB.all('playlists'), DB.all('stations'), DB.keys('files'), DB.keys('art'), DB.get('meta', 'prefs')]);
  tracks.forEach(t => S.tracks.set(t.id, t));
  pls.forEach(p => { S.playlists.set(p.id, p); Object.values(p.cache || {}).forEach(t => { if (!S.tracks.has(t.id)) S.cat.set(t.id, t); }); });
  sts.forEach(s => S.stations.set(s.id, s));
  fileKeys.forEach(k => S.offline.add(k));
  await Promise.all(artKeys.map(async k => { const b = await DB.get('art', k); if (b) S.artUrls.set(k, URL.createObjectURL(b)); }));
  if (prefs) { S.shuffle = !!prefs.shuffle; S.repeat = prefs.repeat || 'off'; S.carLyrics = !!prefs.carLyrics; }
  ((await DB.get('meta', 'follows')) || []).forEach(a => S.follows.set(String(a.id), a));
  await loadTaste();
  await loadGraph();
  S.yourNew = (await DB.get('meta', 'yourNew')) || null; if (S.yourNew) S.yourNew.list.forEach(t => S.cat.set(t.id, S.tracks.get(t.id) || t));
  ((await DB.get('meta', 'soundcloud')) || []).forEach(x => S.sc.set(x.id, x));
}
const saveTrack = t => DB.put('tracks', t.id, t).catch(e => console.warn(e));
const savePrefs = () => DB.put('meta', 'prefs', { shuffle: S.shuffle, repeat: S.repeat, carLyrics: !!S.carLyrics }).catch(() => {});

/* ---------- artwork ---------- */
function artSrc(t) {
  if (!t) return '';
  if (t.artKey && S.artUrls.has(t.artKey)) return S.artUrls.get(t.artKey);
  if (!online()) return '';
  return t.artUrl || '';
}
function artStyle(seed) { const h = hash(seed) % 360; return `background-image:linear-gradient(135deg,hsl(${h} 45% 42%),hsl(${(h + 50) % 360} 55% 28%))`; }
function artHTML(t, cls = 'sm', extra = '') {
  const src = artSrc(t), name = t ? (t.album || t.title || '?') : '?';
  if (src) return `<span class="art ${cls}" ${extra} style="background-image:url('${esc(src)}')"></span>`;
  const glyph = (t && t.src === 'radio') ? I.radio : `<span class="art-glyph">${esc((name.trim()[0] || '♪').toUpperCase())}</span>`;
  return `<span class="art ${cls}" ${extra} style="${artStyle(name)}">${glyph}</span>`;
}
function artBox(src, seed, cls, round) {
  if (src) return `<span class="art ${cls} ${round ? 'round' : ''}" style="background-image:url('${esc(src)}')"></span>`;
  return `<span class="art ${cls} ${round ? 'round' : ''}" style="${artStyle(seed)}"><span class="art-glyph">${esc((String(seed).trim()[0] || '♪').toUpperCase())}</span></span>`;
}
async function artColor(t) {
  const src = artSrc(t); if (!src) return `hsl(${hash(t.album || t.title) % 360} 40% 34%)`;
  if (S.colorCache.has(src)) return S.colorCache.get(src);
  const c = await new Promise(res => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { try { const cv = document.createElement('canvas'); cv.width = cv.height = 12; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0, w = 0; for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); const wt = 1 + (mx - mn) / 40; r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt; } res(`rgb(${r / w | 0},${g / w | 0},${b / w | 0})`); } catch { res(null); } };
    img.onerror = () => res(null); img.src = src;
  });
  const out = c || `hsl(${hash(t.album || t.title) % 360} 40% 34%)`; S.colorCache.set(src, out); return out;
}

/* ---------- online catalog: Audius ---------- */
async function aud(path, params = {}) {
  const u = new URL(AUD + path); u.searchParams.set('app_name', APP);
  Object.entries(params).forEach(([k, v]) => v != null && v !== '' && u.searchParams.set(k, v));
  const r = await fetch(u); if (!r.ok) throw new Error('Audius ' + r.status);
  return (await r.json()).data;
}
function fromAudius(t) {
  const id = 'a:' + t.id;
  const saved = S.tracks.get(id); if (saved) return saved;
  const tr = { id, src: 'audius', aid: t.id, title: t.title, artist: t.user?.name || 'Unknown artist', artistId: t.user?.id, album: t.album_backlink?.playlist_name || '', genre: t.genre || '', duration: t.duration || 0, artUrl: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '', link: t.permalink ? 'https://audius.co' + t.permalink : '', mood: t.mood || '', released: t.release_date || t.created_at || '', pc: t.play_count || 0, plays: 0 };
  S.cat.set(id, tr); return tr;
}
const okAudius = t => t && t.is_streamable !== false && !t.is_stream_gated && !t.is_delete && !t.is_unlisted;
const audTracks = list => (list || []).filter(okAudius).map(fromAudius);
const streamUrl = t => `${AUD}/tracks/${encodeURIComponent(t.aid)}/stream?app_name=${APP}`;

/* ---------- radio: Radio Browser ---------- */
async function radioApi(path) { const r = await fetch(RADIO + path); if (!r.ok) throw new Error('Radio ' + r.status); return r.json(); }
function fromStation(s) {
  const id = 'r:' + s.stationuuid;
  return S.stations.get(id) || { id, src: 'radio', uuid: s.stationuuid, title: (s.name || 'Radio').trim(), artist: [s.country, (s.tags || '').split(',').slice(0, 2).join(', ')].filter(Boolean).join(' · ') || 'Live radio', url: s.url_resolved || s.url, artUrl: (s.favicon || '').startsWith('https') ? s.favicon : '', codec: s.codec, bitrate: s.bitrate };
}
const okStation = s => (s.url_resolved || '').startsWith('https://') && s.lastcheckok !== 0;

/* ---------- metadata from local files (ID3v2 + MP4 atoms) ---------- */
async function readTags(file) {
  const out = {};
  try {
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const td = (b, enc) => { try { return new TextDecoder(enc).decode(b).replace(/\0+$/g, '').replace(/^﻿/, '').trim(); } catch { return ''; } };
    if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) { // ID3v2
      const ver = head[3];
      const size = (head[6] & 127) << 21 | (head[7] & 127) << 14 | (head[8] & 127) << 7 | (head[9] & 127);
      const buf = new Uint8Array(await file.slice(10, 10 + Math.min(size, 8e6)).arrayBuffer());
      let p = 0;
      const text = f => { const enc = f[0]; const b = f.subarray(1); if (enc === 1 || enc === 2) { const le = enc === 1 ? !(b[0] === 0xFE && b[1] === 0xFF) : false; return td(b, le ? 'utf-16le' : 'utf-16be'); } return td(b, enc === 3 ? 'utf-8' : 'latin1'); };
      while (p + 10 < buf.length) {
        const idLen = ver === 2 ? 3 : 4, hdr = ver === 2 ? 6 : 10;
        const id = String.fromCharCode(...buf.subarray(p, p + idLen)); if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
        let fs = ver === 2 ? (buf[p + 3] << 16 | buf[p + 4] << 8 | buf[p + 5]) : ver === 4 ? ((buf[p + 4] & 127) << 21 | (buf[p + 5] & 127) << 14 | (buf[p + 6] & 127) << 7 | (buf[p + 7] & 127)) : (buf[p + 4] << 24 | buf[p + 5] << 16 | buf[p + 6] << 8 | buf[p + 7]) >>> 0;
        const f = buf.subarray(p + hdr, p + hdr + fs); p += hdr + fs; if (fs <= 0) break;
        if (id === 'TIT2' || id === 'TT2') out.title = text(f);
        else if (id === 'TPE1' || id === 'TP1') out.artist = text(f);
        else if (id === 'TALB' || id === 'TAL') out.album = text(f);
        else if (id === 'TPE2' || id === 'TP2') out.albumArtist = text(f);
        else if (id === 'TRCK' || id === 'TRK') out.trackNo = parseInt(text(f)) || 0;
        else if ((id === 'APIC' || id === 'PIC') && !out.pic) {
          const enc = f[0]; let q = 1, mime;
          if (id === 'PIC') { mime = 'image/' + td(f.subarray(1, 4), 'latin1').toLowerCase().replace('jpg', 'jpeg'); q = 5; }
          else { const e = f.indexOf(0, 1); mime = td(f.subarray(1, e), 'latin1') || 'image/jpeg'; q = e + 2; }
          if (enc === 1 || enc === 2) { while (q + 1 < f.length && !(f[q] === 0 && f[q + 1] === 0)) q += 2; q += 2; } else { while (q < f.length && f[q] !== 0) q++; q++; }
          out.pic = new Blob([f.slice(q)], { type: mime.includes('/') ? mime : 'image/jpeg' });
        }
      }
    } else if (td(head.subarray(4, 8), 'latin1') === 'ftyp') { // MP4 / M4A
      const buf = new Uint8Array(await file.slice(0, Math.min(file.size, 24e6)).arrayBuffer());
      const dv = new DataView(buf.buffer);
      const walk = (s, e, depth) => {
        let p = s;
        while (p + 8 <= e) {
          let sz = dv.getUint32(p); const typ = td(buf.subarray(p + 4, p + 8), 'latin1'); if (sz < 8) sz = e - p;
          const end = Math.min(p + sz, e);
          if (['moov', 'udta', 'ilst'].includes(typ)) walk(p + 8, end, depth + 1);
          else if (typ === 'meta') walk(p + 12, end, depth + 1);
          else if (['©nam', '©ART', '©alb', 'aART', 'trkn', 'covr'].includes(typ)) {
            const d = p + 8; if (td(buf.subarray(d + 4, d + 8), 'latin1') === 'data') {
              const dsz = dv.getUint32(d), kind = dv.getUint32(d + 8) & 0xffffff, v = buf.subarray(d + 16, d + dsz);
              if (typ === 'covr') out.pic = new Blob([v.slice()], { type: kind === 14 ? 'image/png' : 'image/jpeg' });
              else if (typ === 'trkn') out.trackNo = v[3] || 0;
              else { const s2 = td(v, 'utf-8'); if (typ === '©nam') out.title = s2; else if (typ === '©ART') out.artist = s2; else if (typ === '©alb') out.album = s2; else out.albumArtist = s2; }
            }
          }
          p = end;
        }
      };
      walk(0, buf.length, 0);
    }
  } catch (e) { console.warn('tag read failed', e); }
  if (!out.title) {
    const base = file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
    const m = base.match(/^(?:\d+[\s.-]+)?(.+?)\s+-\s+(.+)$/);
    if (m) { out.artist = out.artist || m[1]; out.title = m[2]; } else out.title = base.replace(/^\d+[\s.-]+/, '');
  }
  return out;
}
function probeDuration(blob) {
  return new Promise(res => { const a = new Audio(); const u = URL.createObjectURL(blob); const done = d => { URL.revokeObjectURL(u); res(isFinite(d) ? d : 0); }; a.preload = 'metadata'; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(0); setTimeout(() => done(a.duration), 8000); a.src = u; });
}
async function blobKey(blob) {
  try { const b = new Uint8Array(await blob.slice(0, 4096).arrayBuffer()); let h = blob.size; for (let i = 0; i < b.length; i += 7) h = (h * 33 + b[i]) | 0; return 'art:' + Math.abs(h).toString(36) + blob.size.toString(36); } catch { return uid('art:'); }
}
async function storeArt(key, blob) { if (!S.artUrls.has(key)) { await DB.put('art', key, blob); S.artUrls.set(key, URL.createObjectURL(blob)); } return key; }

async function importFiles(files) {
  files = [...files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|flac|ogg|opus|aif+)$/i.test(f.name));
  if (!files.length) return toast('Those files are not audio files.');
  requestPersist();
  const existing = new Set([...S.tracks.values()].map(t => t.fileSig));
  let added = 0, skipped = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i]; const sig = f.name + '|' + f.size;
    if (existing.has(sig)) { skipped++; continue; }
    toast(`Adding ${i + 1} of ${files.length}…`, 60000);
    try {
      const tags = await readTags(f);
      const blob = new Blob([await f.arrayBuffer()], { type: f.type || 'audio/mpeg' });
      const duration = await probeDuration(blob);
      const id = uid('l:');
      const t = { id, src: 'local', title: tags.title, artist: tags.artist || tags.albumArtist || 'Unknown artist', albumArtist: tags.albumArtist || '', album: tags.album || '', trackNo: tags.trackNo || 0, duration, addedAt: Date.now(), plays: 0, fileSig: sig };
      if (tags.pic && tags.pic.size > 100) t.artKey = await storeArt(await blobKey(tags.pic), tags.pic);
      await DB.put('files', id, blob); S.offline.add(id);
      await saveTrack(t); S.tracks.set(id, t); added++;
    } catch (e) { console.warn(e); toast(`Could not add ${f.name}. Your phone may be out of space.`); await sleep(1500); }
  }
  toast(added ? `Added ${added} song${added > 1 ? 's' : ''}${skipped ? `, ${skipped} already in your library` : ''}.` : 'Those songs are already in your library.');
  render();
}

/* ---------- offline saving of online tracks ---------- */
function requestPersist() { try { navigator.storage?.persist?.(); } catch { } }
async function addToLibrary(t, quiet) {
  if (S.tracks.has(t.id) || t.src === 'radio') return;
  t.addedAt = Date.now(); S.tracks.set(t.id, t); S.cat.delete(t.id); await saveTrack(t);
  if (!quiet) toast('Added to your library.');
}
function queueDownload(list) {
  list = list.filter(t => t && t.src === 'audius' && !S.offline.has(t.id) && !S.dl.some(x => x.id === t.id) && S.dlNow?.id !== t.id);
  if (!list.length) return toast('Already saved for offline.');
  if (!online()) return toast('Connect to the internet to save songs for offline.');
  requestPersist();
  list.forEach(t => { addToLibrary(t, true); S.dl.push(t); learn(t, 2, 'save'); });
  toast(list.length > 1 ? `Saving ${list.length} songs for offline…` : 'Saving for offline…');
  runDownloads();
}
async function runDownloads() {
  if (S.dlBusy) return; S.dlBusy = true;
  while (S.dl.length) {
    const t = S.dl.shift(); S.dlNow = t; updateDlUI();
    try {
      const r = await fetch(streamUrl(t)); if (!r.ok) throw new Error('HTTP ' + r.status);
      const blob = await r.blob();
      if (blob.size < 2000) throw new Error('empty');
      await DB.put('files', t.id, blob); S.offline.add(t.id);
      if (t.artUrl && !t.artKey) { try { const a = await (await fetch(t.artUrl)).blob(); if (a.size > 100) { t.artKey = await storeArt(await blobKey(a), a); } } catch { } }
      await saveTrack(t); getLyrics(t).catch(() => { });
      markRows();
    } catch (e) { console.warn('download failed', e); toast(`Could not save “${t.title}”. Try again later.`); }
  }
  S.dlNow = null; S.dlBusy = false; updateDlUI(); if (['library', 'downloads', 'songs', 'playlist'].includes(view().v)) render();
}
async function removeDownload(t) {
  if (t.src === 'local') return;
  await DB.del('files', t.id); S.offline.delete(t.id); toast('Removed the offline copy.'); markRows(); updateDlUI();
}

/* ---------- playback ---------- */
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let unlocked = false;
document.addEventListener('click', () => {
  if (unlocked) return; unlocked = true;
  if (!audio.src) { audio.src = SILENT; audio.play().then(() => { if (audio.src === SILENT) audio.pause(); }).catch(() => { }); }
}, true);

async function sourceFor(t) {
  if (S.offline.has(t.id)) { const b = await DB.get('files', t.id); if (b) return URL.createObjectURL(b); }
  if (t.src === 'audius') return online() ? streamUrl(t) : null;
  if (t.src === 'radio' || t.src === 'preview') return online() ? t.url : null;
  return null;
}
function playList(ids, start = 0, ctxName = '', opts = {}) {
  ids = ids.filter(id => isPlayable(getT(id)));
  if (!ids.length) return toast(online() ? 'Nothing to play here yet.' : 'None of these songs are saved for offline.');
  const startId = ids[Math.max(0, Math.min(start, ids.length - 1))];
  S.ctxName = ctxName;
  if (opts.shuffle != null) { S.shuffle = opts.shuffle; savePrefs(); }
  if (S.shuffle) { S.unshuffled = ids.slice(); const rest = shuffleArr(ids.filter(x => x !== startId)); S.queue = opts.shuffle && opts.random ? shuffleArr(ids) : [startId, ...rest]; }
  else { S.unshuffled = null; S.queue = ids.slice(); }
  loadIndex(S.queue.indexOf(startId) >= 0 && !(opts.random) ? S.queue.indexOf(startId) : 0, true);
}
async function loadIndex(i, autoplay) {
  const id = S.queue[i]; const t = getT(id); if (!t) return;
  S.qi = i; S.current = t; S.counted = false;
  if (t.src === 'sctrack') { if (!online()) { toast('SoundCloud songs need the internet.'); return i + 1 < S.queue.length ? loadIndex(i + 1, autoplay) : undefined; } scPlay(t); updateNowPlaying(); setMediaSession(t); markRows(); topUpStation(); return; }
  scStop();
  const src = await sourceFor(t);
  if (S.current !== t) return;
  if (!src) { toast('This song is not saved for offline.'); if (S.queue.length > 1 && i + 1 < S.queue.length) return loadIndex(i + 1, autoplay); return; }
  if (S.srcUrl && S.srcUrl.startsWith('blob:')) URL.revokeObjectURL(S.srcUrl);
  S.srcUrl = src; audio.src = src;
  if (autoplay) audio.play().catch(e => { if (e.name !== 'AbortError') console.warn(e); });
  updateNowPlaying(); setMediaSession(t); markRows(); topUpStation();
  if (LY.show || S.carLyrics) loadLyricsFor(t);
}
function toggle() { if (isSc()) { SCW.playing ? SCW.player.pause() : SCW.player.play(); return; } if (!S.current) { const ids = [...S.tracks.values()].filter(isPlayable).map(t => t.id); return playList(ids, 0, 'Your library', { shuffle: true, random: true }); } audio.paused ? audio.play().catch(() => { }) : audio.pause(); }
function next(auto) {
  if (!S.queue.length) return;
  if (!auto && S.current && S.current.src !== 'radio' && (isSc() ? SCW.pos : audio.currentTime) < 25 && (S.current.duration || 0) > 60) learn(S.current, -2, 'skip');
  if (S.current?.src === 'radio' && S.queue.length === 1) return;
  if (auto && S.repeat === 'one') { if (isSc()) { SCW.player.seekTo(0); SCW.player.play(); return; } audio.currentTime = 0; audio.play(); return; }
  let i = S.qi + 1;
  if (i >= S.queue.length) { if (S.repeat === 'all' || !auto) i = 0; else { audio.pause(); audio.currentTime = 0; updatePlayState(); return; } }
  loadIndex(i, true);
}
function prev() {
  if (isSc() && (SCW.pos > 3 || S.qi <= 0)) { SCW.player.seekTo(0); return; }
  if (!isSc() && (audio.currentTime > 3 || S.qi <= 0 && S.repeat !== 'all')) { audio.currentTime = 0; return; }
  loadIndex(S.qi - 1 < 0 ? S.queue.length - 1 : S.qi - 1, true);
}
function setShuffle(on) {
  S.shuffle = on; savePrefs();
  if (!S.queue.length) return updateNowPlaying();
  const cur = S.queue[S.qi];
  if (on) { S.unshuffled = S.queue.slice(); const before = S.queue.slice(0, S.qi + 1); const after = shuffleArr(S.queue.slice(S.qi + 1)); S.queue = [...before, ...after]; }
  else if (S.unshuffled) { const extra = S.queue.filter(x => !S.unshuffled.includes(x)); S.queue = [...S.unshuffled, ...extra]; S.qi = S.queue.indexOf(cur); S.unshuffled = null; }
  updateNowPlaying();
}
function playNext(t) { if (!S.queue.length) return playList([t.id], 0, 'Queue'); S.queue.splice(S.qi + 1, 0, t.id); toast('Plays next.'); }
function addQueue(t) { if (!S.queue.length) return playList([t.id], 0, 'Queue'); S.queue.push(t.id); toast('Added to Up Next.'); }

audio.addEventListener('play', updatePlayState);
audio.addEventListener('pause', updatePlayState);
audio.addEventListener('ended', () => { learn(S.current, 1.5, 'done'); if (S.sleepEndOfTrack) { S.sleepEndOfTrack = false; updateSleep(); updatePlayState(); return; } next(true); });
audio.addEventListener('error', () => {
  if (!audio.src || audio.src === SILENT || !S.current) return;
  const t = S.current;
  toast(t.src === 'radio' ? 'This station is not responding. Try another one.' : 'This song can’t be played on this device.');
  if (t.src !== 'radio' && S.queue.length > 1) setTimeout(() => next(false), 1200);
});
audio.addEventListener('timeupdate', () => {
  const t = S.current; if (!t) return;
  if (!S.counted && audio.currentTime > 10) {
    S.counted = true; t.plays = (t.plays || 0) + 1; t.lastPlayed = Date.now(); learn(t, 1, 'play');
    if (S.tracks.has(t.id)) saveTrack(t); else if (S.stations.has(t.id)) DB.put('stations', t.id, t);
  }
  updateProgress(); syncLyric();
});
audio.addEventListener('loadedmetadata', () => { const t = S.current; if (t && isFinite(audio.duration) && t.src !== 'radio' && Math.abs((t.duration || 0) - audio.duration) > 1) { t.duration = audio.duration; if (S.tracks.has(t.id)) saveTrack(t); } updateProgress(); });

function setMediaSession(t) {
  if (!('mediaSession' in navigator)) return;
  const src = artSrc(t);
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album || (t.src === 'radio' ? 'Live radio' : ''), artwork: src ? [{ src, sizes: '512x512', type: 'image/jpeg' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
    const h = { play: () => isSc() ? SCW.player.play() : audio.play(), pause: () => isSc() ? SCW.player.pause() : audio.pause(), previoustrack: prev, nexttrack: () => next(false), seekto: d => { audio.currentTime = d.seekTime; }, seekbackward: () => { audio.currentTime = Math.max(0, audio.currentTime - 15); }, seekforward: () => { audio.currentTime += 15; } };
    Object.entries(h).forEach(([k, f]) => { try { navigator.mediaSession.setActionHandler(k, t.src === 'radio' && /seek/.test(k) ? null : f); } catch { } });
  } catch (e) { console.warn(e); }
}

/* ---------- now playing UI ---------- */
const npEl = $('#np');
function updatePlayState() {
  const playing = isSc() ? SCW.playing : (!audio.paused && S.current);
  $('#miniPlay').innerHTML = playing ? I.pause : I.play;
  $('#npPlay').innerHTML = playing ? I.pause : I.play;
  npEl.classList.toggle('paused', !playing);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}
function updateProgress() {
  const t = S.current; if (!t) return;
  const d = isSc() ? (SCW.dur || t.duration || 0) : isFinite(audio.duration) ? audio.duration : t.duration || 0, c = isSc() ? SCW.pos : audio.currentTime || 0;
  const pct = d ? Math.min(100, c / d * 100) : 0;
  $('#miniBar').style.width = (t.src === 'radio' ? 100 : pct) + '%';
  if (!scrubbing) { const s = $('#scrub'); s.value = Math.round(pct * 10); s.style.setProperty('--p', pct + '%'); }
  $('#tCur').textContent = fmt(c); $('#tDur').textContent = '-' + fmt(Math.max(0, d - c));
  if (S.sleepAt && Date.now() >= S.sleepAt) { S.sleepAt = null; audio.pause(); updateSleep(); toast('Sleep timer ended.'); }
  if ('mediaSession' in navigator && d && t.src !== 'radio' && navigator.mediaSession.setPositionState) { try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(c, d), playbackRate: 1 }); } catch { } }
}
async function updateNowPlaying() {
  const t = S.current; $('#mini').hidden = !t; document.documentElement.style.setProperty('--dock-h', t ? '128px' : '64px');
  if (!t) return;
  $('#miniArt').outerHTML = artHTML(t, 'sm', 'id="miniArt"');
  $('#miniTitle').textContent = t.title; $('#miniArtist').textContent = t.artist;
  $('#npArt').outerHTML = artHTML(t, 'xl', 'id="npArt"');
  $('#npTitle').textContent = t.title; $('#npArtist').textContent = t.artist;
  $('#npCtx').textContent = S.ctxName || (t.src === 'radio' ? 'Radio' : 'Library');
  const live = t.src === 'radio';
  $('#npScrubWrap').hidden = live; $('#npLive').hidden = !live;
  $('#btnShuffle').hidden = live; $('#btnRepeat').hidden = live; $('#btnLyrics').hidden = live || t.src === 'sctrack'; if (t.src === 'sctrack' && LY.show) toggleLyrics(false); if (live && LY.show) toggleLyrics(false);
  $('#btnShuffle').classList.toggle('on', S.shuffle);
  const rb = $('#btnRepeat'); rb.classList.toggle('on', S.repeat !== 'off'); rb.classList.toggle('one', S.repeat === 'one');
  updateLove(); updateDlUI(); updatePlayState(); updateProgress();
  const col = await artColor(t); if (S.current === t) document.documentElement.style.setProperty('--np', col);
}
function updateLove() { const t = S.current; if (!t) return; const on = !!t.loved; const b = $('#npLove'); b.innerHTML = on ? I.heartFill : I.heart; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Remove from loved' : 'Love'); }
function updateDlUI() {
  const t = S.current, b = $('#btnDl'); if (!t || !b) return;
  b.hidden = t.src !== 'audius';
  const saved = S.offline.has(t.id), busy = S.dlNow?.id === t.id || S.dl.some(x => x.id === t.id);
  b.classList.toggle('on', saved); $('#dlLabel').textContent = saved ? 'Saved' : busy ? 'Saving…' : 'Save';
}
function updateSleep() {
  const on = S.sleepAt || S.sleepEndOfTrack; $('#btnSleep').classList.toggle('on', !!on);
  $('#sleepLabel').textContent = S.sleepEndOfTrack ? 'End of song' : S.sleepAt ? Math.max(1, Math.round((S.sleepAt - Date.now()) / 60000)) + ' min' : 'Sleep';
}
setInterval(() => { if (S.sleepAt) updateSleep(); if (S.sleepAt && Date.now() >= S.sleepAt && !audio.paused) updateProgress(); }, 15000);
let scrubbing = false;
const scrub = $('#scrub');
scrub.addEventListener('input', () => { scrubbing = true; const d = isFinite(audio.duration) ? audio.duration : S.current?.duration || 0; scrub.style.setProperty('--p', scrub.value / 10 + '%'); $('#tCur').textContent = fmt(d * scrub.value / 1000); });
scrub.addEventListener('change', () => { if (isSc()) { const d = SCW.dur || 0; if (d) SCW.player.seekTo(d * scrub.value); scrubbing = false; return; } const d = isFinite(audio.duration) ? audio.duration : 0; if (d) audio.currentTime = d * scrub.value / 1000; scrubbing = false; });
function markRows() { const id = S.current?.id; $$('.row[data-id]').forEach(r => { r.classList.toggle('playing', r.dataset.id === id); const t = getT(r.dataset.id); r.classList.toggle('dim', !!t && !isPlayable(t)); const b = r.querySelector('.offbadge'); if (b) b.hidden = !(t && (S.offline.has(t.id) && t.src !== 'local')); }); }

/* ---------- navigation ---------- */
const view = () => S.stack[S.stack.length - 1];
function go(v) { S.stack.push(v); render(); $('#main').scrollTop = 0; }
function back() { if (S.stack.length > 1) { S.stack.pop(); render(); } }
function setTab(tab) { if (S.tab === tab && S.stack.length === 1) { $('#main').scrollTo({ top: 0, behavior: 'smooth' }); } S.tab = tab; S.stack = [{ v: tab }]; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); render(); $('#main').scrollTop = 0; }
$('#main').addEventListener('scroll', e => $('#top').classList.toggle('scrolled', e.target.scrollTop > 4), { passive: true });

/* ---------- list builders ---------- */
function ctxKey(ids, name) { const k = 'c' + Object.keys(S.ctx).length; S.ctx[k] = { ids, name }; return k; }
function rowsHTML(list, name, opts = {}) {
  if (!list.length) return '';
  const k = ctxKey(list.map(t => t.id), name);
  return `<div class="list">${list.map((t, i) => {
    const off = S.offline.has(t.id) && t.src !== 'local';
    const lead = opts.numbers ? `<span class="num">${t.trackNo || i + 1}</span>` : artHTML(t, 'sm');
    return `<div class="row ${S.current?.id === t.id ? 'playing' : ''} ${isPlayable(t) ? '' : 'dim'}" data-id="${esc(t.id)}">
      <button class="row-main" data-a="playCtx" data-k="${k}" data-i="${i}">${lead}<span class="txt"><b>${esc(t.title)}</b><small><span class="offbadge" ${off ? '' : 'hidden'}>${I.down}</span>${esc(opts.sub ? opts.sub(t) : t.artist)}</small></span></button>
      ${opts.noDur ? '' : `<span class="dur">${t.duration ? fmt(t.duration) : ''}</span>`}
      <button class="icon-btn" data-a="more" data-id="${esc(t.id)}" ${opts.pl ? `data-pl="${esc(opts.pl)}" data-pi="${i}"` : ''} aria-label="More for ${esc(t.title)}">${I.more}</button></div>`;
  }).join('')}</div>`;
}
function playButtons(list, name) { const k = ctxKey(list.map(t => t.id), name); return `<div class="btn-row"><button class="btn primary" data-a="playCtx" data-k="${k}" data-i="0">${I.play} Play</button><button class="btn" data-a="shuffleCtx" data-k="${k}">${I.shuffle} Shuffle</button></div>`; }
function albumsOf(tracks) {
  const m = new Map();
  tracks.filter(t => t.album).forEach(t => { const artist = t.albumArtist || t.artist; const k = (artist + '|' + t.album).toLowerCase(); if (!m.has(k)) m.set(k, { key: k, title: t.album, artist, tracks: [], added: 0 }); const a = m.get(k); a.tracks.push(t); a.added = Math.max(a.added, t.addedAt || 0); if (!a.art && artSrc(t)) a.art = t; });
  return [...m.values()];
}
function cardHTML(action, data, art, title, sub, round) { return `<button class="card" data-a="${action}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${art}<b>${esc(title)}</b><small>${esc(sub)}</small></button>`; }
const albumCard = a => cardHTML('album', { key: a.key }, artHTML(a.art || a.tracks[0], '', ''), a.title, a.artist);
const libTracks = () => [...S.tracks.values()];

/* ---------- views ---------- */
const V = {};
V.home = async () => {
  const lib = libTracks();
  const h = new Date().getHours(); const greet = h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const recent = lib.filter(t => t.lastPlayed).sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 12);
  const top = lib.filter(t => t.plays > 1).sort((a, b) => b.plays - a.plays).slice(0, 5);
  const added = lib.slice().sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)).slice(0, 12);
  const loved = lib.filter(t => t.loved).length;
  let html = `<div class="view"><p class="eyebrow" style="margin:0">${greet}</p>`;
  const fy = forYouPl();
  html += tasteReady() || fy ? `<div class="fy-card" id="fyCard"><div class="fy-txt"><span class="eyebrow">Your station</span><h3>For you</h3><p id="fyBasis">${fy ? `${fy.ids.length} songs picked from ${esc(fy.smart.basis || 'your listening')}` : 'Building from what you listen to…'}</p></div><div class="btn-row"><button class="btn primary" data-a="playFY">${I.play} Play</button><button class="btn" data-a="openFY">Open</button><button class="btn" data-a="taste">Your taste</button></div></div>`
    : `<div class="fy-card"><div class="fy-txt"><span class="eyebrow">Your station</span><h3>For you</h3><p>A station that learns what you like from every song you finish, skip, love or save, and keeps updating itself.</p></div><div class="btn-row"><button class="btn primary" data-a="tastePick">Pick genres to start</button></div></div>`;
  html += `<div class="tiles">
    <button class="tile" data-a="nav" data-v="loved">${artBox('', 'Loved', '', false).replace('<span class="art-glyph">L</span>', I.heartFill)}<span>Loved songs</span></button>
    <button class="tile" data-a="shuffleAll">${artBox('', 'Mix', '', false).replace('<span class="art-glyph">M</span>', I.shuffle)}<span>Shuffle library</span></button>
    <button class="tile" data-a="nav" data-v="downloads">${artBox('', 'Offline', '', false).replace('<span class="art-glyph">O</span>', I.dl)}<span>Saved offline</span></button>
    <button class="tile" data-a="tab" data-tab="radio">${artBox('', 'Radio', '', false).replace('<span class="art-glyph">R</span>', I.radio)}<span>Live radio</span></button>
  </div>`;
  if (!lib.length) html += `<div class="callout"><h3>Start your library</h3><p>Play anything from Explore and tap the heart or Save offline to keep it here. You can also add music files from your phone.</p><div class="btn-row"><button class="btn primary" data-a="tab" data-tab="explore">Explore music</button><button class="btn" data-a="import">${I.folder} Add files</button><button class="btn" data-a="setupLink">${I.spark} Set up from a link</button></div></div>`;
  if (recent.length) html += `<div class="section"><div class="section-head"><h2>Recently played</h2></div>${rowsHTML(recent.slice(0, 6), 'Recently played')}</div>`;
  if (top.length) html += `<div class="section"><div class="section-head"><h2>On repeat</h2></div>${rowsHTML(top, 'On repeat')}</div>`;
  html += `<div class="section"><div class="section-head"><h2>Moods</h2><button data-a="newMoodPl">Make your own</button></div>${moodCards(MOODS.slice(0, 6))}</div>`;
  if (G.artists.size && online()) html += `<div class="section" id="homeYourNew"><div class="section-head"><h2>New from your artists</h2></div>${S.yourNew?.list?.length ? '' : '<div class="spinner"></div>'}<div class="ynl">${S.yourNew?.list?.length ? rowsHTML(S.yourNew.list.slice(0, 8), 'New from your artists', { sub: newSub }) : ''}</div></div>`;
  html += stationsShelf();
  const smarts = [...S.playlists.values()].filter(p => p.smart && p.smart.kind !== 'foryou');
  if (smarts.length) html += `<div class="section"><div class="section-head"><h2>Your mixes</h2></div><div class="shelf">${smarts.map(p => cardHTML('nav', { v: 'playlist', id: p.id }, getT(p.ids[0]) ? artHTML(getT(p.ids[0]), '') : artBox('', p.name, ''), p.name, `${p.ids.length} songs · updated ${p.smart.updatedAt ? ago(p.smart.updatedAt) : 'soon'}`)).join('')}</div></div>`;
  if (S.follows.size) html += `<div class="section" id="homeNew"><div class="section-head"><h2>New from artists you follow</h2><button data-a="nav" data-v="following">See all</button></div>${online() ? '<div class="spinner"></div>' : '<p class="muted">Connect to check for new releases.</p>'}</div>`;
  if (online() && Object.keys(T.artists).some(k => k.startsWith('n:'))) html += `<div class="section" id="homePrev"><div class="section-head"><h2>Previews from your artists</h2></div><div class="spinner"></div></div>`;
  if (online()) html += `<div class="section" id="homeFresh"><div class="section-head"><h2>Fresh releases</h2><button data-a="tab" data-tab="explore">More</button></div><div class="spinner"></div></div>`;
  html += `<div class="section" id="homeTrending"><div class="section-head"><h2>Trending this week</h2><button data-a="tab" data-tab="explore">See all</button></div>${online() ? '<div class="spinner"></div>' : '<p class="muted">You’re offline. Your saved songs still play.</p>'}</div>`;
  if (added.length) html += `<div class="section"><div class="section-head"><h2>Recently added</h2><button data-a="nav" data-v="songs">See all</button></div>${rowsHTML(added.slice(0, 5), 'Recently added')}</div>`;
  html += `<p class="credit">Online music from <a href="https://audius.co" target="_blank" rel="noopener">Audius</a> and stations from <a href="https://www.radio-browser.info" target="_blank" rel="noopener">Radio Browser</a>. No ads, no account.</p></div>`;
  return { title: 'Home', html, after: async () => {
    if (!online()) return;
    refreshForYou().then(p => { const el = $('#fyBasis'); if (el && p) el.textContent = `${p.ids.length} songs picked from ${p.smart.basis || 'your listening'}`; });
    refreshAllSmart();
    if (G.artists.size) yourNewReleases().then(l => { const el = $('#homeYourNew'); if (!el) return; el.querySelector('.spinner')?.remove(); el.querySelector('.ynl').innerHTML = l.length ? rowsHTML(l.slice(0, 8), 'New from your artists', { sub: newSub }) : '<p class="muted">Nothing new from your artists in the last 6 weeks.</p>'; markRows(); }).catch(() => { });
    lovedArtistPreviews().then(l => { const el = $('#homePrev'); if (el) el.querySelector('.spinner')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: l.length ? previewRows(l.slice(0, 8), 'Previews from your artists') + '<p class="muted small">30-second previews from Apple. Tap ••• to buy the full song.</p>' : '<p class="muted">No previews found.</p>' })); markRows(); }).catch(() => { const el = $('#homePrev'); if (el) el.remove(); });
    followNew().then(l => { const el = $('#homeNew'); if (el) el.querySelector('.spinner')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: l.length ? rowsHTML(l.slice(0, 6), 'New from artists you follow') : '<p class="muted">No new releases from the artists you follow in the last two months.</p>' })); markRows(); }).catch(() => { });
    freshPicks().then(l => { const el = $('#homeFresh'); if (el) el.querySelector('.spinner')?.replaceWith(Object.assign(document.createElement('div'), { className: 'shelf', innerHTML: l.slice(0, 16).map(t => { const k = ctxKey(l.map(x => x.id), 'Fresh releases'); return `<button class="card" data-a="playCtx" data-k="${k}" data-i="${l.indexOf(t)}">${artHTML(t, '')}<b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`; }).join('') })); }).catch(() => { const el = $('#homeFresh'); if (el) el.remove(); });
    try { const list = audTracks(await aud('/tracks/trending', { time: 'week', limit: 30 })); const el = $('#homeTrending'); if (el) el.innerHTML = `<div class="section-head"><h2>Trending this week</h2><button data-a="tab" data-tab="explore">See all</button></div>${rowsHTML(list.slice(0, 8), 'Trending this week')}`; }
    catch { const el = $('#homeTrending'); if (el) el.querySelector('.spinner')?.replaceWith(Object.assign(document.createElement('p'), { className: 'muted', textContent: 'Couldn’t load trending music. Pull down later or check your connection.' })); }
  } };
};

const GENRES = ['All', 'Electronic', 'Hip-Hop/Rap', 'Lo-Fi', 'Pop', 'R&B/Soul', 'Alternative', 'Rock', 'House', 'Ambient', 'Jazz', 'Acoustic', 'Latin', 'Dancehall', 'Techno', 'Trap', 'Classical', 'Folk', 'Country', 'Reggae', 'Soundtrack', 'Funk', 'Blues', 'World', 'Metal'];
V.explore = async () => {
  const ex = S.explore;
  let html = `<div class="view">
    <form class="search" id="exForm" role="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="exQ" type="search" placeholder="Songs, artists, playlists" value="${esc(ex.q)}" enterkeyhint="search" autocomplete="off"></form>`;
  if (!online()) return { title: 'Explore', html: html + `<div class="empty">${I.note}<p>You’re offline. Explore needs the internet.<br>Your library and saved songs still play.</p><button class="btn" data-a="tab" data-tab="library">Open library</button></div></div>` };
  if (ex.q) {
    html += `<div class="seg" role="tablist">${[['tracks', 'Songs'], ['previews', 'Big artists'], ['playlists', 'Playlists'], ['artists', 'Artists']].map(([m, l]) => `<button data-a="exMode" data-m="${m}" class="${ex.mode === m ? 'on' : ''}">${l}</button>`).join('')}</div><div id="exRes"><div class="spinner"></div></div>`;
  } else {
    html += `<div class="chips">${GENRES.map(g => `<button class="chip ${ex.genre === g ? 'on' : ''}" data-a="genre" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      <div class="section"><div class="section-head"><h2>Browse by mood</h2><button data-a="newMoodPl">Make a mood playlist</button></div>${moodCards(MOODS)}</div>
      <div class="section" id="exNew"><div class="section-head"><h2>${ex.genre === 'All' ? 'New and rising' : 'New in ' + esc(ex.genre)}</h2></div><div class="spinner"></div></div>
      <div class="section"><div class="section-head"><h2>Trending playlists</h2></div><div class="shelf" id="exPl"><div class="spinner"></div></div></div>
      <div class="section" id="exTr"><div class="section-head"><h2>${ex.genre === 'All' ? 'Top songs this week' : esc(ex.genre) + ' this week'}</h2></div><div class="spinner"></div></div>`;
  }
  html += `<p class="credit">Powered by <a href="https://audius.co" target="_blank" rel="noopener">Audius</a>, music shared by the artists themselves.</p></div>`;
  return { title: 'Explore', html, after: async () => {
    $('#exForm').addEventListener('submit', e => { e.preventDefault(); ex.q = $('#exQ').value.trim(); ex.mode = 'tracks'; $('#exQ').blur(); render(); });
    $('#exQ').addEventListener('search', () => { if (!$('#exQ').value) { ex.q = ''; render(); } });
    try {
      if (ex.q) {
        const el = $('#exRes');
        if (ex.mode === 'tracks') { const list = audTracks(await aud('/tracks/search', { query: ex.q, limit: 40 })); const own = libTracks().filter(t => t.src === 'local' && (t.title + ' ' + t.artist + ' ' + t.album).toLowerCase().includes(ex.q.toLowerCase())); el.innerHTML = (own.length ? `<div class="section"><div class="section-head"><h2>In your files</h2></div>${rowsHTML(own, 'Search')}</div>` : '') + (list.length ? rowsHTML(list, `“${ex.q}”`) : `<div class="empty">No songs found for “${esc(ex.q)}”.</div>`); }
        else if (ex.mode === 'previews') { const list = await itunes(ex.q, 40); el.innerHTML = list.length ? `<p class="muted small">30-second previews from Apple. Tap ••• to buy a song you want to keep and add the file to Tonebox.</p>${previewRows(list, `“${ex.q}” previews`)}` : `<div class="empty">No previews found for “${esc(ex.q)}”.</div>`; }
        else if (ex.mode === 'playlists') { const pls = (await aud('/playlists/search', { query: ex.q, limit: 30 })).filter(p => !p.is_private); el.innerHTML = pls.length ? `<div class="grid">${pls.map(p => cardHTML('apl', { id: p.id }, artBox(p.artwork?.['480x480'], p.playlist_name, ''), p.playlist_name, (p.is_album ? 'Album · ' : '') + (p.user?.name || ''))).join('')}</div>` : '<div class="empty">No playlists found.</div>'; }
        else { const us = await aud('/users/search', { query: ex.q, limit: 30 }); el.innerHTML = us.length ? `<div class="grid">${us.map(u => cardHTML('artist', { id: u.id }, artBox(u.profile_picture?.['480x480'] || u.profile_picture?.['150x150'], u.name, '', true), u.name, `${(u.follower_count || 0).toLocaleString()} followers`)).join('')}</div>` : '<div class="empty">No artists found.</div>'; }
        markRows(); return;
      }
      const genre = ex.genre === 'All' ? '' : ex.genre;
      freshPicks(genre).then(l => { const el = $('#exNew'); if (el) el.querySelector('.spinner').outerHTML = l.length ? rowsHTML(l.slice(0, 10), 'New and rising') : '<p class="muted">Nothing new right now.</p>'; markRows(); }).catch(() => { const el = $('#exNew'); if (el) el.remove(); });
      const [tr, pl] = await Promise.allSettled([aud('/tracks/trending', { time: 'week', genre, limit: 50 }), aud('/playlists/trending', { time: 'week', limit: 20 })]);
      const plEl = $('#exPl'); if (plEl) plEl.innerHTML = pl.status === 'fulfilled' ? pl.value.filter(p => !p.is_private).map(p => cardHTML('apl', { id: p.id }, artBox(p.artwork?.['480x480'], p.playlist_name, ''), p.playlist_name, p.user?.name || '')).join('') : '<p class="muted">Couldn’t load playlists.</p>';
      const trEl = $('#exTr'); if (trEl) { const list = tr.status === 'fulfilled' ? audTracks(tr.value) : []; trEl.querySelector('.spinner').outerHTML = list.length ? playButtons(list, ex.genre + ' trending') + rowsHTML(list, ex.genre === 'All' ? 'Trending' : ex.genre + ' trending') : '<p class="muted">Couldn’t load songs right now. Try again in a moment.</p>'; }
      markRows();
    } catch (e) { console.warn(e); const el = $('#exRes') || $('#exTr'); if (el) el.innerHTML = '<p class="muted">Couldn’t reach the music catalog. Check your connection and try again.</p>'; }
  } };
};
V.apl = async ({ id }) => {
  let html = `<div class="view"><div class="spinner"></div></div>`;
  return { title: 'Playlist', html, after: async () => {
    try {
      const [p] = await aud('/playlists/' + encodeURIComponent(id)); const list = audTracks(await aud('/playlists/' + encodeURIComponent(id) + '/tracks'));
      const total = list.reduce((s, t) => s + (t.duration || 0), 0);
      $('#main .view').innerHTML = `<div class="hero">${artBox(p.artwork?.['480x480'], p.playlist_name, '')}<h2>${esc(p.playlist_name)}</h2><p><button class="link" style="display:inline;color:var(--accent);font-size:15px" data-a="artist" data-id="${esc(p.user?.id)}">${esc(p.user?.name || '')}</button> · ${list.length} songs · ${fmt(total)}</p></div>
        ${playButtons(list, p.playlist_name)}<div class="btn-row"><button class="btn" data-a="saveApl" data-id="${esc(id)}">${I.add} Copy to my playlists</button><button class="btn" data-a="dlCtx" data-k="${ctxKey(list.map(t => t.id), '')}">${I.dl} Save offline</button></div>${rowsHTML(list, p.playlist_name)}`;
      S.aplCache = { id, name: p.playlist_name, ids: list.map(t => t.id) };
      markRows();
    } catch { $('#main .view').innerHTML = '<div class="empty">Couldn’t load this playlist.</div>'; }
  } };
};
V.artist = async ({ id, name }) => {
  if (!id) { // local artist
    const list = libTracks().filter(t => t.artist === name || t.albumArtist === name);
    const albums = albumsOf(list);
    return { title: name, html: `<div class="view"><div class="hero">${artBox('', name, '', true)}<h2>${esc(name)}</h2><p>${list.length} songs</p></div>${playButtons(list, name)}${albums.length ? `<div class="section"><div class="section-head"><h2>Albums</h2></div><div class="shelf">${albums.map(albumCard).join('')}</div></div>` : ''}<div class="section"><div class="section-head"><h2>Songs</h2></div>${rowsHTML(list, name)}</div></div>` };
  }
  return { title: 'Artist', html: `<div class="view"><div class="spinner"></div></div>`, after: async () => {
    try {
      const [u, tr, pl] = await Promise.all([aud('/users/' + encodeURIComponent(id)), aud('/users/' + encodeURIComponent(id) + '/tracks', { limit: 50, sort: 'plays' }).catch(() => []), aud('/users/' + encodeURIComponent(id) + '/playlists', { limit: 20 }).catch(() => [])]);
      const list = audTracks(tr); $('#viewTitle').textContent = u.name;
      S.artistCache = { id: String(u.id), name: u.name, pic: u.profile_picture?.['150x150'] || '' };
      const fol = S.follows.has(String(u.id));
      $('#main .view').innerHTML = `<div class="hero">${artBox(u.profile_picture?.['480x480'], u.name, '', true)}<h2>${esc(u.name)}</h2><p>${(u.follower_count || 0).toLocaleString()} followers · ${(u.track_count || list.length)} songs</p><button class="btn ${fol ? '' : 'primary'}" id="folBtn" data-a="follow">${fol ? 'Following' : 'Follow'}</button></div>
        ${playButtons(list, u.name)}${(pl || []).length ? `<div class="section"><div class="section-head"><h2>Playlists and albums</h2></div><div class="shelf">${pl.filter(p => !p.is_private).map(p => cardHTML('apl', { id: p.id }, artBox(p.artwork?.['480x480'], p.playlist_name, ''), p.playlist_name, p.is_album ? 'Album' : 'Playlist')).join('')}</div></div>` : ''}
        <div class="section"><div class="section-head"><h2>Popular</h2></div>${rowsHTML(list, u.name)}</div>${u.bio ? `<p class="muted small">${esc(u.bio)}</p>` : ''}`;
      markRows();
    } catch { $('#main .view').innerHTML = '<div class="empty">Couldn’t load this artist.</div>'; }
  } };
};

const RADIO_TAGS = ['Top', 'Pop', 'Jazz', 'Classical', 'Hip-hop', 'Rock', 'Lounge', 'Electronic', 'Chillout', 'News', 'Talk', 'Country', 'Latin', 'Arabic', 'Reggae', 'Soul', 'Ambient', '80s', '90s'];
V.radio = async () => {
  const r = S.radio, favs = [...S.stations.values()];
  let html = `<div class="view"><form class="search" id="rForm" role="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="rQ" type="search" placeholder="Search stations" value="${esc(r.q)}" enterkeyhint="search" autocomplete="off"></form>`;
  if (favs.length) html += `<div class="section"><div class="section-head"><h2>Your stations</h2></div>${stationRows(favs)}</div>`;
  if (!online()) return { title: 'Radio', html: html + `<div class="empty">${I.radio}<p>Radio needs the internet.</p></div></div>` };
  html += `<div class="chips">${RADIO_TAGS.map(t => `<button class="chip ${!r.q && r.tag === t ? 'on' : ''}" data-a="rtag" data-g="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="section" id="rList"><div class="spinner"></div></div><p class="credit">Station list from <a href="https://www.radio-browser.info" target="_blank" rel="noopener">Radio Browser</a>. Stations are run by their owners and some play their own ads.</p></div>`;
  return { title: 'Radio', html, after: async () => {
    $('#rForm').addEventListener('submit', e => { e.preventDefault(); r.q = $('#rQ').value.trim(); $('#rQ').blur(); render(); });
    $('#rQ').addEventListener('search', () => { if (!$('#rQ').value) { r.q = ''; render(); } });
    try {
      const q = r.q ? `/stations/search?name=${encodeURIComponent(r.q)}&limit=80&hidebroken=true&order=clickcount&reverse=true`
        : r.tag === 'Top' ? '/stations/topclick/120' : `/stations/bytag/${encodeURIComponent(r.tag.toLowerCase())}?limit=80&hidebroken=true&order=clickcount&reverse=true`;
      const seen = new Set(); const list = (await radioApi(q)).filter(okStation).filter(s => { const k = s.name.trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60).map(fromStation);
      list.forEach(s => S.cat.set(s.id, s));
      $('#rList').innerHTML = list.length ? `<div class="section-head"><h2>${r.q ? 'Stations' : r.tag === 'Top' ? 'Popular stations' : esc(r.tag)}</h2></div>${stationRows(list)}` : '<div class="empty">No stations found.</div>';
      markRows();
    } catch { $('#rList').innerHTML = '<p class="muted">Couldn’t load stations right now.</p>'; }
  } };
};
function stationRows(list) {
  return `<div class="list">${list.map(s => `<div class="row ${S.current?.id === s.id ? 'playing' : ''}" data-id="${esc(s.id)}"><button class="row-main" data-a="playStation" data-id="${esc(s.id)}">${artHTML(s, 'md')}<span class="txt"><b>${esc(s.title)}</b><small>${esc(s.artist)}${s.bitrate ? ` · ${s.bitrate} kbps` : ''}</small></span></button><button class="icon-btn love ${S.stations.has(s.id) ? 'on' : ''}" data-a="favStation" data-id="${esc(s.id)}" aria-label="Save station">${S.stations.has(s.id) ? I.heartFill : I.heart}</button></div>`).join('')}</div>`;
}

V.library = async () => {
  const lib = libTracks(); const pls = [...S.playlists.values()].sort((a, b) => b.createdAt - a.createdAt);
  const nav = [['playlists', I.list, 'Playlists', pls.length], ['artists', I.user, 'Artists', new Set(lib.map(t => t.albumArtist || t.artist)).size], ['albums', I.disc, 'Albums', albumsOf(lib).length], ['songs', I.note, 'Songs', lib.length], ['loved', I.heart, 'Loved', lib.filter(t => t.loved).length], ['downloads', I.dl, 'Saved offline', lib.filter(t => S.offline.has(t.id)).length], ['following', I.user, 'Following', S.follows.size], ['soundcloud', I.note, 'SoundCloud', S.sc.size]];
  const recent = lib.slice().sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)).slice(0, 10);
  const html = `<div class="view"><div class="list">${nav.map(([v, ic, label, n]) => `<button class="row nav-row" data-a="nav" data-v="${v}">${ic}<span class="txt"><b>${label}</b></span><span class="dur">${n}</span>${I.chev}</button>`).join('')}</div>
    <div class="btn-row"><button class="btn" data-a="import">${I.folder} Add music files</button><button class="btn" data-a="newPlaylist">${I.plus} New playlist</button><button class="btn" data-a="newMoodPl">${I.spark} Mood playlist</button><button class="btn" data-a="appleImport">${I.note} Import Apple Music</button></div>
    ${recent.length ? `<div class="section"><div class="section-head"><h2>Recently added</h2></div>${rowsHTML(recent, 'Recently added')}</div>` : `<div class="empty">${I.note}<p>Your library is empty. Love a song or save it for offline from Explore, or add music files from your phone.</p></div>`}</div>`;
  return { title: 'Library', html };
};
const SORTS = { recent: ['Recently added', (a, b) => (b.addedAt || 0) - (a.addedAt || 0)], title: ['Title', (a, b) => a.title.localeCompare(b.title)], artist: ['Artist', (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title)], plays: ['Most played', (a, b) => (b.plays || 0) - (a.plays || 0)] };
function songsView(title, list, emptyMsg) {
  const sk = S.sort || 'recent'; list = list.slice().sort(SORTS[sk][1]);
  return { title, html: `<div class="view">${list.length ? playButtons(list, title) + `<div class="seg">${Object.entries(SORTS).map(([k, [l]]) => `<button data-a="sort" data-s="${k}" class="${sk === k ? 'on' : ''}">${l}</button>`).join('')}</div>` + rowsHTML(list, title) : `<div class="empty">${I.note}<p>${emptyMsg}</p></div>`}</div>` };
}
V.songs = async () => songsView('Songs', libTracks(), 'No songs yet.');
V.loved = async () => songsView('Loved', libTracks().filter(t => t.loved), 'Tap the heart on any song to keep it here.');
V.downloads = async () => {
  const r = songsView('Saved offline', libTracks().filter(t => S.offline.has(t.id)), 'Songs you save for offline, and files you add, play without internet.');
  if (S.dlNow || S.dl.length) r.html = r.html.replace('<div class="view">', `<div class="view"><p class="muted small">Saving ${S.dl.length + 1} song${S.dl.length ? 's' : ''}… keep Tonebox open until it finishes.</p>`);
  return r;
};
V.albums = async () => { const al = albumsOf(libTracks()).sort((a, b) => a.title.localeCompare(b.title)); return { title: 'Albums', html: `<div class="view">${al.length ? `<div class="grid">${al.map(albumCard).join('')}</div>` : `<div class="empty">${I.disc}<p>Albums appear when your songs have album tags.</p></div>`}</div>` }; };
V.album = async ({ key }) => {
  const a = albumsOf(libTracks()).find(x => x.key === key); if (!a) return { title: 'Album', html: '<div class="view"><div class="empty">This album is no longer in your library.</div></div>' };
  const list = a.tracks.sort((x, y) => (x.trackNo || 99) - (y.trackNo || 99) || x.title.localeCompare(y.title));
  return { title: a.title, html: `<div class="view"><div class="hero">${artHTML(a.art || list[0], '')}<h2>${esc(a.title)}</h2><p><button class="link" style="display:inline;color:var(--accent);font-size:15px" data-a="artistLocal" data-name="${esc(a.artist)}">${esc(a.artist)}</button> · ${list.length} songs</p></div>${playButtons(list, a.title)}${rowsHTML(list, a.title, { numbers: true })}</div>` };
};
V.artists = async () => {
  const m = new Map(); libTracks().forEach(t => { const n = t.albumArtist || t.artist; const x = m.get(n) || { name: n, n: 0, t, aid: t.src === 'audius' ? t.artistId : null }; x.n++; m.set(n, x); });
  const list = [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { title: 'Artists', html: `<div class="view">${list.length ? `<div class="list">${list.map(x => `<button class="row nav-row" data-a="${x.aid && !libTracks().some(t => t.src === 'local' && t.artist === x.name) ? 'artist' : 'artistLocal'}" data-id="${esc(x.aid || '')}" data-name="${esc(x.name)}">${artBox('', x.name, 'md', true)}<span class="txt"><b>${esc(x.name)}</b><small>${x.n} song${x.n > 1 ? 's' : ''}</small></span>${I.chev}</button>`).join('')}</div>` : `<div class="empty">${I.user}<p>No artists yet.</p></div>`}</div>` };
};
V.playlists = async () => {
  const pls = [...S.playlists.values()].sort((a, b) => b.createdAt - a.createdAt);
  return { title: 'Playlists', html: `<div class="view"><div class="list"><button class="row nav-row" data-a="newPlaylist">${I.plus}<span class="txt"><b>New playlist</b></span></button>${pls.map(p => { const first = getT(p.ids.find(id => getT(id))); return `<button class="row nav-row" data-a="nav" data-v="playlist" data-id="${esc(p.id)}">${first ? artHTML(first, 'md') : artBox('', p.name, 'md')}<span class="txt"><b>${esc(p.name)}</b><small>${p.smart ? 'Mood mix · ' : ''}${p.ids.length} song${p.ids.length === 1 ? '' : 's'}</small></span>${I.chev}</button>`; }).join('')}</div><button class="btn" data-a="newMoodPl">${I.spark} New mood playlist</button></div>` };
};
V.playlist = async ({ id }) => {
  const p = S.playlists.get(id); if (!p) return { title: 'Playlist', html: '<div class="view"><div class="empty">This playlist was deleted.</div></div>' };
  if (p.smart && online() && Date.now() - (p.smart.updatedAt || 0) > 12 * 3600e3 && !p._refreshing) { refreshSmart(p).then(() => { if (view().id === id) render(); }); }
  const list = p.ids.map(getT).filter(Boolean); const first = list[0];
  const missing = p.ids.length - list.length;
  const smartLine = p.smart?.kind === 'foryou' ? `<p class="muted small" style="margin:0">${I.spark} Learns from your listening${p.smart.basis ? ' · ' + esc(p.smart.basis) : ''} · updated ${ago(p.smart.updatedAt)}</p>` : p.smart?.kind === 'mix' ? `<p class="muted small" style="margin:0">${I.spark} Your artists from ${esc((p.smart.from || []).slice(0, 4).join(', '))}${(p.smart.from || []).length > 4 ? ' and more' : ''}, plus artists like them · updated ${p.smart.updatedAt ? ago(p.smart.updatedAt) : 'soon'}</p>` : p.smart ? `<p class="muted small" style="margin:0">${I.spark} Auto-updating mood mix · ${esc([...(p.smart.moods || []), ...(p.smart.genres || [])].join(', '))}${p.smart.updatedAt ? ' · updated ' + ago(p.smart.updatedAt) : ''}</p>` : '';
  return { title: p.name, html: `<div class="view"><div class="hero">${first ? artHTML(first, '') : artBox('', p.name, '')}<h2>${esc(p.name)}</h2><p>${list.length} songs · ${fmt(list.reduce((s, t) => s + (t.duration || 0), 0))}</p>${smartLine}</div>
    ${list.length ? playButtons(list, p.name) : ''}<div class="btn-row"><button class="btn" data-a="dlCtx" data-k="${ctxKey(list.map(t => t.id), '')}">${I.dl} Save offline</button>${p.smart ? `<button class="btn" data-a="smartRefresh" data-id="${esc(id)}">${I.spark} New mix</button>` : ''}<button class="btn" data-a="plMenu" data-id="${esc(id)}">${I.more} Edit</button></div>
    ${list.length ? rowsHTML(list, p.name, { pl: id }) : `<div class="empty">${I.list}<p>${p.apple ? 'Finding songs from your Apple Music playlist…' : 'Add songs with the ••• button on any song.'}</p></div>`}${missing ? `<p class="muted small">${missing} song${missing > 1 ? 's are' : ' is'} no longer available.</p>` : ''}${p.apple && p.apple.some(x => !x[2]) ? `<p class="muted small">${online() ? 'Adding 30-second previews for songs that aren’t on Audius or SoundCloud…' : 'More songs from this Apple Music playlist load when you’re online.'}</p>` : ''}</div>`, after: async () => { if (p.apple && await fillApplePl(p) && view().id === id) render(); } };
};

/* ---------- moods, mixes and new releases ---------- */
const AUD_MOODS = ['Peaceful', 'Easygoing', 'Tender', 'Romantic', 'Sensual', 'Sentimental', 'Yearning', 'Melancholy', 'Sophisticated', 'Cool', 'Brooding', 'Gritty', 'Serious', 'Upbeat', 'Excited', 'Energizing', 'Empowering', 'Stirring', 'Rowdy', 'Fiery', 'Defiant', 'Aggressive'];
const MOODS = [
  { k: 'chill', label: 'Chill', moods: ['Peaceful', 'Easygoing'], hue: 190 },
  { k: 'happy', label: 'Feel good', moods: ['Upbeat', 'Excited'], hue: 45 },
  { k: 'energy', label: 'Energy', moods: ['Energizing', 'Empowering'], hue: 15 },
  { k: 'focus', label: 'Focus', moods: ['Sophisticated', 'Cool'], genres: ['Lo-Fi', 'Ambient', 'Electronic'], hue: 230 },
  { k: 'romance', label: 'Romance', moods: ['Romantic', 'Sensual', 'Tender'], hue: 335 },
  { k: 'sad', label: 'In my feelings', moods: ['Melancholy', 'Sentimental', 'Yearning'], hue: 260 },
  { k: 'workout', label: 'Workout', moods: ['Aggressive', 'Fiery', 'Defiant'], hue: 0 },
  { k: 'party', label: 'Party', moods: ['Rowdy', 'Excited'], genres: ['House', 'Electronic', 'Hip-Hop/Rap'], hue: 290 },
  { k: 'night', label: 'Late night', moods: ['Brooding', 'Gritty', 'Cool'], hue: 210 },
];
const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
const moodStyle = h => `background:linear-gradient(140deg,hsl(${h} 70% 52%),hsl(${(h + 40) % 360} 60% 30%))`;
function moodCards(list) { return `<div class="moods">${list.map(m => `<button class="mood-card" data-a="mood" data-k="${m.k}" style="${moodStyle(m.hue)}"><b>${esc(m.label)}</b></button>`).join('')}</div>`; }

async function buildMix({ moods = [], genres = [], fresh = true }) {
  const calls = [];
  const gs = genres.length ? genres.slice(0, 3) : [''];
  const ms = moods.length ? moods.slice(0, 3) : [''];
  for (const m of ms) for (const g of gs) {
    calls.push(aud('/tracks/search', { query: '', mood: m, genre: g, sort_method: 'popular', limit: 30 }).then(audTracks));
    if (fresh) calls.push(aud('/tracks/search', { query: '', mood: m, genre: g, sort_method: 'recent', limit: 80 }).then(l => audTracks(l).sort((a, b) => b.pc - a.pc).slice(0, 12)));
  }
  const res = await Promise.allSettled(calls.slice(0, 12));
  const seen = new Set(), pool = [];
  res.forEach(r => r.status === 'fulfilled' && r.value.forEach(t => { const k = (t.title + '|' + t.artist).toLowerCase(); if (!seen.has(t.id) && !seen.has(k)) { seen.add(t.id); seen.add(k); pool.push(t); } }));
  libTracks().forEach(t => { if (moods.includes(t.mood) && (!genres.length || genres.includes(t.genre)) && !seen.has(t.id)) { seen.add(t.id); pool.push(t); } });
  // keep variety: at most 2 songs per artist, then shuffle
  const per = {}; const out = shuffleArr(pool).filter(t => (per[t.artist] = (per[t.artist] || 0) + 1) <= 2);
  return out.slice(0, 60);
}
async function refreshSmart(p) {
  if (!p.smart || !online()) return;
  if (p.smart.kind === 'foryou') return refreshForYou(true);
  if (p.smart.kind === 'mix') { p._refreshing = true; try { const list = await buildArtistMix(mixWeights(p.smart), 50, new Set(), { maxArtists: 16, previewArtists: 6 }); if (list.length) { p.ids = list.map(t => t.id); p.smart.updatedAt = Date.now(); delete p._refreshing; await savePl(p); } } catch (e) { console.warn(e); } finally { delete p._refreshing; } return; }
  p._refreshing = true;
  try { let list = await buildMix(p.smart); if (S.sc.size && p.smart.sc !== false) { const sc = soundCloudPicks(await harvestSoundCloud(6).catch(() => []), Math.round(list.length * 0.4)); const out = []; list.forEach((t, i) => { out.push(t); if (i % 2 === 1 && sc.length) out.push(sc.shift()); }); list = out.concat(sc); } if (list.length) { p.ids = list.map(t => t.id); p.smart.updatedAt = Date.now(); delete p._refreshing; await savePl(p); } }
  catch (e) { console.warn(e); } finally { delete p._refreshing; }
}
async function refreshAllSmart() { for (const p of S.playlists.values()) if (p.smart && Date.now() - (p.smart.updatedAt || 0) > 12 * 3600e3) await refreshSmart(p); }

const saveFollows = () => DB.put('meta', 'follows', [...S.follows.values()]).catch(() => { });
async function followNew(force) {
  if (!S.follows.size || !online()) return [];
  if (!force && S.newCache && Date.now() - S.newCache.at < 15 * 60000) return S.newCache.list;
  const since = Date.now() - 60 * 86400e3;
  const res = await Promise.allSettled([...S.follows.values()].slice(0, 30).map(a => aud('/users/' + encodeURIComponent(a.id) + '/tracks', { sort: 'date', limit: 6 })));
  const list = res.flatMap(r => r.status === 'fulfilled' ? audTracks(r.value) : []).filter(t => Date.parse(t.released) > since).sort((a, b) => Date.parse(b.released) - Date.parse(a.released));
  S.newCache = { at: Date.now(), list }; return list;
}
async function freshPicks(genre) {
  const [rising, recent] = await Promise.allSettled([genre ? Promise.resolve([]) : aud('/tracks/trending/underground', { limit: 30 }), aud('/tracks/search', { query: '', genre: genre || '', sort_method: 'recent', limit: 100 })]);
  const a = rising.status === 'fulfilled' ? audTracks(rising.value) : [];
  const b = recent.status === 'fulfilled' ? audTracks(recent.value).filter(t => t.pc >= 3).sort((x, y) => y.pc - x.pc).slice(0, 25) : [];
  const seen = new Set(); return [...a, ...b].filter(t => !seen.has(t.id) && seen.add(t.id));
}

V.mood = async ({ k }) => {
  const m = MOODS.find(x => x.k === k) || MOODS[0];
  return { title: m.label, html: `<div class="view"><div class="mood-hero" style="${moodStyle(m.hue)}"><span class="eyebrow">Mood mix</span><h2>${esc(m.label)}</h2><p>${esc(m.moods.join(' · '))}${m.genres ? ' · ' + esc(m.genres.join(', ')) : ''}</p></div><div id="mixBody"><div class="spinner"></div></div></div>`, after: async () => {
    if (!online()) { $('#mixBody').innerHTML = '<div class="empty">Mood mixes need the internet. Save one as a playlist and download it for offline.</div>'; return; }
    try {
      const list = await buildMix({ moods: m.moods, genres: m.genres || [], fresh: true });
      S.mixCache = { name: m.label, smart: { moods: m.moods, genres: m.genres || [], fresh: true }, ids: list.map(t => t.id) };
      $('#mixBody').innerHTML = list.length ? `${playButtons(list, m.label + ' mix')}<div class="btn-row" style="margin-top:10px"><button class="btn" data-a="saveMix">${I.add} Save as auto-updating playlist</button><button class="btn" data-a="remix">${I.spark} New mix</button></div><div style="margin-top:14px">${rowsHTML(list, m.label + ' mix')}</div>` : '<div class="empty">No songs found for this mood right now.</div>';
      markRows();
    } catch { $('#mixBody').innerHTML = '<div class="empty">Couldn’t build this mix. Check your connection.</div>'; }
  } };
};
V.following = async () => {
  const list = [...S.follows.values()];
  return { title: 'Following', html: `<div class="view">${list.length ? `<div class="list">${list.map(a => `<button class="row nav-row" data-a="artist" data-id="${esc(a.id)}">${artBox(online() ? a.pic : '', a.name, 'md', true)}<span class="txt"><b>${esc(a.name)}</b></span>${I.chev}</button>`).join('')}</div><div class="section"><div class="section-head"><h2>Latest releases</h2></div><div id="fnew"><div class="spinner"></div></div></div>` : `<div class="empty">${I.user}<p>Follow artists from their page in Explore. Their new releases show up on Home.</p></div>`}</div>`, after: async () => {
    const el = $('#fnew'); if (!el) return; try { const l = await followNew(true); el.innerHTML = l.length ? rowsHTML(l, 'New from artists you follow') : '<p class="muted">Nothing new in the last two months.</p>'; markRows(); } catch { el.innerHTML = '<p class="muted">Couldn’t check for new releases.</p>'; }
  } };
};
function moodBuilder() {
  const sel = { moods: new Set(), genres: new Set() };
  openSheet(`<form id="mbForm"><p class="sheet-title">New mood playlist</p>
    <label class="help" for="mbName">Name</label><input class="field" id="mbName" placeholder="Sunday morning" maxlength="60" autocomplete="off">
    <p class="help" style="margin:0 0 8px">Moods (pick up to 3)</p><div class="wrap-chips" id="mbMoods">${AUD_MOODS.map(m => `<button type="button" class="chip" data-m="${m}">${m}</button>`).join('')}</div>
    <p class="help" style="margin:14px 0 8px">Genres (optional, up to 3)</p><div class="wrap-chips" id="mbGenres">${GENRES.slice(1).map(g => `<button type="button" class="chip" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="mbFresh" checked> Include new releases</label>
    <p class="help">Tonebox picks fresh songs for this playlist every time you open it after 12 hours, so it keeps changing.</p>
    <div class="btn-row"><button type="button" class="btn" data-a="closeSheet">Cancel</button><button class="btn primary" id="mbGo">Create</button></div></form>`);
  const tog = (box, set, attr) => box.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; e.stopPropagation(); const v = b.dataset[attr]; if (set.has(v)) set.delete(v); else { if (set.size >= 3) return toast('Pick up to 3.'); set.add(v); } b.classList.toggle('on', set.has(v)); });
  tog($('#mbMoods'), sel.moods, 'm'); tog($('#mbGenres'), sel.genres, 'g');
  $('#mbForm').onsubmit = async e => {
    e.preventDefault();
    if (!sel.moods.size && !sel.genres.size) return toast('Pick at least one mood or genre.');
    if (!online()) return toast('Connect to the internet to build a mix.');
    const name = $('#mbName').value.trim() || [...sel.moods, ...sel.genres].slice(0, 2).join(' & ') + ' mix';
    const smart = { moods: [...sel.moods], genres: [...sel.genres], fresh: $('#mbFresh').checked, updatedAt: 0 };
    $('#mbGo').textContent = 'Building…'; $('#mbGo').disabled = true;
    const p = await newPlaylist(name, [], { smart }); await refreshSmart(p); closeSheet();
    toast(p.ids.length ? `Created “${name}” with ${p.ids.length} songs.` : `Created “${name}”. No songs matched yet.`); go({ v: 'playlist', id: p.id });
  };
}

/* ---------- taste profile and the For You station ---------- */
// Every play, finish, skip, love, save and playlist add nudges a score for that song's artist, genre and mood.
// Scores fade by 3% a day so recent listening counts more. All of this stays on the phone.
const T = { artists: {}, genres: {}, moods: {}, heard: {}, skipped: {}, events: 0, at: Date.now() };
async function loadTaste() { const t = await DB.get('meta', 'taste'); if (t) Object.assign(T, t); decayTaste(); }
let tasteTimer;
const saveTaste = () => { clearTimeout(tasteTimer); tasteTimer = setTimeout(() => DB.put('meta', 'taste', T).catch(() => { }), 800); };
function decayTaste() {
  const days = (Date.now() - (T.at || Date.now())) / 86400e3; if (days < 0.25) return;
  const f = Math.pow(0.97, days);
  for (const m of [T.artists, T.genres, T.moods]) for (const k in m) { if (typeof m[k] === 'object') { m[k].w *= f; if (Math.abs(m[k].w) < 0.05) delete m[k]; } else { m[k] *= f; if (Math.abs(m[k]) < 0.05) delete m[k]; } }
  const cut = Date.now() - 30 * 86400e3; for (const k in T.heard) if (T.heard[k] < cut) delete T.heard[k];
  for (const k in T.skipped) if (T.skipped[k] < cut) delete T.skipped[k];
  T.at = Date.now();
}
function learn(t, w, why) {
  if (!t || t.src === 'radio') return;
  const ak = t.artistId ? 'a:' + t.artistId : 'n:' + t.artist;
  const a = T.artists[ak] || (T.artists[ak] = { name: t.artist, id: t.artistId || null, w: 0 }); a.w = Math.max(-6, Math.min(60, a.w + w));
  if (t.genre) T.genres[t.genre] = Math.max(-6, Math.min(60, (T.genres[t.genre] || 0) + w * 0.6));
  if (t.mood) T.moods[t.mood] = Math.max(-6, Math.min(60, (T.moods[t.mood] || 0) + w * 0.5));
  if (why === 'play') T.heard[t.id] = Date.now();
  if (why === 'skip') T.skipped[t.id] = Date.now();
  T.events++; saveTaste();
}
const topOf = (obj, n, val = v => v) => Object.entries(obj).map(([k, v]) => [k, val(v), v]).filter(x => x[1] > 0.3).sort((a, b) => b[1] - a[1]).slice(0, n);
const tasteReady = () => T.events >= 3 || Object.keys(T.genres).length > 0;
function tasteSummary() {
  const a = topOf(T.artists, 3, v => v.w).map(x => x[2].name), g = topOf(T.genres, 3).map(x => x[0]);
  return [...g, ...a].slice(0, 4).join(', ');
}
async function buildForYou(count = 50, exclude = new Set()) {
  decayTaste();
  const artists = topOf(T.artists, 6, v => v.w).filter(x => x[2].id);
  const genres = topOf(T.genres, 3), moods = topOf(T.moods, 2);
  const calls = [];
  // 1) artists you play most
  artists.forEach(([, , a]) => calls.push(aud('/users/' + encodeURIComponent(a.id) + '/tracks', { sort: 'plays', limit: 15 }).then(l => ({ src: 'fav', l }))));
  // 2) artists similar to them (discovery)
  artists.slice(0, 3).forEach(([, , a]) => calls.push(aud('/users/' + encodeURIComponent(a.id) + '/related', { limit: 6 }).then(async us => {
    const picks = shuffleArr(us || []).slice(0, 3);
    const r = await Promise.allSettled(picks.map(u => aud('/users/' + encodeURIComponent(u.id) + '/tracks', { sort: 'plays', limit: 6 })));
    return { src: 'new', l: r.flatMap(x => x.status === 'fulfilled' ? x.value : []) };
  })));
  // 3) your genres and moods, popular and fresh
  genres.forEach(([g]) => {
    calls.push(aud('/tracks/trending', { genre: g, time: 'month', limit: 25 }).then(l => ({ src: 'genre', l })));
    const m = moods.length ? moods[Math.floor(Math.random() * moods.length)][0] : '';
    calls.push(aud('/tracks/search', { query: '', genre: g, mood: m, sort_method: 'recent', limit: 60 }).then(l => ({ src: 'fresh', l: l.filter(t => (t.play_count || 0) >= 3) })));
  });
  if (!calls.length) calls.push(aud('/tracks/trending', { time: 'week', limit: 50 }).then(l => ({ src: 'genre', l })));
  const res = await Promise.allSettled(calls);
  const seen = new Set(exclude), scored = [];
  const lovedIds = new Set(libTracks().filter(t => t.loved).map(t => t.id));
  for (const r of res) {
    if (r.status !== 'fulfilled') continue;
    for (const t of audTracks(r.value.l)) {
      const key = (t.title + '|' + t.artist).toLowerCase();
      if (seen.has(t.id) || seen.has(key) || T.skipped[t.id]) continue; seen.add(t.id); seen.add(key);
      const aw = T.artists['a:' + t.artistId]?.w || 0;
      if (aw < -2) continue;
      let s = aw * 0.6 + (T.genres[t.genre] || 0) * 0.5 + (T.moods[t.mood] || 0) * 0.4;
      s += { fav: 2, new: 3, genre: 1, fresh: 1.5 }[r.value.src] || 0;   // reward discovery a little
      s += Math.log10(1 + (t.pc || 0)) * 0.6;
      if (T.heard[t.id]) s -= (Date.now() - T.heard[t.id] < 3 * 86400e3) ? 8 : 2; // avoid repeats from the last few days
      if (lovedIds.has(t.id)) s += 3;
      s += Math.random() * 4; // keep it changing
      scored.push([s, t]);
    }
  }
  scored.sort((a, b) => b[0] - a[0]);
  const per = {}, out = [];
  for (const [, t] of scored) { if ((per[t.artist] = (per[t.artist] || 0) + 1) > 3) continue; out.push(t); if (out.length >= count) break; }
  // spread artists out so the same name never plays twice in a row
  for (let i = 1; i < out.length; i++) if (out[i].artist === out[i - 1].artist) { const j = out.findIndex((x, k) => k > i && x.artist !== out[i - 1].artist); if (j > 0) [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const FY_NAME = 'For you';
function forYouPl() { return [...S.playlists.values()].find(p => p.smart?.kind === 'foryou'); }
async function refreshForYou(force) {
  if (!online() || !tasteReady()) return null;
  let p = forYouPl();
  if (p && !force && Date.now() - (p.smart.updatedAt || 0) < 6 * 3600e3) return p;
  if (S._fyBusy) return p; S._fyBusy = true;
  try {
    let list = await buildForYou(G.artists.size ? 18 : 50);
    if (G.artists.size) { try { const fam = await buildArtistMix(tasteWeights(), 40, new Set(list.map(t => t.id)), { maxArtists: 14, previewArtists: 5 }); const mixed = []; let k = 0; fam.forEach((t, i) => { mixed.push(t); if (i % 2 === 1 && k < list.length) mixed.push(list[k++]); }); list = mixed.concat(list.slice(k)); } catch (e) { console.warn(e); } }
    else try { const scPool = await harvestSoundCloud(); const picks = soundCloudPicks(scPool, Math.round(list.length * 0.4)); if (picks.length) { const mixed = []; let k = 0; list.forEach((t, i) => { mixed.push(t); if (i % 2 === 1 && k < picks.length) mixed.push(picks[k++]); }); while (k < picks.length) mixed.push(picks[k++]); list = mixed; } } catch (e) { console.warn(e); }
    if (list.length) {
      if (!p) p = await newPlaylist(FY_NAME, [], { smart: { kind: 'foryou', updatedAt: 0 } });
      p.ids = list.map(t => t.id); p.smart.updatedAt = Date.now(); p.smart.basis = tasteSummary(); await savePl(p);
    }
  } catch (e) { console.warn(e); } finally { S._fyBusy = false; }
  return p;
}
// endless station: when For You is nearly finished, add more songs to the queue
async function topUpStation() {
  if (await topUpArtistStation()) return;
  if (S.ctxName !== FY_NAME || S._topUp || !online() || S.qi < S.queue.length - 3) return;
  S._topUp = true;
  try { const more = await buildForYou(14, new Set(S.queue)); const sc = soundCloudPicks((await harvestSoundCloud()).filter(t => !S.queue.includes(t.id)), 6); more.forEach((t, i) => { S.queue.push(t.id); if (i % 2 === 1 && sc.length) S.queue.push(sc.shift().id); }); } catch { } finally { S._topUp = false; }
}
function tasteSheet() {
  const a = topOf(T.artists, 8, v => v.w), g = topOf(T.genres, 8), m = topOf(T.moods, 6);
  const bar = (k, v, max) => `<div class="kv"><span>${esc(k)}</span><span class="meter"><i style="width:${Math.round(v / max * 100)}%"></i></span></div>`;
  const block = (title, rows, label) => rows.length ? `<p class="help" style="margin:14px 0 2px"><b>${title}</b></p>${rows.map(r => bar(label(r), r[1], rows[0][1])).join('')}` : '';
  openSheet(`<p class="sheet-title">Your taste</p><p class="help">Tonebox learns from what you play to the end, skip, love, save and add to playlists. Recent listening counts most. This stays on your phone.</p>
    ${tasteReady() ? block('Artists', a, r => r[2].name) + block('Genres', g, r => r[0]) + block('Moods', m, r => r[0]) : '<p class="help">Not enough listening yet. Play a few songs, or tell Tonebox what you like.</p>'}
    <div class="btn-row" style="margin-top:16px"><button class="btn" data-a="tastePick">Pick genres I like</button><button class="btn danger" data-a="tasteReset">Start over</button></div>`);
}
function tastePick() {
  const sel = new Set(topOf(T.genres, 10).map(x => x[0]));
  openSheet(`<p class="sheet-title">What do you like?</p><p class="help">Pick a few genres to get your For You station started. Your listening takes over from there.</p><div class="wrap-chips" id="tpG">${GENRES.slice(1).map(g => `<button type="button" class="chip ${sel.has(g) ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div><div class="btn-row" style="margin-top:16px"><button class="btn" data-a="closeSheet">Cancel</button><button class="btn primary" id="tpGo">Build my station</button></div>`);
  $('#tpG').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; e.stopPropagation(); const g = b.dataset.g; sel.has(g) ? sel.delete(g) : sel.add(g); b.classList.toggle('on', sel.has(g)); });
  $('#tpGo').onclick = async () => {
    if (!sel.size) return toast('Pick at least one genre.');
    sel.forEach(g => { T.genres[g] = Math.max(T.genres[g] || 0, 5); }); T.events = Math.max(T.events, 3); saveTaste();
    $('#tpGo').textContent = 'Building…'; $('#tpGo').disabled = true;
    const p = await refreshForYou(true); closeSheet();
    if (p) go({ v: 'playlist', id: p.id }); else toast('Couldn’t build the station. Check your connection.');
  };
}

/* ---------- synced lyrics (LRCLIB, community-made, free) ---------- */
const LRC = 'https://lrclib.net/api';
const LY = { mem: new Map(), forId: null, lines: [], plain: '', state: 'idle', idx: -1, show: false };
function lyricQuery(t) {
  let title = t.title || '', artist = t.artist || '';
  const m = title.match(/^(.+?)\s+[-–—]\s+(.+)$/); if (m && t.src === 'audius') { artist = m[1]; title = m[2]; }
  title = title.replace(/\s*[([][^)\]]*(feat|ft\.|prod|remix|edit|official|lyric|video|audio|version|mix|remaster)[^)\]]*[)\]]/ig, '').replace(/\s+(feat|ft)\.?\s.+$/i, '').trim();
  artist = artist.split(/\s*(?:,|&|\bx\b|\bfeat\.?|\bft\.?)\s*/i)[0].trim();
  return { title, artist };
}
function parseLRC(s) {
  return s.split(/\r?\n/).flatMap(l => { const tags = [...l.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)]; const text = l.replace(/\[[^\]]*\]/g, '').trim(); return tags.map(m => ({ t: +m[1] * 60 + parseFloat(m[2].replace(':', '.')), text })); }).sort((a, b) => a.t - b.t);
}
async function getLyrics(t) {
  const key = 'lyr:' + t.id;
  if (LY.mem.has(key)) return LY.mem.get(key);
  const stored = await DB.get('meta', key);
  if (stored && !(stored.none && Date.now() - stored.at > 7 * 86400e3)) { LY.mem.set(key, stored); return stored; }
  if (!online()) return stored || { none: true, offline: true };
  const q = lyricQuery(t); let rec = null;
  try {
    const u = `${LRC}/get?artist_name=${encodeURIComponent(q.artist)}&track_name=${encodeURIComponent(q.title)}${t.duration ? '&duration=' + Math.round(t.duration) : ''}`;
    const r = await fetch(u); if (r.ok) rec = await r.json();
  } catch { }
  if (!rec || (!rec.syncedLyrics && !rec.plainLyrics && !rec.instrumental)) {
    try {
      const r = await fetch(`${LRC}/search?track_name=${encodeURIComponent(q.title)}&artist_name=${encodeURIComponent(q.artist)}`);
      let list = r.ok ? await r.json() : [];
      if (!list.length) { const r2 = await fetch(`${LRC}/search?q=${encodeURIComponent(q.artist + ' ' + q.title)}`); list = r2.ok ? await r2.json() : []; }
      const d = t.duration || 0;
      list = list.filter(x => !d || !x.duration || Math.abs(x.duration - d) < 6).sort((a, b) => (!!b.syncedLyrics - !!a.syncedLyrics) || Math.abs((a.duration || 0) - d) - Math.abs((b.duration || 0) - d));
      rec = list[0] || null;
    } catch { }
  }
  const out = rec ? { synced: rec.syncedLyrics || '', plain: rec.plainLyrics || '', instrumental: !!rec.instrumental, at: Date.now() } : { none: true, at: Date.now() };
  if (out.none && !online()) return out;
  LY.mem.set(key, out); DB.put('meta', key, out).catch(() => { });
  return out;
}
async function loadLyricsFor(t) {
  if (!t || t.src === 'radio') { LY.forId = null; LY.lines = []; LY.state = 'none'; renderLyrics(); return; }
  if (LY.forId === t.id) return;
  LY.forId = t.id; LY.lines = []; LY.plain = ''; LY.idx = -1; LY.state = 'loading'; renderLyrics();
  const rec = await getLyrics(t);
  if (LY.forId !== t.id) return;
  LY.lines = rec.synced ? parseLRC(rec.synced) : [];
  LY.plain = rec.plain || '';
  LY.state = rec.instrumental ? 'instrumental' : LY.lines.length ? 'synced' : LY.plain ? 'plain' : rec.offline ? 'offline' : 'none';
  renderLyrics(); syncLyric(true);
}
function renderLyrics() {
  const el = $('#npLyrics'); if (!el) return;
  const msg = { loading: '<div class="spinner"></div>', none: '<p class="ly-msg">No lyrics found for this song.</p>', offline: '<p class="ly-msg">Lyrics load when you’re online. Saved songs keep theirs.</p>', instrumental: '<p class="ly-msg">Instrumental</p>', idle: '' }[LY.state];
  if (msg != null) { el.innerHTML = msg; return; }
  if (LY.state === 'plain') { el.innerHTML = `<p class="ly-note">These lyrics aren’t timed.</p><div class="ly-plain">${esc(LY.plain).replace(/\n/g, '<br>')}</div>`; return; }
  el.innerHTML = LY.lines.map((l, i) => `<button class="ly-line" data-a="lyrSeek" data-i="${i}">${esc(l.text) || '♪'}</button>`).join('') + '<p class="ly-credit">Lyrics from LRCLIB</p>';
}
function syncLyric(force) {
  if (!LY.lines.length || !S.current || LY.forId !== S.current.id) return;
  const c = audio.currentTime + 0.25; let i = -1;
  for (let k = 0; k < LY.lines.length; k++) { if (LY.lines[k].t <= c) i = k; else break; }
  if (i === LY.idx && !force) return;
  LY.idx = i;
  const el = $('#npLyrics');
  if (el && LY.show && !npEl.hidden) {
    $$('.ly-line', el).forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); });
    const cur = el.children[i]; if (cur && !LY.userScroll) el.scrollTo({ top: cur.offsetTop - el.clientHeight * 0.35, behavior: force ? 'auto' : 'smooth' });
  }
  if (S.carLyrics) carLine(i >= 0 ? LY.lines[i].text : '');
}
// Car and lock screen: put the current line in the title field of the system Now Playing info.
function carLine(text) {
  const t = S.current; if (!t || !('mediaSession' in navigator)) return;
  try {
    const src = artSrc(t);
    navigator.mediaSession.metadata = new MediaMetadata({ title: text || t.title, artist: text ? `${t.title} · ${t.artist}` : t.artist, album: t.album || '', artwork: src ? [{ src, sizes: '512x512', type: 'image/jpeg' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  } catch { }
}
function toggleLyrics(on = !LY.show) {
  LY.show = on; npEl.classList.toggle('lyrics-on', on); $('#btnLyrics').classList.toggle('on', on);
  if (on) { loadLyricsFor(S.current); syncLyric(true); }
}
(() => { const el = $('#npLyrics'); let tm; el.addEventListener('scroll', () => { if (!el._auto) { LY.userScroll = true; clearTimeout(tm); tm = setTimeout(() => { LY.userScroll = false; }, 3500); } }, { passive: true }); el.addEventListener('touchstart', () => { LY.userScroll = true; }, { passive: true }); })();

/* ---------- Apple Music import (from your own exported files) ---------- */
const APPLE_GENRE = { 'hip-hop/rap': 'Hip-Hop/Rap', 'hip hop': 'Hip-Hop/Rap', 'rap': 'Hip-Hop/Rap', 'r&b/soul': 'R&B/Soul', 'r&b': 'R&B/Soul', 'soul': 'R&B/Soul', 'pop': 'Pop', 'k-pop': 'Pop', 'alternative': 'Alternative', 'indie pop': 'Alternative', 'rock': 'Rock', 'hard rock': 'Rock', 'metal': 'Metal', 'electronic': 'Electronic', 'electronica': 'Electronic', 'dance': 'House', 'house': 'House', 'techno': 'Techno', 'ambient': 'Ambient', 'jazz': 'Jazz', 'classical': 'Classical', 'country': 'Country', 'latin': 'Latin', 'urbano latino': 'Latin', 'reggaeton': 'Latin', 'reggae': 'Reggae', 'dancehall': 'Dancehall', 'soundtrack': 'Soundtrack', 'singer/songwriter': 'Acoustic', 'folk': 'Folk', 'blues': 'Blues', 'funk': 'Funk', 'afrobeats': 'World', 'worldwide': 'World', 'world': 'World', 'lo-fi': 'Lo-Fi', 'trap': 'Trap', 'arabic': 'World', 'khaleeji': 'World', 'rai': 'World', 'hip-hop': 'Hip-Hop/Rap', 'drill': 'Hip-Hop/Rap', 'grime': 'Hip-Hop/Rap' };
const mapGenre = g => { if (!g) return ''; const k = g.toLowerCase().trim(); return APPLE_GENRE[k] || Object.entries(APPLE_GENRE).find(([a]) => k.includes(a))?.[1] || ''; };
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',' || c === '\t') { row.push(f); f = ''; } else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
async function readText(file) {
  const b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b);
  return new TextDecoder('utf-8').decode(b);
}
function plistValue(n) {
  if (!n) return null;
  switch (n.tagName) {
    case 'dict': { const o = {}; const kids = [...n.children]; for (let i = 0; i < kids.length; i += 2) o[kids[i].textContent] = plistValue(kids[i + 1]); return o; }
    case 'array': return [...n.children].map(plistValue);
    case 'integer': case 'real': return +n.textContent;
    case 'true': return true; case 'false': return false;
    default: return n.textContent;
  }
}
// Returns { songs: [{title, artist, album, genre, plays, skips, loved}], playlists: [{name, songs: [...]}] }
async function parseAppleFile(file) {
  const text = (await readText(file)).replace(/^\uFEFF/, ''); const head = text.trimStart()[0];
  let name = file.name.toLowerCase(); if (head === '{' || head === '[') name = 'x.json'; else if (head === '<') name = 'x.xml';
  const out = { songs: [], playlists: [] };
  if (name.endsWith('.xml') || text.trimStart().startsWith('<?xml')) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    const root = plistValue(doc.querySelector('plist > dict')); if (!root) return out;
    const byId = {};
    Object.values(root.Tracks || {}).forEach(t => { const s = { title: t.Name || '', artist: t.Artist || t['Album Artist'] || '', album: t.Album || '', genre: t.Genre || '', plays: t['Play Count'] || 0, skips: t['Skip Count'] || 0, loved: !!(t.Loved || t.Favorited || (t.Rating || 0) >= 80) }; if (s.title) { out.songs.push(s); byId[t['Track ID']] = s; } });
    (root.Playlists || []).forEach(p => { if (p.Master || p['Distinguished Kind'] || p.Folder || !p['Playlist Items']) return; const songs = p['Playlist Items'].map(i => byId[i['Track ID']]).filter(Boolean); if (songs.length) out.playlists.push({ name: p.Name, songs }); });
    return out;
  }
  if (name.endsWith('.json')) {
    let j; try { j = JSON.parse(text); } catch { return out; }
    if (j && j.v === 1 && Array.isArray(j.songs)) { // Tonebox's own Apple Music export
      const songs = j.songs.map(x => ({ title: x[0], artist: x[1], album: x[2], genre: x[3], loved: !!x[4], plays: 1, skips: 0 }));
      (j.playlists || []).forEach(([pn, ids]) => { const list = ids.map(i => songs[i]).filter(Boolean); list.forEach(s => s.plays++); if (list.length) out.playlists.push({ name: pn, songs: list }); });
      const rk = new Map(songs.map(s => [(s.title + '|' + s.artist).toLowerCase(), s]));
      (j.recent || []).forEach(([t, a]) => { const s = rk.get((t + '|' + a).toLowerCase()); if (s) s.plays += 6; });
      (j.heavy || []).forEach(h => songs.forEach(s => { if (h.artist && s.artist === h.artist) s.plays += 2; }));
      out.songs = songs.filter(s => s.plays > 1 || s.loved || j.songs.length < 4000);
      return out;
    }
    (Array.isArray(j) ? j : j.tracks || []).forEach(t => { const s = { title: t.Title || t['Song Name'] || t.Name || '', artist: t.Artist || t['Artist Name'] || '', album: t.Album || '', genre: t.Genre || t['Genre Name'] || '', plays: +(t['Play Count'] || t.playCount || 0), skips: +(t['Skip Count'] || 0), loved: /love|like/i.test(String(t['Track Like Rating'] || t['Rating'] || '')) }; if (s.title) out.songs.push(s); });
    return out;
  }
  // CSV or tab-separated text (Play Activity, Daily Tracks, playlist exports)
  const rows = parseCSV(text).filter(r => r.length > 1); if (rows.length < 2) return out;
  const h = rows[0].map(x => x.trim().toLowerCase()); const col = (...names) => h.findIndex(x => names.includes(x));
  const cTitle = col('song name', 'name', 'title', 'track name', 'content name'), cArtist = col('artist', 'artist name', 'container artist name'), cDesc = col('track description', 'content description');
  const cAlbum = col('album', 'album name', 'container album name'), cGenre = col('genre', 'genre name'), cPlays = col('plays', 'play count', 'play_count'), cSkips = col('skip count', 'skips'), cEnd = col('end reason type');
  const agg = new Map();
  rows.slice(1).forEach(r => {
    let title = cTitle >= 0 ? r[cTitle] : '', artist = cArtist >= 0 ? r[cArtist] : '';
    if ((!title || !artist) && cDesc >= 0 && r[cDesc]) { const m = r[cDesc].match(/^(.+?)\s+-\s+(.+)$/); if (m) { artist = artist || m[1]; title = title || m[2]; } }
    if (!title) return;
    const k = (artist + '|' + title).toLowerCase();
    const s = agg.get(k) || { title, artist, album: cAlbum >= 0 ? r[cAlbum] : '', genre: cGenre >= 0 ? r[cGenre] : '', plays: 0, skips: 0, loved: false };
    s.plays += cPlays >= 0 ? (+r[cPlays] || 0) : 1; if (cSkips >= 0) s.skips += +r[cSkips] || 0;
    if (cEnd >= 0 && /SKIP/i.test(r[cEnd] || '')) { s.skips++; s.plays--; }
    agg.set(k, s);
  });
  out.songs = [...agg.values()];
  const cPl = col('playlist name', 'playlist');
  if (cPl >= 0) { const g = new Map(); rows.slice(1).forEach(r => { const pn = (r[cPl] || '').trim(); const t = cTitle >= 0 ? r[cTitle] : ''; if (!pn || !t) return; const k = ((cArtist >= 0 ? r[cArtist] : '') + '|' + t).toLowerCase(); if (!g.has(pn)) g.set(pn, []); const s = agg.get(k); if (s) g.get(pn).push(s); }); g.forEach((songs, name) => out.playlists.push({ name, songs })); return out; }
  if (cPlays >= 0 && cSkips < 0 && name.endsWith('.txt')) out.playlists.push({ name: file.name.replace(/\.txt$/i, ''), songs: out.songs });
  return out;
}
const norm = s => (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)|\[.*?\]/g, '').replace(/feat\.?.*$|ft\..*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const matchCache = new Map();
async function matchOnAudius(s) {
  const ck = (s.title + '|' + s.artist).toLowerCase(); if (matchCache.has(ck)) return matchCache.get(ck);
  const r = await matchOnAudius2(s); matchCache.set(ck, r); return r;
}
async function matchOnAudius2(s) {
  try {
    const list = audTracks(await aud('/tracks/search', { query: `${s.artist} ${lyricQuery(s).title}`, limit: 8 }));
    const nt = norm(s.title), na = norm(s.artist);
    return list.find(t => { const tt = norm(t.title), ta = norm(t.artist); return (tt.includes(nt) || nt.includes(tt)) && (ta.includes(na) || na.includes(ta) || tt.includes(na)); }) || null;
  } catch { return null; }
}
async function pool(items, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }
function matchLocal(s, list) {
  if (!s || !list?.length) return null; const nt = norm(lyricQuery(s).title), na = norm(s.artist).split(' ')[0];
  return list.find(t => { const tt = norm(t.title); return nt.length > 1 && (tt.includes(nt) || nt.includes(tt) && tt.length > 3) && (norm(t.artist).includes(na) || norm(t.scUser).includes(na) || tt.includes(na)); }) || null;
}
// Fill an Apple playlist's missing songs with 30-second previews, a few at a time
async function fillApplePl(p, max = 12) {
  if (!p.apple || !online() || p._filling) return false;
  const todo = p.apple.map((x, i) => [x, i]).filter(([x]) => !x[2]).slice(0, max); if (!todo.length) return false;
  p._filling = true; let added = 0;
  try {
    for (const [x, i] of todo) {
      try { const l = await itunes(x[1] + ' ' + x[0], 4); const nt = norm(x[0]); const hit = l.find(t => norm(t.title).includes(nt) || nt.includes(norm(t.title))) || null; x[2] = hit ? 1 : -1;
        if (hit) { const before = p.apple.slice(0, i).filter(y => y[2] === 1).length; p.ids = p.ids.filter(id => id !== hit.id); p.ids.splice(Math.min(before, p.ids.length), 0, hit.id); added++; } }
      catch (e) { if (String(e).includes('403') || String(e).includes('429')) break; }
      await new Promise(r => setTimeout(r, 400));
    }
    p.appleAt = Date.now(); delete p._filling; await savePl(p);
  } finally { delete p._filling; }
  return added > 0;
}
async function importApple(files, opts = {}) {
  const all = { songs: [], playlists: [] };
  for (const f of files) { try { const r = await parseAppleFile(f); all.songs.push(...r.songs); all.playlists.push(...r.playlists); } catch (e) { console.warn(e); } }
  if (!all.songs.length) { if (opts.quiet) return; openSheet(`<p class="sheet-title">Nothing to import</p><p class="help">Tonebox couldn’t find any songs in ${esc(files.map(f => f.name + ' (' + Math.round(f.size / 1024) + ' KB)').join(', '))}. Pick tonebox-apple-music.json, a Library.xml or a CSV export.</p><div class="btn-row"><button class="btn primary" data-a="closeSheet">OK</button></div>`); return; }
  const prog = opts.prog || (msg => openSheet(`<p class="sheet-title">Importing your Apple Music</p><p class="help">${esc(msg)}</p><div class="spinner"></div><p class="help">Keep Tonebox open. This can take a few minutes.</p>`));
  prog(`Found ${all.songs.length.toLocaleString()} songs and ${all.playlists.length} playlists. Learning your taste…`);
  // 1) teach the taste profile
  const artists = new Map();
  all.songs.forEach(s => {
    const w = Math.log2(1 + Math.max(0, s.plays)) * 1.2 + (s.loved ? 4 : 0) - Math.min(3, s.skips * 0.3);
    if (w <= 0 && !s.loved) return;
    const g = mapGenre(s.genre); if (g) T.genres[g] = Math.min(60, (T.genres[g] || 0) + w * 0.15);
    if (s.artist) { const a = artists.get(s.artist) || { name: s.artist, w: 0 }; a.w += w; artists.set(s.artist, a); }
  });
  const top = [...artists.values()].sort((a, b) => b.w - a.w);
  const maxW = top[0]?.w || 1;
  top.slice(0, 40).forEach(a => { const k = 'n:' + a.name; T.artists[k] = { name: a.name, id: null, w: Math.max(T.artists[k]?.w || 0, 3 + 20 * a.w / maxW) }; });
  T.events = Math.max(T.events, 10); T.apple = { at: Date.now(), songs: all.songs.length, topArtists: top.slice(0, 10).map(a => a.name) };
  saveTaste();
  // 2) find your top artists on Audius so For You can use them
  let found = 0;
  prog('Looking for your top artists on Audius…');
  if (online()) await pool(top.slice(0, 25), 4, async a => {
    try { const us = await aud('/users/search', { query: a.name, limit: 5 }); const u = (us || []).find(x => norm(x.name) === norm(a.name) && (x.track_count || 0) > 0 && (x.is_verified || (x.follower_count || 0) > 2000)); if (u) { const k = 'n:' + a.name; T.artists['a:' + u.id] = { name: u.name, id: u.id, w: T.artists[k].w }; delete T.artists[k]; found++; } } catch { }
  });
  saveTaste();
  // 3) rebuild every playlist: Audius and your SoundCloud artists now, Apple previews fill the gaps when you open it
  let made = 0, matched = 0, total = 0;
  if (online()) {
    prog('Reading songs from your SoundCloud artists…');
    const scPool = await harvestSoundCloud(opts.scMax || 14).catch(() => []);
    const pls = all.playlists.filter(p => p.songs.length).slice(0, 80);
    for (let pi = 0; pi < pls.length; pi++) {
      const p = pls[pi]; const songs = p.songs.slice(0, 40); total += songs.length;
      prog(`Rebuilding playlist “${p.name}” (${pi + 1} of ${pls.length})…`);
      const first = await pool(songs.slice(0, 10), 4, matchOnAudius);
      const rest = first.some(Boolean) ? await pool(songs.slice(10), 4, matchOnAudius) : [];
      const hits = [...first, ...rest].map((t, i) => t || matchLocal(songs[i], scPool));
      matched += hits.filter(Boolean).length;
      const name = p.name;
      const old = [...S.playlists.values()].find(x => x.name === name && x.apple);
      const fields = { ids: [...new Set(hits.filter(Boolean).map(t => t.id))], apple: songs.map((x, i) => [x.title, x.artist, hits[i] ? 1 : 0]), appleAt: 0 };
      if (old) { Object.assign(old, fields); await savePl(old); } else await newPlaylist(name, fields.ids, { apple: fields.apple, appleAt: 0 });
      made++;
    }
  }
  prog('Building your For You station…');
  await refreshForYou(true);
  const msg = `Learned from ${all.songs.length.toLocaleString()} Apple Music songs. ${found} of your top artists are on Audius.` + (made ? ` Rebuilt ${made} playlist${made === 1 ? '' : 's'} (${matched} of ${total} songs found on Audius and SoundCloud; previews fill the rest when you open one).` : '');
  T.apple.summary = msg; saveTaste();
  if (opts.quiet) return msg;
  openSheet(`<p class="sheet-title">Apple Music imported</p><p class="help">${esc(msg)}</p><p class="help">Audius is mostly independent artists, so many chart songs won’t be there. Your For You station now leans toward your Apple Music taste.</p><div class="btn-row" style="margin-top:12px"><button class="btn primary" data-a="openFY">Open For you</button><button class="btn" data-a="closeSheet">Done</button></div>`);
  render();
}
function appleSheet() {
  openSheet(`<p class="sheet-title">Bring in your Apple Music</p>
    <p class="help">Apple doesn’t let other apps read your account without a paid developer key, so Tonebox uses a copy of your music data that you export yourself. Do this before you cancel your subscription. Tonebox uses it to learn your taste and rebuild your playlists from songs that are on Audius. The file stays on your phone.</p>
    <div class="help"><p><b>Fastest: from the Apple Music app on your PC</b></p><ol><li>Open Apple Music (or iTunes) on Windows.</li><li>Choose File, then Library, then <b>Export Library…</b> and save the .xml file.</li><li>Send it to your iPhone (for example with iCloud Drive or OneDrive) and pick it below.</li></ol>
    <p><b>From a transfer service</b></p><ol><li>On TuneMyMusic or Soundiiz, pick Apple Music as the source and <b>Export to file</b> (CSV) as the destination.</li><li>Pick that .csv below. Each playlist in it is rebuilt.</li></ol>
    <p><b>Your full listening history: from Apple</b></p><ol><li>Go to <b>privacy.apple.com</b> and sign in.</li><li>Request a copy of your data and tick <b>Apple Media Services information</b>.</li><li>When Apple emails you (it can take a few days), unzip it and pick the Apple Music files ending in .csv or .json.</li></ol></div>
    ${T.apple ? `<p class="help">Last import: ${esc(T.apple.summary || T.apple.songs + ' songs')} (${ago(T.apple.at)})</p>` : ''}
    <div class="btn-row"><button class="btn" data-a="closeSheet">Cancel</button><button class="btn primary" data-a="pickApple">Choose files</button></div>`);
}

/* ---------- 30-second previews from Apple's public iTunes Search ---------- */
function fromItunes(x) {
  const id = 'p:' + x.trackId; if (S.tracks.has(id)) return S.tracks.get(id); if (S.cat.has(id)) return S.cat.get(id);
  const t = { id, src: 'preview', title: x.trackName, artist: x.artistName, album: x.collectionName || '', genre: x.primaryGenreName || '', duration: 30, url: x.previewUrl, artUrl: (x.artworkUrl100 || '').replace('100x100bb', '600x600bb'), link: x.trackViewUrl, released: x.releaseDate || '', itArtist: x.artistId || 0, price: x.trackPrice > 0 ? `${x.currency === 'USD' ? '$' : ''}${x.trackPrice}` : '' };
  S.cat.set(id, t); return t;
}
async function itunes(term, limit = 25) {
  const r = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=${limit}&term=${encodeURIComponent(term)}`);
  if (!r.ok) throw new Error('iTunes ' + r.status);
  return (await r.json()).results.filter(x => x.previewUrl).map(x => {
    const id = 'p:' + x.trackId; if (S.tracks.has(id)) return S.tracks.get(id);
    const t = { id, src: 'preview', title: x.trackName, artist: x.artistName, album: x.collectionName || '', genre: x.primaryGenreName || '', duration: 30, url: x.previewUrl, artUrl: (x.artworkUrl100 || '').replace('100x100bb', '600x600bb'), link: x.trackViewUrl, released: x.releaseDate || '', itArtist: x.artistId || 0, price: x.trackPrice > 0 ? `${x.currency === 'USD' ? '$' : ''}${x.trackPrice}` : '' };
    S.cat.set(id, t); return t;
  });
}
const previewRows = (list, name) => rowsHTML(list, name, { sub: t => `Preview · ${t.artist}` });
async function lovedArtistPreviews() {
  const names = topOf(T.artists, 8, v => v.w).filter(x => !x[2].id).map(x => x[2].name).slice(0, 6);
  if (!names.length) return [];
  const res = await Promise.allSettled(names.map(n => itunes(n, 6)));
  const out = []; res.forEach(r => r.status === 'fulfilled' && out.push(...r.value.slice(0, 4)));
  return shuffleArr(out);
}

/* ---------- SoundCloud links through SoundCloud's own embedded player ---------- */
async function addSoundCloud(url) {
  url = url.trim();
  if (!/^https:\/\/(www\.|m\.|on\.)?soundcloud\.com\//i.test(url)) return toast('That isn’t a SoundCloud link. Copy it from Share in the SoundCloud app.');
  try {
    const r = await fetch('https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(url));
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const id = 's:' + hash(url);
    const it = { id, src: 'soundcloud', url, title: (j.title || 'SoundCloud').replace(/ by [^]+$/, ''), artist: j.author_name || '', artUrl: j.thumbnail_url || '', addedAt: Date.now() };
    S.sc.set(id, it); await DB.put('meta', 'soundcloud', [...S.sc.values()]);
    toast('Added to SoundCloud.'); return it;
  } catch { toast('SoundCloud couldn’t find that link, or it’s private.'); }
}
async function addSoundCloudMany(text, quiet) {
  let items = [];
  try { const j = JSON.parse(text); items = (j.soundcloud || j).map(x => typeof x === 'string' ? { url: x } : x); }
  catch { items = [...text.matchAll(/https:\/\/(?:www\.|m\.|on\.)?soundcloud\.com\/[^\s)"'<>]+/gi)].map(m => ({ url: m[0].replace(/[.,;]+$/, '') })); }
  items = items.filter(x => x && x.url && !S.sc.has('s:' + hash(x.url)));
  if (!items.length) return quiet ? 0 : toast('No new SoundCloud links found.');
  if (!quiet) openSheet(`<p class="sheet-title">Adding ${items.length} SoundCloud links…</p><div class="spinner"></div>`);
  let ok = 0;
  await pool(items, 4, async x => {
    let meta = {};
    try { const r = await fetch('https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(x.url)); if (r.ok) meta = await r.json(); } catch { }
    const id = 's:' + hash(x.url);
    S.sc.set(id, { id, src: 'soundcloud', url: x.url, title: x.title || (meta.title || x.url.split('/').pop()).replace(/ by [^]+$/, ''), artist: x.artist || meta.author_name || '', artUrl: meta.thumbnail_url || '', addedAt: Date.now() - ok });
    ok++;
  });
  await DB.put('meta', 'soundcloud', [...S.sc.values()]);
  if (quiet) return ok;
  closeSheet(); toast(`Added ${ok} SoundCloud link${ok === 1 ? '' : 's'}.`); render();
}
V.soundcloud = async ({ play }) => {
  const list = [...S.sc.values()].sort((a, b) => b.addedAt - a.addedAt);
  const cur = play ? S.sc.get(play) : null;
  const embed = cur ? `<div class="sc-frame"><iframe title="SoundCloud player" allow="autoplay; encrypted-media" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(cur.url)}&auto_play=true&visual=true&show_comments=false&hide_related=true"></iframe></div>` : '';
  return { title: 'SoundCloud', html: `<div class="view">${embed}
    <div class="btn-row"><button class="btn primary" data-a="scAdd">${I.plus} Add a link</button><button class="btn" data-a="scPaste">Paste many</button><button class="btn" data-a="scFile">${I.folder} From a file</button></div>
    ${list.length ? `<div class="list">${list.map(s => `<div class="row ${cur?.id === s.id ? 'playing' : ''}"><button class="row-main" data-a="scPlay" data-id="${esc(s.id)}">${artBox(online() ? s.artUrl : '', s.title, 'md')}<span class="txt"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span></button><button class="icon-btn" data-a="scDel" data-id="${esc(s.id)}" aria-label="Remove">${I.x}</button></div>`).join('')}</div>` : `<div class="empty">${I.note}<p>In the SoundCloud app, open a song or playlist, tap Share, then Copy link, and add it here.</p></div>`}
    <p class="credit">Plays in SoundCloud’s own player. It needs the internet, stops if you leave this page, and SoundCloud decides what’s free to play.</p></div>` };
};

/* ---------- SoundCloud songs inside the queue (SoundCloud's official Widget API) ---------- */
const SCW = { ready: null, player: null, harvester: null, playing: false, pos: 0, dur: 0 };
function scApi() {
  if (SCW.ready) return SCW.ready;
  SCW.ready = new Promise((res, rej) => { if (window.SC && SC.Widget) return res(); const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js'; s.onload = () => res(); s.onerror = () => { SCW.ready = null; rej(new Error('SoundCloud player could not load')); }; document.head.appendChild(s); });
  return SCW.ready;
}
function scFrame(id, url, parent) {
  const f = document.createElement('iframe'); f.id = id; f.allow = 'autoplay; encrypted-media'; f.title = 'SoundCloud';
  f.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(url) + '&auto_play=false&visual=true&show_comments=false&hide_related=true&show_teaser=false';
  parent.appendChild(f); return f;
}
const scArt = u => (u || '').replace('-large.', '-t500x500.');
function fromSound(s, artistName) {
  const id = 'sct:' + s.id; if (S.tracks.has(id)) return S.tracks.get(id);
  const t = { id, src: 'sctrack', title: s.title, artist: artistName || s.user?.username || 'SoundCloud', scUser: s.user?.username || '', genre: s.genre || '', duration: Math.round((s.duration || s.full_duration || 0) / 1000), url: s.permalink_url, artUrl: scArt(s.artwork_url || s.user?.avatar_url), link: s.permalink_url, released: s.display_date || s.release_date || s.created_at || '' };
  S.cat.set(id, t); return t;
}
function soundCloudPicks(pool, n) {
  const byArtist = {};
  pool.forEach(t => (byArtist[t.artist] = byArtist[t.artist] || []).push(t));
  const artists = Object.keys(byArtist).map(a => [a, (T.artists['n:' + a]?.w || 1) + Math.random() * 3]).sort((a, b) => b[1] - a[1]);
  const out = [];
  for (let round = 0; out.length < n && round < 3; round++) for (const [a] of artists) { const l = byArtist[a].filter(t => !T.skipped[t.id] && !(T.heard[t.id] && Date.now() - T.heard[t.id] < 3 * 86400e3) && !out.includes(t)); if (l.length) out.push(l[Math.floor(Math.random() * Math.min(l.length, 10))]); if (out.length >= n) break; }
  return out;
}
// Playback of a SoundCloud song in the Now Playing artwork spot
async function scPlay(t) {
  try { await scApi(); } catch { toast('SoundCloud isn’t reachable right now.'); return next(false); }
  audio.pause();
  const box = $('#npSc'); box.hidden = false; npEl.classList.add('sc-on');
  if (!SCW.player) {
    const f = scFrame('scP', t.url, box); SCW.player = SC.Widget(f);
    const E = SC.Widget.Events;
    SCW.player.bind(E.PLAY, () => { SCW.playing = true; updatePlayState(); });
    SCW.player.bind(E.PAUSE, () => { SCW.playing = false; updatePlayState(); });
    SCW.player.bind(E.FINISH, () => { SCW.playing = false; learn(S.current, 1.5, 'done'); next(true); });
    SCW.player.bind(E.PLAY_PROGRESS, d => { SCW.pos = d.currentPosition / 1000; if (!S.counted && SCW.pos > 10 && S.current) { S.counted = true; learn(S.current, 1, 'play'); } updateProgress(); });
    SCW.player.bind(E.ERROR, () => { toast('SoundCloud couldn’t play this one. Skipping.'); setTimeout(() => next(false), 800); });
    SCW.player.bind(E.READY, () => { SCW.player.getDuration(d => { SCW.dur = d / 1000; }); SCW.player.play(); });
  } else {
    SCW.player.load(t.url, { auto_play: true, visual: true, show_comments: false, hide_related: true, callback: () => { SCW.player.getDuration(d => { SCW.dur = d / 1000; updateProgress(); }); SCW.player.play(); } });
  }
  SCW.pos = 0; SCW.dur = t.duration || 0;
  const want = t.id; setTimeout(() => { if (S.current?.id === want && !SCW.playing) toast('Tap the orange play button on the artwork to start SoundCloud.', 5000); }, 5000);
}
function scStop() { if (SCW.player) { try { SCW.player.pause(); } catch { } } SCW.playing = false; npEl.classList.remove('sc-on'); const b = $('#npSc'); if (b) b.hidden = true; }
const isSc = () => S.current && S.current.src === 'sctrack';

/* ---------- your artists: mixes and artist stations built from music you already play ---------- */
// Like Spotify's Daily Mixes and artist radio: a mix is your artists from a set of your own playlists plus their
// closest neighbours; a station is one artist (about 40% of songs) with the artists you play alongside them.
const G = { artists: new Map(), mixes: [], stations: [] };
function setGraph(g) { G.artists = new Map((g.artists || []).map(x => [x.n.toLowerCase(), x])); G.mixes = g.mixes || []; G.stations = g.stations || []; }
async function loadGraph() { const g = await DB.get('meta', 'graph'); if (g) setGraph(g); }
const gArtist = n => G.artists.get(String(n || '').toLowerCase());
const scPageFor = n => [...S.sc.values()].find(p => (p.title || '').toLowerCase() === String(n || '').toLowerCase());
const reuse = t => { const x = S.tracks.get(t.id) || t; S.cat.set(t.id, x); return x; };

// One SoundCloud artist page at a time, through a hidden SoundCloud player (cached for a day)
let scChain = Promise.resolve();
function scPageTracks(pg) {
  const run = async () => {
    const c = await DB.get('meta', 'sct:' + pg.id);
    if (c && (Date.now() - c.at < 12 * 3600e3 || !online())) return c.tracks.map(reuse);
    if (!online()) return [];
    await scApi();
    const box = $('#scHarvest'); box.innerHTML = ''; const w = SC.Widget(scFrame('scH', pg.url, box));
    const sounds = await new Promise(res => { const to = setTimeout(() => res([]), 9000); w.bind(SC.Widget.Events.READY, () => setTimeout(() => w.getSounds(s => { clearTimeout(to); res(s || []); }), 1200)); });
    box.innerHTML = '';
    const list = sounds.filter(s => s && s.title && s.permalink_url && s.streamable !== false && s.policy !== 'BLOCK' && s.policy !== 'SNIP').slice(0, 30).map(s => fromSound(s, pg.title));
    if (list.length || !c) await DB.put('meta', 'sct:' + pg.id, { at: Date.now(), tracks: list });
    return list.length ? list : (c?.tracks || []).map(reuse);
  };
  const p = scChain.then(run, run); scChain = p.catch(() => { }); return p;
}
async function harvestSoundCloud(max = 14) {
  const pages = [...S.sc.values()].filter(pg => !G.artists.size || gArtist(pg.title));
  if (!pages.length) return [];
  const out = [], stale = [];
  for (const pg of pages) { const c = await DB.get('meta', 'sct:' + pg.id); if (c && Date.now() - c.at < 12 * 3600e3) out.push(...c.tracks.map(reuse)); else stale.push(pg); }
  if (!online()) return out;
  const weight = pg => (T.artists['n:' + pg.title]?.w || 0) + (gArtist(pg.title)?.w || 0) / 10;
  stale.sort((a, b) => weight(b) - weight(a));
  for (const pg of stale.slice(0, max)) { try { await scApi(); out.push(...await scPageTracks(pg)); } catch (e) { console.warn('SoundCloud', e); break; } }
  return out;
}

// Apple's 30-second previews for an artist, paced so Apple's search doesn't block us (cached for a week)
let itChain = Promise.resolve(), itLast = 0;
function artistPreviews(name) {
  const run = async () => {
    const k = 'itn:' + name.toLowerCase(); const c = await DB.get('meta', k);
    if (c && (Date.now() - c.at < 2 * 86400e3 || !online())) return c.tracks.map(reuse);
    if (!online()) return [];
    const wait = itLast + 2200 - Date.now(); if (wait > 0) await sleep(wait); itLast = Date.now();
    try { const nn = norm(name); const l = (await itunes(name, 30)).filter(t => norm(t.artist).includes(nn)); await DB.put('meta', k, { at: Date.now(), tracks: l }); return l; }
    catch { return (c?.tracks || []).map(reuse); }
  };
  const p = itChain.then(run, run); itChain = p.catch(() => { }); return p;
}
// Everything Tonebox can play for one artist: SoundCloud page, Audius, your files, then previews to fill gaps
async function artistPool(name, previews = true) {
  const nn = norm(name), parts = [];
  const pg = scPageFor(name); if (pg) parts.push(scPageTracks(pg).catch(() => []));
  const au = Object.values(T.artists).find(v => v.id && norm(v.name) === nn);
  if (au && online()) parts.push(aud('/users/' + encodeURIComponent(au.id) + '/tracks', { sort: 'plays', limit: 20 }).then(audTracks).catch(() => []));
  let out = libTracks().filter(t => isPlayable(t) && norm(t.artist).includes(nn));
  (await Promise.all(parts)).forEach(l => { out = out.concat(l); });
  if (previews && out.length < 12) out = out.concat(await artistPreviews(name));
  const seen = new Set();
  return out.filter(t => { const k = norm(t.title); if (!k || seen.has(k) || T.skipped[t.id]) return false; seen.add(k); return true; });
}
// Weighted, endless-feeling mix: never the same artist twice in a row, songs you heard lately go last
async function buildArtistMix(weights, n = 50, exclude = new Set(), opts = {}) {
  const chosen = weights.filter(x => x && x[0]).slice(0, opts.maxArtists || 12);
  const pools = [];
  for (let i = 0; i < chosen.length; i++) {
    const [name, w] = chosen[i];
    const list = shuffleArr(await artistPool(name, i < (opts.previewArtists ?? 6)).catch(() => [])).filter(t => !exclude.has(t.id));
    const score = t => (T.heard[t.id] ? 2 : 0) - (isNew(t) && Math.random() < 0.7 ? 1 : 0);
    list.sort((a, b) => score(a) - score(b));
    if (list.length) pools.push([name, w, list]);
  }
  const out = []; let last = '';
  while (out.length < n) {
    const live = pools.filter(p => p[2].length); if (!live.length) break;
    const cand = live.filter(p => p[0] !== last).length ? live.filter(p => p[0] !== last) : live;
    let r = Math.random() * cand.reduce((s, p) => s + p[1], 0);
    const pick = cand.find(p => (r -= p[1]) <= 0) || cand[0];
    out.push(pick[2].shift()); last = pick[0];
  }
  return out;
}
function stationWeights(name) {
  const g = gArtist(name);
  let sim = (g?.sim || []).slice(0, 7);
  if (!sim.length) sim = [...G.artists.values()].filter(x => x.n.toLowerCase() !== String(name).toLowerCase() && (!g || x.g === g.g)).slice(0, 6).map(x => [x.n, 0.5]);
  const tot = sim.reduce((s, x) => s + x[1], 0) || 1;
  return [[g?.n || name, tot * 0.7], ...sim];
}
function mixWeights(m) {
  const top = m.artists.slice(0, 14); const max = top[0]?.[1] || 1; const have = new Set(top.map(x => x[0]));
  const out = top.map(([n, c]) => [n, 0.3 + c / max]);
  top.slice(0, 3).forEach(([n]) => (gArtist(n)?.sim || []).slice(0, 2).forEach(([s]) => { if (!have.has(s)) { have.add(s); out.push([s, 0.25]); } }));
  return out;
}
function tasteWeights() {
  const top = topOf(T.artists, 10, v => v.w).map(x => [x[2].name, x[1]]).filter(([n]) => !G.artists.size || gArtist(n));
  const have = new Set(top.map(x => x[0])); const out = top.slice();
  top.slice(0, 4).forEach(([n, w]) => (gArtist(n)?.sim || []).slice(0, 3).forEach(([s]) => { if (!have.has(s)) { have.add(s); out.push([s, w * 0.35]); } }));
  return out;
}
const stName = n => n + ' station';
async function playStation(name) {
  if (!online()) return toast('Stations need the internet.');
  toast(`Starting your ${name} station…`, 4000);
  const list = await buildArtistMix(stationWeights(name), 24, new Set(), { maxArtists: 8, previewArtists: 4 });
  if (!list.length) return toast(`Couldn’t find songs for ${name} right now.`);
  playList(list.map(t => t.id), 0, stName(name));
  S.station = { name };
}
async function topUpArtistStation() {
  if (!S.station || S.ctxName !== stName(S.station.name) || S._topUp || !online() || S.qi < S.queue.length - 3) return false;
  S._topUp = true;
  try { const more = await buildArtistMix(stationWeights(S.station.name), 15, new Set(S.queue), { maxArtists: 8, previewArtists: 4 }); more.forEach(t => S.queue.push(t.id)); }
  catch { } finally { S._topUp = false; }
  return true;
}
const NEW_DAYS = 45;
const isNew = t => { const d = Date.parse(t?.released || ''); return d > 0 && Date.now() - d < NEW_DAYS * 86400e3; };
// Newest songs by one artist from Apple's catalog (artist lookup sorted by release date)
function artistLatest(name) {
  const run = async () => {
    const k = 'itl:' + name.toLowerCase(); const c = await DB.get('meta', k);
    if (c && (Date.now() - c.at < 12 * 3600e3 || !online())) return c.tracks.map(reuse);
    if (!online()) return [];
    let id = (c && c.id) || 0;
    if (!id) { const cached = await DB.get('meta', 'itn:' + name.toLowerCase()); id = cached?.tracks?.find(t => t.itArtist)?.itArtist || 0; }
    const wait = itLast + 2200 - Date.now(); if (wait > 0) await sleep(wait); itLast = Date.now();
    try {
      if (!id) { const l = (await itunes(name, 5)).filter(t => norm(t.artist) === norm(name)); id = l[0]?.itArtist || 0; if (!id) { await DB.put('meta', k, { at: Date.now(), id: 0, tracks: [] }); return []; } await sleep(2200); itLast = Date.now(); }
      const r = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song&sort=recent&limit=15`); if (!r.ok) throw new Error('iTunes ' + r.status);
      const l = (await r.json()).results.filter(x => x.wrapperType === 'track' && x.previewUrl).map(fromItunes);
      await DB.put('meta', k, { at: Date.now(), id, tracks: l }); return l;
    } catch { return (c?.tracks || []).map(reuse); }
  };
  const p = itChain.then(run, run); itChain = p.catch(() => { }); return p;
}
// Everything new from the artists you play: SoundCloud uploads, Apple releases, Audius uploads. Checked every few hours.
async function yourNewReleases(force) {
  if (!force && S.yourNew && Date.now() - S.yourNew.at < 3 * 3600e3) return S.yourNew.list;
  const names = [...new Set([...G.stations, ...tasteWeights().map(x => x[0])])].slice(0, 24);
  const out = [];
  (await harvestSoundCloud(8).catch(() => [])).forEach(t => isNew(t) && out.push(t));
  for (const n of names) { (await artistLatest(n).catch(() => [])).forEach(t => isNew(t) && out.push(t)); }
  (await followNew().catch(() => [])).forEach(t => out.push(t));
  const seen = new Set();
  const list = out.filter(t => { const k = norm(t.artist).split(' ')[0] + '|' + norm(t.title); if (seen.has(k) || seen.has(t.id)) return false; seen.add(k); seen.add(t.id); return true; })
    .sort((a, b) => Date.parse(b.released || 0) - Date.parse(a.released || 0));
  S.yourNew = { at: Date.now(), list }; await DB.put('meta', 'yourNew', S.yourNew); return list;
}
const newSub = t => `${t.src === 'preview' ? 'Preview · ' : t.src === 'sctrack' ? 'SoundCloud · ' : ''}${t.artist} · ${ago(Date.parse(t.released))}`;
function stationsShelf() {
  if (!G.stations.length) return '';
  return `<div class="section"><div class="section-head"><h2>Your stations</h2></div><div class="shelf">${G.stations.map(n => { const pg = scPageFor(n); return cardHTML('station', { n }, artBox(online() ? pg?.artUrl : '', n, '', true), n, 'Station', true); }).join('')}</div></div>`;
}


/* ---------- one-tap setup from a private link ---------- */
// The link carries a key after # (never sent to the server). The matching file in setup/ is encrypted with it.
function parseSetup(str) { const m = String(str || '').match(/#?setup\.([a-f0-9]{8,64})\.([A-Za-z0-9_-]{20,})/); return m ? { id: m[1], key: m[2] } : null; }
async function decryptSetup({ id, key }) {
  const r = await fetch(`setup/${id}.bin?x=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error('The setup file wasn’t found. Ask Claude for a new link.');
  const buf = new Uint8Array(await r.arrayBuffer());
  const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - key.length % 4) % 4)), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12));
  const text = await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return JSON.parse(text);
}
async function runSetup(ref) {
  const prog = msg => openSheet(`<p class="sheet-title">Setting up your Tonebox</p><p class="help">${esc(msg)}</p><div class="spinner"></div><p class="help">Keep Tonebox open. This takes a few minutes the first time.</p>`);
  try {
    prog('Unlocking your music…');
    const data = await decryptSetup(ref);
    if (data.soundcloud?.length) { prog(`Adding ${data.soundcloud.length} SoundCloud artist pages…`); await addSoundCloudMany(JSON.stringify({ soundcloud: data.soundcloud }), true); }
    if (data.graph) { setGraph(data.graph); await DB.put('meta', 'graph', data.graph); }
    if (data.apple && !(T.apple && T.apple.songs && S.playlists.size > 5)) { const f = new File([JSON.stringify(data.apple)], 'tonebox-apple-music.json', { type: 'application/json' }); await importApple([f], { quiet: true, prog }); }
    const OLD = ['Late night drive', 'Workout', 'Chill', 'Feel good', 'In my feelings', 'Focus'];
    for (const p of [...S.playlists.values()]) if (p.smart && p.smart.kind !== 'foryou' && (p.smart.kind === 'mix' || OLD.includes(p.name))) { S.playlists.delete(p.id); await DB.del('playlists', p.id); }
    const mixes = data.graph?.mixes || [];
    for (let i = 0; i < mixes.length; i++) { const m = mixes[i]; prog(`Making your mixes: ${m.name} (${i + 1} of ${mixes.length})…`); const p = await newPlaylist(m.name, [], { smart: { kind: 'mix', artists: m.artists, from: m.from, updatedAt: 0 } }); await refreshSmart(p); }
    if (!mixes.length) prog('Making your mood mixes…');
    for (const m of (mixes.length ? [] : data.moods || [])) { if (![...S.playlists.values()].some(p => p.name === m.name)) { const p = await newPlaylist(m.name, [], { smart: { moods: m.moods, genres: m.genres || [], fresh: true, updatedAt: 0 } }); await refreshSmart(p); } }
    prog('Building your For You station…');
    await refreshForYou(true);
    await DB.put('meta', 'setupDone', { id: ref.id, at: Date.now() });
    openSheet(`<p class="sheet-title">You’re all set</p><p class="help">Your taste, playlists, SoundCloud artists, mixes, artist stations and For You station are ready.</p><div class="btn-row" style="margin-top:12px"><button class="btn primary" data-a="playFY">${I.play} Play For you</button><button class="btn" data-a="closeSheet">Look around</button></div>`);
    setTab('home'); render();
  } catch (e) { console.error(e); openSheet(`<p class="sheet-title">Setup stopped</p><p class="help">${esc(e.message || e)}</p><div class="btn-row"><button class="btn primary" data-a="closeSheet">OK</button></div>`); }
}
function setupSheet() {
  openSheet(`<form id="suForm"><p class="sheet-title">Set up from your link</p><p class="help">Paste the setup link Claude gave you.</p><input class="field" id="suVal" placeholder="https://kingspacekadet.github.io/tonebox/#setup…" autocomplete="off"><div class="btn-row"><button type="button" class="btn" data-a="closeSheet">Cancel</button><button type="button" class="btn" id="suPaste">Paste</button><button class="btn primary">Set up</button></div></form>`);
  $('#suPaste').onclick = async () => { try { $('#suVal').value = await navigator.clipboard.readText(); } catch { toast('Tap the box and choose Paste.'); } };
  $('#suForm').onsubmit = e => { e.preventDefault(); const ref = parseSetup($('#suVal').value); if (!ref) return toast('That isn’t a Tonebox setup link.'); runSetup(ref); };
}

async function render() {
  S.ctx = {};
  const v = view(); const fn = V[v.v] || V.home;
  const tok = S.renderTok = (S.renderTok || 0) + 1;
  const r = await fn(v);
  if (view() !== v || tok !== S.renderTok) return;
  $('#viewTitle').textContent = r.title; $('#backBtn').hidden = S.stack.length <= 1;
  $('#main').innerHTML = r.html;
  if (r.after) r.after();
}

/* ---------- sheets ---------- */
function openSheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheetBody').innerHTML = ''; }
function act(a, icon, label, data = {}, cls = '') { return `<button class="act ${cls}" data-a="${a}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${icon}<span>${esc(label)}</span></button>`; }
function trackMenu(t, pl, pi) {
  const inLib = S.tracks.has(t.id), off = S.offline.has(t.id), busy = S.dl.some(x => x.id === t.id) || S.dlNow?.id === t.id;
  let h = `<div class="sheet-head">${artHTML(t, 'md')}<span class="txt"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></div>`;
  h += act('mPlayNext', I.next, 'Play next', { id: t.id }) + act('mQueue', I.queue, 'Add to Up Next', { id: t.id });
  h += act('mLove', t.loved ? I.heartFill : I.heart, t.loved ? 'Remove from Loved' : 'Love', { id: t.id });
  if (t.src === 'audius' && !inLib) h += act('mAdd', I.add, 'Add to library', { id: t.id });
  if (t.src === 'audius') h += off ? act('mUndl', I.trash, 'Remove offline copy', { id: t.id }) : act('mDl', I.dl, busy ? 'Saving…' : 'Save for offline', { id: t.id });
  h += act('mAddPl', I.list, 'Add to a playlist', { id: t.id });
  if (t.src !== 'radio' && t.artist) { const sn = gArtist(t.artist)?.n || (t.src === 'sctrack' ? t.artist : String(t.artist).split(/\s+(?:feat\.?|ft\.?|&|x)\s+|,\s+/i)[0]); h += act('station', I.spark, `Start ${sn} station`, { n: sn }); }
  if (pl) { h += act('mMove', I.up, 'Move up', { pl, pi, d: -1 }) + act('mMove', I.dn, 'Move down', { pl, pi, d: 1 }) + act('mRmPl', I.x, 'Remove from this playlist', { pl, pi }); }
  h += t.src === 'audius' ? act('mArtist', I.user, 'Go to artist', { id: t.artistId }) : act('artistLocal', I.user, 'Go to artist', { name: t.albumArtist || t.artist });
  if (t.src === 'local' && t.album) h += act('album', I.disc, 'Go to album', { key: ((t.albumArtist || t.artist) + '|' + t.album).toLowerCase() });
  if (t.link) h += `<a class="act" href="${esc(t.link)}" target="_blank" rel="noopener">${I.ext}<span>${t.src === 'preview' ? `Buy the full song${t.price ? ' (' + esc(t.price) + ')' : ''} on iTunes` : t.src === 'sctrack' ? 'Open on SoundCloud' : 'Open on Audius'}</span></a>`;
  if (inLib) h += act('mRemove', I.trash, t.src === 'local' ? 'Delete from Tonebox' : 'Remove from library', { id: t.id }, 'danger');
  openSheet(h);
}
function confirmSheet(title, body, okLabel, onOk, danger = true) {
  openSheet(`<p class="sheet-title">${esc(title)}</p><p class="help">${esc(body)}</p><div class="btn-row" style="margin-top:14px"><button class="btn" data-a="closeSheet">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="okBtn">${esc(okLabel)}</button></div>`);
  $('#okBtn').onclick = async () => { closeSheet(); await onOk(); };
}
function inputSheet(title, value, okLabel, onOk) {
  openSheet(`<form id="inForm"><p class="sheet-title">${esc(title)}</p><input class="field" id="inVal" value="${esc(value)}" maxlength="80" autocomplete="off"><div class="btn-row"><button type="button" class="btn" data-a="closeSheet">Cancel</button><button class="btn primary">${esc(okLabel)}</button></div></form>`);
  const inp = $('#inVal'); setTimeout(() => inp.focus(), 50);
  $('#inForm').onsubmit = async e => { e.preventDefault(); const v = inp.value.trim(); if (!v) return inp.focus(); closeSheet(); await onOk(v); };
}
async function newPlaylist(name, ids = [], extra = {}) { const p = { id: uid('p:'), name, ids, createdAt: Date.now(), ...extra }; S.playlists.set(p.id, p); await savePl(p); return p; }
const savePl = p => { p.cache = {}; p.ids.forEach(id => { const t = getT(id); if (t && ['audius', 'sctrack', 'preview'].includes(t.src) && !S.tracks.has(id)) p.cache[id] = t; }); return DB.put('playlists', p.id, p); };
async function ensureSaved(t) { if (t.src === 'audius' && !S.tracks.has(t.id)) await addToLibrary(t, true); }

function settingsSheet() {
  openSheet(`<p class="sheet-title">Tonebox</p><div id="stInfo"><div class="spinner"></div></div>
    <div class="help"><p><b>Put Tonebox on your Home Screen</b></p><ol><li>Open this page in Safari.</li><li>Tap the Share button, then <b>Add to Home Screen</b>.</li><li>Open Tonebox from its icon. It runs full screen and keeps playing on the lock screen.</li></ol>
    <p>Songs you save for offline and files you add are stored on this phone only. Deleting Tonebox from the Home Screen or clearing Safari website data removes them.</p></div>
    <div class="list">${act('setupLink', I.spark, 'Set up from a link')}${act('taste', I.spark, 'Your taste')}${act('appleImport', I.note, 'Import from Apple Music')}${act('carToggle', I.note, (S.carLyrics ? 'Turn off' : 'Turn on') + ' lyrics on car and lock screen')}${act('import', I.folder, 'Add music files')}${act('clearOffline', I.trash, 'Remove all offline copies', {}, 'danger')}${act('clearAll', I.trash, 'Erase everything in Tonebox', {}, 'danger')}</div>
    <p class="credit">Tonebox ${VERSION}. Online music from Audius, radio from Radio Browser. No ads, no tracking, no account.</p>`);
  (async () => {
    let used = '—', quota = '—', persisted = 'No';
    try { const e = await navigator.storage.estimate(); used = (e.usage / 1048576).toFixed(0) + ' MB'; quota = (e.quota / 1073741824).toFixed(1) + ' GB'; } catch { }
    try { persisted = (await navigator.storage.persisted()) ? 'Yes' : 'Not yet'; } catch { }
    const lib = libTracks();
    const el = $('#stInfo'); if (el) el.innerHTML = `<div class="kv"><span>Songs in library</span><span>${lib.length}</span></div><div class="kv"><span>Playable offline</span><span>${lib.filter(t => S.offline.has(t.id)).length}</span></div><div class="kv"><span>Storage used</span><span>${used} of about ${quota}</span></div><div class="kv"><span>Protected from automatic cleanup</span><span>${persisted}</span></div>`;
  })();
}
function sleepSheet() {
  const opts = [[0, 'Off'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [-1, 'End of this song']];
  openSheet(`<p class="sheet-title">Sleep timer</p>${opts.map(([m, l]) => act('setSleep', I.note, l, { m })).join('')}`);
}
function queueSheet() {
  const up = S.queue.slice(S.qi + 1).map(getT).filter(Boolean);
  const k = ctxKey(S.queue.slice(S.qi + 1), S.ctxName);
  openSheet(`<p class="sheet-title">Up next</p>${S.current ? `<div class="sheet-head">${artHTML(S.current, 'md')}<span class="txt"><b>${esc(S.current.title)}</b><small>Now playing · ${esc(S.current.artist)}</small></span></div>` : ''}
    ${up.length ? `<div class="list">${up.map((t, i) => `<div class="row" data-id="${esc(t.id)}"><button class="row-main" data-a="qJump" data-i="${S.qi + 1 + i}">${artHTML(t, 'sm')}<span class="txt"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button><button class="icon-btn" data-a="qUp" data-i="${S.qi + 1 + i}" aria-label="Move up">${I.up}</button><button class="icon-btn" data-a="qRm" data-i="${S.qi + 1 + i}" aria-label="Remove">${I.x}</button></div>`).join('')}</div><div class="btn-row" style="margin-top:12px"><button class="btn" data-a="qClear">Clear Up Next</button></div>` : '<p class="help">Nothing is queued. Use Play next or Add to Up Next on any song.</p>'}`);
  void k;
}

/* ---------- actions ---------- */
const A = {
  back, tab: d => setTab(d.tab), nav: d => go({ v: d.v, id: d.id }),
  settings: settingsSheet, closeSheet,
  import: () => { closeSheet(); $('#fileIn').click(); },
  openNP: () => { npEl.hidden = false; updateNowPlaying(); }, closeNP: () => { npEl.hidden = true; },
  toggle, next: () => next(false), prev,
  shuffle: () => setShuffle(!S.shuffle),
  repeat: () => { S.repeat = S.repeat === 'off' ? 'all' : S.repeat === 'all' ? 'one' : 'off'; savePrefs(); updateNowPlaying(); toast(S.repeat === 'off' ? 'Repeat off' : S.repeat === 'all' ? 'Repeating all' : 'Repeating this song'); },
  playCtx: d => { const c = S.ctx[d.k]; if (!c) return; const t = getT(c.ids[+d.i]); if (t && !isPlayable(t)) return toast('This song is not saved for offline.'); playList(c.ids, +d.i, c.name); },
  shuffleCtx: d => { const c = S.ctx[d.k]; if (c) playList(c.ids, 0, c.name, { shuffle: true, random: true }); },
  dlCtx: d => { const c = S.ctx[d.k]; if (c) queueDownload(c.ids.map(getT)); },
  shuffleAll: () => { const ids = libTracks().filter(isPlayable).map(t => t.id); if (!ids.length) return toast('Add some songs to your library first.'); playList(ids, 0, 'Your library', { shuffle: true, random: true }); },
  more: d => { const t = getT(d.id); if (t) trackMenu(t, d.pl, d.pi); },
  moreCurrent: () => S.current && S.current.src !== 'radio' && trackMenu(S.current),
  loveCurrent: () => S.current && toggleLove(S.current),
  npArtist: () => { const t = S.current; if (!t || t.src === 'radio') return; npEl.hidden = true; if (t.src === 'audius') go({ v: 'artist', id: t.artistId }); else go({ v: 'artist', name: t.albumArtist || t.artist }); },
  download: () => S.current && (S.offline.has(S.current.id) ? removeDownload(S.current) : queueDownload([S.current])),
  sleep: sleepSheet,
  setSleep: d => { const m = +d.m; S.sleepAt = m > 0 ? Date.now() + m * 60000 : null; S.sleepEndOfTrack = m === -1; closeSheet(); updateSleep(); toast(m === 0 ? 'Sleep timer off.' : m === -1 ? 'Stops after this song.' : `Stops in ${m} minutes.`); },
  queue: queueSheet,
  qJump: d => { closeSheet(); loadIndex(+d.i, true); },
  qUp: d => { const i = +d.i; if (i > S.qi + 1) { [S.queue[i - 1], S.queue[i]] = [S.queue[i], S.queue[i - 1]]; } queueSheet(); },
  qRm: d => { S.queue.splice(+d.i, 1); queueSheet(); },
  qClear: () => { S.queue = S.queue.slice(0, S.qi + 1); queueSheet(); },
  genre: d => { S.explore.genre = d.g; render(); },
  exMode: d => { S.explore.mode = d.m; render(); },
  rtag: d => { S.radio.tag = d.g; S.radio.q = ''; render(); },
  apl: d => go({ v: 'apl', id: d.id }),
  artist: d => { closeSheet(); go({ v: 'artist', id: d.id, name: d.name }); },
  artistLocal: d => { closeSheet(); go({ v: 'artist', name: d.name }); },
  album: d => { closeSheet(); npEl.hidden = true; go({ v: 'album', key: d.key }); },
  sort: d => { S.sort = d.s; render(); },
  saveApl: async () => { const c = S.aplCache; if (!c) return; await newPlaylist(c.name, c.ids); toast(`Copied “${c.name}” to your playlists.`); },
  playStation: d => { const s = getT(d.id); if (!s) return; S.cat.set(s.id, s); playList([s.id], 0, 'Radio'); try { fetch(`${RADIO}/url/${s.uuid}`).catch(() => { }); } catch { } },
  favStation: async d => { const s = getT(d.id); if (!s) return; if (S.stations.has(s.id)) { S.stations.delete(s.id); await DB.del('stations', s.id); toast('Removed from your stations.'); } else { S.stations.set(s.id, s); await DB.put('stations', s.id, s); toast('Saved to your stations.'); } render(); },
  newPlaylist: () => inputSheet('New playlist', '', 'Create', async name => { const p = await newPlaylist(name); toast(`Created “${name}”.`); go({ v: 'playlist', id: p.id }); }),
  plMenu: d => { const p = S.playlists.get(d.id); if (!p) return; openSheet(`<p class="sheet-title">${esc(p.name)}</p>${act('plRename', I.edit, 'Rename', { id: p.id })}${act('plDelete', I.trash, 'Delete playlist', { id: p.id }, 'danger')}`); },
  plRename: d => { const p = S.playlists.get(d.id); inputSheet('Rename playlist', p.name, 'Save', async name => { p.name = name; await savePl(p); render(); }); },
  plDelete: d => { const p = S.playlists.get(d.id); confirmSheet(`Delete “${p.name}”?`, 'The songs stay in your library.', 'Delete', async () => { S.playlists.delete(p.id); await DB.del('playlists', p.id); back(); toast('Playlist deleted.'); }); },
  mood: d => go({ v: 'mood', k: d.k }),
  scAdd: () => inputSheet('Paste a SoundCloud link', '', 'Add', async url => { const it = await addSoundCloud(url); if (it) { audio.pause(); S.stack[S.stack.length - 1] = { v: 'soundcloud', play: it.id }; render(); } }),
  scPlay: d => { audio.pause(); S.stack[S.stack.length - 1] = { v: 'soundcloud', play: d.id }; render(); $('#main').scrollTop = 0; },
  scPaste: () => { openSheet(`<form id="scForm"><p class="sheet-title">Paste SoundCloud links</p><p class="help">Paste a list of links. Any text around them is ignored.</p><textarea class="field" id="scText" rows="7" style="height:auto;padding:10px"></textarea><div class="btn-row"><button type="button" class="btn" data-a="closeSheet">Cancel</button><button class="btn primary">Add all</button></div></form>`); $('#scForm').onsubmit = e => { e.preventDefault(); addSoundCloudMany($('#scText').value); }; },
  scFile: () => $('#scIn').click(),
  scDel: async d => { S.sc.delete(d.id); await DB.put('meta', 'soundcloud', [...S.sc.values()]); render(); },
  lyrics: () => toggleLyrics(),
  lyrSeek: d => { const l = LY.lines[+d.i]; if (l) { audio.currentTime = l.t; LY.userScroll = false; if (audio.paused) audio.play().catch(() => { }); } },
  carToggle: () => { S.carLyrics = !S.carLyrics; savePrefs(); closeSheet(); if (S.carLyrics) { loadLyricsFor(S.current); syncLyric(true); toast('The current lyric line now shows on CarPlay and the lock screen.'); } else { if (S.current) setMediaSession(S.current); toast('Car and lock screen show the song title again.'); } },
  station: d => { closeSheet(); playStation(d.n); }, setupLink: () => setupSheet(), appleImport: () => appleSheet(), pickApple: () => $('#appleIn').click(),
  taste: () => tasteSheet(), tastePick: () => tastePick(),
  tasteReset: () => confirmSheet('Start over?', 'Tonebox forgets what it learned about your taste. Your library and playlists stay.', 'Start over', async () => { Object.assign(T, { artists: {}, genres: {}, moods: {}, heard: {}, skipped: {}, events: 0, at: Date.now() }); saveTaste(); render(); toast('Taste reset.'); }),
  playFY: async () => { let p = forYouPl(); if (!p || !p.ids.length) { toast('Building your station…'); p = await refreshForYou(true); } if (p && p.ids.length) playList(p.ids, 0, FY_NAME); else toast(online() ? 'Play a few songs first so Tonebox can learn your taste.' : 'Connect to the internet to build your station.'); },
  openFY: async () => { let p = forYouPl(); if (!p) p = await refreshForYou(true); if (p) go({ v: 'playlist', id: p.id }); },
  remix: () => render(),
  saveMix: async () => { const c = S.mixCache; if (!c) return; const p = await newPlaylist(c.name + ' mix', c.ids, { smart: { ...c.smart, updatedAt: Date.now() } }); toast(`Saved “${p.name}”. It refreshes itself every 12 hours.`); },
  newMoodPl: () => moodBuilder(),
  smartRefresh: async d => { const p = S.playlists.get(d.id); if (!p) return; if (!online()) return toast('Connect to the internet to refresh this mix.'); toast('Picking new songs…'); await refreshSmart(p); render(); toast('Fresh mix ready.'); },
  follow: async () => { const a = S.artistCache; if (!a) return; if (S.follows.has(a.id)) { S.follows.delete(a.id); toast(`Unfollowed ${a.name}.`); } else { S.follows.set(a.id, a); toast(`Following ${a.name}. New releases show on Home.`); } S.newCache = null; await saveFollows(); const b = $('#folBtn'); if (b) { const on = S.follows.has(a.id); b.textContent = on ? 'Following' : 'Follow'; b.classList.toggle('primary', !on); } },
  mPlayNext: d => { closeSheet(); playNext(getT(d.id)); },
  mQueue: d => { closeSheet(); addQueue(getT(d.id)); },
  mLove: d => { closeSheet(); toggleLove(getT(d.id)); },
  mAdd: async d => { closeSheet(); await addToLibrary(getT(d.id)); },
  mDl: d => { closeSheet(); queueDownload([getT(d.id)]); },
  mUndl: async d => { closeSheet(); await removeDownload(getT(d.id)); if (view().v === 'downloads') render(); },
  mArtist: d => { closeSheet(); npEl.hidden = true; go({ v: 'artist', id: d.id }); },
  mAddPl: d => {
    const t = getT(d.id); const pls = [...S.playlists.values()].sort((a, b) => b.createdAt - a.createdAt);
    openSheet(`<p class="sheet-title">Add to a playlist</p>${act('mNewPl', I.plus, 'New playlist', { id: t.id })}${pls.map(p => act('mToPl', I.list, p.name, { id: t.id, pl: p.id })).join('')}`);
  },
  mNewPl: d => { const t = getT(d.id); inputSheet('New playlist', '', 'Create', async name => { await ensureSaved(t); await newPlaylist(name, [t.id]); toast(`Added to “${name}”.`); }); },
  mToPl: async d => { const t = getT(d.id), p = S.playlists.get(d.pl); closeSheet(); await ensureSaved(t); if (p.ids.includes(t.id)) return toast(`Already in “${p.name}”.`); p.ids.push(t.id); await savePl(p); learn(t, 1.5, 'list'); toast(`Added to “${p.name}”.`); },
  mMove: async d => { const p = S.playlists.get(d.pl), i = +d.pi, j = i + +d.d; closeSheet(); if (j < 0 || j >= p.ids.length) return; [p.ids[i], p.ids[j]] = [p.ids[j], p.ids[i]]; await savePl(p); render(); },
  mRmPl: async d => { const p = S.playlists.get(d.pl); closeSheet(); p.ids.splice(+d.pi, 1); await savePl(p); render(); toast('Removed from playlist.'); },
  mRemove: d => {
    const t = getT(d.id);
    confirmSheet(t.src === 'local' ? `Delete “${t.title}”?` : `Remove “${t.title}”?`, t.src === 'local' ? 'The file is erased from Tonebox on this phone. This can’t be undone.' : 'It leaves your library and its offline copy is removed. You can find it again in Explore.', t.src === 'local' ? 'Delete' : 'Remove', async () => {
      S.tracks.delete(t.id); await DB.del('tracks', t.id); if (S.offline.has(t.id)) { await DB.del('files', t.id); S.offline.delete(t.id); }
      for (const p of S.playlists.values()) if (p.ids.includes(t.id) && t.src === 'local') { p.ids = p.ids.filter(x => x !== t.id); await savePl(p); }
      if (t.src === 'audius') S.cat.set(t.id, t);
      render(); toast('Removed.');
    });
  },
  clearOffline: () => confirmSheet('Remove all offline copies?', 'Songs from Audius stay in your library and stream when you’re online. Files you added yourself are kept.', 'Remove copies', async () => { for (const id of [...S.offline]) { const t = getT(id); if (t && t.src !== 'local') { await DB.del('files', id); S.offline.delete(id); } } render(); toast('Offline copies removed.'); }),
  clearAll: () => confirmSheet('Erase everything?', 'This deletes your library, playlists, saved stations and every file stored in Tonebox on this phone. This can’t be undone.', 'Erase everything', async () => { audio.pause(); for (const s of DB.stores) await DB.clear(s); S.tracks.clear(); S.playlists.clear(); S.stations.clear(); S.offline.clear(); S.queue = []; S.current = null; updateNowPlaying(); setTab('home'); toast('Tonebox is empty.'); }),
};
async function toggleLove(t) {
  if (!t) return; t.loved = !t.loved;
  learn(t, t.loved ? 4 : -3, 'love');
  if (t.loved) { await ensureSaved(t); if (S.tracks.has(t.id)) await saveTrack(t); toast('Added to Loved.'); }
  else { if (S.tracks.has(t.id)) await saveTrack(t); toast('Removed from Loved.'); }
  updateLove(); if (view().v === 'loved') render();
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const fn = A[el.dataset.a]; if (!fn) return;
  e.preventDefault(); fn({ ...el.dataset }, el);
});
$('#scIn').addEventListener('change', async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) addSoundCloudMany(await readText(f)); });
$('#appleIn').addEventListener('change', e => { const f = e.target.files; if (f && f.length) importApple([...f]).catch(err => { console.error(err); openSheet(`<p class="sheet-title">Import stopped</p><p class="help">${esc(err && err.message || err)}</p><div class="btn-row"><button class="btn primary" data-a="closeSheet">OK</button></div>`); }); e.target.value = ''; });
$('#fileIn').addEventListener('change', e => { const f = e.target.files; if (f && f.length) importFiles(f); e.target.value = ''; });
document.addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.code === 'Space') { e.preventDefault(); toggle(); } if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (!npEl.hidden) npEl.hidden = true; } });
// swipe down to close Now Playing
(() => { let y0 = null; npEl.addEventListener('touchstart', e => { if (e.target.closest('input,button')) return; y0 = e.touches[0].clientY; }, { passive: true }); npEl.addEventListener('touchend', e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 90) npEl.hidden = true; y0 = null; }, { passive: true }); })();

let toastT;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
function netChange() { $('#netPill').hidden = online(); markRows(); if (['home', 'explore', 'radio'].includes(view().v)) render(); }
window.addEventListener('online', netChange); window.addEventListener('offline', netChange);

/* ---------- boot ---------- */
(async () => {
  await loadAll();
  $('#netPill').hidden = online();
  updatePlayState(); updateNowPlaying(); updateSleep();
  await render();
  const su = parseSetup(location.hash); if (su) { history.replaceState(null, '', location.pathname + location.search); runSetup(su); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
})();
