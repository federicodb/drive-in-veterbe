// Rumore periodico, senza dipendenze: serve ai materiali e al worker del suolo.
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(u,v,p,s=0){ // rumore periodico su [0,1)
  const x=u*p,y=v*p,i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g),m=n=>((n%p)+p)%p;
  const h=(q,w)=>hash(m(q),m(w),s);
  return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b}
