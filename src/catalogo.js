// Tutto ciò che si può sbloccare: mezzi (varianti delle classi di guida), abiti, personaggi. Solo dati.
// Le cinque classi restano piedi, moto, bici, auto, gatto: ogni mezzo guida come la sua classe, con numeri propri.

/** vmax: velocità massima in piano, m/s: dati di mezzi equivalenti, arrotondati, più il 30% chiesto il 30/12/2026 (con la potenza per arrivarci). potenza W/kg, cx = resistenza dell'aria ½ρCdA/m (1/m), STIMATI: insieme danno l'accelerazione e fanno sentire salite e discese.
 *  spingi: oltre questa velocità (m/s) il piede non fa più presa. guida (moto e bici): spinta m/s², freno, sterzo; gamba: fin dove (m/s) le gambe spingono a piena forza; pronto: rapidità dello sterzo; assist = motore elettrico entro limite (28 km/h se manca); salto = velocità verticale dello stacco. */
export const MEZZI = {
  // ---- moto e scooter
  naked: { classe: 'moto', nome: 'Moto naked', nota: 'Potente e nervosa, 325 all’ora', premio: true, spinta: 10.5, vmax: 90.4, freno: 11, sterzo: 1, tono: 1, impenna: 1, lati: [.36, 1.02], massa: 260, potenza: 881, cx: .00112 },
  vespa: { classe: 'moto', nome: 'Vespa', nota: 'Agile nei vicoli, 115 all’ora', premio: true, spinta: 3.6, vmax: 32.5, freno: 8, sterzo: 1.15, tono: .72, impenna: 0, marce: 4, lati: [.36, .88], massa: 190, potenza: 62, cx: .0016 },
  scooter: { classe: 'moto', nome: 'Scooter', nota: 'Comodo e veloce, 145 all’ora', premio: true, spinta: 4.7, vmax: 39.8, freno: 9, sterzo: 1.05, tono: .8, impenna: 0, lati: [.36, .93], massa: 210, potenza: 101, cx: .00144 },
  ciclomotore: { classe: 'moto', nome: 'Motorino', nota: 'Cinquanta sbloccato, 90 all’ora', premio: true, spinta: 2.9, vmax: 25.4, freno: 7, sterzo: 1.25, tono: 1.25, impenna: 0, lati: [.3, .83], massa: 150, potenza: 45, cx: .00192 },
  cross: { classe: 'moto', nome: 'Moto da cross', nota: 'Fossi, sterrati e campi: 145 all’ora', premio: true, spinta: 8.6, vmax: 40.3, freno: 8.5, sterzo: 1.3, impenna: 1, lati: [.38, 1.05], massa: 185, potenza: 247, cx: .00224, terra: 1 },
  enduro: { classe: 'moto', nome: 'Enduro anni Ottanta', nota: 'Monocilindrica, sale ovunque: 180 all’ora', premio: true, spinta: 6.8, vmax: 50.6, freno: 7.5, sterzo: 1.12, impenna: 1, lati: [.38, 1.02], massa: 230, potenza: 268, cx: .00192, terra: 1 },
  special: { classe: 'moto', nome: 'Special 150 Bannella Racing', nota: 'Piombata, doppia aspirazione, 260 all’ora. Dosa il gas o impenna', premio: true, scuderia: true, spinta: 9.6, vmax: 72.3, freno: 10.5, sterzo: 1.34, tono: 1, impenna: 2, stabile: .45, marce: 4, lati: [.36, .88], massa: 165, potenza: 438, cx: .00108 },
  sportiva: { classe: 'moto', nome: 'Sportiva rossa', nota: 'Traliccio rosso e motore V4, 310 all’ora', premio: true, spinta: 10.2, vmax: 86.7, freno: 11, sterzo: 1.04, impenna: 1, lati: [.36, 1.0], massa: 260, potenza: 696, cx: .001 },
  motoev: { classe: 'moto', nome: 'Moto elettrica', nota: 'Telaio a piastre, coppia subito, 235 all’ora', premio: true, spinta: 9.6, vmax: 65, freno: 10.5, sterzo: 1.05, impenna: 1, lati: [.36, 1.0], massa: 255, potenza: 403, cx: .0012, elettrica: true },
  // ---- a spinta umana e micromobilità
  ebike: { classe: 'bici', nome: 'E-bike', nota: 'La salita non fa paura', spinta: 1.35, gamba: 8.08, assist: 3.56, freno: 7.2, sterzo: 1, salto: 3.3, pedala: true, lati: [.3, .86], massa: 100, batteria: true, cx: .0027 },
  muscolare: { classe: 'bici', nome: 'Bici muscolare', nota: 'Tutta gambe: in discesa vola', premio: true, spinta: 2.7, gamba: 2.58, assist: 0, freno: 7.2, sterzo: 1.05, salto: 3.4, pedala: true, scorre: .8, lati: [.3, .86], massa: 90, cx: .0027 },
  bmx: { classe: 'bici', nome: 'BMX', nota: 'Salti alti, sterzo pronto', premio: true, spinta: 3.0, gamba: 2.58, assist: 0, freno: 7, sterzo: 1.35, salto: 4.2, pedala: true, lati: [.3, .72], massa: 80, cx: .00315 },
  monopattino: { classe: 'bici', nome: 'Monopattino elettrico', nota: 'Silenzioso, 60 all’ora', premio: true, spinta: .6, gamba: 3, assist: 3.91, limite: 16.25, potenza: 23.4, freno: 6.5, sterzo: 1.3, pronto: 6, salto: 0, lati: [.26, .56], massa: 90, batteria: true, cx: .0042 },
  skate: { classe: 'bici', nome: 'Skateboard', nota: 'Spinte, ollie e discese: la velocità la dà la pendenza', premio: true, spinta: 2.4, gamba: 5.3, assist: 0, freno: 4.8, sterzo: 1.25, pronto: 6, salto: 3.9, scorre: .7, ruvido: 1.2, lati: [.28, .42], massa: 78, cx: .00255, spingi: 12.35 },
  pattini: { classe: 'bici', nome: 'Pattini in linea', nota: 'Passo lungo: 60 all’ora in piano, il resto lo fa la discesa', premio: true, spinta: 2.7, gamba: 5.46, assist: 0, freno: 5.6, sterzo: 1.55, pronto: 8, salto: 3.5, scorre: .7, ruvido: 1.2, lati: [.32, .36], massa: 78, cx: .00255, spingi: 16.9 },
  // ---- quattro (e tre) ruote: la fisica è in physics/varianti.js
  quadri: { classe: 'drone', nome: 'Quadricottero', nota: 'Otto motori elettrici: decolla in verticale e sorvola la città, 210 all’ora. Da Bannella si monta la guida automatica', massa: 480, vmax: 58.5, elettrica: { kW: 420 }, lati: [2.4, 2.4] },
  utilitaria: { classe: 'auto', nome: 'Utilitaria', nota: 'Tuttofare', premio: true, corpo: null, colore: 0x24485c, vmax: 65 },
  cinquecento: { classe: 'auto', nome: 'Citycar tonda', nota: 'Corta e scattante, V4 con turbina', premio: true, corpo: 'tonda', colore: 0xddd8cb, massa: 940, coppia: 1.2, vmax: 59.5 },
  panda: { classe: 'auto', nome: 'Pandino', nota: 'Leggera, passa ovunque', premio: true, corpo: 'scatola', colore: 0x8a1716, massa: 800, coppia: .96, vmax: 50.6 },
  pandino16: { classe: 'auto', nome: 'Pandino 2016 Bannella Racing', nota: 'V12 con turbina, da rally, quattro ruote motrici, 0–100 in meno di tre secondi', premio: true, scuderia: true, corpo: 'pandinotun', colore: 0xe6a91a, massa: 880, coppia: 5.98, vmax: 83.1, integrale: true, derapa: true, stabile: 1, presa: 1.95, cambio: .05, guida: 1 },
  assettata: { classe: 'auto', nome: 'Utilitaria da raduno', nota: 'Bassa, minigonne e alettone. V8 con turbina', premio: true, corpo: 'segbtun', colore: 0x1d5fb0, massa: 1080, coppia: 1.69, vmax: 70.2 },
  furgoncino: { classe: 'auto', nome: 'Furgoncino', nota: 'Passa dove il furgone no', premio: true, corpo: 'fino', colore: 0xeceded, massa: 1400, coppia: 1.3, largo: 3.8, vmax: 58.5 },
  pick: { classe: 'auto', nome: 'Pick-up', nota: 'Alto, per strade bianche e campi', premio: true, corpo: 'pick', colore: 0x3d4247, massa: 1950, coppia: 2.21, largo: 4.0, vmax: 61.4 },
  smart: { classe: 'auto', nome: 'Due posti', nota: 'Si gira in un vicolo', premio: true, corpo: 'duep', colore: 0xc3c7ca, massa: 860, coppia: 1.04, vmax: 52.4 },
  golf: { classe: 'auto', nome: 'Compatta sportiva', nota: 'V6 con turbina', premio: true, corpo: 'comptun', colore: 0x16181b, massa: 1250, coppia: 2.08, vmax: 74 },
  renegade: { classe: 'auto', nome: 'Fuoristrada', nota: 'Alta da terra', premio: true, corpo: 'quadro', colore: 0x5c6a4a, massa: 1450, coppia: 1.89, vmax: 65 },
  furgone: { classe: 'auto', nome: 'Furgone', nota: 'Per le consegne', premio: true, corpo: 'furg', colore: 0xeceded, massa: 1900, coppia: 1.56, largo: 4.2, vmax: 57.7 },
  apecar: { classe: 'auto', nome: 'Apecar', nota: 'Tre ruote, cassone e pazienza', premio: true, corpo: 'apecar', colore: 0x6f8f9a, massa: 480, coppia: .31, tono: 1.5, vmax: 22.8 },
  apecross: { classe: 'auto', nome: 'Ape Cross Bannella Racing', nota: 'Turbina, 0–100 da dragster, quattro ruote motrici incollate a terra. Spazio per il drift', premio: true, scuderia: true, corpo: 'apecross', colore: 0xe6a91a, massa: 430, coppia: 4.42, vmax: 65, integrale: true, derapa: true, stabile: 1, presa: 2.3, cambio: .05, guida: 1 },
  autobus: { classe: 'auto', nome: 'Autobus', nota: 'Linea urbana, solo strade larghe', premio: true, corpo: 'autobus', colore: 0xe9eaea, massa: 7200, coppia: 2.99, tono: .55, largo: 5.4, vmax: 32.5 },
  cittaev: { classe: 'auto', nome: 'Quadriciclo elettrico', nota: 'Due posti, telaio aperto, 105 all’ora', premio: true, corpo: 'cittaev', colore: 0xe06a1c, massa: 690, vmax: 28.9, elettrica: { a: 3.0, kW: 20 } },
  goccia: { classe: 'auto', nome: 'Goccia', nota: 'Elettrica affusolata: scivola nell’aria', premio: true, corpo: 'goccia', colore: 0x1f6f8c, massa: 1040, vmax: 57.7, elettrica: { a: 4.6, kW: 124 }, cd: .16 },
  furgoneev: { classe: 'auto', nome: 'Furgone elettrico', nota: 'Consegne in silenzio, 155 all’ora', premio: true, corpo: 'furgoneev', colore: 0xe9ebe8, massa: 1750, largo: 4.0, vmax: 43.3, elettrica: { a: 3.0, kW: 131 } },
  utilev: { classe: 'auto', nome: 'Tonda elettrica', nota: 'Utilitaria da città: pronta, zitta, 195 all’ora', premio: true, corpo: 'utilev', colore: 0x8fa9a3, massa: 1290, vmax: 54.2, elettrica: { a: 4.4, kW: 118 } },
  saetta: { classe: 'auto', nome: 'Saetta Bannella Racing', nota: 'Due posti elettrica della scuderia: un motore per ruota, quattro ruote sterzanti, 280 all’ora. Tiene la corsia, evita gli ostacoli e dosa la frenata: se tocchi lo sterzo comandi tu. Freno a mano e sterzo: curva ad angolo retto', premio: true, scuderia: true, corpo: 'saetta', colore: 0xe6a91a, prezzo: 100, assistita: true, sterza4: .4, rigida: 3.2, scatta: true, freni: 1.8, massa: 960, vmax: 77.8, elettrica: { a: 17, kW: 330 }, integrale: true, derapa: true, stabile: 1, presa: 2.4, guida: 1 },
  // ---- forze dell'ordine e soccorso: si ottengono solo con le loro missioni (missioni.js). base = telaio di partenza
  ccfuori: { classe: 'auto', nome: 'Fuoristrada dei Carabinieri', nota: 'Lento e testardo, va ovunque', servizio: 'cc', corpo: 'quadro', colore: 0x0c1a3a, massa: 1500, coppia: 1.75, integrale: true, vmax: 46 },
  ccmoto: { classe: 'moto', nome: 'Moto dei Carabinieri', nota: 'Da turismo: comoda e svelta, 215 all’ora', servizio: 'cc', base: 'enduro', spinta: 8, vmax: 60, freno: 10, sterzo: 1.08, impenna: 0, lati: [.38, 1.02], massa: 270, potenza: 380, cx: .0016 },
  ccberlina: { classe: 'auto', nome: 'Berlina veloce dei Carabinieri', nota: 'V6 con turbina, 285 all’ora', servizio: 'cc', corpo: 'berl', colore: 0x0c1a3a, massa: 1540, coppia: 3.3, integrale: true, presa: 1.35, freni: 1.35, stabile: 1, guida: 1, vmax: 79 },
  psauto: { classe: 'auto', nome: 'Volante leggera', nota: 'Utilitaria di quartiere della Polizia', servizio: 'ps', corpo: 'segb3', colore: 0x2f86c4, massa: 1120, coppia: 1.1, vmax: 47 },
  psfurgone: { classe: 'auto', nome: 'Furgone della Polizia', nota: 'Porta tutta la squadra', servizio: 'ps', corpo: 'vetrato', colore: 0x2f86c4, massa: 1750, coppia: 1.8, largo: 3.8, vmax: 50 },
  pscoupe: { classe: 'auto', nome: 'Coupé veloce della Polizia', nota: 'V8 con turbina, 300 all’ora', servizio: 'ps', corpo: 'comptun', colore: 0x2f86c4, massa: 1300, coppia: 3.6, integrale: true, presa: 1.5, freni: 1.45, stabile: 1, guida: 1, vmax: 83 },
  plauto: { classe: 'auto', nome: 'Utilitaria della Polizia locale', nota: 'Vicoli, varchi e pazienza', servizio: 'pl', corpo: 'tonda', colore: 0xe4e5e3, massa: 960, coppia: 1, vmax: 42 },
  plmoto: { classe: 'moto', nome: 'Moto della Polizia locale', nota: 'Apre la strada ai cortei', servizio: 'pl', base: 'naked', spinta: 8.6, vmax: 58, freno: 10.5, sterzo: 1.05, impenna: 0, lati: [.36, 1.02], massa: 260, potenza: 400, cx: .0014 },
  plsport: { classe: 'auto', nome: 'Compatta veloce della Polizia locale', nota: 'Per i trasporti urgenti, 260 all’ora', servizio: 'pl', corpo: 'segbtun', colore: 0xe4e5e3, massa: 1090, coppia: 2.7, integrale: true, presa: 1.4, freni: 1.35, stabile: 1, guida: 1, vmax: 72 },
  vfpompa: { classe: 'auto', nome: 'Autopompa', nota: 'Dodici tonnellate di sirena: solo strade larghe', servizio: 'vf', corpo: 'autopompa', colore: 0xa81010, massa: 9000, coppia: 4.6, tono: .55, largo: 5.2, vmax: 31 },
  vffuori: { classe: 'auto', nome: 'Fuoristrada dei Vigili del fuoco', nota: 'Fango, campi e strade bianche', servizio: 'vf', corpo: 'pick', colore: 0xa81010, massa: 1950, coppia: 2.4, integrale: true, largo: 4, vmax: 48 },
  vflampo: { classe: 'auto', nome: 'Soccorso rapido', nota: 'Il primo ad arrivare, 270 all’ora', servizio: 'vf', corpo: 'suvb', colore: 0xa81010, massa: 1420, coppia: 3.1, integrale: true, presa: 1.4, freni: 1.35, stabile: 1, guida: 1, vmax: 75 }
};
export const CLASSI = { moto: ['naked', 'vespa', 'scooter', 'ciclomotore', 'cross', 'enduro', 'motoev', 'sportiva', 'special', 'ccmoto', 'plmoto'], bici: ['ebike', 'muscolare', 'bmx', 'monopattino', 'skate', 'pattini'], auto: ['utilitaria', 'cinquecento', 'panda', 'pandino16', 'assettata', 'furgoncino', 'pick', 'smart', 'golf', 'renegade', 'furgone', 'apecar', 'apecross', 'autobus', 'cittaev', 'goccia', 'furgoneev', 'utilev', 'saetta', 'ccfuori', 'ccberlina', 'psauto', 'psfurgone', 'pscoupe', 'plauto', 'plsport', 'vfpompa', 'vffuori', 'vflampo'], drone: ['quadri'] };

export const ABITI = {
  quotidiano: { nome: 'Di tutti i giorni', nota: 'Come si esce di casa', tinte: {} },
  gialloblu: { nome: 'Gialloblù', nota: 'I colori della città', premio: true, tinte: { sopra: 0xf0b414, sotto: 0x15356e } },
  facchino: { nome: 'Bianco con fascia rossa', nota: 'Omaggio ai Facchini di Santa Rosa', premio: true, tinte: { sopra: 0xf4f1ea, sotto: 0xf1eee6 }, fascia: 0xa3121a },
  notte: { nome: 'Tutto nero', nota: 'Per le uscite notturne', premio: true, tinte: { sopra: 0x101114, sotto: 0x131417 } },
  peperino: { nome: 'Grigio peperino', nota: 'Si confonde con i muri', premio: true, tinte: { sopra: 0x6d6a64, sotto: 0x46443f } },
  corriere: { nome: 'Corriere', nota: 'Arancio ben visibile', premio: true, tinte: { sopra: 0xe0581c, sotto: 0x23262b } },
  terme: { nome: 'Acqua di sorgente', nota: 'Turchese e sabbia', premio: true, tinte: { sopra: 0x2f8f95, sotto: 0xb59f78 } },
  olio: { nome: 'Uliveto', nota: 'Verde e terra', premio: true, tinte: { sopra: 0x59662f, sotto: 0x5a4630 } },
  vino: { nome: 'Rosso di Tuscia', nota: 'Bordeaux e grafite', premio: true, tinte: { sopra: 0x6a1426, sotto: 0x2c2d31 } },
  estate: { nome: 'Lino chiaro', nota: 'Per l’estate in piazza', premio: true, tinte: { sopra: 0xe8dcc2, sotto: 0xa99472 } }
};
export const PERSONE = {
  uomo1: { nome: 'Marco', nota: 'Il tuo primo personaggio' }, donna1: { nome: 'Giulia', nota: 'Nuovo personaggio', premio: true }, uomo2: { nome: 'Dario', nota: 'Nuovo personaggio', premio: true },
  donna2: { nome: 'Rosa', nota: 'Nuovo personaggio', premio: true }, uomo3: { nome: 'Elio', nota: 'Nuovo personaggio', premio: true }, uomo4: { nome: 'Sante', nota: 'Nuovo personaggio', premio: true }
};
/** Ogni voce sbloccabile con la sua famiglia: { id, fam, nome, nota, classe? } */
export const PREMI = [...Object.entries(MEZZI).map(([id, m]) => ({ id, fam: 'mezzo', ...m })), ...Object.entries(ABITI).map(([id, m]) => ({ id, fam: 'abito', ...m })), ...Object.entries(PERSONE).map(([id, m]) => ({ id, fam: 'persona', ...m }))].filter(p => p.premio);
export const NOME_CLASSE = { piedi: 'A piedi', moto: 'Moto', bici: 'Bici', auto: 'Auto', gatto: 'Gatto', drone: 'Drone' };
