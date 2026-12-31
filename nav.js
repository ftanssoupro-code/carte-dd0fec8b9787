/* Géométrie, itinéraires, pentes, consignes */
const G={
 R:6371008.8,rad:x=>x*Math.PI/180,
 d(a,b){const p=G.rad(b[0]-a[0]),q=G.rad(b[1]-a[1]),h=Math.sin(p/2)**2+Math.cos(G.rad(a[0]))*Math.cos(G.rad(b[0]))*Math.sin(q/2)**2;return 2*G.R*Math.asin(Math.sqrt(h))},
 br(a,b){const y=Math.sin(G.rad(b[1]-a[1]))*Math.cos(G.rad(b[0])),x=Math.cos(G.rad(a[0]))*Math.sin(G.rad(b[0]))-Math.sin(G.rad(a[0]))*Math.cos(G.rad(b[0]))*Math.cos(G.rad(b[1]-a[1]));return(Math.atan2(y,x)*180/Math.PI+360)%360},
 diff(a,b){return((a-b+540)%360)-180},
 m(x){return x<1000?Math.max(5,Math.round(x/(x<100?5:10))*(x<100?5:10))+' m':(x/1000).toFixed(1).replace('.',',')+' km'},
 // projection sur une ligne [[lat,lon]...] -> {dist, i, along, pt}
 snap(L,p,cum){let best={dist:1e9};const k=Math.cos(G.rad(p[0]));
  for(let i=0;i<L.length-1;i++){const ax=(L[i][1]-p[1])*k,ay=L[i][0]-p[0],bx=(L[i+1][1]-p[1])*k,by=L[i+1][0]-p[0],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0,x=ax+t*dx,y=ay+t*dy,D=Math.hypot(x,y)*111195;
   if(D<best.dist)best={dist:D,i,t,along:cum[i]+t*(cum[i+1]-cum[i]),pt:[p[0]+y,p[1]+x/k]}}return best},
 cum(L){const c=[0];for(let i=1;i<L.length;i++)c.push(c[i-1]+G.d(L[i-1],L[i]));return c},
 at(L,c,s){if(s<=0)return L[0];if(s>=c[c.length-1])return L[L.length-1];let i=1;while(c[i]<s)i++;const t=(s-c[i-1])/((c[i]-c[i-1])||1);return[L[i-1][0]+t*(L[i][0]-L[i-1][0]),L[i-1][1]+t*(L[i][1]-L[i-1][1])]}
};
/* relief : tuiles d'altitude ouvertes, lues dans le téléphone */
const Relief={c:{},async tile(x,y){const k=x+'/'+y;if(!Relief.c[k])Relief.c[k]=new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{const v=document.createElement('canvas');v.width=v.height=256;const g=v.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);ok(g.getImageData(0,0,256,256).data)};i.onerror=no;i.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/${k}.png`});return Relief.c[k]},
 async h(p){const n=2**14,X=(p[1]+180)/360*n,s=Math.sin(G.rad(p[0])),Y=(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n,tx=Math.floor(X),ty=Math.floor(Y),d=await Relief.tile(tx,ty),px=(X-tx)*256-.5,py=(Y-ty)*256-.5,x0=Math.max(0,Math.min(254,Math.floor(px))),y0=Math.max(0,Math.min(254,Math.floor(py))),fx=Math.max(0,Math.min(1,px-x0)),fy=Math.max(0,Math.min(1,py-y0)),f=(a,b)=>{const o=(b*256+a)*4;return d[o]*256+d[o+1]+d[o+2]/256-32768};
  return f(x0,y0)*(1-fx)*(1-fy)+f(x0+1,y0)*fx*(1-fy)+f(x0,y0+1)*(1-fx)*fy+f(x0+1,y0+1)*fx*fy},
 async profil(L,c){const T=c[c.length-1],n=Math.max(2,Math.round(T/40)),a=[];for(let i=0;i<=n;i++)a.push(await Relief.h(G.at(L,c,T*i/n)));
  const s=a.map((_,i)=>{const w=a.slice(Math.max(0,i-1),i+2);return w.reduce((x,y)=>x+y)/w.length});let up=0,dn=0;const seg=[];for(let i=1;i<s.length;i++){const e=s[i]-s[i-1];e>0?up+=e:dn-=e;seg.push(Math.round(e/(T/n)*100))}return{up:Math.round(up),dn:Math.round(dn),max:Math.max(0,...seg.map(Math.abs)),seg}}};
const pente=r=>r.max==null?'':r.up<8&&r.max<6?'plat':r.up<20&&r.max<9?'pente douce':'ça monte';
const penteD=r=>r.max==null?'':r.up>=20?'ça monte':r.dn>=20?'ça descend':r.max>=9?'pente courte':r.up<8&&r.dn<8?'plat':'pente douce';
const TURN={left:'à gauche',right:'à droite','slight left':'légèrement à gauche','slight right':'légèrement à droite','sharp left':'franchement à gauche','sharp right':'franchement à droite',straight:'tout droit',uturn:'demi-tour'};
function consigne(s){const m=s.m||'',t=s.t,n=s.n?` ${/^(place|meydan)/i.test(s.n)?'par':'dans'} ${s.n}`:'';
 if(t==='depart')return s.n?`Pars dans ${s.n}`:'Commence à marcher';if(t==='arrive')return 'Tu es arrivé';
 if(t==='roundabout'||t==='rotary')return `Au rond-point, continue${n}`;
 if(m==='straight'||t==='new name'&&!m)return `Continue tout droit${n}`;if(m==='uturn')return 'Fais demi-tour';
 return `Tourne ${TURN[m]||''}${n}`}
const ico=(m,t)=>{const p=t==='arrive'?'<circle cx="12" cy="9" r="4"/><path d="M12 13v8"/>':({left:'M17 21v-8a3 3 0 0 0-3-3H5M9 5L4 10l5 5',right:'M7 21v-8a3 3 0 0 1 3-3h9M15 5l5 5-5 5','slight left':'M15 21v-7L7 6M7 12V6h6','slight right':'M9 21v-7l8-8M17 12V6h-6','sharp left':'M17 21V6L7 14M7 8v6h6','sharp right':'M7 21V6l10 8M17 8v6h-6',uturn:'M17 21V9a5 5 0 0 0-10 0v6M3 11l4 4 4-4'}[m]||'M12 21V4M6 10l6-6 6 6');return `<svg viewBox="0 0 24 24" aria-hidden="true">${p[0]==='<'?p:`<path d="${p}"/>`}</svg>`};
function fromOSRM(r){const c=r.geometry.coordinates.map(x=>[x[1],x[0]]),st=[];for(const l of r.legs)for(const s of l.steps)st.push({t:s.maneuver.type,m:s.maneuver.modifier,n:s.name,d:Math.round(s.distance),ll:[s.maneuver.location[1],s.maneuver.location[0]]});
 return{c,st,d:Math.round(r.distance)}}
/* vitesse prudente : 4 km/h, plus la montée */
const minutes=r=>Math.max(1,Math.round(r.d/67+(r.up||0)/10));
async function itineraire(a,b,v=[]){const u=`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a[1].toFixed(5)},${a[0].toFixed(5)};${v.map(x=>x[1]+','+x[0]+';').join('')}${b[1].toFixed(5)},${b[0].toFixed(5)}?steps=true&geometries=geojson&overview=full${v.length?'&waypoints=0;'+(v.length+1):'&alternatives=2'}`;
 const q=await fetch(u,{signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});if(!q.ok)throw Error('réseau');const j=await q.json();if(j.code!=='Ok')throw Error('aucun chemin');
 const R=j.routes.map(fromOSRM);for(const r of R){try{Object.assign(r,await Relief.profil(r.c,G.cum(r.c)))}catch(e){}}
 R.sort((x,y)=>(x.d+(x.up||0)*14+(x.max>10?120:0))-(y.d+(y.up||0)*14+(y.max>10?120:0)));return R[0]}
if(typeof module!=='undefined')module.exports={G,consigne,fromOSRM,minutes};
