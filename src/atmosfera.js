// Tempo che cambia: sereno, velato, coperto, pioggia, schiarita. Da qui escono copertura del cielo, vento, foschia di fondovalle, bagnato e arcobaleno per tutto il resto.
import * as THREE from 'three';

export const TEMPI = { sereno: 'Sereno', velato: 'Velato', coperto: 'Coperto', pioggia: 'Pioggia', schiarita: 'Schiarita' };
// cumuli 0..1, velo alto 0..1, vento 0..1, pioggia 0..1, durata in secondi veri, dopo: con che probabilità
const STATI = {
  sereno: { cumuli: .16, velo: .05, vento: .22, piove: 0, dura: [200, 380], dopo: [['velato', .6], ['coperto', .4]] },
  velato: { cumuli: .34, velo: .62, vento: .34, piove: 0, dura: [140, 260], dopo: [['coperto', .55], ['sereno', .45]] },
  coperto: { cumuli: 1, velo: .75, vento: .80, piove: 0, dura: [100, 200], dopo: [['pioggia', .55], ['velato', .45]] },
  pioggia: { cumuli: 1, velo: 1, vento: .55, piove: 1, dura: [110, 220], dopo: [['schiarita', 1]] },
  schiarita: { cumuli: .52, velo: .12, vento: .42, piove: 0, dura: [130, 220], dopo: [['sereno', .7], ['velato', .3]] }
};
const PASSAGGIO = 38;                                         // secondi per cambiare davvero

// Uniform condivisi: oggetti semplici, così UniformsUtils.clone li copia per riferimento (vedi render/phases.js)
export const uNube = { x: 0, y: 0, z: 0, w: 0 };                // x,z di scorrimento già proiettati lungo il sole, forza, soglia
export const uBrezza = { x: 0, y: .3, z: .8, w: .6 };           // fase accumulata, forza, direzione (x, z)

/** Ombra delle nuvole sul punto di mondo p: due ottave di rumore calcolate, nessuna texture (il suolo ne usa già quasi sedici). */
export const NUBE_GLSL = `
float nuA(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float nuB(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nuA(i),nuA(i+vec2(1,0)),f.x),mix(nuA(i+vec2(0,1)),nuA(i+vec2(1,1)),f.x),f.y);}
float ombraNube(vec3 vista){vec3 p=cameraPosition+vista*mat3(viewMatrix);vec2 q=(p.xz-uNube.xy)*.0052;return 1.-uNube.z*smoothstep(uNube.w,uNube.w+.20,nuB(q)*.68+nuB(q*2.3+7.)*.32);}
`;

const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mx = (a, b, t) => a + (b - a) * t;

/** H(x,z) quota del terreno; inCentro(x,z) dentro le mura; caso: generatore (per le prove). */
export function creaAtmosfera({ H, inCentro, caso = Math.random, mobile }) {
  const S = {
    stato: 'sereno', scelta: 'vero', reale: null, forzato: null, cumuli: STATI.sereno.cumuli, velo: STATI.sereno.velo, vento: STATI.sereno.vento, piove: 0, bagnato: 0, asciugatura: 0, arco: 0, foschia: 0, valle: 0, luce: 1, resta: 0, raffica: 0,
    sole: new THREE.Vector3(0, 1, 0), cielo: { x: 0, y: 0 }, avviso: null
  };
  const fra = ([a, b]) => a + (b - a) * caso(); let nuovoPosto = 0, valleM = 0, conca = 0, dopoPioggia = 0;
  // si comincia con un tempo qualunque, più spesso bello: a Viterbo piove circa un giorno su quattro (STIMATO, non è un dato meteo)
  const vai = (k, subito) => { if (!STATI[k]) return; if (S.stato === 'pioggia' && k !== 'pioggia') dopoPioggia = 1; const cambia = k !== S.stato; S.stato = k; S.resta = fra(STATI[k].dura); if (subito) { const q = STATI[k]; S.cumuli = q.cumuli; S.velo = q.velo; S.vento = q.vento; S.piove = q.piove; S.bagnato = q.piove; } if (cambia && !subito) S.avviso?.(k); };
  { const c = caso(); vai(c < .5 ? 'sereno' : c < .72 ? 'velato' : c < .88 ? 'coperto' : 'schiarita', true); }
  S.vai = vai;
  /** 'auto' oppure uno dei tempi: resta quello finché non si cambia. */
  S.scegli = k => { S.scelta = STATI[k] || k === 'vero' ? k : 'auto'; if (STATI[k]) vai(k); else if (k === 'vero' && S.reale) vai(S.reale.stato); };
  /** Il tempo misurato adesso a Viterbo (meteo.js). subito: senza passaggio, all'avvio. */
  S.vero = (m, subito) => { S.reale = m; if (S.scelta !== 'vero' || S.forzato) return; vai(m.stato); if (subito) { S.cumuli = m.cumuli; S.velo = m.velo; S.vento = m.vento; S.piove = m.piove; S.bagnato = m.piove ? 1 : 0; } };
  /** Una sfida può chiedere la pioggia (o l'asciutto) per la sua durata; null = torna alla scelta di prima. */
  S.forza = k => { if (k === S.forzato) return; S.forzato = k; if (k) { vai(k, true); } else if (S.scelta === 'vero') { if (S.reale) vai(S.reale.stato); } else if (S.scelta !== 'auto') vai(S.scelta); };

  S.update = (dt, p, ora, alt) => {
    const vero = S.scelta === 'vero' && !S.forzato && S.reale, Q = vero || STATI[S.stato], k = 1 - Math.exp(-dt * 3 / PASSAGGIO);
    if (!S.forzato && (S.scelta === 'auto' || S.scelta === 'vero' && !S.reale) && (S.resta -= dt) < 0) { let c = caso(); for (const [n, q] of Q.dopo) if ((c -= q) < 0) { vai(n); break; } }
    S.cumuli += (Q.cumuli - S.cumuli) * k; S.velo += (Q.velo - S.velo) * k;
    // il vento rinforza prima della pioggia: l'aria si muove quando il cielo si chiude, non quando già piove
    S.vento += (Q.vento * (S.stato === 'coperto' && S.resta < 60 && S.scelta === 'auto' ? 1.2 : 1) - S.vento) * k;
    const piove = S.cumuli > .86 ? Q.piove : 0; S.piove += (piove - S.piove) * Math.min(1, dt / (piove ? 9 : 5)); if (S.piove < .004) S.piove = 0;
    // si bagna in mezzo minuto, si asciuga in tre: prima l'aria aperta, le pozze per ultime (lo fa la mappa del suolo)
    S.bagnato = S.piove > .05 ? Math.min(1, S.bagnato + dt / 26 * S.piove) : Math.max(0, S.bagnato - dt / (150 + 110 * S.velo)); if (S.stato !== 'schiarita' && S.stato !== 'pioggia') dopoPioggia = Math.max(0, dopoPioggia - dt / 30);
    const chiuso = sm(.42, .95, S.cumuli); S.chiuso = chiuso; S.luce = mx(1, .10, chiuso) * mx(1, .62, S.velo * (1 - chiuso));
    // arcobaleno: aria ancora umida, sole basso (sotto i 42°) che torna a passare
    const arco = dopoPioggia * sm(.2, .6, S.bagnato) * (1 - sm(.55, .85, S.cumuli)) * sm(2, 6, alt) * (1 - sm(36, 41, alt)); S.arco += (arco - S.arco) * Math.min(1, dt / 6);
    if (vero) { const f = Math.min(1, dt * .1); uBrezza.z += (vero.verso[0] - uBrezza.z) * f; uBrezza.w += (vero.verso[1] - uBrezza.w) * f; }      // il vento soffia da dove soffia davvero
    // brezza: la fase si accumula, così cambiare forza non fa saltare le foglie
    S.raffica = .5 + .5 * Math.sin(uBrezza.x * .31) * Math.sin(uBrezza.x * .173 + 1.7); uBrezza.x += dt * (.75 + 1.5 * S.vento); uBrezza.y = S.vento * (.55 + .9 * S.raffica);
    // le nuvole corrono con il vento; l'ombra cade lungo il raggio di sole, da una quota di 900 m
    const v = 5 + 16 * S.vento; S.cielo.x += uBrezza.z * v * dt; S.cielo.y += uBrezza.w * v * dt; const s = S.sole, q = 900 / Math.max(.12, s.y);
    uNube.x = S.cielo.x - s.x * q % 4e4; uNube.y = S.cielo.y - s.z * q % 4e4; uNube.z = .74 * sm(.10, .34, S.cumuli) * (1 - chiuso) * sm(3, 14, alt) * (1 - S.velo * .75); uNube.w = mx(.74, .34, S.cumuli);
    // foschia del mattino: si raccoglie dove il terreno fa conca (valle Faul e fossi fuori le mura), con aria ferma e cielo aperto; il sole alto la scioglie
    if ((nuovoPosto -= dt) < 0) { nuovoPosto = .8; const L = []; for (const r of [90, 190, 320]) for (let a = 0; a < 8; a++) L.push(H(p.x + Math.cos(a * .785 + r) * r, p.z + Math.sin(a * .785 + r) * r)); L.sort((a, b) => a - b); valleM = L[4]; conca = sm(3, 16, L[19] - L[2]); }
    S.valle = S.valle ? S.valle + (valleM - S.valle) * Math.min(1, dt * .5) : valleM;
    const mattino = vero ? vero.nebbia * 1.3 : sm(4.4, 6.2, ora) * (1 - sm(8.6, 10.6, ora)), dentro = inCentro?.(p.x, p.z) ? .5 : 1; S.foschia += (mattino * (1 - .85 * S.vento) * (1 - S.piove) * mx(.35, 1, conca) * dentro * mx(1, .6, chiuso) - S.foschia) * Math.min(1, dt * .35);
  };
  S.mobile = mobile; return S;
}
