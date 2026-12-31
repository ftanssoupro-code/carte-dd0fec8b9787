/* Itinéraires en transports : données ouvertes de la ville (bus 03/2026, bateaux 2024) et lignes d'OpenStreetMap */
const Transit={d:null,p:null,
 load(){return Transit.p||(Transit.p=fetch('transit.json').then(r=>{if(!r.ok)throw Error('réseau');return r.json()}).then(j=>Transit.init(j)).catch(e=>{Transit.p=null;throw e}))},
 init(j){const at=j.stops.map(()=>[]),gr={};j.stops.forEach((s,i)=>{const k=Math.floor(s[1]*200)+'/'+Math.floor(s[2]*150);(gr[k]=gr[k]||[]).push(i)});
  for(const l of j.lines){l.s.forEach((s,i)=>at[s].push([l,i]));l.dep=[0,1,2].map(q=>{let a=[];if(l.f)for(let t=l.f[0];t<=l.f[1];t+=l.f[2])a.push(t);else{let c=0;for(const x of l.d[q])a.push(c+=x)}
   a=a.concat(a.filter(x=>x<240).map(x=>x+1440));return[...new Set(a)].sort((x,y)=>x-y)})}
  Transit.d={...j,at,gr};return Transit.d},
 near(ll,r){const o=[],D=Transit.d,a=Math.floor(ll[0]*200),b=Math.floor(ll[1]*150),n=Math.ceil(r/550);for(let i=a-n;i<=a+n;i++)for(let k=b-n;k<=b+n;k++)for(const s of D.gr[i+'/'+k]||[]){const d=G.d(ll,[D.stops[s][1],D.stops[s][2]]);if(d<=r)o.push([s,d])}return o.sort((x,y)=>x[1]-y[1])},
 /* 0 semaine, 1 samedi, 2 dimanche et 1er janvier */
 jour(d){if(d.slice(5)==='01-01')return 2;const w=new Date(d+'T12:00Z').getUTCDay();return w===0?2:w===6?1:0},
 quand(d,h){let t=+h.slice(0,2)*60+ +h.slice(3);if(t<240){t+=1440;d=new Date(Date.parse(d+'T12:00Z')-864e5).toISOString().slice(0,10)}return{t,q:Transit.jour(d)}},
 slack:{metro:3,marmaray:4,tram:1,funi:2,brt:3,boat:4,bus:2},
 w:d=>Math.max(1,Math.round(d*1.3/67)),
 next(a,t){let lo=0,hi=a.length;while(lo<hi){const m=lo+hi>>1;a[m]<t?lo=m+1:hi=m}return a[lo]},
 run(A,B,t0,q,acc){const D=Transit.d,N=D.stops.length,best=new Float64Array(N).fill(1e9),K=[];let L=new Map();
  for(const[s,d]of Transit.near(A,acc)){const t=t0+Transit.w(d);best[s]=t;L.set(s,{t,w0:d})}K.push(L);
  for(let k=1;k<=4;k++){const P=K[k-1],Q=new Map();for(const[s,x]of P)for(const[l,i]of D.at[s]){const o=Q.get(l);if(o==null||i<o)Q.set(l,i)}
   const M=new Map();for(const[l,i0]of Q){let dep=1e9,bi=-1;const a=l.dep[q];if(!a.length)continue;const sl=Transit.slack[l.k];
    for(let i=i0;i<l.s.length;i++){const s=l.s[i];if(bi>=0){const t=dep+l.t[i];if(t<best[s]){best[s]=t;M.set(s,{t,l,a:bi,b:i,dep})}}
     const x=P.get(s);if(x){const v=Transit.next(a,x.t+sl-l.t[i]);if(v!=null&&v<dep){dep=v;bi=i}}}}
   for(const[s,x]of[...M]){const p=D.stops[s];for(const[n,d]of Transit.near([p[1],p[2]],Math.min(320,acc))){if(n===s)continue;const t=x.t+Transit.w(d);if(t<best[n]){best[n]=t;M.set(n,{t,f:s,fx:x,wd:d})}}}
   if(!M.size)break;K.push(M)}
  const E=Transit.near(B,acc),out=[];for(let k=1;k<K.length;k++){let z=null;for(const[s,d]of E){const x=K[k].get(s);if(x&&!x.f&&x.l){const t=x.t+Transit.w(d);if(!z||t<z.t)z={t,s,d,x}}}if(z)out.push(Transit.trace(K,k,z,t0))}return out},
 trace(K,k,z,t0){const D=Transit.d,G2=[{k:'w',d:z.d*1.3,m:Transit.w(z.d),end:1}];let x=z.x;
  for(;k>0;k--){const l=x.l;G2.unshift({k:'r',l,a:x.a,b:x.b,dep:x.dep+l.t[x.a],arr:x.dep+l.t[x.b]});const s=l.s[x.a];x=K[k-1].get(s);if(k-1===0){G2.unshift({k:'w',d:x.w0*1.3,m:Transit.w(x.w0),to:s})}else if(x.f!=null){G2.unshift({k:'w',d:x.wd*1.3,m:Transit.w(x.wd),to:s});x=x.fx}}
  const r=G2.filter(g=>g.k==='r'),leave=Math.max(t0,r[0].dep-G2[0].m-Transit.slack[r[0].l.k]);const w=G2.filter(g=>g.k==='w').reduce((a,g)=>a+g.d,0);
  return{legs:G2,leave,arr:z.t,dur:z.t-leave,w,n:r.length,score:z.t-t0+w/45+r.length*5}},
 plan(A,B,t0,q){const all=[];for(const acc of[900,420])all.push(...Transit.run(A,B,t0,q,acc));const S=new Set();const o=all.filter(x=>x.w<2600).sort((a,b)=>a.score-b.score).filter(x=>{const k=x.legs.filter(g=>g.k==='r').map(g=>g.l.r).join('>');if(S.has(k))return false;S.add(k);return true});return o.filter(x=>x.score<=o[0].score+32).slice(0,4)},
 /* prochains passages à un arrêt */
 board(s,t,q){const m=new Map();for(const[l,i]of Transit.d.at[s]){if(i===l.s.length-1)continue;const k=l.r+'|'+l.h,a=l.dep[q].map(x=>x+l.t[i]).filter(x=>x>=t).slice(0,3);if(!a.length)continue;const o=m.get(k);m.set(k,{l,a:[...new Set([...(o?o.a:[]),...a])].sort((x,y)=>x-y).slice(0,3)})}return[...m.values()].sort((x,y)=>x.a[0]-y.a[0])}
};
const hm=t=>{t=Math.round(t)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
if(typeof module!=='undefined')module.exports={Transit,hm};
