# Le frazioni

Progetto del 30 dicembre 2026. Niente è ancora nel gioco. Torna alla [mappa](mappa.md) · [Tabella di marcia](tabella-di-marcia.md)

![Collegamenti reali fra Viterbo e le frazioni](frazioni.svg)

## Collegamenti

Percorsi calcolati sulla rete stradale di OpenStreetMap; quote dai punti quotati della carta regionale (il più vicino alla strada, passo 250 m).

| Tratto | km | Strade | Quota |
|---|---|---|---|
| Porta Fiorentina → Santa Barbara | 2,4 | via Francesco Baracca (SP6), via Lega dei XII Popoli, via Tarconte, via degli Etruschi | da 341 a 343 m |
| Santa Barbara → La Quercia | 3,4 | via della Biga di Castro, strada Capretta, via Po, viale Trieste (SS204) | da 343 a 393 m |
| Porta Fiorentina → La Quercia | 2,4 | viale Trieste (SS204), via del Santuario | da 341 a 393 m |
| La Quercia → Bagnaia | 2,6 | via del Santuario, viale Fiume (SS204) | da 393 a 441 m |
| Porta Romana → San Martino | 6,3 | viale Diaz, via delle Pietrare, via Fleming, strada Sammartinese (SP9), via Umbria | da 362 a 552 m |
| San Martino → Tre Croci | 7,3 | strada Cadutella, strada Chiesa Nuova, strada Tobia, SP10 Carcarelle, via Doganella | da 552 a 384 m |
| Porta Romana → Tre Croci | 10,8 | viale Diaz, strada Cassia Sud (SS2), SP10 Carcarelle | da 362 a 384 m |

- Santa Barbara chiude un **anello a nord** con La Quercia: Porta Fiorentina, Santa Barbara, La Quercia e ritorno sono circa 8 km. È la più vicina: la carta di oggi finisce 200 metri prima del suo centro.
- A Tobia le due strade si incontrano: Viterbo, San Martino, Tobia e ritorno a Porta Romana fanno un **anello**. Tre Croci è in fondo a una diramazione verso sud, percorsa all'andata e al ritorno: il giro completo è di circa 24 km.
- Bagnaia e San Martino non hanno un collegamento diretto più breve nella rete per auto: si ripassa dalla città.
- Tobia sta sulla strada fra San Martino e Tre Croci: si attraversa comunque.

## Quanto è grande

Edifici della carta regionale e strade per auto entro 700 m dal centro di ogni abitato.

| Abitato | Edifici | Strade |
|---|---|---|
| Santa Barbara | 343 | 16,4 km |
| La Quercia | 273 | 10,1 km |
| Bagnaia | 394 | 9,4 km |
| Tobia | 459 | 5,0 km |
| San Martino al Cimino | 684 | 9,9 km |
| Tre Croci | 768 | 11,8 km |

La città di oggi ha 10.148 edifici. I conteggi del foglio sud comprendono anche gli edifici minori, quindi San Martino, Tobia e Tre Croci non si confrontano direttamente con Santa Barbara, La Quercia e Bagnaia. Come centro di Santa Barbara si usa quello del quartiere in OpenStreetMap; la parrocchia è 350 metri più a nord.

## Dati già raccolti

- Carta regionale 1:5000, fogli nord e sud, e modello del terreno a 5 m (Regione Lazio, CC BY 4.0). Stanno nella cartella di lavoro, fuori dal repository.
- Rete stradale OpenStreetMap di tutta la zona.
- La catena degli strumenti funziona già su un'altra area: basta indicare `AREA`, `FONTI` e `USCITA`. Provata su La Quercia e Bagnaia: carta 0,6 MB, terreno 1,1 MB, città 0,04 MB. Lo scarto dai punti quotati è 5 cm in mediana e 72 cm al nono decile: troppo in alcuni punti, da correggere prima di guidarci.

## Come si costruisce

1. **Riquadri.** La carta si divide in riquadri caricati e scaricati attorno a chi gioca. Oggi si carica tutta all'avvio. È il lavoro più delicato e viene prima di tutto.
2. **Corridoi.** Fra un abitato e l'altro basta una striscia di 150 m per lato, con campi, muretti e case lungo la strada; oltre, solo il profilo dei monti. Sono 29 riquadri da 250 m fino a Santa Barbara, in buona parte già nella carta di oggi, 37 da lì alla Quercia, 29 da Porta Fiorentina alla Quercia, 30 da lì a Bagnaia, 68 fino a San Martino, 76 da lì a Tre Croci.
3. **Santa Barbara.** Per prima: tocca la carta di oggi e fa provare i riquadri su un pezzo piccolo. Qui conta la strada, con vie larghe e rotatorie, più che la pietra.
4. **La Quercia e Bagnaia.** I dati sono già passati dalla catena; con Santa Barbara si chiude l'anello a nord.
5. **San Martino**, in salita: 190 m di dislivello.
6. **Tobia**, che chiude l'anello, e poi **Tre Croci**.

I calcoli lunghi (luce, ombre, suolo) vanno su Colab come per la città: vedi [Calcoli pesanti](calcoli-pesanti.md).

## Sblocco

Ci si arriva per strada fin da subito. La zona si apre vincendo una missione **accettata sul posto**, mai a percentuale di mappa scoperta.

## Da decidere

- Gli edifici che contano (basilica della Quercia, Villa Lante, abbazia di San Martino) si modellano uno a uno, con foto di chi gioca o a licenza aperta.
