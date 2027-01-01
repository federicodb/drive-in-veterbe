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

### 6. Checklist Digital Twin 1:1 da foto (standard obbligatorio per ogni via/piazza)
Quando si confrontano le foto reali di una via, piazza o vicolo con il gioco, vanno rilevati e modellati fedelmente:
- **Architettura dei palazzi**: numero e proporzioni esatte di piani, finestre, persiane/scuri, portoni ad arco/architravati, ghiere, cornici marcapiano, mensole, buche pontaie, **balconi** (con ringhiere/balaustre reali), **terrazzi** e **profferli viterbesi** completi (ballatoio, scala, parapetto, sottoscala, tettoia).
- **Vere vetrine dei negozi**: forma delle aperture al piano terra, insegne, tende parasole, espositori e luci interne reali (non generiche).
- **Arredi urbani non segnalati su OSM**: panchine, dissuasori, paracarri, fioriere, botti, lavagne-menu, ombrelloni/dehors, lanterne storiche a braccio o su parapetto, fontanelle.
- **Verde reale a scala esatta**: alberi e cespugli con specie e grandezza corrispondenti alle foto, **vasi di piante** (terracotta/peperino), **rampicanti, edera e gelsomino sulle pareti** e sui balconi.
- **Esclusioni obbligatorie (mai modellare)**: **lavori in corso, impalcature/ponteggi, transenne temporanee di cantiere**, bidoni temporanei o veicoli di passaggio.

### 7. Distribuzione calcoli (GPU locale NVIDIA 6 GB vs Colab T4) e minimizzazione token
Quando si lavora su una macchina con **NVIDIA 6 GB VRAM + 16 GB RAM** (o in abbinamento a Colab Pro):

| Carico di lavoro | Dove eseguirlo | Perché |
|---|---|---|
| Compilazione `landmark.glb` (`tools/blender/landmark.sh`) | **Locale (CPU/OptiX)** | 0 crediti Colab, zero upload/download, ~3–5× più rapido su i7 Ultra |
| Scatti CDP di verifica (`scatta.mjs`) | **Locale (GPU NVIDIA)** | Avvio Chromium/WebGL in ~10–15 s, nessun timeout |
| Bake AO / normal / texture di un singolo quartiere | **Locale (CUDA/OptiX 6 GB)** | Immediato e gratuito |
| Luce cielo/muri su tutta la città (`tools/cielo/aggiorna.sh`) | **Locale CUDA** (batch ridotto ≤ 6 GB) oppure **Colab T4** | Se la VRAM 6 GB non basta o si fa `COMPLETA=1`, si delega a T4 in un solo comando batch |
| Analisi immagini / segmentazione facciate in batch su 300+ foto | **Colab T4 (16 GB VRAM)** | Un solo invio batch con `invia.sh`, restituisce un JSON compatto |

**Regole per minimizzare il consumo di token AI:**
1. **Un solo comando batch per fase**: concatenare estrazione → scatti → tavola (o modifica → `landmark.sh` → `npm run build` → scatto di verifica) invece di lanciare micro-comandi separati.
2. **Mai leggere decine di foto in chat**: usare gli script locali/Colab per produrre un **JSON sintetico di misure** (quote, numero piani, finestre, balconi, profferli) e ispezionare in chat solo i 2–3 fotogrammi chiave per via.
3. **Una chat nuova per quartiere** (o `/compact` a fine quartiere): mantiene il contesto snello ed evita di ritrasmettere centinaia di turni vecchi.
4. **Su 16 GB RAM**: in `aggiorna.sh` eseguire i 3 esportatori Chromium in sequenza invece che in parallelo se il sistema inizia a swappare.

### 8. Espansione per anelli concentrici e raccordo ricorsivo multi-vista
Una volta chiuso il centro storico, si procede verso la periferia **al metro per zone concentriche**:
- **Anello 0 — Centro storico dentro le mura** (186 vie, piazze e vicoli).
- **Anello 1 — Porte e cintura esterna (0–600 m)**: circonvallazione, Viale Capocci, Viale Diaz, Viale Trento, Via Cattaneo, Via della Palazzina, Porta Romana/Fiorentina/Faul/Verità/Carmine.
- **Anello 2 — Quartieri urbani (600 m – 2 km)**: Pilastro, Murialdo, Santa Barbara, Ellera, Cappuccini, Barco, Riello/UNITUS, Cassia Nord/Sud.
- **Anello 3 — Frazioni e direttrici (> 2 km)**: Bagnaia, La Quercia, San Martino al Cimino, area Terme/Bullicame.

**Ciclo ricorsivo multi-vista per ogni anello:**
1. Raccolta foto da più punti di vista per ogni piazza, incrocio e tratto di strada (con esclusione di cantieri/impalcature).
2. Raccordo geometrico ricorsivo (`tools/foto/posa.py`): triangolazione fra 2–4 angolazioni dello stesso isolato per fissare quote, sporgenze (profferli, balconi, terrazzi), distinzione peperino a faccia-vista vs intonaco, vetrine reali e verde a scala vera.
3. Audit automatico sedi stradali (0 oggetti su carreggiata) e cottura incrementale della luce/AO a fine lotto (CUDA locale su NVIDIA 6 GB o Colab T4).
