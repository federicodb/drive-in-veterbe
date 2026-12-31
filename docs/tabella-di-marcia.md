# Tabella di marcia

Vedi anche: [Piano per il realismo](piano-realismo.md) · [Efficienza e librerie](librerie.md) · [Problemi](problemi.md) · torna alla [mappa](mappa.md)

## Adesso

1. Pubblicare il repository e aggiungerne l'indirizzo nei crediti, accanto alla [licenza AGPL](decisioni.md#licenza-del-codice).
2. Scegliere il prossimo pacchetto del [piano per il realismo](piano-realismo.md) dopo Atmosfera.
3. Rispondere alle [domande aperte](domande.md): correggono la città, non il codice.

## In corso dal 31 dicembre

1. Torre di San Biele: arco e muri della via.
2. Auto e moto ricostruite dalle foto, con marchi inventati.
3. Forze dell'ordine: segnalazione, multe, arresto, ripartenza dalla questura, tre missioni per corpo.
4. Suoni d'ambiente più vari per zona e ora.
5. **Villa Lante** modellata, con missione speciale nei giardini a piedi, in bici o da gatto.
6. Paesaggio secondo le [viste dall'alto](viste-dall-alto.md); viale Trieste fino alla Quercia; rampicanti e terra al piede dei muri.

## Subito dopo

- Foto dal vivo delle attività (serve una fonte con licenza aperta che copra le vie, oppure foto di chi gioca).
- Altri monumenti da rifinire uno a uno, con rocce affioranti e parapetti.
- Livrea riverniciabile per la moto naked e le bici.

Il parco mezzi richiesto è fatto: vedi [Parco mezzi](decisioni.md#parco-mezzi).

## Poi: le frazioni

Santa Barbara, La Quercia e Bagnaia sono nel gioco dal 31 dicembre 2026; mancano San Martino, Tobia e Tre Croci. Espansioni che si sbloccano esplorando. Il progetto, con strade vere, quote e ordine dei lavori, è in [Le frazioni](frazioni.md).

| Frazione | Perché è interessante | Come ci si arriva dalla carta di oggi |
|---|---|---|
| La Quercia | la basilica e il viale alberato | lungo la strada per Bagnaia |
| Bagnaia | borgo e Villa Lante | dopo La Quercia; ci passa già la linea 6 |
| Santa Barbara | quartiere recente, poca pietra e molta strada; con La Quercia fa un anello di 8 km | a nord, 2,4 km da Porta Fiorentina; linea 5 |
| San Martino al Cimino | l'abbazia e il borgo a schiera del Seicento | in salita, sui Cimini |
| Tre Croci | in fondo alla strada che passa per Tobia | Cassia Sud e SP10 |
| La Cimina | tornanti e bosco: la strada per la moto | da Porta Romana verso i monti |

**Che cosa serve prima.** Oggi tutta la carta si carica all'avvio (circa 5 MB) e copre 3,3 × 3,5 km. Sommare le frazioni così allungherebbe l'attesa per tutti. Quindi, nell'ordine:

1. dividere la carta in riquadri caricati e scaricati attorno a chi gioca;
2. ~~rendere gli strumenti di `tools/carta` indipendenti dall'area~~ (fatto: variabili `AREA`, `FONTI`, `USCITA`);
3. provare con Santa Barbara, che tocca la carta di oggi, poi La Quercia;
4. sbloccare ogni frazione con un distintivo oppure con una missione **accettata in quel posto**: ci si arriva, la si accetta lì, vincendola la zona si apre (regola del 29 dicembre; niente sblocco a percentuale di mappa).

Lo stesso lavoro permetterebbe **un'altra città**: serve una cartografia tecnica con quote e licenza aperta, che molte regioni italiane pubblicano.

## Più avanti

- Dividere `play.js` in regia, interfaccia e ciclo.
- Più palazzi modellati uno a uno, partendo dalle vie più percorse.
- Aggiornare gli orari a ogni cambio, con [orari.py](../tools/carta/orari.py).
