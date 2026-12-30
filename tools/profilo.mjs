// Costo per gruppo (ombre comprese) e tempo GPU per fase. uso: node tools/profilo.mjs [mob] [luogo] [ora] [mezzo]
import { apri } from './cdp.mjs';
const a = process.argv.slice(2), mob = a[0] === 'mob' && a.shift(); const b = await apri({ telefono: !!mob, gioco: true });
console.log(await b.vai(a[0] || 'Porta Romana', +(a[1] || 12.5), a[2] || 'auto'), await b.conta());
console.log(await b.ev(`(()=>{const g=__g,i=g.renderer.info,R=g.renderer,out=[];const m=()=>{i.autoReset=false;i.reset();R.setRenderTarget(g.postfx.sceneRT);R.render(g.scene,g.cam);R.setRenderTarget(null);const r=[i.render.calls,i.render.triangles];i.autoReset=true;return r};
const b=m();out.push('scena senza riflesso: '+b);const ab=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;out.push('di cui vista: '+m());R.shadowMap.autoUpdate=ab;
const sub=(c,n)=>{if(!c.visible)return;c.visible=false;const r=m();c.visible=true;const d=[b[0]-r[0],b[1]-r[1]|0];if(d[0]>12||d[1]>15000)out.push(n+' '+c.type+c.children.length+' '+d+' '+(()=>{let s='';c.traverse(o=>{if(s.length<50&&o.isMesh&&o.visible)s+=(o.material.type||'')[4]+(o.geometry.attributes.position.count)+' '});return s})())};
g.scene.children.forEach((c,k)=>{if(!c.isLight){sub(c,'['+k+']');if(k===0)c.children.slice(0,400).forEach((q,j)=>q.children.length&&sub(q,'   città/'+j))}});return out.join('\\n')})()`));
// tempi: CPU = durata di frame(); totale = con attesa della GPU (lettura di un pixel). Ogni fase misurata a coppie alternate.
await b.ev(`cancelAnimationFrame(0);__g.renderer.setPixelRatio(1);__g.postfx.setSize(innerWidth,innerHeight,1);0`);
console.log(await b.ev(`(async()=>{const g=__g,o=g.postfx.o,gl=g.renderer.getContext(),px=new Uint8Array(4),med=a=>a.sort((x,y)=>x-y)[a.length>>1];
const one=()=>{const a=performance.now();g.frame(.016);const c=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return[performance.now()-a,c-a]};
for(let i=0;i<10;i++)one();const A=[],C=[];for(let i=0;i<24;i++){const r=one();A.push(r[0]);C.push(r[1])}
const phys=[];const v=g.sim.attiva;for(let i=0;i<20;i++){g.sim.attiva=!!(i&1);const r=one();(phys[i&1]??=[]).push(r[0])}g.sim.attiva=v;
const out=['totale '+med(A).toFixed(1)+' ms · CPU '+med(C).toFixed(1)+' ms · fisica '+(med(phys[1])-med(phys[0])).toFixed(1)];
const giu=(n,f)=>{const X=[],Y=[];for(let i=0;i<9;i++){f(false);one();one();X.push(med([one()[0],one()[0],one()[0]]));f(true);one();one();Y.push(med([one()[0],one()[0],one()[0]]))}out.push(n+' '+(med(Y)-med(X)).toFixed(1))};
for(const k of['f06','f08','f09','f10','f11'])if(o[k])giu(k,b=>{o[k]=b});
const s=g.scene;giu('ombre',b=>{g.renderer.shadowMap.autoUpdate=b});giu('suolo+città',b=>{s.children[0].visible=b});
return out.join(' · ')})()`));
b.chiudi();
