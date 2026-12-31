// Prova della modalità Zoro: gira da sola e conta velocità, sovrapposizioni con altri mezzi, muri attraversati e cadute. uso: curl --data-binary @tools/zoro.mjs 127.0.0.1:7799
return await b.ev(`(()=>{const g=window.__g,P=g.auto,out=[];g.enter('auto');P.monta('saetta');g.sim.attiva=true;for(const k of ['up','dn','lf','rt'])g.key[k]=false;
const vie=g.city.roads.filter(r=>r.car&&r.w>=5&&r.p.length>2&&!(r.ponte>=0));
const t0=performance.now();for(let n=0;n<6&&performance.now()-t0<70000;n++){const r=vie[(n*7919+13)%vie.length],a=r.p[0],q=r.p[1],h=Math.atan2(q[0]-a[0],q[1]-a[1]);P.place({x:a[0],y:g.H(a[0],a[1])+.1,z:a[1]},h);for(let i=0;i<30;i++)g.frame(1/60,false);
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}));if(!g.zoro?.st.attivo){out.push([r.n,'non parte']);continue}
 let vm=0,m=0,tocchi=new Set,muri=0,giu=0,fermo=0,f=0,sv=0,scatti=0,yp=P.heading,wp=0;const T=performance.now();for(let i=0;i<2400&&g.zoro.st.attivo&&performance.now()-T<14000;i++){f++;const x=P.pos.x,z=P.pos.z;g.frame(1/60,false);const v=P.S.v;vm=Math.max(vm,v);sv+=v;m+=Math.hypot(P.pos.x-x,P.pos.z-z);if(v<2)fermo++;if(g.city.solidAt(P.pos.x,P.pos.z))muri++;if(P.pos.y<Math.min(g.H(P.pos.x,P.pos.z),g.zoro.quota?.()??1e9)-.3)giu++;
  const w=(P.heading-yp+9.42478)%6.28318-3.14159;yp=P.heading;if(Math.abs(w-wp)>.03)scatti++;wp=w;
  for(const o of g.life.traffico.ost){if(o.io||Math.abs(o.y-P.pos.y)>2.5&&o.y!==undefined)continue;const dx=P.pos.x-o.x,dz=P.pos.z-o.z,s=Math.sin(o.yaw),c=Math.cos(o.yaw);if(Math.abs(dx*s+dz*c)<o.hl+1.6&&Math.abs(dx*c-dz*s)<o.hw+.75)tocchi.add((o.ped?'p':'a')+Math.round(o.hw*100)+(o.c?.id??'')) } }
 out.push([r.n||r.kind,'s '+(f/60).toFixed(0),'m '+m.toFixed(0),'max '+(vm*3.6).toFixed(0),'media '+(sv/f*3.6).toFixed(0),'tocchi '+[...tocchi].join(','),'muri '+muri,'sotto '+giu,'fermo '+fermo,'scatti '+scatti,g.zoro.st.attivo?'':'spento']);if(g.zoro.st.attivo)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}))}
return JSON.stringify(out)})()`)
