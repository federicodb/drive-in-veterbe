# Prove

Una modifica è finita quando una prova nel browser lo mostra. Vedi anche: [Problemi](problemi.md) · [Architettura](architettura.md) · torna alla [mappa](mappa.md)

Tutti gli strumenti guidano un Chromium senza finestra ([cdp.mjs](../tools/cdp.mjs)). Con il server acceso:

```sh
export URL_GIOCO=http://localhost:5173/
PROFILO=q1 node tools/zombie.mjs 40 18     # PROFILO diverso per ogni prova in parallelo, al massimo tre
```

| Dopo aver toccato… | Prova | Che cosa dice |
|---|---|---|
| la carta | [aperte.mjs](../tools/aperte.mjs) `k/14` | se ogni via, provata con la fisica, si percorre: CHIUSA, scosta, sfiora |
| la carta | [percorsi.mjs](../tools/percorsi.mjs) `12` | incroci fra tracciati, edifici, soste, strettoie |
| la carta | [solopiedi.mjs](../tools/solopiedi.mjs), [permeabile.mjs](../tools/permeabile.mjs) | dove si arriva a piedi e dove no |
| la carta | [corsia.mjs](../tools/corsia.mjs), [soste_controllo.mjs](../tools/soste_controllo.mjs) | scalini e buchi nelle corsie; auto in sosta dove non devono stare |
| il suolo | [complanari.mjs](../tools/complanari.mjs) | superfici sovrapposte che sfarfallano |
| il traffico | [zombie.mjs](../tools/zombie.mjs) `40 18` | auto ferme senza motivo, sovrapposte, in ZTL |
| i semafori | [semafori.mjs](../tools/semafori.mjs) `30 0,1,2` | verdi in conflitto, pali in corsia, auto passate col rosso |
| gli incastri | [incastro.mjs](../tools/incastro.mjs) `auto,moto` | dopo quanto si torna liberi contro un muro |
| i sorpassi | [varchi.mjs](../tools/varchi.mjs) `moto,auto` | urti e cadute con l'aiuto spento e acceso |
| i passanti | [pedoni.mjs](../tools/pedoni.mjs) | quanto tempo passano su marciapiede, strisce, carreggiata |
| urti e guida | [urti.mjs](../tools/urti.mjs), [guida.mjs](../tools/guida.mjs), `npm run test:fisica` | reazioni e stabilità |
| il navigatore | [naviga.mjs](../tools/naviga.mjs), [attraversa.mjs](../tools/attraversa.mjs) | percorsi validi e percorribili |
| le sfide | [sfide.mjs](../tools/sfide.mjs) `genera`, `partita` | varietà e completabilità |
| la schermata delle sfide | [prova_sfide.mjs](../tools/prova_sfide.mjs) | una sfida per mezzo, tempi, quante stanno a schermo |
| la camera | [camera.mjs](../tools/camera.mjs) | sobbalzi, muri attraversati |
| le ombre | [ombre.mjs](../tools/ombre.mjs) | ombre che cambiano girando lo sguardo |
| le misure | [scala.mjs](../tools/scala.mjs) | persone, mezzi e oggetti contro le misure vere |
| gli scatti in velocità | [scatti.mjs](../tools/scatti.mjs) `[mob] "via" m/s s` | fotogrammi lunghi e chi li ha allungati |
| gli scalini nel pavimento | [salti.mjs](../tools/salti.mjs) | interruzioni oltre 20 cm lungo le vie |
| le cadute | [cadute.mjs](../tools/cadute.mjs), [bambolafoto.mjs](../tools/bambolafoto.mjs), [cadutafoto.mjs](../tools/cadutafoto.mjs) | distanze verosimili e pose |
| i ritratti | [gattofoto.mjs](../tools/gattofoto.mjs), [vespafoto.mjs](../tools/vespafoto.mjs) | gatto e due ruote da vicino |
| i mezzi uno per uno | [mezzi.mjs](../tools/mezzi.mjs) `auto:id moto:id`, [targhe.mjs](../tools/targhe.mjs), [massime.mjs](../tools/test/massime.mjs) | aspetto, assenza di marchi, velocità |
| l'officina del garage | [vernice.mjs](../tools/vernice.mjs) | tinta, finitura, salvataggio |
| il volo | [sorvolo.mjs](../tools/sorvolo.mjs), [drone.mjs](../tools/drone.mjs) | decollo, urti, sfida completa |
| i suoni | [suoni.mjs](../tools/suoni.mjs) | voce di ogni mezzo |
| la grafica | [costo.mjs](../tools/costo.mjs) `[mob]`, [profilo.mjs](../tools/profilo.mjs) | millisecondi, chiamate, triangoli |

Ordine consigliato: prima la prova mirata, poi le regressioni complete, infine `npm run build`. Le misure di tempo valgono solo senza altri lavori in corso.

## Obiettivi

60 fotogrammi al secondo su computer, 30 stabili su telefono. Con 40 passaggi per via: nessuna auto ferma per più di 8 secondi senza motivo fuori dalle code, zero vie chiuse rispetto alla realtà.

## Compatibilità con le altre schede video

Un materiale può leggere al massimo **16 texture**: è il limite di quasi tutti i PC Windows e di molti telefoni. Il portatile di sviluppo ne accetta 32 e non segnala nulla. Il 30 dicembre 2026 il suolo ne usava 18 e su un altro computer la strada spariva; ora ne usa 12. Dopo ogni nuovo materiale: `node tools/unita.mjs` ([unita.mjs](../tools/unita.mjs)).

## Prove del 31 dicembre 2026

| Prova | Comando | Esito |
|---|---|---|
| Strisce di scarpata sulle strade | `node tools/pendenze_finte.mjs` | 350.245 vertici, 368 accanto a uno scavo, 0 difettosi |
| Luoghi raggiungibili | nel gioco, da ogni luogo a un punto pubblico libero | 100 su 100 |
| Fisica del veicolo | `npm run test:fisica` | superata |
| Vie Cavour e Garibaldi | `node tools/aperte.mjs` | nessun punto chiuso |
| Fondo delle vie per auto | `node tools/carreggiata_pulita.mjs` | circa il 5% dei punti non è asfalto né selciato: da distinguere fra errori e strade bianche |
| Logica della legge | `node tools/test/legge.mjs` | in ordine |
| Scia dei fanali | `node tools/test/scia.mjs` | nessun incrocio |
| Linea del navigatore | `node tools/test/percorso.mjs`, `schivata.mjs` | nessun incrocio, nessun giro in tondo |
| Guida automatica in volo | nel gioco, cinque viaggi fra 230 e 1.400 m | sempre atterrata, nessun urto |
| Fughe | nel gioco, sei da 100 secondi | nessun muro, nessuna fermata |
| Inseguimenti delle pattuglie | nel gioco, sette da 70 secondi | muri 0% in sei, 0,29% in uno |
| Missioni | nel gioco | dodici su dodici si generano; inseguimento e scorta portati alla vittoria |
