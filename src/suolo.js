// L'unica risposta alla domanda «a che quota si appoggia?»: vale per veicoli, personaggio, arredo e telecamera.
// livello = quota da cui si guarda in giù (di solito i piedi del soggetto più un margine): sopra un ponte risponde l'impalcato,
// sotto lo stesso ponte risponde la strada di sotto. Contano solo i corpi fissi: auto e passanti non sono terreno.
// Il rilievo è sempre il limite inferiore, quindi non si finisce mai sotto terra.
export function creaQuota({ world, RAPIER, H, velo = () => null, scavo = null }) {
  const r = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), FISSI = RAPIER.QueryFilterFlags.ONLY_FIXED, vale = c => !velo()?.has(c.handle);
  return function getGroundHeight(x, z, livello, L = 6) {
    let t = H(x, z); if (livello === undefined) return t; if (scavo?.dentro(x, z)) t = scavo.H(x, z); r.origin.x = x; r.origin.y = livello; r.origin.z = z;
    const h = world.castRay(r, L, true, FISSI, undefined, undefined, undefined, vale), q = h ? h.timeOfImpact ?? h.toi : 0;
    return q > .002 ? Math.max(t, livello - q) : t;
  };
}
