# Mappa delle note

Punto di partenza del second brain di Viterbo 2027. Ogni nota risponde a una domanda e rimanda alle altre.

| Se ti chiedi… | Vai a |
|---|---|
| Che cos'è e come si avvia? | [README](../README.md) |
| Come è fatto dentro? | [Architettura](architettura.md) · [Pipeline grafica e fisica](PIPELINE.md) |
| Da dove vengono i dati, e come si rifanno? | [Dati e carta](dati.md) · [Crediti](../CREDITS.md) |
| Quali calcoli vanno alle GPU di Colab? | [Calcoli pesanti](calcoli-pesanti.md) |
| Perché è così e non altrimenti? | [Decisioni](decisioni.md) |
| Che cosa è successo, e quando? | [Cronistoria](cronistoria.md) · [Novità dei file](novita.md) |
| Come so che funziona? | [Prove](prove.md) |
| Che cosa non va? | [Problemi aperti](problemi.md) · [Domande per chi conosce Viterbo](domande.md) |
| Che cosa si fa dopo? | [Tabella di marcia](tabella-di-marcia.md) · [Piano per il realismo](piano-realismo.md) · [Efficienza e librerie](librerie.md) |
| Che cosa manca al paesaggio, visto dall'alto? | [Viste dall'alto](viste-dall-alto.md) |
| Come si arriva alle frazioni? | [Le frazioni](frazioni.md) |
| Dov'è quel file? | [Indice dei file](INDICE.md) |
| Che vuol dire quella parola? | [Glossario](glossario.md) |

## Come si tiene vivo

1. Finito un lavoro, `npm run indice`: aggiorna [Indice](INDICE.md) e [Novità](novita.md), segnala file senza descrizione, collegamenti rotti e note orfane. `npm run indice -- --prova` controlla senza scrivere.
2. Un file nuovo comincia con una riga di commento che dice a che serve: diventa la sua voce nell'indice.
3. Una scelta che esclude alternative va in [Decisioni](decisioni.md), con il perché.
4. Un difetto visto e non corretto va in [Problemi](problemi.md); quando si chiude, si toglie e si racconta nel commit.
5. Un numero senza fonte è una stima e va scritto come tale.
