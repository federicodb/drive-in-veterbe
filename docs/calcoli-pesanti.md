# Calcoli pesanti su Google Colab

Quali lavori di preparazione si mandano alle GPU di Colab, e come. Vedi anche: [Dati e carta](dati.md) · [Prove](prove.md) · [Efficienza e librerie](librerie.md) · torna alla [mappa](mappa.md)

**La regola**: il portatile si scalda, e ciò che si calcola una volta non va ricalcolato da chi gioca. I conti più impegnativi si fanno prima, su Colab, e nel gioco entra solo il risultato.

## Dove va ogni lavoro

| Lavoro | Dove | Perché |
|---|---|---|
| Luce del cielo, luce rimbalzata, milioni di raggi | Colab, GPU T4 | conti tutti uguali e indipendenti |
| Cotture Blender Cycles a qualità finale | Colab, GPU T4 | da provare: serve la stessa versione di Blender (5.3) |
| Reti neurali su immagini (alberi, guardrail, strisce) | Colab, GPU T4 | dà segnalazioni da verificare, mai correzioni automatiche |
| Carta, poligoni, controlli di coerenza geometrica | portatile; Colab senza GPU se durano molto | Shapely usa solo il processore |
| Prove nel browser, fotogrammi al secondo | portatile | devono misurare la macchina vera |
| Tutto ciò che dura meno di un minuto | portatile | accendere la macchina costa di più |

## La procedura

1. **Esportare dal gioco vero**, non dalla carta grezza: così valgono anche le correzioni fatte dal codice.
2. **Scrivere la ricetta** in Python con PyTorch, a blocchi, con parametri e tempi salvati accanto al risultato.
3. **Lanciarla** con la skill `colab-gpu`, che accende, carica, esegue, scarica e spegne:
   `COLAB_USCITE=tools/out/colab_uscita bash ~/.claude/skills/colab-gpu/scripts/invia.sh --gpu T4 --max-min 25 --upload dati.json ricetta.py`
4. **Controllare** che non resti acceso nulla: `colab sessions`, `colab usage`.
5. **Impacchettare** a riquadri, da caricare attorno a chi gioca.
6. **Provare in una copia** (`tools/out/prova-cielo`): esattezza, foto affiancate, scatti misurati alternando le due versioni.
7. **Portare nel gioco solo dopo l'approvazione** di chi lo dirige.

## Limiti da rispettare

- Si carica solo ciò che serve. Mai chiavi o dati personali; le ortofoto solo dopo aver verificato la licenza e con un sì esplicito.
- T4 per i lavori concordati. L4, G4, A100 e H100 solo con un permesso apposito.
- Se cambia la carta, si aggiorna solo la parte toccata: vedi [Riusare la cottura](#riusare-la-cottura).

## Riusare la cottura

Una cottura non si butta a ogni modifica. Dopo aver cambiato la città, con il gioco servito:

`URL_GIOCO=http://localhost:5174/ tools/cielo/aggiorna.sh public/data/suolo`

[aggiorna.sh](../tools/cielo/aggiorna.sh) riesporta volumi e suolo dal portatile e manda i raggi a Colab (T4). La ricetta confronta con l'archivio della cottura precedente e ricalcola solo i punti vicini a ciò che è cambiato (6 m attorno a differenze di 12 cm, 45 m attorno a quelle di 2 m). Il resto si riusa. `COMPLETA=1` ricalcola tutto; `CONFRONTA=1` si ferma prima di toccare gioco e archivio.

**Provato il 30 dicembre 2026**: dopo le modifiche a ponte, piazza e strade è cambiato lo 0,34% della città e si è ricalcolato il 2,5%. Rispetto alla cottura completa la luce differisce al massimo di 6 livelli su 255.

| Che cosa cambia | Che cosa si rifà |
|---|---|
| Traffico, suoni, interfaccia, texture, colori, arredi, alberi | niente |
| Quote di una via, un muro, una casa | solo quella zona, su Colab |
| Tutta la carta, o la qualità della luce (raggi, passo, riflessione) | tutto, su Colab: `COMPLETA=1` |

L'archivio sta in `tools/out/prova-cielo/cottura` (31 MB, **fuori da Git**): volumi, luce, 156 riquadri, volte misurate, taratura. Senza archivio si riparte da zero.

## Prima applicazione: la luce del cielo

**Stato al 30 dicembre 2026: approvata e portata nel gioco principale.** Quanta volta celeste vede ogni punto a terra, fra edifici, archi, muri e siepi. Sostituisce la sfocatura della pianta, che ignora le altezze.

| Passo | Strumento | Misura |
|---|---|---|
| Volumi e suolo dal gioco | [esporta_citta.mjs](../tools/cielo/esporta_citta.mjs) | 156 riquadri da 300 m |
| Cottura | [cielo_citta.py](../tools/cielo/cielo_citta.py) | 20 miliardi di raggi in 7 minuti su T4 |
| Valori attuali, per la taratura | [taratura.mjs](../tools/cielo/taratura.mjs) | sei zone |
| Impacchettamento e curva | [impacchetta.py](../tools/cielo/impacchetta.py) | suolo 4,5 MB, cielo 1 MB; se ne scaricano pochi per volta |
| Esattezza | [verifica.mjs](../tools/cielo/verifica.mjs) | suolo diverso in meno dello 0,02% dei punti |
| Foto affiancate | [confronta.mjs](../tools/cielo/confronta.mjs) | sei inquadrature |

Il suolo e la luce si compongono in un Web Worker, con la finestra centrata in avanti nel verso di marcia; se manca qualcosa si torna al calcolo dal vivo. Misure di [carico.mjs](../tools/cielo/carico.mjs), 1.500 passi a 28 m/s, portatile occupato anche da altro:

| Lavoro del filo principale | Prima | Dopo |
|---|---|---|
| Caricamento, media a passo | 4,2–5,1 ms | 1,9–2,2 ms |
| di cui suolo | 1,9–2,2 ms | circa 0 |
| Passi oltre 8 ms, su 1.500 | 92–112 | 13–32 |
| Costruzione di una casa, passo peggiore | 12–14 ms | 7 ms |

Riquadri in `public/data/suolo`. Da rifare a portatile libero: i fotogrammi al secondo.

STIMATI: riflessione media 0,35, volte non misurate a 3,5 m, contrasto della curva 1,2. Esclusi: alberi, tettoie e dehors.

*Imparato*: la luce fisicamente giusta, messa così com'è, spegneva le piazze. Va tarata sulla luminosità media che il gioco aveva già.

## Seconda applicazione: la luce lungo i muri

**1 gennaio 2027.** Prima ogni facciata schiariva allo stesso modo da 0 a 11 metri, vicolo o piazza che fosse. Ora [cielo_citta.py](../tools/cielo/cielo_citta.py) misura quanta volta si vede a 3, 7 e 13 metri da terra, vicino alle case, e [luce.js](../src/luce.js) la usa per facciate, persone e mezzi.

- **Dati**: `m<riquadro>.webp`, tre altezze impilate, circa 10 KB a riquadro, 1,5 MB in tutto. Li compone lo stesso worker del suolo.
- **Costo nel gioco**: nessuno misurabile (con e senza, alternati, in quattro luoghi). Costo su Colab: 0,02 unità.
- **Limiti**: gronde e balconi non sono nei volumi; nelle frazioni si usa ancora il calcolo approssimato; la riflessione fra le case (0,45) è STIMATA.
- Si aggiorna con lo stesso `aggiorna.sh`, solo dove la città cambia.
