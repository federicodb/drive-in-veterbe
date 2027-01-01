# Metodo replicabile: riferimenti stradali, Blender 1:1 e cottura selettiva Colab

Flusso di lavoro a **costo 0 € di API**, **100% open source** e compatibile con la licenza AGPL 3.0 per rifinire edifici, arredi urbani e segnaletica reale di Viterbo partendo da riferimenti fotografici aperti.

## Regole di base
- **Nessuna foto entra nel repository Git** né come texture nel gioco: tutto il materiale di riferimento e i `.blend` di lavoro vivono fuori dal repo in `~/.cache/viterbo-lavoro/riferimenti/`.
- **Solo fonti open gratuite:** Panoramax (`api.panoramax.xyz`), Mapillary API v4 (opzionale con `MAPILLARY_TOKEN`), Wikimedia Commons (solo `CC0`, `CC BY`, `PD`).
- **Nel gioco entrano solo geometrie e materiali procedurali/vertici** (convenzione `tools/blender/landmark.py` e `src/palazzi.js`).

---

## Ciclo operativo in 5 passi

### 1. Estrarre i riferimenti reali (sul portatile · 0 crediti Colab)
```bash
node tools/riferimenti/estrai.mjs
```
Di default campiona ogni 28 m le 4 vie prioritarie (`Via San Pellegrino`, `Via Aurelio Saffi`, `Corso Italia`, `Via Cavour`). Per altre vie:
```bash
node tools/riferimenti/estrai.mjs --vie "Via Garibaldi,Piazza del Plebiscito" --passo 25
```
Se possiedi un token gratuito Mapillary:
```bash
MAPILLARY_TOKEN=... node tools/riferimenti/estrai.mjs
```

### 2. Scattare il gioco nella stessa posa (sul portatile · 0 crediti Colab)
Con il server di sviluppo attivo (`http://localhost:5174/`):
```bash
node tools/riferimenti/scatta.mjs
```
Per riscattare solo pochi scorci dopo una modifica in Blender:
```bash
node tools/riferimenti/scatta.mjs --id via-san-pellegrino_001,via-san-pellegrino_002
```

### 3. Audit «Realtà vs Gioco» (sul portatile · 0 crediti Colab)
```bash
node tools/riferimenti/tavola.mjs
```
Apri `~/.cache/viterbo-lavoro/riferimenti/index.html` nel browser: confronta **Realtà | Gioco**, segna stato (`Da sistemare` / `In Blender` / `OK`), categorie (`Edificio/Facciata`, `Arredo urbano`, `Segnaletica reale`, `Verde/Tinta`), note ed esporta la lista interventi in JSON.

### 4. Modellare in Blender 1:1 (sul portatile · 0 crediti Colab)
Copia il comando direttamente dalla scheda HTML (oppure lancialo da terminale):
```bash
sh tools/blender/bl.sh -P "$PWD/tools/riferimenti/scena_blender.py" -- <id_scatto>
```
Il file `.blend` salvato in `~/.cache/viterbo-lavoro/riferimenti/blend/<id_scatto>.blend` contiene:
- **Camera calibrata** nella stessa posa del gioco (`OX=185, OZ=330`, `FOV=60°`) con la foto reale in **Background Image** (premi `Numpad 0` per modellare in sovrapposizione prospettica);
- **Contesto 3D** (`Riferimento`: suolo reale locale, volumi edifici circostanti, segnaposto scala umana 1,75 m);
- **Collezioni ordinate** (`Edifici`, `Arredi`, `Segnaletica`) pronte per esportare i modelli nel progetto.

### 5. Cottura selettiva su Google Colab Pro (gestione rigorosa del budget)
Usa Colab **solo a fine lotto** (es. dopo aver completato un'intera via con modifiche a sagome/altezze di edifici), mai per arredi, segnaletica o singoli ritocchi.

| Attività | Dove gira | Costo stimato Colab |
|---|---|---:|
| Estrazione foto, scatti gioco, tavola HTML | Portatile | **0** |
| Scena Blender 1:1, modellazione, export `.glb` | Portatile | **0** |
| Arredi, segnaletica, ritocchi tinta/facciata | Portatile | **0** |
| Luce cielo/muri incrementale (`tools/cielo/aggiorna.sh`) | Colab **T4** | **~0,03–0,15 unità** |
| Eventuali bake Cycles in batch | Colab **T4** | **~0,15–0,40 unità** |

**Guardrail obbligatori (budget 100 unità/mese inclusi in Colab Pro):**
1. **Solo GPU `T4`** e `--max-min 15` (mai L4/A100/H100 senza consenso esplicito).
2. **Tetto mensile progetto:** max **15 unità/mese** (restano 85 unità di margine).
3. Controllare **prima** `colab usage` e **dopo** `colab sessions` (nessuna sessione lasciata accesa).
4. Se il saldo residuo o la stima del lotto supera la soglia, fermarsi e avvisare prima di avviare.

Infine rilancia `node tools/riferimenti/scatta.mjs --via <slug>` e `node tools/riferimenti/tavola.mjs` per verificare il prima/dopo.
