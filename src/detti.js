// Proverbi e modi di dire viterbesi, detti al momento giusto. Trascritti da F. Petroselli, «Il lessico dialettale viterbese nelle testimonianze di Emilio Maggini», 2009 (vedi CREDITS.md).
// Poche voci brevi, con la grafia del libro. [detto, significato in italiano se serve]
export const DETTI = {
  scoperta: [['Chi ccérca, tròva; e cchi ccammina, nciàmpica'], ['Strada facènno, s’accòmeda la sòma', 'strada facendo, il carico si assesta'], ['Tutto l mónno è ppaése'], ['Chi ssi contènta, gòde'], ['Tutte le strade pòrton’a Rróma'], ['Chi bbèn cumìncia, è a la metà dill’òpra']],
  chiesa: [['Na campana bbasta pe ccènto frate', 'una campana basta per cento frati'], ['Tristo chi ssènte na campana sóla', 'guai a chi sente una campana sola']],
  porta: [['Se chjude na pòrta, s’apre m portóne']],
  urto: [['Chi ha pprèscia, vada piano', 'chi ha fretta, vada piano'], ['Chi vva ppiano, va ssano e vva llontano; chi vva ffòrte, va ncóntro a la mòrte'], ['Vàjjono più qquattr’òcchje che ddue']],
  gatto: [['Quanno manca l gatto, l zórce ballono', 'quando manca il gatto, i topi ballano'], ['La gatta presciolósa fa l fijje cèche', 'la gatta frettolosa fa i figli ciechi']],
  notte: [['La nòtte pòrta cunzijjo']],
  vinta: [['Chi ha ffurtuna, la gatta li cóva'], ['Mèjjo nasce fortunate che rricche', 'meglio nascere fortunati che ricchi']],
  persa: [['Quanno cumìncia male, finisce pèggio'], ['N c’è ddue sènza tré', 'non c’è due senza tre'], ['Se chjude na pòrta, s’apre m portóne']]
};
const ultimo = {};
/** Un detto per l'occasione, mai lo stesso due volte di fila quando c'è scelta. */
export function detto(tema, caso = Math.random) {
  const l = DETTI[tema]; if (!l) return ''; let k = caso() * l.length | 0; if (k === ultimo[tema]) k = (k + 1) % l.length; ultimo[tema] = k;
  return '«' + l[k][0] + '»' + (l[k][1] ? ': ' + l[k][1] : '');
}
