---
name: viterbo-visual
description: Verifica visiva e prestazionale di Viterbo 2027 (foto nel gioco, fasi di rendering, profilo CPU/GPU, prova di guida, studio del gatto, Blender headless). Usala dopo ogni modifica a grafica, modelli o fisica.
---
1. `npm run test:fisica` — solver del veicolo, senza grafica.
2. `sh tools/build-prova.sh`, poi in sottofondo `npx vite preview --outDir tools/out/dist --port 4174 --strictPort` (fermalo alla fine). Si prova la build: il server dev può servire moduli vecchi.
3. Un solo browser alla volta, foto in `tools/out/shots/`:
   - `node tools/foto.mjs [mob] nome:luogo:ora:mezzo …`
   - `node tools/fasi.mjs [luogo] [ora]` fasi 01–12 · `node tools/riflesso.mjs` buffer del riflesso
   - `node tools/guida.mjs` guida reale · `node tools/pannello.mjs` banco prova
   - `node tools/fps.mjs [mob]` · `node tools/cpu.mjs [mob]` · `node tools/profilo.mjs [mob]`
   - `node tools/studio-gatto.mjs` (richiede il server dev: `URL_GIOCO=http://localhost:5173/`)
   - `node tools/mezzi.mjs flotta|moto|bici|auto` provino mezzi · `node tools/pedala.mjs bici|piedi|moto` pose in movimento · `node tools/passanti.mjs [mob] luogo ora`
   - `node tools/studio-persone.mjs cast|moto` persone in studio (server dev)
   - `node tools/luoghi.mjs [mob] prefisso [nome …]` foto da punti fissi di porte, mura e facciate (ORA=21 per la notte)
   - `node tools/porte.mjs` posizione e luce delle porte · `node tools/attraversa.mjs piedi|auto [1/2] [nome]` le attraversa davvero
   - `node tools/rilievo.mjs` terreno = fisica, varchi abusivi nella cinta, confine privato, oggetti in strada: deve dare 0 abusivi, 0 buchi, 0 in strada
   - dati rilevati: `tools/carta/` terreno.py, carta.py, uscite.py in quest'ordine (sorgenti in `assets-src/carta/`). Mai aggiungere a mano strade, varchi o segnali: solo da carta o OSM
   - `node tools/appoggio.mjs bici|moto` distanza ruote-suolo in marcia: mai oltre 3 cm sotto · `sh tools/tavola.sh out.jpg nome …` foto da luoghi.mjs in una tavola
   - texture: tutte procedurali, cotte dalla GPU all'avvio (`src/procedurali.js`), in metri reali (`LATO`). Pavimentazione = sampietrini neri lucidi, il resto asfalto
   - posti auto: `tools/carta/soste.py` (ORTO=cartella con p_ANNO.npy) scrive soste.json, poi `uscite.py`
   - parco circolante: `tools/blender/bl.sh -P tools/blender/parco.py -- <sorgenti> <uscita>` poi `tools/comprimi.sh parco.glb public/assets/models/parco.glb 2048`
   - rigenerare i modelli: `sh tools/persone.sh uomo1 …`; `tools/blender/bl.sh -P tools/blender/mezzi.py -- assets-src tools/out/mezzi auto|moto|bici` poi `tools/comprimi.sh`
4. Guarda sempre le foto prima di dichiarare finito. Obiettivi: desktop ≤300 chiamate / 750k tri, telefono ≤150 / 300k.
5. Modelli: sorgenti in `assets-src/` (fuori da Git), script in `tools/blender/`, avvio con `tools/blender/bl.sh`. Ogni modello CC BY va in `CREDITS.md`.
