# Cronistoria

Le tappe in breve sono nel [README](../README.md). Qui che cosa si è imparato. Elenco completo: `git log`. File per file: [Novità](novita.md). Torna alla [mappa](mappa.md).

## 27 dicembre 2026 — dal quartiere alla città

- **Stato iniziale** (`210f738`), poi flotta di auto di oggi, gatto con scheletro, pipeline in 12 fasi, persone a 53 ossa.
- **La svolta** (`cb28556`): «salite e discese non mi corrispondono, sono di Viterbo». Il terreno satellitare a 30 m appiattiva i colli. Si passa alla carta regionale 1:5000: quote, muri, edifici e proprietà diventano veri.
- *Imparato*: la fedeltà della base vale più di qualsiasi effetto.

## 28 dicembre — vie percorribili e gioco

- **Livelli delle strade** (`e4b7149`): viale Capocci torna in piano, le vie del centro perdono argini mai esistiti.
- **Una sola quota e una sola camera** (`04f21df`): finiscono le ruote sprofondate.
- **Navigatore e segnali nel mondo** (`0c759e1`), **palazzi di via Garibaldi** modellati in Blender dalle foto (`83515df`, `e8e52a0`).
- **Tracciati liberi** (`e738c99`): un'uscita di piazza del Plebiscito era chiusa per errore. Da qui la regola: ogni modifica alla carta si prova guidando il gioco su tutte le vie.
- **Traffico** (`03e2222`) con ore di punta, ZTL, precedenze, semafori e urti.
- **Una sola Viterbo** (`d0554f0`, `c8887b4`): centro e periferia nella stessa carta.
- **Fluidità** (`0e6357f`) e **partita in memoria** (`b37f4a7`).
- **Dossi** (`aded79a`): i tratti di strada con gobbe oltre 30 cm scendono da 1454 a 74 metri.

## 29 dicembre — realismo crudo

- **Ombre indipendenti dallo sguardo** (`04f0f11`): un palazzo alle spalle fa ombra anche se non è inquadrato.
- **Garage, contachilometri, vibrazione** (`b7a742e`).
- **Vita della città** (`d48f22b`): soste a turni, passanti sui marciapiedi, clacson, notte a LED con fari che illuminano, segnaletica da Codice, minimappa a tre livelli.
- **Muri alla gronda** (`05b7c82`): le impronte della carta sono i tetti, non i muri. Arretrandoli le vie del centro ritrovano la larghezza vera.
- **Sottopasso di piazza Crispi e copertina illustrata** (`0c651f8`).
- **Treni e autobus** (`7acce59`).
- **Vie perdute** (`02ad2ed`): seguendo gli autobus si scopre che via Baracca e altre 87 vie erano escluse dal traffico, perché l'asse OpenStreetMap cade a lato della carreggiata rilevata.
- *Imparato*: un sistema nuovo che usa i dati in altro modo è il miglior collaudo dei dati.
- **Atmosfera e stagioni**: tempo variabile, data e ora sempre in vista, vegetazione che segue la stagione.
- **Incroci sfalsati** (`1ef9862`): ponti e gallerie sui livelli del grafo stradale. La prima spianatura delle vie aveva però riempito l'avvallamento vero della strada della Porta della Verità, chiudendo il sottopasso di piazza Crispi: ora il profilo medio su 21 m resta quello rilevato.
- **Gatto** (`a51be8d`) e **pisciacane** in peperino scheggiato (`69cb4d3`).
- **Cadute** senza effetti da film: il corpo si protegge, si irrigidisce, si rialza (`810f244`).
- **Scatti in velocità** (`810f244`): a 100 km/h il fotogramma peggiore passa da 744 a 73 ms, il 95° percentile da 37 a 29.
- **Home a riquadri**: via il filtro disegnato, al suo posto cinque scene del gioco fotografate al tramonto.
- *Imparato*: gli shader vanno preparati per il bersaglio su cui si disegna e dopo che esiste la luce d'ambiente; prima se ne preparano altri, inutili.
- **Suoni veri** (`9d916c8`): via ogni suono sintetizzato; motori, passi e ambiente sono registrazioni con licenza aperta.
- **Mezzi da progetti aperti** (`688bffc`, `db0c914`): cross, moto elettrica, tre veicoli elettrici e un quadricottero con cui sorvolare la città.
- **Parco auto nostro** (`f6c8bac`): 25 carrozzerie generate con Blender al posto dei modelli scaricati, che portavano marchi veri. C'è la Panda del 2016 bicilindrica, di serie nel traffico ed elaborata nel garage.
- **Enduro, sportiva e officina** (`311f5bc`, `e210896`): nel garage si scelgono tinta e finitura.
- *Imparato*: prima di dare la colpa al codice per un calo di fluidità, si misura anche la versione precedente nello stesso momento; il portatile caldo dimezza i risultati di entrambe.
- *Imparato*: il pacchetto finale va provato anche da una sottocartella; i percorsi che iniziano con `/` lì non funzionano.

## 30 dicembre 2026

- **Carreggiate piane** (`355af5d`): ogni via carrabile ha un piano di posa proprio; niente scalini sulle corsie, scale tagliate al bordo della sede.
- **Sosta da foto e OpenStreetMap**: da 5.957 a 15.543 posti, poi 1.627 tolti (`95c0f28`) perché in corsia, agli incroci o su scarpate.
- **Edifici per epoca**: fuori le mura intonaco, cortina e balconi secondo le sezioni ISTAT, non più pietra ovunque.
- **Sfide**: una per ogni mezzo, elenco che si completa da solo; **comandi** su H.
- **Suoni di zona**: ora, mese, traffico, bar, chiese, scuole; voci registrate a Roma quando si va piano.
- **Codice della strada**: semafori con una fase per braccio, stop con fermata vera, precedenza a destra, giallo lampeggiante da mezzanotte alle 6:30; circa uno su dieci sgarra. Nessun palo in carreggiata.
- **Sottopasso Crispi** in asse con la Porta della Verità; **chiusini** posati con le strade, mai a comparsa; **mosso** solo sopra i 35 km/h, dal bordo sfumato.
- **Mai incastrati**: chi spinge e non si muove torna sulla via più vicina.
- **Guida tollerante**: il mezzo scarta di poco verso il varco, le auto si stringono per farsi superare, di striscio non si cade.
- *Imparato*: la distanza dall'asse non basta a dire se un'auto è in corsia; si misura il passaggio che resta fra le auto e i cigli, metro per metro.
- *Imparato*: un elenco salvato a metà va completato, non solo riaperto.
- **Città vera, luogo per luogo** (`857d999`): Plebiscito, Erbe, via Saffi, San Pellegrino, piazza Crispi, piazza Dante a due livelli e monumento ai caduti del mare modellati sulle foto; monti veri dal modello del terreno Copernicus; 818 attività con civico.
- **Officina e soldi**: le modifiche Bannella cambiano davvero le prestazioni; ogni missione mostra il guadagno.
- **Alberi via dall'asfalto**: 1.515 riportati sul ciglio, 131 tolti; restano quelli veri degli slarghi.
- **Meno scatti** (`3f19605`): il passo più lento del caricamento scende da 43 a 18 ms; le facciate sfumano invece di comparire.
- **Trinità, Liberatrice, San Bonaventura**: facciata barocca della Santissima Trinità, cipressi, lampioni, sampietrini; case basse del Beer Shock; intonaci al posto della pietra in tutto il quartiere.
- **Porta Romana**: mura continue fino alla torre, arco ribassato per i pedoni, merli solo accanto alla porta, torre cieca.
- **Plebiscito**: le fioriere segnano la corsia e non la occupano; il tracciato di OpenStreetMap ne attraversava una fila.
- *Imparato*: un nodo di passaggio nelle mura non vuol dire mura aperte: serve la foto per sapere quanto è alto.
- *Imparato*: una posizione ricavata da una sola foto è precisa di lato e incerta in profondità; va confrontata con la linea di marcia.
- **Versione cotta nel gioco principale**: luce del cielo calcolata su Colab, dossi delle vie carrabili azzerati, ponte e scalinata del Duomo, piazza della Morte, interfaccia per telefono.
- *Imparato*: ciò che funziona sul portatile può non vedersi altrove: contare le texture per materiale, provare su un secondo computer.
- *Imparato*: se un pezzo precalcolato non arriva, il ripiego deve partire subito, non quando ci si sposta.

## 31 dicembre 2026

- **Gallerie** percorribili con ogni mezzo, a piedi e da gatto; **percorso** senza curve inutili; camminata che torna a guardare avanti; segnaletica e strisce riviste.
- **Nuovi luoghi modellati**: liceo Buratti, liceo Ruffini, monumento di piazza della Repubblica, chiesa del Murialdo e fontana a sfera, questura (vetrate, cancellata a lame, cortile con le auto di servizio).
- **Piante a misura vera**: circa 100 mila chiome riportate alla larghezza dell'ortofoto; prima erano troppo grandi.
- **Cento luoghi** da scoprire e **proverbi viterbesi**.
- **Marciapiedi regolari** in via Cavour e via Garibaldi.
- **Forze dell’ordine**: dodici mezzi con livrea e lampeggianti, dodici missioni, pattuglie sul radar, multe, arresto con uscita dalla questura e sequestro di 24 ore. Partenze dalle sedi vere: via Monte Cervino per la polizia locale, Cassia Nord per i vigili del fuoco.
- **Quadricottero** elettrico, sempre disponibile, con guida automatica da Bannella.
- **Saetta**: assistente che tiene la corsia, sorpassa e porta a destinazione; modalità estrema con derapate, senza contatti con auto, muri, piante e pali; energia consumata e recuperata; danni parte per parte e riparazione istantanea.
- **Destinazioni** con il numero civico; **missioni da tassista** da Porta Fiorentina; anziani contromano, motorini assortiti in sosta.
- **Suoni**: sportive V4, V6, V8 e V12, dehors, scuole, bicicletta, clacson diversi.
- **Paesaggio**: monti e boschi veri verso Bagnaia, luoghi lontani con i prospetti cotti, sottopasso e ponte della ferrovia rifatti.
- *Imparato*: un commento aggiunto a metà riga può spegnere il codice che segue; il controllo di sintassi non lo vede, la prova di avvio sì.
- *Imparato*: chi insegue non ha bisogno di tutta la rotta: basta il prossimo tratto, ricalcolato spesso.
- **Striscia di viale Capocci**: era la pendenza dello scavo della galleria letta dallo shader sul bordo. Corretta per tutti gli scavi.
- *Imparato*: un difetto a terra può non stare nella carta né nel suolo cotto: prima si chiede al gioco quale maglia lo disegna.
- *Imparato*: se in una foto di prova mancano gli edifici, spesso è solo il caricamento: si rifà dallo stesso punto.
- **Auto dalle linee vere** in strada, in sosta e nel garage; **guida assistita** per tutti gli elettrici; **parabrezza** interi anche da lontano; **varco pedonale** a Porta della Verità; un palo della ferrovia tolto dalla strada.
- *Imparato*: prima di cuocere luce conviene misurare che cosa pesa: metà del fotogramma erano alberi grandi pochi pixel.
- *Imparato*: una lista di modelli si cambia solo insieme al file che li contiene, altrimenti chi ricarica resta fermo.
- **Miniature pronte** per garage e sfide, **due vespe elettriche** (la Racing anche in Zoro) e **Uno Turbo Bannella Racing** con valvola pop-off.
- *Imparato*: un commento `//` infilato in una riga lunga spegne tutto quel che segue: nelle righe dense si usa `/* */`, e dopo ogni modifica si controlla la sintassi.
- *Imparato*: un suono che si carica al primo uso manca proprio la prima volta: quelli brevi e rari si caricano quando si sale sul mezzo.
- **Maxi scooter** (anche Bannella Racing) e **scooter a ruote alte** dalle foto; **sfide 8-12 per volta**: prima se ne preparavano 44, una per mezzo.
- *Imparato*: per alleggerire una scocca sottile (parabrezza, sella) prima le si dà spessore, poi si rifà la maglia: altrimenti le pareti spariscono da lontano.
- **Città accesa tutta insieme** vista dal quadricottero; **due 500** (elettrica e 1970 preparata), **206 da raduno**, **completo da facchino**, **garage** con schede uguali, retro dei mezzi in alta definizione.
- *Imparato*: una luce cotta attorno al giocatore a duecento all'ora resta indietro: se l'insieme si vede tutto, si cuoce tutto, una volta, a maglia larga.
- *Imparato*: un lavoro remoto a tempo deve fermarsi da solo prima del limite e consegnare ciò che ha: allo scadere la macchina si spegne senza scaricare.
- **Dieci auto ridisegnate dalle foto** (pandino da campagna, sei posti, crossover, coupé del 1971, furgone, citycar, granturismo, monovolume, sfaccettata, pick-up), **Saetta** e **motoretta** dalle foto; targhe leggibili dietro a tutti i mezzi guidati.
- *Imparato*: `gltf-transform prune` butta i secondi colori e i nodi vuoti con le misure: servono `--keep-attributes` e `--keep-leaves`.
- **Luce cotta sulle facciate** (1 gennaio 2027), **avvio più svelto** (da 58 a 39 s a memoria vuota), **miniature del garage** in 0,6 s, Bannella Racing in cima.
- *Imparato*: una domanda fatta milioni di volte («qui c'è un monumento?») va messa in caselle: 200 volte più veloce. Il primo fotogramma non deve disegnare la città, altrimenti gli shader si compilano uno alla volta. Dove va il tempo lo dice [avvio_tempi.mjs](../tools/avvio_tempi.mjs).
- *Imparato*: chi usa una texture nuova in uno shader deve anche collegarla, o il materiale sparisce.

- **Gioco online** (1 gennaio 2027): https://federicodb.github.io/drive-in-veterbe/ , compilato da GitHub a ogni invio su `main` ([pages.yml](../.github/workflows/pages.yml)). Lo stesso indirizzo ospita altri siti: [sw.js](../public/sw.js) tiene separati i file.
- **100 landmark, fontane in peperino, Ospedale Vecchio e fauna** (1 gennaio): tutti i 100 luoghi da scoprire abbinati a landmark reali; fontane del centro modellate una per una in peperino e tufo (Fontana Grande a croce greca, Pianoscarano, San Faustino, Crocetta) con collisioni fisiche vere; Ospedale Vecchio (4 trifore + 4 bifore + ala) e Palazzo Farnese 1:1 in Blender; fauna urbana e rurale riscritta con forme organiche (gatti, cani, cavalli, maiali, galline dietro recinti).
- **Vita urbana, Smartphone UI e Franchino** (1 gennaio): NPC su marciapiedi e strisce (jogging in zona Capretta/Mazzetta/Murialdo/Viale Trieste, schivata auto, zero loop), personaggio 3D Franchino, risse notturne in centro e al Sacrario segnalabili alla Polizia (tasto `X`), tasto `R` che riporta sul checkpoint stradale più vicino; comandi Smartphone (pausa/riprendi, ripristina, mappa grande) e Home con parallax già renderizzato.
- **Officina Mac O' Torso Tuning & Detailing + Hyper-EV** (1 gennaio): seconda officina in Via Igino Garbini dedicata alle auto e alle elaborazioni estreme per veicoli elettrici (inverter SiC/800V, batterie Solid-State, torque vectoring), icone `B` e `M` sempre visibili su mappa e minimappa con collegamenti rapidi dal Garage; missioni ribilanciate su tutte e 5 le fasce orarie, legate al dizionario viterbese e distribuite tra centro e frazioni.
- **Digital twin: Sacrario, San Biele, verde reale, ringhiere e cottura Colab T4** (1 gennaio): corretta la decodifica quota terreno in [landmark.py](../tools/blender/landmark.py) con guardia anti-oggetti-sospesi, spostato il Terminal Bus del Sacrario nella sede reale su Piazza Martiri d'Ungheria, ricostruito l'arco di San Biele; aggiunti verde reale su Via Carletti, vicoli del centro e Piazza della Trinità (con stalli auto giorno/notte); raddrizzate ringhiere e muri di recinzione (semplificazione RDP), rimosso il pilone in carreggiata a Porta Fiorentina; cottura suolo/luce cielo/facciate aggiornata su GPU Colab T4.
- **Audit Mapillary (16 circuiti, 45,66 km)** (1 gennaio): ispezione automatica su tutte le strade percorribili con Saetta e confronto con viste reali Mapillary (`0` collisioni stradali, `0` buchi terreno, media aderenza `81,4/100`).
- **Espansione Cimini e 2 Cronoscalate Speciali** (1 gennaio): estratti dati reali OSM + DEM Copernicus ([cimini.json](../public/data/cimini.json)) per **Il Poggino**, **Strada Cimina**, **San Martino al Cimino** (Abbazia Cistercense + Palazzo Doria Pamphilj) e **Soriano nel Cimino** (Castello Orsini), con boschi fitti (fino a 3.200 alberi) e 2 gare a tempo speciali (`crono_sanmartino`, `crono_soriano`).
- **12 nuove auto uniche in Blender parametrico pulito** (2 gennaio): rifatte completamente da zero in [nuove2.py](../tools/blender/nuove2.py) (`scocca()` + `abitacolo()`, abbandonando TripoSG) le 12 auto uniche di `inbox/auto/nuove/` (`a112`, `mini`, `barchetta`, `niva`, `iperviola`, `microgialla`, `multipla1`, `gtjunior`, `defender`, `lanciay`, `alfa145`, `giulia`), curate fronte e retro senza marchi né bozze, più ampia varietà di colori nel parco circolante.
