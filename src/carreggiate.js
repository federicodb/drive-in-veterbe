// Carreggiate piane e praticabili: quote dei nodi del terreno sotto le vie, già calcolate da tools/carreggiate_cuoci.mjs (profilo lungo l'asse, sezione piana, 2% di bombatura).
/** dati: quanti nodi, poi cinque piani di byte: salto di indice (3) e differenza di quota in centimetri dal nodo di prima (2). */
export function posaCarreggiate(carta, dati) {
  if (!dati) return; const m = new DataView(dati).getUint32(0, true), b = new Uint8Array(dati, 4), h = carta.griglia.h;
  for (let i = 0, k = 0, y = 0; i < m; i++) { k += b[i] | b[m + i] << 8 | b[2 * m + i] << 16; y += (b[3 * m + i] | b[4 * m + i] << 8) << 16 >> 16; h[k] = y * .01; }
}
