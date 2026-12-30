// Foto da punti di vista fissi (coordinate geografiche): confronto prima/dopo di porte, mura e facciate.
// uso: node tools/luoghi.mjs [mob] prefisso [nome …]
import { apri, sl } from './cdp.mjs';
const a = process.argv.slice(2), mob = a[0] === 'mob' && a.shift(), pre = a.shift() || 'l';
// nome: [lat,lon del soggetto, direzione da cui si guarda (gradi da nord), distanza, altezza occhio, altezza mira]
const L = {
  romana: [42.414482, 12.1099128, 140, 26, 2.2, 7], fiorentina: [42.4224015, 12.1049311, 322, 24, 3, 7.5], verita: [42.4171083, 12.1099826, 100, 26, 3, 6],
  faul: [42.4155319, 12.0983021, 288, 15, 2, 5.5], sanpietro: [42.4115326, 12.1075364, 178, 20, 2, 5], carmine: [42.4120386, 12.1032135, 158, 20, 2, 5],
  murata: [42.4222605, 12.1077214, 345, 20, 2, 5], sanmarco: [42.4208414, 12.1097335, 90, 20, 2, 5],
  plebiscito: [42.41694, 12.10478, 100, 40, 2, 7], papi: [42.41569, 12.1012, 150, 30, 5, 6], duomo: [42.41528, 12.10125, 76, 31, 2.4, 9], rocca: [42.42205, 12.1048, 80, 60, 4, 8],
  romanaDentro: [42.414482, 12.1099128, 320, 24, 2, 6], fiorentinaDentro: [42.4224015, 12.1049311, 145, 26, 2, 6],
  loggia: [42.41572, 12.1014, 175, 24, 3, 7], torre: [42.41717, 12.10525, 200, 40, 2, 16], simeone: [42.4185685, 12.1099394, 90, 18, 2, 5], fuori: [42.4242, 12.1075, 60, 26, 1.7, 5],
  viale: [42.41785, 12.11002, 80, 30, 2, 5], garibaldi2: [42.41462, 12.1083, 95, 22, 1.7, 5], nuovo: [42.4232, 12.1085, 20, 30, 1.7, 5],
  ponteDuomo: [42.41501, 12.10238, 95, 34, 2.2, 1], sotto: [42.41501, 12.10238, 200, 26, 2, 4], sanlorenzo: [42.41525, 12.1016, 100, 26, 1.8, 2], faulSu: [42.4158, 12.0995, 290, 60, 2, 6], vicolo: [42.41412, 12.10485, 45, 14, 1.7, 2], gradini: [42.4149, 12.1012, 330, 14, 1.8, 0], sallupara: [42.4182, 12.1012, 60, 40, 3, 0], matteotti: [42.4195, 12.1072, 215, 50, 1.8, 4],
  fiorita: [42.41133, 12.10700, 128, 16, 2, 4], sacrario: [42.41805, 12.10290, 200, 45, 3, 3], ponteSu: [42.41530, 12.10270, 250, 30, 2, 3],
  garibaldi: [42.41475, 12.1090, 100, 24, 1.7, 5], pellegrino: [42.41402, 12.10455, 80, 18, 1.7, 5], italia: [42.41800, 12.1062, 185, 24, 1.7, 5]
};
const b = await apri({ telefono: !!mob, gioco: true });
for (const n of a.length ? a : Object.keys(L)) {
  const [la, lo, g, d, eh, th] = L[n];
  await b.ev(`(()=>{const c=__g.city,H=__g.H,[x,z]=c.project(${la},${lo}),r=${g}*Math.PI/180,X=x+Math.sin(r)*${d},Z=z-Math.cos(r)*${d};__g.day.speed=0;__g.day.set(${process.env.ORA || 10.5});__g.occhio=null;__g.spawn(X,Z);__g.enter('piedi');__g.occhio=m=>{m.position.set(X,H(X,Z)+${eh},Z);m.lookAt(x,H(x,z)+${th},z)}})()`);
  await sl(3500); await b.foto(`${pre}_${n}`); console.log(n, await b.conta());
}
b.chiudi();
