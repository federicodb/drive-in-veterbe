// Frasi d'avvio in viterbese, ogni volta diverse. Parole e grafia dal lessico di F. Petroselli (vedi CREDITS.md); le frasi sono NOSTRE, parecchie senza senso apposta: non sono citazioni.
const FRASI = {
  porte: ['Aprimo le pòrte', 'Svejjamo l zomaro', 'Pijjamo na gatta a ppelà', 'Grattamo la pòrta, che cce prude', 'Annamo a llumache', 'Bbussamo a ccasa dil prète', 'Allisciamo l pélo a la gatta', 'Contamo le galline, ne manca una'],
  terra: ['Allustramo li sérce', 'Contamo li sérce a uno a uno', 'Strufinamo li sérce cull’òjjo bbòno', 'Stiramo la piazza cul fèrro callo', 'Petténamo la pajja', 'Sciacquamo le ciavatte', 'Piantamo na fava tra ddu sérce', 'Fischjamo a le lumache'],
  salita: ['Appianamo sù ppe la salita', 'Abbottamo la salita', 'Portamo l zomaro a spalla', 'Mettémo le mutanne a la salita', 'Ruzzicamo na cucuzza ggiù ppe la piàggia', 'Pesamo la salita, è ccalata', 'Tiramo l fiato a mmano', 'Famo l zolletico a la piàggia'],
  mura: ['Rizzamo le murajje', 'Mettémo l cappèllo a le tórre', 'Affettamo la nèbbia cul curtèllo', 'Cucimo le murajje cul filo nero', 'Raccontamo na fregnaccia a la tórre', 'Impastamo l tufo cu la ciammèlla', 'Misuramo le tórre cu na cica', 'Cocémo n mattóne, sa de porchétta'],
  acqua: ['Arïempimo le funtane', 'Sciacquamo le funtane cul vino', 'Damo da bbéva a le lumache', 'Mettémo l zale a la funtana', 'Scolamo la nèbbia', 'Assaggiamo l’acquacòtta', 'Insegnamo a nnotà al zórce', 'Asciugamo l’acqua, ch’è bbagnata'],
  ore: ['Vardamo che óra è', 'Pesamo la luna', 'Grattamo l càcio su la luna', 'Contamo le stélle, damo l résto', 'Svejjamo la campana', 'Petténamo la cóa a la stélla', 'Damo la córda al prète', 'Spostamo la nòtte ppiù in là'],
  via: ['Annàmoce!', 'Annàmece piano!', 'Ch’annamo?', 'Annamo, che cc’hò pprèscia!', 'Cammina!, spicciati!', 'Sbrigàmese!']
};
let prima = []; try { prima = JSON.parse(localStorage.getItem('viterbo-avvio') || '[]'); } catch { /* si pesca senza memoria */ }
const ora = [];
/** Una frase per questo momento del caricamento, mai una di quelle dell'ultimo avvio. */
export function frase(k) {
  const L = FRASI[k], nuove = L.filter(f => !prima.includes(f)), f = (nuove.length ? nuove : L)[Math.random() * (nuove.length || L.length) | 0]; ora.push(f);
  try { localStorage.setItem('viterbo-avvio', JSON.stringify(ora)); } catch { /* idem */ } return f;
}
