// Elenco dei comandi (tasto H): una sola fonte per la schermata in pausa. [tasti, che cosa fanno]
const GIRA = ['Mouse', 'Guardarti intorno (clic per catturarlo, Esc per lasciarlo)'], V = ['V', 'Inquadratura larga o vicina'], F = ['F', 'Entrare in una bottega, da fermi'], R = ['R', 'Rimetterti in strada se resti incastrato'];
export const COMANDI = {
  piedi: ['A piedi', [['W A S D', 'Camminare'], ['Shift', 'Correre: tieni premuto, o un tocco per continuare'], ['Spazio', 'Saltare'], ['C', 'Chiedere permesso'], ['F', 'Salire su autobus e treni, entrare nelle botteghe'], GIRA, R]],
  moto: ['In moto', [['W S', 'Gas e freno'], ['A D', 'Sterzare'], ['Shift', 'Guida sportiva'], ['Spazio', 'Impennare'], ['C', 'Clacson'], ['K', 'Guida assistita sì o no, se montata da Bannella (elettriche)'], F, V, R]],
  bici: ['In bici, skate, pattini', [['W S', 'Pedalare e frenare'], ['A D', 'Sterzare'], ['Shift', 'Correre: tieni premuto, o un tocco per continuare'], ['Spazio', 'Saltare'], ['C', 'Campanello'], ['K', 'Guida assistita sì o no, se montata da Bannella (elettriche)'], F, V, R]],
  auto: ['In auto', [['W S', 'Gas, freno e retromarcia'], ['A D', 'Sterzare'], ['Spazio', 'Freno a mano'], ['Q E', 'Scalare e salire di marcia'], ['K', 'Guida assistita sì o no, se il mezzo la monta (anche Ctrl)'], ['C', 'Clacson'], F, V, R]],
  gatto: ['Da gatto', [['W A S D', 'Muoverti'], ['Shift', 'Correre: tieni premuto, o un tocco per continuare'], ['Spazio', 'Saltare sul cerchio luminoso o su per i muri'], ['C', 'Scendere dal tetto, miagolare'], ['V', 'Visuale esterna o dal dorso'], R]],
  drone: ['In volo', [['W A S D', 'Volare e girare'], ['Spazio', 'Salire'], ['Shift', 'Scendere'], ['K', 'Guida automatica sì o no, se montata da Bannella'], V, R]]
};
export const SEMPRE = [['1 – 6', 'A piedi, moto, bici, auto, gatto, drone'], ['M', 'Mappa'], ['L', 'Sfide'], ['B', 'Garage'], ['B B', 'In auto: riparazione immediata'], ['G', 'Dove andiamo?'], ['H', 'Questi comandi'], ['Z', 'Ingrandire la mappa piccola'], ['P', 'Foto reale del posto'], ['U', 'Audio'], ['J', 'Nascondere i riquadri'], ['N', 'Un’ora avanti'], ['T', 'Pioggia o sereno'], ['Esc', 'Menu']];
// a dito: gli stessi tasti che si vedono sullo schermo
const LEVA = 'Pollice sinistro', DITO = ['Trascina a destra', 'Guardarti intorno'], CLAC = ['Altoparlante', 'Clacson, campanello, permesso'], GF = [['Gas', 'Accelerare'], ['Freno', 'Frenare, poi retromarcia']];
const TOCCO = {
  piedi: ['A piedi', [[LEVA, 'Camminare'], ['Salto', 'Saltare'], ['Corri', 'Correre: tieni premuto, o un tocco per continuare'], DITO, CLAC]],
  moto: ['In moto', [[LEVA, 'Sterzare'], ...GF, ['Sport', 'Guida sportiva'], ['Impenna', 'Impennare'], DITO, CLAC]],
  bici: ['In bici, skate, pattini', [[LEVA, 'Sterzare'], ['Pedala', 'Andare avanti'], ['Freno', 'Frenare'], ['Corri', 'Spingere forte'], ['Salto', 'Saltare'], DITO, CLAC]],
  auto: ['In auto', [[LEVA, 'Sterzare'], ...GF, ['A mano', 'Freno a mano'], DITO, CLAC]],
  gatto: ['Da gatto', [[LEVA, 'Muoverti'], ['Salto', 'Saltare sul cerchio luminoso o su per i muri'], ['Corri', 'Correre'], ['Altoparlante', 'Scendere dal tetto, miagolare'], DITO]],
  drone: ['In volo', [[LEVA, 'Girare'], ['Avanti', 'Volare avanti'], ['Indietro', 'Volare indietro'], ['Sali', 'Salire'], ['Scendi', 'Scendere'], DITO]]
};
const TOCCO_SEMPRE = [['Minimappa', 'Aprire la mappa e scegliere una meta'], ['Menu', 'Mezzi, sfide, garage, foto, audio, visuale: il gioco aspetta']];
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
/** Riempie il contenitore; modo: come ci si sta muovendo adesso, messo per primo e in evidenza. */
export function mostraComandi(dove, modo) {
  const dito = document.body.classList.contains('touch'), C = dito ? TOCCO : COMANDI;
  const blocco = (t, righe, ora) => { const s = el('section', 'cm-blocco' + (ora ? ' ora' : '')); s.append(el('h3', '', t)); if (ora) s.append(el('p', '', 'Come ti muovi adesso')); const d = el('dl'); for (const [k, c] of righe) { const r = el('div'), dt = el('dt'); for (const q of k === '1 – 6' || dito ? [k] : k.split(' ')) dt.append(el('kbd', '', q)); r.append(dt, el('dd', '', c)); d.append(r); } s.append(d); return s; };
  dove.replaceChildren(...[modo && C[modo] && blocco(...C[modo], true), blocco('Sempre', dito ? TOCCO_SEMPRE : SEMPRE), ...Object.entries(C).filter(([k]) => k !== modo).map(([, c]) => blocco(...c))].filter(Boolean));
}
