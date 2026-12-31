# Problemi aperti

Difetti noti, con il posto e la causa se si conosce. Coordinate (x, z) in metri. Vedi anche: [Prove](prove.md) · [Domande](domande.md) · torna alla [mappa](mappa.md)

Ultimo controllo completo: 30 dicembre 2026. Controllo mirato su volo, missioni e legge: 31 dicembre 2026.

## Città

| Problema | Dove | Nota |
|---|---|---|
| Passaggi pedonali con un ostacolo | (−891, −1030), (−848, −966), (217, 528), via delle Mole (−344, 366) | spigoli di muri; 12 punti chiusi in tutto su circa 327.000 provati |
| Sentieri che attraversano le mura | (−189, −510), (202, 421) | non apriamo varchi senza conferma: [domanda 13](domande.md) |
| Linee pedonali sopra i parapetti del palazzo dei Papi | piazza San Lorenzo (−466, 256), (−463, 228), (−473, 240), (−461, 225) | la linea dei dati taglia il parapetto; dalle scalinate si passa |
| Auto che non passano | via dei Vecchi (−424, 493), via senza nome (450, 1435) | strettoie di carta |
| Dossi rimasti | nessuno sulle vie carrabili oltre 25 cm; 5 su vialetti a piedi, fino a 39 cm: (1304, 905), (−239, 446), (90, 463), (−388, 377), (−750, −961) | si misurano e si correggono con [dossi_cuoci.mjs](../tools/dossi_cuoci.mjs) |
| La Cassia Nord finisce a (−994, −1899) | la caserma dei vigili del fuoco sta circa 900 m più a nord | da estendere con le frazioni |
| Terrapieno contro una facciata | Bagnaia, vicino a (3500, −1213) | visto il 31 dicembre |
| Vialetto che attraversa la fontana di piazza della Rocca | (−129, −465) | va fatto girare attorno |
| Bordo della strada staccato dai ponti | rampe Garbini (−567, −1499) 0,87 m, via Baracca (−202, −1623) 0,85 m, via Fleming (685, 1542) 0,79 m | il rilievo dà due quote vicine; si misurano con [salti.mjs](../tools/salti.mjs) |
| Vie carrabili ancora fuori dal traffico | 138 tratti, quasi tutti brevi | meno del 60% dell'asse cade su una carreggiata rilevata; li elenca [vie.py](../tools/carta/vie.py) |
| Incroci che nella realtà sono su due livelli | Cassia Nord–Circonvallazione, Strada Ellera | le due fonti si contraddicono |
| Galleria ferroviaria attraversata da una fondazione | circa (279, −355) | si vede solo dalla visuale esterna del treno |

## Vita

| Problema | Nota |
|---|---|
| Zoro ogni tanto va piano per una decina di secondi | visto due volte partendo da circa (−703, −379); non si è ripetuto in tre prove. Causa ignota |
| Comparsa di una pattuglia | un fotogramma fino a 79 ms |
| Pattuglia che sfiora uno spigolo | 0,29% dei fotogrammi in uno su sette inseguimenti |
| Code di 20–30 secondi in viale Buozzi e sulla Cassia Sud | incroci carichi: le auto aspettano davvero, ma la precedenza è lenta |
| Qualche compenetrazione negli incroci saturi | due auto che si bloccano a vicenda: passa la prima |
| Passanti in carreggiata fino al 7–15% del tempo in alcune zone | vie senza marciapiede nel rilievo |
| 5 percorsi di autobus su 98 non circolano | la rete li copre per meno di metà |

## Mezzi pubblici

- Ora di passaggio alle fermate intermedie **stimata** a 24 km/h; gli orari pubblicati danno solo i capolinea o poche fermate.
- Il treno si ferma sul binario indicato dalla linea OpenStreetMap; il binario reale non è noto.
- Gli orari sono una fotografia di dicembre 2026.

## Tecnica

- **I dati di partenza stanno in una cartella di cache** fuori dal progetto: vedi [Dati](dati.md).
- `play.js` supera le 2000 righe.
- La prova su un telefono vero non è mai stata fatta: i valori per telefono vengono dall'emulazione.
- Il repository non è pubblico: prima di mettere il gioco in rete va pubblicato e collegato dai crediti ([licenza](decisioni.md#licenza-del-codice)).

## Aperti dopo il 29 dicembre

- In sosta o in marcia presso (513, −684), viale Trieste, la prova del traffico trova auto a due quote distanti un metro nello stesso punto.
- Scalini di 0,9–1 m sull'orlo delle rampe Garbini e in via Palmanova (682, −629).
- Le Pande e le altre auto hanno interni scuri e semplici: si guidano solo da fuori.
- Moto naked, e-bike e muscolare hanno la livrea nella texture: non si possono riverniciare.
- Le attività usano il civico verificato, ma quasi nessuna ha una foto dal vivo con licenza aperta: le vetrine sono plausibili, non copiate.
- Entrando nel gioco dalla home i primi fotogrammi durano fino a 0,4 s (immagini caricate sulla scheda video).
- Quali spigoli abbiano davvero i pisciacane è **stimato**: `TOLTI` e `AGGIUNTI` in [pisciacane.js](../src/pisciacane.js).

## Aperti dopo il 31 dicembre

- Torre di San Biele: passaggio piatto invece dell'arco, manca il muro a destra della via. Vedi [Viste dall'alto](viste-dall-alto.md).
- Fondo stradale: `tools/carreggiata_pulita.mjs` trova terra o verde sotto alcune vie asfaltate, per esempio via Baracca e la Grotticella; da guardare una per una.
- Questura: il marciapiede non ha ancora le lastre irregolari delle foto; il semaforo pedonale giallo è un modello e non comanda il traffico.
- `landmark.glb` è salito da 7,2 a 9 MB: da alleggerire prima di aggiungere altri modelli.
- Porta della Verità: larghezza dell'arco e numero dei gradini da misurare sul posto.
- Parco auto: sul fianco del fuoristrada resta una piccola scritta illeggibile dipinta nella trama; la forma più lontana (oltre 90 m) di alcune auto è spigolosa.
