// Quanto costa ogni passaggio: si spegne uno alla volta a qualità fissa. uso: node tools/passi.mjs [ff] [luogo] [ora] [mezzo]
const A = process.argv.slice(2), ff = A[0] === 'ff'; if (ff) A.shift(); const { apri, sl } = await import(ff ? './ff.mjs' : './cdp.mjs');
const b = await apri({ gioco: true, w: 1920, h: 960 }); console.log(await b.vai(A[0] || 'Cattedrale', +(A[1] || 18.5), A[2] || 'auto')); await sl(2500);
console.log(await b.ev(`(async()=>{const g=__g,o=g.postfx.o,gl=g.renderer.getContext(),px=new Uint8Array(4);g.renderer.setPixelRatio(1);g.renderer.setPixelRatio=()=>{};g.postfx.livello(0);g.postfx.livello=()=>{};g.postfx.setSize(innerWidth,innerHeight,1);
 const cose=self.__cam=[];const p0=g.cam.position.clone(),q0=g.cam.quaternion.clone();g.occhio=m=>{m.position.copy(p0);m.quaternion.copy(q0)};
 const T=(f=false,n=24)=>{const L=[];for(let i=0;i<n;i++){const t=performance.now();g.frame(1/60,!f);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);L.push(performance.now()-t)}L.sort((a,b)=>a-b);return L[n>>1]};
 T();T();const out=['tutto '+T().toFixed(1)+' · sola logica '+T(true).toFixed(1)];const prova=(n,f,r)=>{f();T(false,6);const a=T();r();T(false,6);const b=T();out.push(n.padEnd(16)+(b-a).toFixed(1)+' ms')};
 for(const [k,n] of [['f08','riflesso'],['f06','occlusione'],['f09','nebbia'],['f10','motion blur'],['f11','bloom']])prova(n,()=>o[k]=false,()=>o[k]=true);
 prova('ombre: disegno',()=>{g.renderer.shadowMap.enabled0=1;g.scene.traverse(m=>{if(m.isMesh&&m.castShadow){m.castShadow=false;m.__c=1}})},()=>g.scene.traverse(m=>{if(m.__c)m.castShadow=true}));
 prova('ombre: lettura',()=>g.scene.traverse(m=>{if(m.isMesh&&m.receiveShadow){m.receiveShadow=false;m.__r=1}}),()=>g.scene.traverse(m=>{if(m.__r)m.receiveShadow=true}));
 const TH=g.scene;const gr=(n,f)=>{const L=[];TH.traverse(m=>{if(m.isMesh&&m.visible&&f(m)){L.push(m)}});prova(n+' ('+L.length+')',()=>L.forEach(m=>m.layers.disable(0)),()=>L.forEach(m=>m.layers.enable(0)))};
 for(const c of TH.children){const i=TH.children.indexOf(c);if(c.isGroup||c.isMesh||c.isPoints){let n=0;c.traverse(m=>{n+=m.isMesh||m.isPoints?1:0});const S=new Set();c.traverse(m=>S.add(m));if(n>0&&c.visible)gr('figlio '+i+' '+(c.name||c.type),m=>S.has(m))}}
 const pr=self.innerWidth;g.postfx.setSize(innerWidth/2,innerHeight/2,1);T();out.push('a un quarto dei pixel '+T().toFixed(1));
 let li=0;TH.traverse(l=>{if(l.isLight)li++;});out.push('luci '+li);return out.join('\\n')})()`)); b.chiudi();
