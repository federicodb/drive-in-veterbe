# Architettura

Vedi anche: [Pipeline grafica e fisica](PIPELINE.md) · [Dati e carta](dati.md) · [Glossario](glossario.md) · torna alla [mappa](mappa.md)

## Il percorso di un dato

```
carta regionale 1:5000, DTM, ortofoto, OpenStreetMap, orari
        │  tools/carta/*.py            (una volta, sul computer di chi sviluppa)
        ▼
public/data/viterbo-*.bin|json         (circa 5 MB compressi)
        │  src/carta.js → src/real.js  (all'avvio, nel browser)
        ▼
città: suolo · case · muri · verde · segnaletica · vie
        │  src/play.js                 (ogni fotogramma)
        ▼
fisica → traffico e passanti → camera → visibilità → disegno → interfaccia
```

## Chi risponde a che cosa

Quando due parti del codice rispondevano alla stessa domanda in modo diverso nascevano ruote sprofondate, muri invisibili e scalini fantasma. Perciò ogni domanda ha un solo titolare.

| Domanda | Titolare |
|---|---|
| A che quota si appoggia in (x, z)? | [suolo.js](../src/suolo.js), esposto come `city.quota` |
| È suolo pubblico, marciapiede o proprietà privata? | `city.pub(x, z)`: 1 pubblico, 2 marciapiede, 0 privato |
| C'è un muro? | `city.solidAt(x, z)` |
| Di quanto scostarsi dall'asse della via? | [libera.js](../src/libera.js), calcolato da `tools/percorsi_cuoci.mjs` |
| Che cosa è visibile? | [vista.js](../src/vista.js) |
| Dove sta la telecamera? | [camera.js](../src/camera.js) |
| Che ora è, dov'è il sole? | [day.js](../src/day.js) |
| Che cosa è sbloccato? | [partita.js](../src/partita.js) e [memoria.js](../src/memoria.js) |

## Gruppi di moduli

- **Regia**: [main.js](../src/main.js) gestisce la home, [play.js](../src/play.js) il gioco. `play.js` è il file più grande (circa 2000 righe) ed è il primo candidato a essere diviso.
- **Città**: `real`, `carta`, `suolo`, `ferrovia`, `sottopasso`, `porte`, `facciate`, `palazzi`, `storefronts`, `urban`, `segnaletica`, `cartelli`, `giardini`, `verde`.
- **Vita**: `traffico` guida le auto e gli autobus, `trasporti` applica gli orari, `soste` cambia le auto parcheggiate, `life` e `comparse` muovono i passanti, `urti` gestisce gli incidenti.
- **Chi gioca**: `vehicles`, `mezzi`, `people`, `cat`, `physics/`, `camera`, `aptico`, `sound`.
- **Partita**: `sfide`, `partita`, `memoria`, `nebbia`, `plancia`, `naviga`, `segnali`.
- **Immagine**: `render/` per i passaggi, `procedurali`, `textures` e `posa` per i materiali, `day` e `luci` per la luce.

## Coordinate e tempi

- 1 unità = 1 metro. **x** verso est, **z** verso sud, **y** in alto. Guardando verso +z, +x è a sinistra.
- La carta copre da (−1700, −1900) a (1600, 1600). La quota del gioco è quella assoluta meno la base della carta.
- L'orologio corre 45 volte il tempo reale. Fisica a passo fisso: 60 Hz a piedi, 120 Hz quando l'auto è in moto.

## Mezzi pubblici

L'orario decide *quale* corsa passa; il mezzo poi si muove a velocità reale. In attesa l'orologio accelera e il mezzo entra in scena fuori dalla vista. Il treno segue una linea con quota propria, l'autobus usa la stessa rete e le stesse precedenze delle auto. Se la rete ha un'interruzione la linea diventa più catene continue.
