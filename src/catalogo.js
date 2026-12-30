// Tutto ciò che si può sbloccare: mezzi (varianti delle classi di guida), abiti, personaggi. Solo dati.
// Le cinque classi restano piedi, moto, bici, auto, gatto: ogni mezzo guida come la sua classe, con numeri propri.

/** vmax: velocità massima vera in piano, m/s (dati di mezzi equivalenti, arrotondati). potenza W/kg, cx = resistenza dell'aria ½ρCdA/m (1/m), STIMATI: insieme danno l'accelerazione e fanno sentire salite e discese.
 *  spingi: oltre questa velocità (m/s) il piede non fa più presa. guida (moto e bici): spinta m/s², freno, sterzo; gamba: fin dove (m/s) le gambe spingono a piena forza; pronto: rapidità dello sterzo; assist = motore elettrico entro limite (25 km/h se manca); salto = velocità verticale dello stacco. */
export const MEZZI = {
  // ---- moto e scooter
  naked: { classe: 'moto', nome: 'Moto naked', nota: 'Potente e nervosa, 250 all’ora', premio: true, spinta: 10.5, vmax: 69.5, freno: 11, sterzo: 1, tono: 1, impenna: 1, lati: [.36, 1.02], massa: 260, potenza: 500, cx: .0014 },
  vespa: { classe: 'moto', nome: 'Vespa', nota: 'Agile nei vicoli, 90 all’ora', premio: true, spinta: 3.6, vmax: 25, freno: 8, sterzo: 1.15, tono: .72, impenna: 0, marce: 4, lati: [.36, .88], massa: 190, potenza: 45, cx: .0020 },
  scooter: { classe: 'moto', nome: 'Scooter', nota: 'Comodo e veloce, 110 all’ora', premio: true, spinta: 4.7, vmax: 30.6, freno: 9, sterzo: 1.05, tono: .8, impenna: 0, lati: [.36, .93], massa: 210, potenza: 66, cx: .0018 },
  ciclomotore: { classe: 'moto', nome: 'Motorino', nota: 'Cinquanta sbloccato, 70 all’ora', premio: true, spinta: 2.9, vmax: 19.5, freno: 7, sterzo: 1.25, tono: 1.25, impenna: 0, lati: [.3, .83], massa: 150, potenza: 34, cx: .0024 },
  cross: { classe: 'moto', nome: 'Moto da cross', nota: 'Fossi, sterrati e campi: 110 all’ora', premio: true, spinta: 8.6, vmax: 31, freno: 8.5, sterzo: 1.3, impenna: 1, lati: [.38, 1.05], massa: 185, potenza: 190, cx: .0028, terra: 1 },
  enduro: { classe: 'moto', nome: 'Enduro anni Ottanta', nota: 'Monocilindrica, sale ovunque: 140 all’ora', premio: true, spinta: 6.8, vmax: 38.9, freno: 7.5, sterzo: 1.12, impenna: 1, lati: [.38, 1.02], massa: 230, potenza: 145, cx: .0024, terra: 1 },
  special: { classe: 'moto', nome: 'Special 150 Bannella Racing', nota: 'Piombata, doppia aspirazione, 200 all’ora. Dosa il gas o impenna', premio: true, scuderia: true, spinta: 9.6, vmax: 55.6, freno: 10.5, sterzo: 1.34, tono: 1, impenna: 2, stabile: .45, marce: 4, lati: [.36, .88], massa: 165, potenza: 262, cx: .00135 },
  sportiva: { classe: 'moto', nome: 'Bicilindrica sportiva', nota: 'Traliccio rosso e motore a L, 240 all’ora', premio: true, spinta: 10.2, vmax: 66.7, freno: 11, sterzo: 1.04, impenna: 1, lati: [.36, 1.0], massa: 260, potenza: 390, cx: .00125 },
  motoev: { classe: 'moto', nome: 'Moto elettrica', nota: 'Telaio a piastre, coppia subito, 180 all’ora', premio: true, spinta: 9.6, vmax: 50, freno: 10.5, sterzo: 1.05, impenna: 1, lati: [.36, 1.0], massa: 255, potenza: 310, cx: .0015, elettrica: true },
  // ---- a spinta umana e micromobilità
  ebike: { classe: 'bici', nome: 'E-bike', nota: 'La salita non fa paura', spinta: 1.35, gamba: 5, assist: 3.1, freno: 7.2, sterzo: 1, salto: 3.3, pedala: true, lati: [.3, .86], massa: 100, batteria: true, cx: .0036 },
  muscolare: { classe: 'bici', nome: 'Bici muscolare', nota: 'Tutta gambe: in discesa vola', premio: true, spinta: 2.7, assist: 0, freno: 7.2, sterzo: 1.05, salto: 3.4, pedala: true, scorre: .8, lati: [.3, .86], massa: 90, cx: .0036 },
  bmx: { classe: 'bici', nome: 'BMX', nota: 'Salti alti, sterzo pronto', premio: true, spinta: 3.0, assist: 0, freno: 7, sterzo: 1.35, salto: 4.2, pedala: true, lati: [.3, .72], massa: 80, cx: .0042 },
  monopattino: { classe: 'bici', nome: 'Monopattino elettrico', nota: 'Silenzioso, 45 all’ora', premio: true, spinta: .6, gamba: 3, assist: 3.4, limite: 12.5, potenza: 18, freno: 6.5, sterzo: 1.3, pronto: 6, salto: 0, lati: [.26, .56], massa: 90, batteria: true, cx: .0042 },
  skate: { classe: 'bici', nome: 'Skateboard', nota: 'Spinte, ollie e discese: la velocità la dà la pendenza', premio: true, spinta: 2.4, gamba: 3, assist: 0, freno: 4.8, sterzo: 1.25, pronto: 6, salto: 3.9, scorre: .7, ruvido: 1.2, lati: [.28, .42], massa: 78, cx: .0034, spingi: 9.5 },
  pattini: { classe: 'bici', nome: 'Pattini in linea', nota: 'Passo lungo: 45 all’ora in piano, il resto lo fa la discesa', premio: true, spinta: 2.7, gamba: 3.4, assist: 0, freno: 5.6, sterzo: 1.55, pronto: 8, salto: 3.5, scorre: .7, ruvido: 1.2, lati: [.32, .36], massa: 78, cx: .0034, spingi: 13 },
  // ---- quattro (e tre) ruote: la fisica è in physics/varianti.js
  quadri: { classe: 'drone', nome: 'Quadricottero', nota: 'Decolla in verticale e sorvola la città, 160 all’ora', premio: true, massa: 480, vmax: 45, lati: [2.4, 2.4] },
  utilitaria: { classe: 'auto', nome: 'Utilitaria', nota: 'Tuttofare', premio: true, corpo: null, colore: 0x24485c, vmax: 50.0 },
  cinquecento: { classe: 'auto', nome: 'Citycar tonda', nota: 'Corta e scattante', premio: true, corpo: 'tonda', colore: 0xddd8cb, massa: 940, coppia: .92, vmax: 45.8 },
  panda: { classe: 'auto', nome: 'Pandino', nota: 'Leggera, passa ovunque', premio: true, corpo: 'scatola', colore: 0x8a1716, massa: 800, coppia: .74, vmax: 38.9 },
  pandino16: { classe: 'auto', nome: 'Pandino 2016 Bannella Racing', nota: 'Bicilindrico turbo da rally, quattro ruote motrici, 0–100 in meno di tre secondi', premio: true, scuderia: true, corpo: 'pandinotun', colore: 0xe6a91a, massa: 880, coppia: 4.6, vmax: 63.9, integrale: true, derapa: true, stabile: 1, presa: 1.95, cambio: .05, guida: 1 },
  assettata: { classe: 'auto', nome: 'Utilitaria da raduno', nota: 'Bassa, minigonne e alettone', premio: true, corpo: 'segbtun', colore: 0x1d5fb0, massa: 1080, coppia: 1.3, vmax: 54.0 },
  furgoncino: { classe: 'auto', nome: 'Furgoncino', nota: 'Passa dove il furgone no', premio: true, corpo: 'fino', colore: 0xeceded, massa: 1400, coppia: 1.0, largo: 3.8, vmax: 45.0 },
  pick: { classe: 'auto', nome: 'Pick-up', nota: 'Alto, per strade bianche e campi', premio: true, corpo: 'pick', colore: 0x3d4247, massa: 1950, coppia: 1.7, largo: 4.0, vmax: 47.2 },
  smart: { classe: 'auto', nome: 'Due posti', nota: 'Si gira in un vicolo', premio: true, corpo: 'duep', colore: 0xc3c7ca, massa: 860, coppia: .8, vmax: 40.3 },
  golf: { classe: 'auto', nome: 'Compatta sportiva', nota: 'La più veloce', premio: true, corpo: 'comptun', colore: 0x16181b, massa: 1250, coppia: 1.6, vmax: 56.9 },
  renegade: { classe: 'auto', nome: 'Fuoristrada', nota: 'Alta da terra', premio: true, corpo: 'quadro', colore: 0x5c6a4a, massa: 1450, coppia: 1.45, vmax: 50.0 },
  furgone: { classe: 'auto', nome: 'Furgone', nota: 'Per le consegne', premio: true, corpo: 'furg', colore: 0xeceded, massa: 1900, coppia: 1.2, largo: 4.2, vmax: 44.4 },
  apecar: { classe: 'auto', nome: 'Apecar', nota: 'Tre ruote, cassone e pazienza', premio: true, corpo: 'apecar', colore: 0x6f8f9a, massa: 480, coppia: .24, tono: 1.5, vmax: 17.5 },
  apecross: { classe: 'auto', nome: 'Ape Cross Bannella Racing', nota: 'Turbina, 0–100 da dragster, quattro ruote motrici incollate a terra. Spazio per il drift', premio: true, scuderia: true, corpo: 'apecross', colore: 0xe6a91a, massa: 430, coppia: 3.4, vmax: 50, integrale: true, derapa: true, stabile: 1, presa: 2.3, cambio: .05, guida: 1 },
  autobus: { classe: 'auto', nome: 'Autobus', nota: 'Linea urbana, solo strade larghe', premio: true, corpo: 'autobus', colore: 0xe9eaea, massa: 7200, coppia: 2.3, tono: .55, largo: 5.4, vmax: 25.0 },
  cittaev: { classe: 'auto', nome: 'Quadriciclo elettrico', nota: 'Due posti, telaio aperto, 80 all’ora', premio: true, corpo: 'cittaev', colore: 0xe06a1c, massa: 690, vmax: 22.2, elettrica: { a: 3.0, kW: 15 } },
  goccia: { classe: 'auto', nome: 'Goccia', nota: 'Elettrica affusolata: scivola nell’aria', premio: true, corpo: 'goccia', colore: 0x1f6f8c, massa: 1040, vmax: 44.4, elettrica: { a: 4.6, kW: 95 }, cd: .16 },
  furgoneev: { classe: 'auto', nome: 'Furgone elettrico', nota: 'Consegne in silenzio, 120 all’ora', premio: true, corpo: 'furgoneev', colore: 0xe9ebe8, massa: 1750, largo: 4.0, vmax: 33.3, elettrica: { a: 3.0, kW: 85 } }
};
export const CLASSI = { moto: ['naked', 'vespa', 'scooter', 'ciclomotore', 'cross', 'enduro', 'motoev', 'sportiva', 'special'], bici: ['ebike', 'muscolare', 'bmx', 'monopattino', 'skate', 'pattini'], auto: ['utilitaria', 'cinquecento', 'panda', 'pandino16', 'assettata', 'furgoncino', 'pick', 'smart', 'golf', 'renegade', 'furgone', 'apecar', 'apecross', 'autobus', 'cittaev', 'goccia', 'furgoneev'], drone: ['quadri'] };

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
