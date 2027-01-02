# Decisioni

Scelte che escludono alternative, con il perché. Vedi anche: [Cronistoria](cronistoria.md) · [Efficienza e librerie](librerie.md) · torna alla [mappa](mappa.md)

## Il gioco

| Decisione | Perché |
|---|---|
| Browser e telefono, senza schede video potenti | Deve potersi aprire con un link |
| La Viterbo di oggi, non una cartolina medievale | È l'esperienza di chi ci vive |
| Proporzioni 1:1; lo spazio lo dà la prospettiva | Allargare le vie falserebbe la città: si allarga l'angolo di ripresa |
| Non si inventa nulla: né strade né varchi né aperture nelle mura | Un errore si nota subito. Il dubbio va in [Domande](domande.md) |
| I giardini privati non sono accessibili | Nella realtà non lo sono |
| In bicicletta nessun senso unico; ZTL e pedonali valgono per le auto | Permeabilità realistica |
| Porta San Marco solo a piedi, Porta Fiorita aperta | Indicazione di chi conosce la città |
| Sampietrini neri ad archi in centro, asfalto fuori, lastre di peperino a San Pellegrino | Come nella realtà; i marciapiedi hanno un materiale proprio |
| Low poly con rifiniture | Regge su un telefono; la fedeltà sta in misure, luce e materiali |
| Texture procedurali | Niente ripetizioni visibili, niente file da scaricare |
| Notte a LED senza bagliori | Così è illuminata Viterbo; il bagliore abbaglia e nasconde |
| Nessun riferimento ad altri giochi nell'interfaccia | Identità propria e nessun rischio legale |

## La tecnica

| Decisione | Alternativa scartata | Perché |
|---|---|---|
| Muro di via San Biele disegnato a parte ([sanbiele.js](../src/sanbiele.js)), con la maglia del terreno abbassata sotto la via | portare il muro due metri più avanti | Il terreno a passo di 2 m scendeva prima del muro e lo seppelliva; così il filo resta quello della carta regionale |
| La scia dei fanali è un nastro piatto per fanale, con i fili disegnati dentro | tre filamenti indipendenti rivolti alla camera | Fili indipendenti si incrociavano; una figura piana che non si incrocia resta tale da ogni punto di vista. Prova: `tools/test/scia.mjs` |
| WebGL 2 | WebGPU | Shader innestati nei materiali da riscrivere, telefoni meno recenti esclusi. [Quando riconsiderarla](librerie.md#webgpu) |
| Carta regionale 1:5000 | Terreno SRTM a 30 m | Salite e discese non corrispondevano |
| Solver dei veicoli proprio | Controller di Rapier | Aderenza e sospensioni misurabili a 120 Hz e provabili senza grafica |
| Pianta 2D per la visibilità | Occlusione sulla GPU | Costa poco e non arriva un fotogramma in ritardo |
| Tracciati cotti | Evitare gli ostacoli al volo | Niente incastri: ogni via è provata prima |
| Calcoli impegnativi cotti prima, sulle GPU di Colab | Calcolarli sul portatile o durante il gioco | Il portatile si scalda e chi gioca non deve aspettare. [Procedura](calcoli-pesanti.md) |
| Memoria in `localStorage` | Account e server | Nessun dato personale lascia il browser |
| Un'unica Viterbo estesa | Due mappe, centro ed estesa | Le correzioni valevano su una sola delle due |

## Licenza del codice

**AGPL-3.0**, scelta il 29 dicembre 2026 (testo in [LICENSE](../LICENSE), `AGPL-3.0-only` in package.json, dichiarata nei crediti del gioco). È pensata per il software usato in rete: chi fa «un'altra Viterbo» e la pubblica deve dare il codice, quindi i miglioramenti tornano.

| Alternativa scartata | Perché |
|---|---|
| GPL-3.0 | L'obbligo scatta solo quando si distribuisce il programma, non quando lo si usa da un server |
| MIT | Permette versioni chiuse, senza garanzia di ritorno |

Vale per il solo codice. I dati derivati da OpenStreetMap restano ODbL, i modelli CC BY 4.0, i caratteri OFL, three.js MIT e Rapier Apache-2.0 (entrambe compatibili). Il repository pubblico è https://github.com/federicodb/drive-in-veterbe, indicato nei crediti del gioco accanto alla licenza. La sua storia parte dal 30 dicembre 2026: i commit precedenti contengono foto senza autore indicato e restano solo in locale. Fonti: [elenco delle licenze GNU](https://www.gnu.org/licenses/license-list.html), [compatibilità secondo la OSM Foundation](https://osmfoundation.org/wiki/Licence/Licence_Compatibility). Non è un parere legale.

## Home con gli scorci dal vivo

La home mostra la città vera del gioco che si muove, ogni volta da uno scorcio diverso ([scorci.js](../src/scorci.js)). Provati e scartati: il filtro a inchiostro e le copertine fisse.

## Scorrimento a pezzi

Tutto ciò che si prepara muovendosi (suolo, vernice, muretti, mappa delle superfici) è un generatore con un tempo massimo per fotogramma, e si scambia quando è completo. Una funzione nuova che lavora per celle deve fare lo stesso.

## Cadute

Nessuna messa in scena (rallentatore, bande): solo quantità di moto, tono muscolare e limiti delle articolazioni.

## Parco mezzi

**Dal 31 dicembre 2026 (sera)** il grosso del traffico, delle soste e sei auto del garage usa 18 carrozzerie dalle linee vere ([parco.py](../tools/blender/parco.py), poi [parco_monta.py](../tools/blender/parco_monta.py)), scelta di chi gioca: via stemmi, scritte e nomi, autori in [CREDITS.md](../CREDITS.md). Scartate quelle rotte già alla fonte. **Dalla notte del 31** anche le auto rimaste generiche sono ridisegnate dalle foto di riferimento: 13 carrozzerie in [nuove.py](../tools/blender/nuove.py), e `parco_nostro.glb` non c'è più.

**Niente marchi sulle carrozzerie.** Le Apecar circolano solo fuori dal centro.

- Catena di un'auto nuova: forma dalla foto → [raddrizza.py](../tools/veicoli/raddrizza.py) → [pelle.py](../tools/veicoli/pelle.py) → una funzione in `nuove.py` → [dividi.py](../tools/veicoli/dividi.py). Diventa guidabile con una riga in [catalogo.js](../src/catalogo.js) e una voce in [sound.js](../src/sound.js).
- **File divisi**: `nuove.glb` porta all'avvio solo i livelli leggeri (traffico, soste); il modello da guidare sta in `public/assets/models/auto/<corpo>.glb` e arriva in sottofondo, sul telefono solo quello scelto. Finché manca si guida il leggero, poi viene sostituito in corsa (`rifai` in [play.js](../src/play.js)).
- Il fuoristrada pick-up è costruito a volumi, non dalla forma ricavata. «Citycar potenziata a corto» è letta come **rapporti corti**: scatta forte, velocità massima bassa.
- **Linee e ingombri reali, mai marchi, scritte o nomi veri** (30 dicembre 2026). Le prime due fatte così sono la Tonda elettrica e la Saetta Bannella Racing ([autoev.py](../tools/blender/autoev.py)); il resto del parco è ancora di tipo generico.
- Il 30 dicembre 2026 tutte le velocità massime sono salite del 30%. Nel gioco sono volutamente sopra quelle vere.
- Le velocità massime si provano senza grafica con [massime.mjs](../tools/test/massime.mjs).
- Enduro, sportiva, cross ed elettrica sono costruite in [speciali.js](../src/speciali.js). I mezzi futuristici seguono progetti aperti, citati in [CREDITS.md](../CREDITS.md).
- La vernice si cambia nel garage ([vernice.js](../src/vernice.js)): solo la lamiera, mai vetri e gomme.
- Le viste dall'interno e dal manubrio sono state tolte: non reggevano il confronto con il resto.

## Suoni

Solo registrazioni vere ([sound.js](../src/sound.js)), da FSD50K con licenze CC0 e CC BY. Nessun oscillatore. Freesound, OpenGameArt e BigSoundBank vietano lo scaricamento automatico: non si usano da script. Gli elettrici ([elettrico.py](../tools/audio/elettrico.py)) hanno il canto di due treni elettrici in partenza più il fruscio di una Nissan Leaf, allineati ai motori a scoppio sul livello pesato A; l'e-bike resta più bassa. Dopo ogni montaggio si controlla che nessun anello di motore stia sotto −25 dB.

## Telecamera e alta velocità

Deciso il 30 dicembre 2026. La telecamera asseconda le altezze attorno al mezzo, ma **senza gradini**: altezza, braccio e inclinazione sono molle a smorzamento critico ([camera.js](../src/camera.js)) che guardano il terreno lungo tutto il braccio e il punto dove il mezzo sarà fra un terzo di secondo. Si prova con [morbida.mjs](../tools/morbida.mjs).

Oltre i 200 all'ora entra la «follia»: campo più largo, camera più bassa, scia più lunga, margini stirati e vento più acuto. Il centro resta nitido e niente trema. Con la riduzione del movimento attiva nel sistema, tutto questo resta spento. La regolarità si prova con [folle.mjs](../tools/folle.mjs).

## Telefono

Deciso il 30 dicembre 2026. Stile in `src/telefono.css`.

- **Solo in orizzontale**: dritto compare «Gira il telefono» e il gioco aspetta. Su Android «Gioca» mette a schermo intero e blocca l'orizzontale; iPhone non lo permette, decide chi lo tiene in mano.
- **In vista solo l'essenziale**: minimappa, velocità, via, ora e soldi, meta. Il resto sta in un menu a tutto schermo che mette in pausa.
- **Comandi sotto i pollici**: la leva nasce dove si appoggia il dito, il comando più usato è il più grande, nell'angolo.
- **Testi che cambiano**: carattere di misura fissa e spazio riservato, niente si sposta. La frase in viterbese usa per tutte la misura della più lunga.
- **Vibrazione quasi assente**: 10–18 ms per gli urti forti, 12 ms per una vittoria, mai due in 1,2 secondi. Niente selciato, tasti, clacson.

## Volo e notte dall'alto

Il quadricottero vede la città intera: il paesaggio lontano e le chiazze dei lampioni stanno in una sola immagine per il terreno ([panorama.js](../src/panorama.js)). In quota un fotogramma costa circa 18 ms di giorno e 22 di notte. I lampioni che la carta non riporta sono **stimati** ogni 30 metri.

## Le frazioni in fogli uniti

La Quercia, Bagnaia e Santa Barbara sono due fogli in più della stessa carta, non mondi separati: ci si arriva guidando, senza attese ([zone.js](../src/zone.js)). Il caricamento a riquadri è rimandato al foglio sud, più grande: qui costava più lavoro di quanto facesse risparmiare. Le fotografie servono solo a leggere forme e proporzioni; nel gioco non entra nessun pixel.

## Cento luoghi e proverbi

I luoghi da scoprire sono **cento**, porte comprese, in [luoghi.js](../src/luoghi.js): solo luoghi veri, con la posizione della carta o del modello. Niente negozi né alberghi. Chi sta dietro un cancello o lontano dalla via si scopre anche passandogli davanti.

I proverbi in viterbese ([detti.js](../src/detti.js)) escono al momento giusto: una scoperta, un urto, la notte, l'esito di una sfida. Al massimo uno al minuto, con il significato in italiano quando non si capisce da solo. Il dizionario da cui vengono è protetto dal diritto d'autore: si citano poche voci brevi, con la fonte, e il libro non va mai online.

## Pendenza vera accanto agli scavi

Il terreno è una maglia unica, e gallerie, sottopasso e terrazza la abbassano sotto una soletta. I vertici sul bordo dello scavo prendevano la pendenza del pozzo, e lo shader dipingeva sull'asfalto una striscia di tufo e muschio. Ora [carta.js](../src/carta.js) usa la pendenza della superficie ovunque il punto sia in superficie: una regola sola, al posto di un'eccezione per ogni scavo. [pendenze_finte.mjs](../tools/pendenze_finte.mjs) controlla tutte le strade: va rilanciato dopo ogni nuovo scavo.

## Marciapiedi e piazze del centro

In via Cavour e via Garibaldi il marciapiede è ricostruito a distanza costante dalle facciate, su richiesta di chi conosce le vie ([marciapiedi.js](../src/marciapiedi.js)); le larghezze (1,1 e 1,3 metri) sono **stime**. Dentro le mura, i «cortili» della cartografia che sono in gran parte area pubblica diventano selciato; quelli privati restano come rilevati.

## Segnaletica, sottopassi, vasi: regole mandatorie

Deciso il 31 dicembre 2026.

- **Segnaletica orizzontale e verticale**: strisce perpendicolari alla via che attraversano, mai tagliate; stop e cartelli solo dove servono e fuori dalla corsia. Ogni modifica alle strade si controlla con `tools/segnaletica_controllo.mjs`.
- **Fioriere di piazza del Plebiscito**: segnano il bordo della corsia, mai in mezzo. Posizioni a 4,3 metri dalla linea di marcia, **stimate** su richiesta di chi conosce la piazza.
- **Sottopasso di via della Ferrovia**: muri dritti e verticali, trave vera ([ponteferrovia.js](../src/ponteferrovia.js)). Nello spessore di un muro vale la quota della strada: così prati e marciapiedi non ci si arrampicano.

## Guida assistita, Zoro, energia, danni

- **Saetta**: assistente acceso di partenza, Ctrl lo spegne; sta a destra, supera appena può, rispetta la segnaletica e porta alla meta, anche a un numero civico.
- **Zoro** (tasto Z, fuori dall'elenco dei comandi): al massimo 200 all'ora, con effetti da 340. Non va più veloce di quanto la città davanti è già costruita. Nei punti dove non ci si affianca le auto vengono tolte da lontano, mai spinte nei muri.
- **Energia**: potenza dalle forze vere con il peso del mezzo; recupero limitato da motore e aderenza ([energia.js](../src/energia.js)). Capacità decise da noi. A batteria scarica non succede ancora nulla.
- **Danni**: lo schema visto dall'alto colora le parti colpite. Due volte B ripara all'istante senza aprire il garage.
- **Clacson**: sblocca sempre. Muso contro muso arretra l'altro, con chi ha dietro, e accosta. Nessuna auto resta ferma più di dieci secondi senza motivo.
- **Prove di avvio**: dopo ogni modifica a `play.js` si lancia `node tools/avvio_utente.mjs`. Le altre prove girano in un browser automatico e saltano la qualità ricordata: il 31 dicembre un errore in quel ramo bloccava il caricamento a chi giocava.
- **Meteo nel riquadro**: icona, temperatura misurata e stato. Con il tempo scelto a mano i gradi non si mostrano.

## Zoro e ostacoli fissi, linea del navigatore, paesaggio verso Bagnaia (31 dicembre)
- **Zoro**: `src/ingombri.js` raccoglie alberi, cespugli, pali, cartelli, lampioni, panchine, vasi, muri e ringhiere in una mappa a riquadri. `src/zoro.js` pianifica lo scarto laterale fino a 260 m avanti (programmazione dinamica), a pezzi per non allungare i fotogrammi.
- **Precedenza**: in Zoro la costruzione della città usa solo il tempo che avanza (3-11 ms, almeno 7 se la strada pronta davanti è meno di 150 m); fisica, traffico e pedoni si calcolano sempre per intero.
- **Linea luminosa**: non reagisce alle altre auto. Lo scarto si media su trenta metri di corsia e una schivata non fa ricalcolare il percorso. Prova: `node tools/test/schivata.mjs` (giri in tondo: prima 61, ora 0).
- **Paesaggio**: oltre i fogli rilevati il terreno proseguiva piatto per 3 km seguendo il giocatore e copriva le falde dei Cimini. Ora segue le quote Copernicus, finisce a 700 m dal confine in un punto fisso e ha i boschi di WorldCover. Foschia della città e dei monti accordate. Le tinte invernali dei boschi sono STIMATE.


## Quadricottero elettrico, missioni di servizio e legge (31 dicembre)
- **Quadricottero**: sempre disponibile, fuori dai premi. Otto motori elettrici, batteria da 32 kWh decisa da noi, consumi dal disco attuatore; le eliche non ricaricano. La spinta di traverso gira la rotta senza perdere velocità: 90° a 211 km/h in 2,2 s. Suono: registrazione elettrica che segue giri e sforzo, rotore più basso e più acuto.
- **Guida automatica** ([pilota.js](../src/pilota.js)), 100 € da Bannella (`memoria.d.modifiche.quadri.pilota`): decolla, passa almeno 11 m sopra i tetti rilevati, atterra nello spiazzo libero più vicino. I comandi hanno la precedenza; K o Ctrl la spegne. Non lavora durante le sfide.
- **Missioni** ([missioni.js](../src/missioni.js)): dodici, tre per corpo in ordine fisso, dentro il motore delle sfide. Il mezzo resta a chi vince, fuori dai premi casuali. Nessuno stemma: sui mezzi solo 112, 115, LOCALE. Il clacson è la sirena.
- **Auto autonome** ([attori.js](../src/attori.js)): fuggitivi, cortei e pattuglie sono istanze di `creaZoro` con `attore` e numeri più umani. Al massimo tre, due su telefono. Le pattuglie preparano solo i prossimi 130-170 m per non creare scatti.
- **Legge** ([legge.js](../src/legge.js), prova `node tools/test/legge.mjs`): soglie 3, 6, 10. Un fatto solo non basta mai. Multe 40, 90, 200 €; senza soldi il mezzo va sotto sequestro. Al terzo livello arresto e uscita a piedi dalla questura. Sequestro: 24 ore di gioco. Esenti: a piedi, da gatto, in volo, in Zoro, in servizio. Si spegne nelle Opzioni.
- **Vigili del fuoco**: la caserma è circa 900 m oltre la fine della Cassia Nord nella carta. Le missioni partono da (−926, −1740), l'ultimo tratto percorribile nei due sensi; quando la carta arriverà alla rotonda si sposta `SEDI.vf`.
- **Polizia locale**: comando in via Monte Cervino 1; le missioni partono dalla via davanti, (1108, −94).
- **Comparsa delle pattuglie**: i modelli si costruiscono al primo fatto grave e poi si riusano; il fotogramma più lungo scende da 152 a 79 ms.
- **Questura modellata** ([landmark_questura.py](../tools/blender/landmark_questura.py), [questura.js](../src/questura.js), [questura-carta.js](../src/questura-carta.js)): sei immagini di ottobre 2025. Testate a nastri di vetro a specchio (materiale nuovo, tipo 16), lati lunghi a finestre singole, cancellata a lame sul tracciato rilevato; oltre 22 m le lame diventano un velo con la copertura esatta, così non sfarfallano. Auto di servizio nel cortile chiuso. Insegna azzurra senza scritte. STIMATI: lati ovest, passo delle lame, larghezza del marciapiede, numero di auto. Il semaforo giallo è solo un modello: non comanda il traffico.
- **Fronti modellati e sagome lontane**: davanti a un fronte modellato la sagoma non aggiunge più balconi a caso (vale per tutti i luoghi).
- **Misura delle piante** ([misura_alberi.py](../tools/carta/misura_alberi.py)): le chiome erano allargate dal rilievo e dal modello, e i 5.000 alberi della carta avevano misure a caso. Ora il raggio viene dalla superficie verde dell'ortofoto 2023: mediana da 2,9 a 2,15 m. Sotto 1,2 m sono cespugli; pini solo con chioma larga, cipressi solo stretta. Altezze STIMATE dal raggio. Nelle frazioni, senza ortofoto a 25 cm, le misure restano stimate. Dopo chiome.py, posti.py o viali.py va rilanciato.
- **Da fare**: agenti a piedi, taratura delle soglie giocando.

## Fluidità, vetri, guida assistita per tutti gli elettrici, varco della Verità (31 dicembre, sera)
- **Chiome lontane**: erano 98 mila sfere da 80 triangoli, 43 ms su 69 di ogni fotogramma vicino alla Cattedrale. Ora 80, 20 o 8 triangoli secondo la distanza ([panorama.js](../src/panorama.js)): la scena scende a 25–30 ms, l'immagine è uguale. Si misura con [peso.mjs](../tools/peso.mjs), che spegne una parte alla volta.
- **Parabrezza**: nelle forme alleggerite la lamiera sotto il vetro riaffiorava a chiazze e il vetro compariva intero solo a 16 m. Ora sotto i vetri la lamiera si toglie prima e dopo la semplificazione (`fora` in [kit.py](../tools/blender/kit.py)): vale per ogni modello futuro.
- **Guida assistita**: di serie sulla Saetta; a 100 euro da Bannella per ogni altro elettrico posseduto, auto, moto, e-bike e monopattino; il quadricottero ha il suo pilota. Le gomme normali tengono e frenano meno della Saetta, quindi rallenta prima (`forte` in [adas.js](../src/adas.js), STIMATO). Prova: [adas.mjs](../tools/adas.mjs) con `self.__mezzo`.
- **Porta della Verità**: a sinistra della porta, vista da piazza Crispi, c'è il passaggio pedonale; le strisce lo servono. Posizione da OpenStreetMap e ortofoto, luce dell'arco e gradini **STIMATI**.
- **Pali della ferrovia**: il piede di un palo non può cadere su una via; si sposta lungo la linea o poggia sull'impalcato. 109 pali, nessuno in strada.
- **Miniature**: garage e sfide mostrano fotografie già pronte in `public/assets/miniature/` (una sala di posa sola, `sala` in [play.js](../src/play.js)); si disegna al momento solo un mezzo riverniciato. Dopo aver cambiato un modello o il catalogo si rilancia [miniature.mjs](../tools/miniature.mjs) col banco acceso.
- **Vespe elettriche**: quella normale monta la guida assistita da Bannella a 100 euro; la Bannella Racing l'ha di serie e guida anche in Zoro. Batterie e potenze decise da noi (4,2 e 9 kWh).
- **Uno Turbo Bannella Racing**: rossa come nella foto di riferimento (paraurti e passaruota neri, fascia laterale, cerchi forati, spoiler attorno al lunotto). V12 sovralimentato; la valvola pop-off è aria compressa vera ([popoff.py](../tools/audio/popoff.py)) e suona solo qui, quando si lascia il gas con la turbina in pressione.
- **Scooter**: il maxi scooter e la motoretta a ruote alte (dal 31 dicembre sera al posto del primo scooter a ruote alte) nascono dalle foto di riferimento ([forme.py](../tools/veicoli/forme.py), [due_ruote.py](../tools/veicoli/due_ruote.py), [scooter.py](../tools/blender/scooter.py)), senza marchi. Del maxi c'è la versione Bannella Racing. Circolano e si parcheggiano come gli altri.
- **Sfide da 8 a 12 per volta**, ognuna con un mezzo diverso: due su tre con i mezzi che si hanno, le altre in prestito (`tutte` in [sfide.js](../src/sfide.js)). Se ne preparano altre quando restano meno di 8 o col pulsante «Altre sfide». Le missioni dei corpi stanno sotto l'elenco e si caricano dopo.
- **Luce della notte**: i lampioni di tutta la città stanno in una mappa sola a 3,5 m per punto (5,5 sul telefono), calcolata una volta all'avvio; il riquadro fine di 400 m resta per chi sta a terra e sfuma nei bordi ([lume.js](../src/render/lume.js), `lume` in [play.js](../src/play.js)). Dall'alto la città è sempre accesa per intero. Le masse lontane compaiono tutte insieme, in dissolvenza, e i tetti hanno la tinta dei coppi veri.
- **Citycar tonda elettrica e Cinquina 1970 Bannella Racing**: scocche dalle foto ([pelle.py](../tools/veicoli/pelle.py), [nuove.py](../tools/blender/nuove.py)), senza marchi. I pannelli si ritagliano con tagli piani e i passaruota anche: le booleane esatte svuotavano la scocca. Prima si semplifica, poi si ritaglia.
- **Utilitaria da raduno**: grigio chiaro metallizzato di serie, V8 sovralimentato da 300 cavalli, 0-100 in 2,1 s misurati. La **citycar elettrica** ha rapporti corti: 3,3 s, 130 all'ora.
- **Schede del garage**: una sola forma per mezzi, abiti, personaggi e premi (`voce` in [plancia.js](../src/plancia.js)): famiglia, nome su una riga, nota di 44-55 caratteri su due righe, tre barre, tasto. Le barre sono indicative. Chi aggiunge una voce al catalogo rispetta quella lunghezza.
- **Facchino di Santa Rosa**: camicia rimboccata, fazzoletto annodato, fascia alta, borsetta di cuoio, calzoni stretti sotto il ginocchio, calze bianche, scarponcini ([facchino.js](../src/facchino.js)). Lo scudetto sul petto è generico: lo stemma vero è del Sodalizio.
- **Retro dei mezzi guidati**: un foglio per carrozzeria con fanali, targa e fessure, misurato sulla vista quotata ([retro.js](../src/retro.js), [retro_quote.mjs](../tools/retro_quote.mjs)). Nel traffico non circolano più le carrozzerie di fantasia.
- **Maxi scooter Bannella Racing**: potenza smisurata e traverso che si raddrizza da solo (`belva` in [catalogo.js](../src/catalogo.js)).
- **Auto nuove modellate in Blender parametrico invece che con TripoSG** (2 gennaio 2027): le mesh generate da immagine via TripoSG introducono bozze, asimmetrie e volumi impastati sugli scatti 3/4. Tutte le 12 auto uniche di [nuove2.py](../tools/blender/nuove2.py) sono costruite con `scocca()` + `abitacolo()` di [kit.py](../tools/blender/kit.py), usando gli scatti ridondanti (fronte, retro, profilo) come riferimento visivo per fari, calandre, ruota di scorta esterna, gradino Multipla e rollbar, restando leggere (185–299 KB ciascuna) e prive di marchi.
- **Due officine complementari** (1 gennaio 2027): Bannella resta specializzata su moto, scooter e veicoli leggeri; nasce **Mac O' Torso Tuning & Detailing** (Via Igino Garbini) per elaborazioni auto e kit Hyper-EV.
- **Tasti separati per Polizia (`X`) e ripristino (`R`)** (1 gennaio 2027): `X` segnala le risse notturne alla Polizia; `R` riporta il mezzo sul checkpoint stradale sicuro più vicino invece di ricominciare dall'inizio.
- **Guardia anti-oggetti-sospesi nei landmark** (1 gennaio 2027): [landmark.py](../tools/blender/landmark.py) usa la stessa decodifica `cumsum` 2D del terreno di [carta.js](../src/carta.js) e verifica che nessun oggetto resti sospeso sopra la quota reale.
- **Espansione Cimini su DEM + OSM separati** (1 gennaio 2027): Il Poggino, Strada Cimina, San Martino al Cimino e Soriano nel Cimino vivono in [cimini.json](../public/data/cimini.json) e [cimini.js](../src/cimini.js) per non appesantire il caricamento iniziale del centro.
