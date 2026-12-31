// Nomi e monumenti di Viterbo da OpenStreetMap (© collaboratori OpenStreetMap, ODbL) e piccola cache IndexedDB per i file scaricati.
import { ZONE } from './zone.js';

const DB_NAME = 'viterbo-2027-osm';
const STORE = 'maps';

export const VITERBO_LANDMARKS = [
  { name: 'Piazza del Plebiscito', lat: 42.41711, lon: 12.10486 },
  { name: 'Fontana Grande', lat: 42.41482, lon: 12.10796 },
  { name: 'San Pellegrino', lat: 42.41425, lon: 12.10455 },
  { name: 'Palazzo dei Papi', lat: 42.41538, lon: 12.10085 },
  { name: 'Piazza della Rocca', lat: 42.42162, lon: 12.10682 },
  { name: 'Valle Faul', lat: 42.41775, lon: 12.10025 },
  { name: 'Porta Romana', lat: 42.41430, lon: 12.11012 }
];

function openDB() {
  return new Promise((ok, no) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
}

export async function cacheGet(key) {
  try {
    const db = await openDB();
    return await new Promise(ok => {
      const r = db.transaction(STORE).objectStore(STORE).get(key);
      r.onsuccess = () => ok(r.result || null);
      r.onerror = () => ok(null);
    });
  } catch {
    return null;
  }
}

export async function cachePut(key, value) {
  try {
    const db = await openDB();
    await new Promise((ok, no) => {
      const tx = db.transaction(STORE, 'readwrite');
      value === null ? tx.objectStore(STORE).delete(key) : tx.objectStore(STORE).put(value, key);
      tx.oncomplete = ok;
      tx.onerror = () => no(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

/** Elementi OpenStreetMap che servono accanto alla carta (nomi, fontane, monumenti), preparati da tools/carta/uscite.py. */
export async function fetchRealViterbo(onStatus = () => {}) {
  onStatus('Caricamento di Viterbo…');
  const res = await fetch((import.meta.env?.BASE_URL ?? '/') + 'data/viterbo-citta.json');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  if (!text.includes('"elements"')) throw new Error('dati incompleti');
  const base = (import.meta.env?.BASE_URL ?? '/') + 'data/', altre = await Promise.all(ZONE.map(z => fetch(base + `viterbo-${z.nome}-citta.json`).then(r => r.ok ? r.json() : null).catch(() => null)));      // luoghi delle frazioni
  const d = JSON.parse(text), noti = new Set(d.elements.map(e => e.type + e.id)); for (const a of altre) for (const e of a?.elements || []) if (!noti.has(e.type + e.id)) { noti.add(e.type + e.id); d.elements.push(e); }
  return { text: JSON.stringify(d) };
}
