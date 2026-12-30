# Dati e carta

Vedi anche: [Crediti](../CREDITS.md) · [Decisioni](decisioni.md) · [Problemi](problemi.md) · torna alla [mappa](mappa.md)

## Fonti

| Che cosa | Da dove | Licenza |
|---|---|---|
| Quote, carreggiate, marciapiedi, edifici, muri | Regione Lazio, Carta Tecnica Regionale 1:5.000 (2014) e modello del terreno a 5 m | CC BY 4.0 |
| Nomi, sensi unici, divieti, porte, ferrovia, fermate | OpenStreetMap | ODbL |
| Posti auto abituali, chiome degli alberi | Ortofoto AGEA 2014, 2017, 2020, 2023: osservate, mai distribuite | Regione Lazio |
| Orari | Francigena, Cotral, ViaggiaTreno (dicembre 2026) | citati nei crediti |
| Foto del luogo (tasto P) | Panoramax, richiesta solo quando si preme | aperta |

## File cotti in `public/data`

| File | Contenuto |
|---|---|
| `viterbo-carta.bin` | JSON compresso: superfici, edifici, muri, confini, vie, soste, chiome, arredi |
| `viterbo-terreno.bin` | griglia delle quote |
| `viterbo-percorsi.bin` | scostamento laterale, metro per metro, per ogni via e tipo di mezzo |
| `viterbo-citta.json` | luoghi e monumenti |
| `viterbo-trasporti.json` | binari con quota, gallerie, banchine, fermate |
| `viterbo-orari.json` | percorsi e orari |
| `viterbo-attivita.json` | attività al loro numero civico (OSM, Overture; `tools/carta/attivita.py` → `collocate.py`) |
| `viterbo-carreggiate.bin` | piano di posa delle vie: pendenza dolce, bombatura al centro, bordi raccordati |
| `viterbo-luoghisuono.json` | chiese, parchi giochi e scuole di OpenStreetMap, per i suoni |
| `viterbo-shops.json` | vecchio elenco OSM, usato solo dagli strumenti |

## Come si rigenerano

L'ordine conta: ogni passo riscrive il risultato del precedente.

```
terreno.py → carta.py → raddrizza.py → liscia.py → chiome.py → uscite.py → testate.py
→ vie.py → marciapiedi.py → trasporti.py → leggeri.py → spiana.py → sfalsati.py
→ auto_viste.py (una volta per ortofoto) → soste_viste.py → soste_fila.py → epoche.py → copia in public/data
→ carreggiate_cuoci.mjs → dossi_cuoci.mjs → soste_controllo.mjs scrivi → percorsi_cuoci.mjs
```

- [terreno.py](../tools/carta/terreno.py) e [carta.py](../tools/carta/carta.py): griglia e pianta dalla cartografia.
- [raddrizza.py](../tools/carta/raddrizza.py), [liscia.py](../tools/carta/liscia.py), [testate.py](../tools/carta/testate.py): correggono salti, dossi e attacchi dei ponti smentiti dal modello a 5 m.
- [spiana.py](../tools/carta/spiana.py): toglie il rumore delle vie, senza mediare attraverso i muri di sostegno e conservando il profilo rilevato su 21 m. [sfalsati.py](../tools/carta/sfalsati.py): stacca ponti e gallerie secondo i livelli di OpenStreetMap; non si può rilanciare sullo stesso file.
- [uscite.py](../tools/carta/uscite.py): scrive la carta; [vie.py](../tools/carta/vie.py) rimisura le vie carrabili perse per strada.
- [trasporti.py](../tools/carta/trasporti.py): ferrovia, banchine e fermate; [orari.py](../tools/carta/orari.py): orari.
- [dossi_cuoci.mjs](../tools/dossi_cuoci.mjs): toglie i dossi nati dove due vie si contendono gli stessi nodi, spostando il terreno il meno possibile. I vialetti vicino ai ponti e sulle scarpate non si toccano: spianarli riempirebbe un sottopasso. `-n` misura soltanto.
- [percorsi_cuoci.mjs](../tools/percorsi_cuoci.mjs): guida il gioco vero, quindi serve il server acceso e `URL_GIOCO` impostato.

- [auto_viste.py](../tools/carta/auto_viste.py), [soste_viste.py](../tools/carta/soste_viste.py), [soste_fila.py](../tools/carta/soste_fila.py): soste viste nelle ortofoto e nei tag di OpenStreetMap, senza cambiare il modo di parcheggiare di ogni via.
- [soste_controllo.mjs](../tools/soste_controllo.mjs): ultimo filtro, con le carreggiate e il terreno del gioco. Toglie chi sta in corsia, a meno di 5 m dagli incroci, su una scarpata o contro un muro. Rilanciato senza `scrivi` deve dare 0.
- [epoche.py](../tools/carta/epoche.py): epoca degli edifici dalle sezioni del censimento ISTAT.
- [zone_suoni.py](../tools/carta/zone_suoni.py): luoghi che si sentono.

`soste_viste.py`, `soste_fila.py`, `testate.py`, `vie.py` e `trasporti.py` **non si possono rilanciare due volte** sullo stesso file: prima va ripristinata la carta uscita dal passo precedente.

I file di lavoro (fonti, ortofoto, uscite intermedie, circa 12 GB) stanno fuori dal progetto, in `~/.cache/viterbo-lavoro`. Le variabili `FONTI`, `USCITA` e `ORTO` dicono agli strumenti dove trovarli. **Una pulizia della cache li cancellerebbe**: il gioco continuerebbe a funzionare, la carta non si potrebbe più rigenerare senza riscaricare tutto.

## Semafori

Quali incroci hanno il semaforo è un dato di OpenStreetMap (42 nodi, [semafori.py](../tools/carta/semafori.py)). Posizione dei pali, durata delle fasi e sfasamento sono STIMATI in [incroci.js](../src/incroci.js): il Comune non pubblica i piani semaforici. Da mezzanotte alle 6:30 lampeggia solo il giallo, come indicato da chi ci vive. Un braccio senza spazio fuori dalla carreggiata resta senza palo, ma le auto rispettano comunque la sua fase.
