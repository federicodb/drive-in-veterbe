# Pipeline grafica e fisica del veicolo

Prova: `F2` in gioco oppure `?debug`. Solo grafica, simulazione ferma: `?demo`.

## File
| File | Compito |
|---|---|
| `src/render/pipeline.js` | ordine dei passaggi, dimensioni, qualità adattiva |
| `src/render/shaders.js` | GTAO, nebbia, composizione, velocità, motion blur, finitura |
| `src/render/reflection.js` | riflesso planare |
| `src/render/phases.js` | elenco fasi e innesto 02/03/07 nei materiali PBR |
| `src/render/debug.js` | pannello, telemetria, vettori, collider |
| `src/physics/vehicle.js` | solver raycast vehicle in JavaScript puro |
| `src/physics/surfaces.js` | attrito e micro-rilievo dalla mappa del suolo |
| `tools/test/veicolo.mjs` | prove del solver senza grafica (`npm run test:fisica`) |

La grafica riceve solo un contesto per fotogramma (`dt`, velocità angolari, luci…): non importa nulla dalla fisica.

## Differenze volute rispetto alla specifica
- **PCFSoftShadowMap** è stato rimosso da three 0.188: si usa `PCFShadowMap` con `shadow.radius`.
- **GTAOPass / SSAOPass** non sono più distribuiti con three 0.188: il GTAO è scritto qui e ricava le normali dalla profondità.
- **Bloom**: `UnrealBloomPass` (5 livelli di mipmap).
- Il motion blur per oggetto riguarda il mezzo guidato; traffico e pedoni usano la velocità della camera.

## Ottimizzazioni
- **06 GTAO**: mezza risoluzione, 2 fette × 4 passi, nessun passaggio di normali, sfocatura 4×4 e ingrandimento guidati dalla profondità. L'ombra di contatto è un piano la cui quota, inclinazione, ampiezza e opacità derivano dalle quattro sospensioni.
- **08 Riflesso**: è il solo effetto che ripete la geometria. Mezza risoluzione, un fotogramma su due (la matrice salvata tiene corretta la proiezione), raggio 55 m, niente suolo, vegetazione e ombre; sfocatura con i mipmap in base alla rugosità; piano allineato alla pendenza della strada.
- **09 Nebbia**: mezza risoluzione, 12 passi con rumore a gradiente interlacciato sulla shadow map del sole; i lampioni sono integrati in forma chiusa, senza passi.
- **10 Motion blur**: il fondo si ricava dalla profondità con una sola matrice; solo 5 mesh (carrozzeria e ruote) scrivono nel buffer di velocità a mezza risoluzione. La lunghezza della scia è normalizzata sul tempo di otturazione, quindi non dipende dagli FPS.
- **Scena**: unione per cella e materiale, istanze ricompattate attorno al giocatore, ombre a fotogrammi alterni quando serve.
- **Qualità adattiva**: sotto ~38 FPS si riducono prima passi e risoluzioni interne, poi la nitidezza.

## Stabilità del solver
- Passo fisso 120 Hz con interpolazione; 6 sotto-passi per la rotazione delle ruote.
- Slip longitudinale e laterale sono stati con lunghezza di rilassamento: nessuna divisione per la velocità, l'auto resta ferma in salita.
- Forza combinata sull'ellisse di aderenza, sempre limitata a µ·carico; fine corsa progressivo; forze non finite scartate.
- La gravità del telaio è applicata dal solver: integrata da Rapier nei suoi sotto-passi causava una deriva di ~5 mm/s in salita.
- Tre raggi per ruota: il cordolo solleva la ruota in modo progressivo.
