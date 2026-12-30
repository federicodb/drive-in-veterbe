# Piano per il realismo

Opzioni ricavate dall'analisi dei grandi giochi open world, filtrate per questo progetto. **Nessuna è iniziata: si aspetta la scelta.** Vedi anche: [Efficienza e librerie](librerie.md) · [Tabella di marcia](tabella-di-marcia.md) · torna alla [mappa](mappa.md)

Vincolo: 60 fotogrammi su computer (16,6 ms), 30 su telefono (33 ms). I costi in millisecondi sono **stime** su Iris Xe, da misurare. Impegno: S piccolo, M medio, L grande.

## Già presente

Raggi di sole nella nebbia, aloni dei lampioni, ombre morbide su due mappe, luce emisferica e riflessi dal cielo, materiali fisici, foglie che lasciano passare la luce, sfocatura di movimento, pioggia e asfalto bagnato, mappa che si scopre, interfaccia nascondibile (H), passanti che si scansano e reagiscono al clacson.

## Opzioni consigliate

| # | Opzione | Che cosa si nota | Costo per fotogramma | Impegno | Sul telefono |
|---|---|---|---|---|---|
| **A** | **Ciclo del meteo**: sereno, velato, coperto, pioggia, schiarita, con arcobaleno | ogni partita ha una luce diversa | < 0,5 ms | M | sì |
| **B** | **Ombre delle nuvole** che scorrono su strade e tetti | il cielo e la città si parlano | 0,2 ms | S | sì |
| **C** | **Nebbia locale** al mattino nelle valli dell'Urcionio e fuori le mura | profondità e carattere del luogo | 0,3 ms | S | sì, ridotta |
| **D** | **Vento nella vegetazione**, più forte prima della pioggia | gli alberi smettono di essere statue | 0,3 ms | S | sì |
| **E** | **Passanti con una giornata**: mercato, scuola, passeggiata, cena | la stessa piazza cambia con l'ora | 0,5 ms | M | sì, meno persone |
| **F** | **Reazioni a chi gioca**: ringraziano, protestano, si voltano, ricordano per qualche minuto | la città risponde | 0,2 ms | M | sì |
| **G** | **Incontri**: suonatore, turista che chiede la strada, amico in panne, con suono direzionale | motivi per fermarsi | 0,3 ms | M | sì |
| **H** | **Diario** con schizzi dei luoghi scoperti e due righe di storia | premia l'esplorazione; lo stile a inchiostro esiste già | 0 | M | sì |
| **I** | **Pozzanghere vere** nei punti bassi, con schizzi e impronte bagnate | la pioggia cambia la guida | 0,4 ms | M | sì, senza schizzi |

## Opzioni da pesare bene

| # | Opzione | A favore | Contro |
|---|---|---|---|
| **J** | Nuvole volumetriche vere | cieli memorabili | 2–4 ms: da sole un quarto del tempo. B dà la maggior parte dell'effetto |
| **K** | Antialiasing temporale | bordi più fermi in movimento | scie su bici e passanti; tocca tutta la pipeline |
| **L** | Rilievo dei sampietrini (parallasse) | selciato più profondo a piedi | 1–2 ms proprio nelle vie strette, dove lo schermo è tutto selciato |
| **M** | Terreno che si deforma | impronte su terra e neve | in città il terreno morbido è poco |
| **N** | Energia e inventario sul mezzo | più gestione | rallenta un gioco che invita a girare; meglio come sfida facoltativa |
| **O** | Modalità indagine: tempo lento, colori spenti, tracce evidenziate | nuovo tipo di sfida, adatto al gatto | ha senso solo con storie da seguire |
| **P** | Velocità ridotta nelle aree pedonali | realistico | toglie il controllo a chi gioca: meglio un avviso |

## Tre pacchetti

| Pacchetto | Contiene | Costo stimato | Per chi |
|---|---|---|---|
| **Atmosfera** (proposta) | A, B, C, D | circa 1,3 ms | il massimo effetto visibile con il minimo rischio |
| **Città viva** | E, F, G | circa 1 ms | fa durare di più le partite |
| **Esploratore** | H, I, O | circa 0,5 ms | prepara lo sblocco delle frazioni |

Ordine consigliato: Atmosfera, Città viva, Esploratore. Prima di sommarli conviene recuperare qualche millisecondo riducendo i gruppi da disegnare ([efficienza](librerie.md#migliorare-lefficienza)).
