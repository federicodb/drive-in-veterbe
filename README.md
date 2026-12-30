# Drive in Veterbe

Si gira per la Viterbo di oggi a piedi, in moto, in bici, in auto o nei panni di un gatto, dal browser del computer o del telefono. Strade, quote, muri, edifici, sensi unici, ZTL, fermate e orari vengono da rilievi e dati pubblici; dove il dato manca non si inventa: si stima e lo si scrive.

Sorgente: https://github.com/federicodb/drive-in-veterbe

## Avvio

```sh
npm install
npm run dev          # http://localhost:5173
npm run build        # versione da pubblicare in dist/
npm run test:fisica  # prove del solver dei veicoli, senza grafica
npm run indice       # aggiorna l'indice dei file e le novità
```

Serve Node 20.19 o successivo. Nessun account, nessuna chiave, nessun server: è un sito statico di circa 52 MB (chi gioca ne scarica fra 25 e 35 la prima volta), e la partita resta nel browser di chi gioca.

Parametri utili nell'indirizzo: `?debug` pannello di prova, `?tutto` tutto sbloccato, `?seme=N` soste sempre uguali, `?senzapalazzi` confronto senza i palazzi modellati a mano.

| Tasto | Azione | Tasto | Azione |
|---|---|---|---|
| 1–6 | piedi, moto, bici, auto, gatto, drone | F | aspetta, sali, scendi (treno e autobus) |
| WASD, Shift, Spazio | movimento | V | visuale |
| B | garage | C | clacson o campanello |
| M, L | mappa, sfide | Z | zoom della minimappa |
| G | dove andiamo | N, T | avanti di un'ora, pioggia |
| H, J, U | comandi, nascondi interfaccia, audio | P | foto reale del luogo |

## La logica in cinque righe

1. **La carta comanda.** La cartografia regionale 1:5000 e OpenStreetMap passano per gli strumenti Python di `tools/carta` e diventano pochi file compatti in `public/data`.
2. **Il browser costruisce.** All'avvio `src/real.js` trasforma quei file in città: suolo, case, muri, verde, segnaletica. Le texture si calcolano sulla scheda video, non si scaricano.
3. **Una sola verità per ogni domanda.** «A che quota si appoggia?» risponde `suolo.js`; «si può passare?» risponde `city.pub`; «di quanto mi scosto dall'asse?» risponde `libera.js`.
4. **Si paga solo ciò che si vede.** Visibilità calcolata sulla pianta, istanze vicine, livelli di dettaglio, qualità adattiva.
5. **Niente è risolto finché una prova nel browser non lo dice.** Gli strumenti in `tools/` guidano il gioco vero.

Il quadro completo è in [Architettura](docs/architettura.md).

## Come è nato, per tappe

| Tappa | Che cosa cambia |
|---|---|
| **1. Prototipo** (27 dic 2026) | Quartiere giocabile, mezzi di oggi al posto della cartolina medievale, gatto con scheletro, pipeline grafica in 12 fasi, veicoli simulati a 120 Hz |
| **2. La città vera** (27 dic) | Il terreno a 30 m non bastava: si passa alla carta regionale. Quote, muri e aree private diventano reali; Porta San Marco solo a piedi |
| **3. Occhi da viterbese** (28 dic) | Correzioni di chi ci abita: viale Capocci in piano, via Garibaldi e via Cavour con marciapiedi e soste, uscita di piazza del Plebiscito riaperta, arco di via Ascenzi |
| **4. Vie percorribili** (28 dic) | Tracciati calcolati metro per metro fuori da case e cordoli; navigatore; traffico con ore di punta, ZTL, precedenze e semafori; urti |
| **5. Una sola Viterbo** (28 dic) | Centro e periferia nella stessa carta di 3,3 × 3,5 km |
| **6. Il gioco** (28–29 dic) | Sfide mai ripetute, distintivi, mappa da scoprire, garage, contachilometri, memoria nel browser |
| **7. Realismo crudo** (29 dic) | Misure vere, soste che cambiano, passanti sui marciapiedi, segnaletica da Codice, notte a LED con fari veri, sottopasso di piazza Crispi, copertina illustrata |
| **8. Mezzi pubblici** (29 dic) | Treni FL3, Viterbo–Attigliano e Roma Nord, autobus Francigena e Cotral con gli orari veri; si aspetta, si sale, si scende |

I perché di ogni svolta sono nella [Cronistoria](docs/cronistoria.md) e nelle [Decisioni](docs/decisioni.md).

## Software usato

| Strumento | A che serve | Licenza |
|---|---|---|
| [three.js](https://threejs.org) 0.188 | grafica WebGL 2 | MIT |
| [Rapier](https://rapier.rs) 0.21 | collisioni e corpi rigidi, in WebAssembly | Apache 2.0 |
| [Vite](https://vite.dev) 8 | sviluppo e pacchetto finale | MIT |
| Python con NumPy, SciPy, Shapely, Pillow | dalla cartografia ai file del gioco | permissive |
| [Blender](https://www.blender.org) e MPFB 2 | modelli, da riga di comando | GPL |
| Chromium senza finestra | prove automatiche | BSD |

Due sole dipendenze arrivano a chi gioca. Il resto (pipeline grafica, solver dei veicoli, traffico, navigatore, audio, sfide) è scritto qui.

## Approccio aperto

- Solo software libero e dati con licenza aperta. Street View, Google Maps e Google Earth **non** sono fonti, e nulla è estratto da altri videogiochi.
- Ogni opera di terzi è in [CREDITS.md](CREDITS.md); ogni valore stimato è marcato `stimato` nel codice o STIMATO negli strumenti.
- I dati OpenStreetMap restano ODbL, i modelli CC BY 4.0, i caratteri OFL.
- Il codice è sotto [GNU AGPL 3.0](LICENSE) (`AGPL-3.0-only`): chi pubblica in rete una versione modificata deve offrirne il sorgente. Perché questa: [Decisioni](docs/decisioni.md#licenza-del-codice).

## Dove può andare

- **Efficienza**: caricamento a riquadri della città, texture KTX2, geometria calcolata in un worker. [Misure e priorità](docs/librerie.md).
- **Scala**: le frazioni come espansioni sbloccabili, con gli stessi strumenti. [Tabella di marcia](docs/tabella-di-marcia.md).
- **Resa**: opzioni di realismo con costi e benefici. [Piano](docs/piano-realismo.md).
- **Ciò che non va ancora**: [Problemi aperti](docs/problemi.md) e [Domande per chi conosce Viterbo](docs/domande.md).
