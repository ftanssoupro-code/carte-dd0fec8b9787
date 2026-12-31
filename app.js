(async()=>{'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g(k,d){try{const v=localStorage.getItem('ist.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem('ist.'+k,JSON.stringify(v))}catch(e){}}};
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)};
/* --- contenu privé, chiffré : la clé est dans le lien, jamais envoyée au serveur --- */
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function ouvrir(cle){const buf=new Uint8Array(await(await fetch('d.bin')).arrayBuffer()),k=await crypto.subtle.importKey('raw',b64(cle),'AES-GCM',false,['decrypt']);
 const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},k,buf.slice(12));return JSON.parse(new TextDecoder().decode(z))}
let cle=(location.hash.match(/k=([\w-]+)/)||[])[1]||LS.g('k','');
let X;try{X=await ouvrir(cle);LS.s('k',cle)}catch(e){
 $('#view').innerHTML='<h1>Ouvre le lien complet</h1><p>Le programme est privé. Colle ici le lien reçu, puis touche Ouvrir.</p><label for="kl">Lien</label><input id="kl" autocomplete="off"><p></p><button class="btn w" id="kb">Ouvrir</button>';
 $('#kb').onclick=()=>{const m=$('#kl').value.match(/k=([\w-]+)/);if(!m)return toast('Ce lien n’est pas complet');location.hash='k='+m[1];location.reload()};return}
if(!location.hash.includes('k='))history.replaceState(null,'','#k='+cle);
const D=X.data,R=X.routes,P=D.P,DAYS=D.D;
let POI={},LINES=[];
const f=n=>Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g,' '),eur=n=>f(n/D.rate.eur)+' €';
/* --- état --- */
const nowI=()=>{const p=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}).format(new Date()).split(' ');return{d:p[0],h:p[1]}};
const steps=[];DAYS.forEach((d,i)=>d.s.forEach((s,j)=>steps.push({...s,day:i,j,id:d.d+'#'+j})));
let done=new Set(LS.g('done',[])),spent=LS.g('spent',{}),extra=LS.g('extra',[]),home=LS.g('home',null),tab='now',selDay=null,me=null,meAcc=0,head=null,sel=null;
const place=k=>k==='maison'?(home?{n:'Maison',ll:home}:{n:'Votre logement'}):P[k];
const mins=h=>+h.slice(0,2)*60+ +h.slice(3);
function current(){const n=nowI();let i=DAYS.findIndex(d=>d.d===n.d);if(i<0)i=n.d<DAYS[0].d?0:DAYS.length-1;
 const L=steps.filter(s=>s.day===i&&!done.has(s.id));if(!L.length){const z=steps.find(s=>s.day>i&&!done.has(s.id));return z||null}
 let c=L[0];if(DAYS[i].d===n.d)for(const s of L)if(mins(s.h)<=mins(n.h)+25)c=s;return c}
/* --- carte --- */
let map,mOK=false,mk=[],meM;
try{map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:[28.9795,41.0265],zoom:14.6,pitch:58,bearing:-18,attributionControl:false,maxPitch:75,canvasContextAttributes:{antialias:true}});
 map.addControl(new maplibregl.AttributionControl({compact:true}),'top-left');window.__map=map}catch(e){$('#map').innerHTML='<p style="padding:90px 20px">La carte 3D ne s’ouvre pas sur ce téléphone. Les consignes restent disponibles.</p>'}
const E={type:'FeatureCollection',features:[]};
map&&map.on('load',()=>{mOK=true;map.setLight({anchor:'viewport',color:'#fff',intensity:.22,position:[1.2,210,35]});
 for(const l of map.getStyle().layers)if(l.id==='building-3d'){map.setPaintProperty(l.id,'fill-extrusion-color',['interpolate',['linear'],['coalesce',['get','render_height'],6],0,'#e9e4da',18,'#dfd5c6',45,'#c3cfde',120,'#9fb4cf']);map.setPaintProperty(l.id,'fill-extrusion-opacity',.92);map.setLayerZoomRange(l.id,14,24)}
 const before=(map.getStyle().layers.find(l=>l.type==='symbol')||{}).id;
 map.addSource('tr',{type:'geojson',data:E});map.addLayer({id:'tr',type:'line',source:'tr',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':6,'line-dasharray':[2,1.2]}},before);
 map.addSource('rt',{type:'geojson',data:E});
 map.addLayer({id:'rt0',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],13,8,18,20]}},before);
 map.addLayer({id:'rt1',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':['interpolate',['linear'],['zoom'],13,5,18,13]}},before);
 fetch('lines.json').then(r=>r.json()).then(j=>LINES=j.lines).catch(()=>{}).finally(()=>drawStep(sel||current()));
});
const LC={T1:'#1d4aa5',T5:'#7a5aa6',F1:'#7d6b52',F2:'#7d6b52',M2:'#0a8a43',M5:'#6b2f6b',TF2:'#4d6a72',B1:'#1f6fb2',Bateau:'#0b7f95'};
const pc=x=>x>=9?'#d63a22':x>=5?'#e79a12':'#1f6bff';
function routeFC(L){const F=[];for(const r of L){if(!r.seg||!r.seg.length){F.push({type:'Feature',properties:{c:'#1f6bff'},geometry:{type:'LineString',coordinates:r.c.map(p=>[p[1],p[0]])}});continue}
 const c=G.cum(r.c),T=c[c.length-1],n=r.seg.length;for(let i=0;i<n;i++){const a=T*i/n,b=T*(i+1)/n,pts=[G.at(r.c,c,a)];for(let k=0;k<c.length;k++)if(c[k]>a&&c[k]<b)pts.push(r.c[k]);pts.push(G.at(r.c,c,b));F.push({type:'Feature',properties:{c:pc(Math.abs(r.seg[i]))},geometry:{type:'LineString',coordinates:pts.map(p=>[p[1],p[0]])}})}}return{type:'FeatureCollection',features:F}}
function transitFC(L){const F=[];for(const g of L){let co=null;if(g.k==='b')co=[g.A,g.B];if(g.k==='t'){const l=LINES.find(x=>x.ref===g.l);const A=[g.s[0][1],g.s[0][2]],B=[g.s[g.s.length-1][1],g.s[g.s.length-1][2]];if(l){const C=l.c.reduce((a,b)=>b.length>a.length?b:a).map(p=>[p[1],p[0]]),cu=G.cum(C);let i=G.snap(C,A,cu).i,j=G.snap(C,B,cu).i;if(i>j)[i,j]=[j,i];co=C.slice(i,j+2)}if(!co||co.length<2)co=g.s.map(x=>[x[1],x[2]])}
 if(co)F.push({type:'Feature',properties:{c:LC[g.l]||'#0b7f95'},geometry:{type:'LineString',coordinates:co.map(p=>[p[1],p[0]])}})}return{type:'FeatureCollection',features:F}}
const pad=()=>({top:62,left:34,right:66,bottom:Math.min($('#sheet').offsetHeight+84,innerHeight*.68)});
function clearM(){mk.forEach(m=>m.remove());mk=[]}
function marker(ll,html,cls){const e=document.createElement('div');e.innerHTML=`<div class="${cls}">${html}</div>`;const m=new maplibregl.Marker({element:e,anchor:'bottom',offset:[0,-5]}).setLngLat([ll[1],ll[0]]).addTo(map);mk.push(m);return e}
function fit(pts){if(!pts.length)return;const b=new maplibregl.LngLatBounds();pts.forEach(p=>b.extend([p[1],p[0]]));map.setPadding({top:0,bottom:0,left:0,right:0});const w=G.d([b.getSouth(),b.getWest()],[b.getNorth(),b.getEast()]);map.fitBounds(b,{padding:pad(),maxZoom:16.6,pitch:!is3D?0:w<900?54:w<2500?35:0,bearing:is3D&&w<900?-18:0,duration:900})}
function drawStep(s){if(!mOK||!s)return;clearM();const d=steps.filter(x=>x.day===s.day);
 d.forEach((x,i)=>{const p=place(x.to);if(p&&p.ll&&x.id!==s.id)marker(p.ll,`<span>${i+1}</span>`,'mk').onclick=()=>detail(x)});
 const p=place(s.to);if(p&&p.ll)marker(p.ll,`<span>${s.j+1}</span>`,'mk cur');
 const w=s.legs.filter(g=>g.k==='w').map(g=>R[g.r]);map.getSource('rt').setData(routeFC(w));map.getSource('tr').setData(transitFC(s.legs));
 const pts=[...w.flatMap(r=>r.c),...s.legs.filter(g=>g.k==='b').flatMap(g=>[g.A,g.B]),...s.legs.filter(g=>g.k==='t').flatMap(g=>g.s.map(x=>[x[1],x[2]]))];if(p&&p.ll)pts.push(p.ll);fit(pts)}
let is3D=true;$('#b3d').onclick=()=>{is3D=!is3D;$('#b3d').setAttribute('aria-pressed',is3D);map&&map.easeTo({pitch:is3D?60:0,bearing:is3D?-18:0})};
/* --- position et boussole --- */
let watch=null,wantFly=false,compOn=false,compAsked=false;
function meMark(){if(!mOK||!me)return;if(!meM){const e=document.createElement('div');e.className='me';e.innerHTML='<i></i>';meM=new maplibregl.Marker({element:e,rotationAlignment:'map',pitchAlignment:'map'}).setLngLat([me[1],me[0]]).addTo(map)}meM.setLngLat([me[1],me[0]]);const i=meM.getElement().querySelector('i');i.style.display=head==null?'none':'';if(head!=null)meM.setRotation(head)}
function locate(cb){if(!('geolocation'in navigator))return toast('Pas de GPS sur cet appareil');if(cb&&me){cb();cb=null}
 if(cb)locate.q.push(cb);if(watch!=null)return;
 watch=navigator.geolocation.watchPosition(p=>{if(NAV&&NAV.sim)return;me=[p.coords.latitude,p.coords.longitude];meAcc=p.coords.accuracy;if(p.coords.heading!=null&&!isNaN(p.coords.heading)&&p.coords.speed>.7&&!compOn)head=p.coords.heading;meMark();const q=locate.q.splice(0);q.forEach(f=>f());onPos()},
 e=>{navigator.geolocation.clearWatch(watch);watch=null;locate.q=[];toast(e.code===1?'Position refusée. Autorise-la dans les réglages du navigateur.':'Position introuvable. Sors à l’air libre et réessaie.')},{enableHighAccuracy:true,maximumAge:2000,timeout:20000})}
locate.q=[];
async function compass(){if(compAsked)return;compAsked=true;const h=e=>{let a=null;if(e.webkitCompassHeading!=null)a=e.webkitCompassHeading;else if(e.absolute&&e.alpha!=null)a=360-e.alpha;if(a==null)return;a=(a+(screen.orientation?.angle||0))%360;compOn=true;head=head==null?a:(head+G.diff(a,head)*.25+360)%360;meMark()};
 try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission){if(await DeviceOrientationEvent.requestPermission()!=='granted'){compAsked=false;return}addEventListener('deviceorientation',h)}else addEventListener('deviceorientationabsolute',h)}catch(e){compAsked=false}}
$('#bloc').onclick=()=>{compass();locate(()=>{map&&map.easeTo({center:[me[1],me[0]],zoom:16.8,pitch:is3D?58:0,padding:pad()});render()})};
/* --- voix --- */
let voice=LS.g('voice',true);function say(t,l='fr-FR'){if(l==='fr-FR'&&!voice)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=l;u.rate=l==='fr-FR'?1:.85;const v=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-').startsWith(l.slice(0,2)));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
/* --- repères réels autour d'un point --- */
const POIN={super:'le supermarché',phar:'la pharmacie',boul:'la boutique',mosq:'la mosquée',resto:'le restaurant',atm:'la banque'};
function near(ll,r,kinds=Object.keys(POIN)){let b=null;for(const k of kinds)for(const x of POI[k]||[]){if(!x[2]||Math.abs(x[0]-ll[0])>.0006||Math.abs(x[1]-ll[1])>.0008)continue;const d=G.d(ll,x);if(d<r&&(!b||d<b.d))b={d,k,n:x[2],ll:[x[0],x[1]]}}return b}
const repere=(ll,r=28)=>{const b=near(ll,r);return b?`Repère : ${POIN[b.k]} ${b.n}`:''};
/* --- guidage --- */
let NAV=null;
function endNav(){if(!NAV)return;clearInterval(NAV.timer);NAV=null;closeCam();document.body.classList.remove('naving');$('#nav').hidden=true;try{speechSynthesis.cancel();WL&&WL.release()}catch(e){}WL=null;meMark();render();drawStep(sel||current())}
let WL=null;const wake=async()=>{try{WL=await navigator.wakeLock.request('screen')}catch(e){}};document.addEventListener('visibilitychange',()=>{if(NAV&&!document.hidden)wake()});
function startNav(r,name,to,sim,onEnd){NAV={r,name,to,sim,onEnd,cum:G.cum(r.c),i:0,said:{},off:0,along:0,follow:true,sp:[]};let a=0;NAV.marks=r.st.map((s,i)=>{const m=G.snap(r.c,s.ll,NAV.cum);if(i&&m.dist<15)a=Math.max(a,m.along);else if(i)a+=r.st[i-1].d;return i?a:0});NAV.marks[NAV.marks.length-1]=NAV.cum[NAV.cum.length-1];{const S=[],M=[];r.st.forEach((s,i)=>{const p=S[S.length-1],plain=s.t!=='depart'&&s.t!=='arrive'&&(!s.m||s.m==='straight')&&(!s.n||p&&s.n===p.n);if(plain)return;S.push(s);M.push(NAV.marks[i])});NAV.st=S;NAV.marks=M}
 document.body.classList.add('naving');$('#nav').hidden=false;$('#nvoice').textContent=voice?'Voix':'Voix coupée';clearM();if(mOK){marker(to,'<span>★</span>','mk cur');map.getSource('rt').setData(routeFC([r]));map.getSource('tr').setData(E)}
 wake();say(`C’est parti pour ${name}. ${Math.round(r.d)} mètres, environ ${minutes(r)} minutes.`);
 if(sim){let s=0;const T=NAV.cum[NAV.cum.length-1];const v=Math.max(9,T/75);NAV.timer=setInterval(()=>{if(NAV.pause)return;s=Math.min(T,s+v*.25);me=G.at(r.c,NAV.cum,s);head=G.br(me,G.at(r.c,NAV.cum,Math.min(T,s+14)));if(s<T)NAV.h=head;else head=NAV.h;meMark();onPos()},250)}else{locate();onPos()}}
let lastRe=0;
async function onPos(){if(!NAV||!me)return;const N=NAV,s=G.snap(N.r.c,me,N.cum),T=N.cum[N.cum.length-1];
 if(!N.sim){N.off=s.dist>Math.max(35,meAcc*1.1)?N.off+1:0;if(N.off>=3&&Date.now()-lastRe>12000){lastRe=Date.now();N.off=0;say('Je recalcule le chemin.');toast('Je recalcule le chemin');try{const r=await itineraire(me,N.to);if(NAV===N)return startNav(r,N.name,N.to,false,N.onEnd)}catch(e){toast('Pas de réseau : suis la ligne sur la carte')}}}
 N.along=s.along;let i=N.marks.findIndex((m,k)=>k>0&&m>s.along+6);if(i<0)i=N.marks.length-1;N.i=i;const st=N.st[i],d=Math.max(0,N.marks[i]-s.along),left=Math.max(0,T-s.along);
 const txt=consigne(st)+(st.t==='arrive'?` : ${N.name}`:''),lm=repere(st.ll,st.n?28:55);
 $('#nico').innerHTML=ico(st.m,st.t);$('#nd').textContent=G.m(d);$('#nt').textContent=txt;$('#nl').textContent=lm;
 const n2=N.st[i+1];$('#nn').textContent=n2?`Puis : ${bas(consigne(n2))}`:'';
 const fr=left/T,mn=Math.max(1,Math.round(minutes(N.r)*fr)),ar=new Date(Date.now()+mn*6e4),h=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'}).format(ar);
 $('#nstat').innerHTML=`<div><b>${mn} min</b><span>restantes</span></div><div><b>${G.m(left)}</b><span>${N.sim?'aperçu':'à pied'}</span></div><div><b>${h}</b><span>arrivée</span></div><div><b>${penteD(N.r)||'?'}</b><span>relief estimé</span></div>`;
 for(const[lim,k]of[[70,'a'],[16,'b']])if(d<lim&&!N.said[i+k]){N.said[i+k]=1;if(k==='a'&&d<25)continue;N.said[i+'a']=1;say(k==='a'?`Dans ${Math.round(d/10)*10} mètres, ${bas(txt)}. ${lm}`:`${txt}. ${lm}`);try{navigator.vibrate&&navigator.userActivation?.hasBeenActive!==false&&navigator.vibrate(k==='b'?[120,60,120]:60)}catch(e){}break}
 if(N.follow&&mOK&&Date.now()-(N.cam||0)>240){N.cam=Date.now();const b=head!=null?head:G.br(me,G.at(N.r.c,N.cum,s.along+18));map.easeTo({center:[me[1],me[0]],zoom:18.1,pitch:is3D?66:0,bearing:b,padding:{top:innerHeight*.34,bottom:0,left:0,right:0},duration:N.sim?260:700,easing:t=>t})}
 if(left<(N.sim?1:22)){const cb=N.onEnd,sim=N.sim;say(`Tu es arrivé : ${N.name}.`);if(sim){clearInterval(N.timer);me=null;setTimeout(()=>{if(NAV===N){endNav();meM&&(meM.remove(),meM=null);if(watch!=null)locate()}},1800)}else{endNav();toast('Tu es arrivé : '+N.name);cb&&cb()}}}
map&&['dragstart','zoomstart'].forEach(e=>map.on(e,v=>{if(NAV&&v.originalEvent)NAV.follow=false}));
const street=(ll,h)=>`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${ll[0]},${ll[1]}${h!=null?'&heading='+Math.round(h):''}`;
const gm=(ll,m='transit')=>`https://www.google.com/maps/dir/?api=1&destination=${ll[0]},${ll[1]}&travelmode=${m}`;
$('#nbtn').onclick=e=>{const a=e.target.dataset.n;if(!a||!NAV)return;if(a==='stop'){const sim=NAV.sim;endNav();if(sim){me=null;meM&&(meM.remove(),meM=null)}}if(a==='voice'){voice=!voice;LS.s('voice',voice);$('#nvoice').textContent=voice?'Voix':'Voix coupée';if(!voice)speechSynthesis.cancel()}if(a==='center'){NAV.follow=true;NAV.cam=0;onPos()}
 if(a==='street'){const s=NAV.st[NAV.i],q=G.at(NAV.r.c,NAV.cum,Math.max(0,NAV.marks[NAV.i]-12));open(street(q,G.br(q,G.at(NAV.r.c,NAV.cum,NAV.marks[NAV.i]+8))),'_blank','noopener')}if(a==='cam')openCam()};
async function go(ll,name,onEnd){compass();if(!ll)return toast('Enregistre d’abord ta maison dans Plus');toast('Je cherche ta position');locate(async()=>{const d=G.d(me,ll);if(d>4000)return far(ll,name,d);try{const r=await itineraire(me,ll);if(r.d>2500)return far(ll,name,r.d);startNav(r,name,ll,false,onEnd)}catch(e){dlg(`<h1>Pas de réseau</h1><p>Je ne peux pas calculer le chemin depuis ta position. Les trajets du programme restent visibles hors connexion.</p><a class="btn w" target="_blank" rel="noopener" href="${gm(ll,'walking')}">Ouvrir Google Maps</a>`)}})}
function far(ll,name,d){dlg(`<h1>${esc(name)} est à ${G.m(d)}</h1><p>C’est trop loin à pied. Prends les transports, puis touche « Guide-moi » en sortant de la station.</p><p><a class="btn w" target="_blank" rel="noopener" href="${gm(ll)}">Horaires des transports</a></p>`)}
/* --- caméra : flèche posée sur le chemin --- */
let cs=null,raf=0;const fov=62;
async function openCam(){compass();if(!navigator.mediaDevices?.getUserMedia)return toast('Caméra non disponible ici');try{cs=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})}catch(e){return toast('Caméra refusée. Autorise-la dans les réglages du navigateur.')}
 $('#vid').srcObject=cs;$('#cam').hidden=false;$('#vid').play().catch(()=>{});drawCam()}
function closeCam(){cancelAnimationFrame(raf);cs&&cs.getTracks().forEach(t=>t.stop());cs=null;$('#cam').hidden=true}
$('#cx').onclick=closeCam;
function drawCam(){raf=requestAnimationFrame(drawCam);const c=$('#arc'),dp=Math.min(2,devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight;if(c.width!==W*dp){c.width=W*dp;c.height=H*dp}const g=c.getContext('2d');g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,W,H);
 if(!NAV||!me){$('#cw').textContent='Je cherche ta position';return}const N=NAV,st=N.st[N.i],d=Math.max(0,N.marks[N.i]-N.along);$('#cd').textContent=G.m(d);$('#ci').textContent=$('#nt').textContent;
 if(head==null){$('#cw').textContent='Boussole absente : bouge le téléphone en forme de 8, ou suis la carte.';return}
 const tgt=G.at(N.r.c,N.cum,N.along+Math.max(14,Math.min(d,30))),a=G.diff(G.br(me,tgt),head);$('#cw').textContent=meAcc>35?'GPS peu précis ici : vérifie avec le repère.':'Regarde où tu marches.';
 // commerces réels dans le champ
 g.font='600 14px system-ui';g.textAlign='center';let n=0;const V=[];for(const k of['super','phar','boul','mosq','resto'])for(const x of POI[k]||[]){if(!x[2]||Math.abs(x[0]-me[0])>.0011||Math.abs(x[1]-me[1])>.0014)continue;const D=G.d(me,x),b=G.diff(G.br(me,x),head);if(D<95&&Math.abs(b)<fov/2)V.push([D,b,x[2]])}
 V.sort((p,q)=>p[0]-q[0]);for(const v of V.slice(0,5)){const x=W/2+v[1]/(fov/2)*W/2,y=H*.32+(n++)*34,t=`${v[2].slice(0,24)}, ${Math.round(v[0])} m`,w=g.measureText(t).width+18,xx=Math.max(w/2+6,Math.min(W-w/2-6,x));g.fillStyle='#0c1c3dcc';g.beginPath();g.roundRect(xx-w/2,y-18,w,27,9);g.fill();g.fillStyle='#fff';g.fillText(t,xx,y)}
 // chevrons au sol, en perspective
 const t=performance.now()/900%1,ang=Math.max(-80,Math.min(80,a))*Math.PI/180;
 if(Math.abs(a)>100){g.fillStyle='#fff';g.font='800 28px system-ui';g.fillText('Retourne-toi',W/2,H*.6);return}
 for(let i=0;i<5;i++){const q=(i+t)/5,y=H*.86-q*H*.3,sc=1-q*.72,x=W/2+Math.sin(ang)*W*.62*q;g.save();g.translate(x,y);g.scale(sc,sc*.62);g.rotate(ang*(.35+q*.65));g.globalAlpha=Math.min(1,(1-q)*2.2);g.beginPath();g.moveTo(-78,30);g.lineTo(0,-40);g.lineTo(78,30);g.lineTo(78,66);g.lineTo(0,-2);g.lineTo(-78,66);g.closePath();g.fillStyle=Math.abs(a)<18?'#19c37d':'#ffb020';g.fill();g.lineWidth=5;g.strokeStyle='#fff';g.stroke();g.restore()}}
/* --- fenêtres --- */
function dlg(h){const e=$('#dlg');e.innerHTML=`<div>${h}<p></p><button class="btn g w" data-x>Fermer</button></div>`;e.hidden=false;e.querySelector('[data-x]').focus({preventScroll:true})}
$('#dlg').onclick=e=>{if(e.target.id==='dlg'||e.target.closest('[data-x]'))$('#dlg').hidden=true};
const taxi=k=>{const p=place(k);dlg(`<p class="mut">Montre l’écran au chauffeur</p><p>Lütfen bizi bu adrese götürün:</p><div class="tr" lang="tr">${esc(p.n)}<br>${esc(p.tr||'')}</div><p>Taksimetreyi açın lütfen.</p><div class="row"><button class="btn s g" data-say="Lütfen bizi bu adrese götürün. ${esc(p.tr||p.n)}. Taksimetreyi açın lütfen.">Lire à voix haute</button></div>`)};
/* --- vues --- */
const bas=t=>t[0].toLowerCase()+t.slice(1),money=s=>s.c?`${f(s.c)} TL`:'gratuit';
function legs(s){return s.legs.map((g,i)=>{if(g.k==='w'){const r=R[g.r];return`<div class="leg"><span class="ic">à pied</span><div><p><b>${G.m(r.d)}, ${minutes(r)} min</b></p><p class="sm mut">Jusqu’à ${esc(g.n)} · ${penteD(r)}</p></div><button class="go" data-walk="${s.id}|${i}">Aperçu</button></div>`}
 if(g.k==='t'){const n=g.s.length-1;return`<div class="leg" style="--c:${LC[g.l]}"><span class="ic" style="background:${LC[g.l]}">${g.l}</span><div><p><b>${esc(g.a)} → ${esc(g.b)}</b></p><p class="sm mut">Direction ${esc(g.dir)}, ${n} arrêt${n>1?'s':''}</p></div><button class="go" data-stops="${s.id}|${i}">Arrêts</button></div>`}
 if(g.k==='b')return`<div class="leg"><span class="ic" style="background:${LC.Bateau}">bateau</span><div><p><b>${esc(g.a)} → ${esc(g.b)}</b></p><p class="sm mut">${esc(g.x)}</p></div><span></span></div>`;
 if(g.k==='x')return`<div class="leg"><span class="ic" style="background:#b8860b">taxi</span><div><p>${esc(g.x)}</p></div>${s.to&&place(s.to).tr?`<button class="go" data-taxi="${s.to}">Adresse</button>`:'<span></span>'}</div>`;
 return`<div class="leg"><span class="ic">ligne</span><div><p>${esc(g.x)}</p><p class="sm mut">Depuis ton logement</p></div>${place(s.to)?.ll?`<a class="go btn s g" target="_blank" rel="noopener" href="${gm(place(s.to).ll)}">Horaires</a>`:'<span></span>'}</div>`}).join('')}
function card(s,full){const p=place(s.to)||{},d=DAYS[s.day];return`<div class="now"><span>${d.d===nowI().d?'Aujourd’hui':jour(d.d)}, ${s.h}</span><span>${money(s)}${s.c?` · ${eur(s.c)}`:''}</span></div><h1>${esc(s.t)}</h1>${s.x?`<p>${esc(s.x)}</p>`:''}
 <div class="act">${p.ll?`<button class="btn" data-go="${s.to}" data-sid="${s.id}">Guide-moi à pied</button>`:s.to==='maison'?'<button class="btn" data-tab="more">Enregistrer ma maison</button>':''}<button class="btn g s" data-done="${s.id}">${done.has(s.id)?'À refaire':'C’est fait'}</button>${p.ll?`<a class="btn g s" target="_blank" rel="noopener" href="${street(p.ll)}">Voir la vraie rue</a>`:'<span></span>'}</div>
 ${s.legs.length?`<h2>Pour y aller</h2>${legs(s)}`:''}
 ${p.d||p.p||p.h?`<h2>${esc(p.n)}</h2>${p.d?`<p>${esc(p.d)}</p>`:''}${p.p?`<p><b>Prix.</b> ${esc(p.p)}</p>`:''}${p.h?`<p><b>Horaires.</b> ${esc(p.h)}</p>`:''}${p.ap?'<p><span class="tag wa">Emplacement approximatif</span></p>':''}`:''}
 ${s.tips.length?`<div class="box"><p>${s.tips.map(esc).join('</p><p>')}</p></div>`:''}`}
const jour=d=>new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00Z'));
const V={
now(){const s=current();if(!s)return'<h1>Le programme est terminé</h1><p>Bon retour à la maison.</p>';sel=s;const n=steps[steps.indexOf(s)+1],d=DAYS[s.day];return card(s)+(n?`<h2>Ensuite</h2><button class="st" data-det="${n.id}"><time>${n.h}</time><span><b>${esc(n.t)}</b><span class="sm mut">${n.day!==s.day?jour(DAYS[n.day].d)+'. ':''}${esc(n.x.split('. ')[0])}</span></span><span class="p">${money(n)}</span></button>`:'')+`<div class="box wa"><p><b>Plan B.</b> ${esc(d.alt)}</p></div>`+pray(d.d)},
prog(){if(selDay==null)selDay=(current()||steps[0]).day;const d=DAYS[selDay],L=steps.filter(s=>s.day===selDay),c=current(),tot=L.reduce((a,s)=>a+s.c,0),w=L.flatMap(s=>s.legs).filter(g=>g.k==='w').reduce((a,g)=>a+R[g.r].d,0),W=wx[d.d];
 return`<div class="chips">${DAYS.map((x,i)=>`<button data-day="${i}" aria-pressed="${i===selDay}">${jour(x.d)}</button>`).join('')}</div><h1>${esc(d.t)}</h1><p>${esc(d.why)}</p><p class="row"><span class="tag">${W?`${W.t}°, pluie ${W.p} %, vent ${W.v} km/h`:esc(d.m)}</span><span class="tag">${w?G.m(w)+' à pied':'presque sans marche'}</span><span class="tag ok">${f(tot)} TL, ${eur(tot)}</span></p>
 ${L.map(s=>`<button class="st ${done.has(s.id)?'done':''} ${c&&c.id===s.id?'cur':''}" data-det="${s.id}"><time>${s.h}</time><span><b>${esc(s.t)}</b><span class="sm mut">${esc((place(s.to)||{}).n||'')}</span></span><span class="p">${money(s)}</span></button>`).join('')}
 <div class="box wa"><p><b>Plan B.</b> ${esc(d.alt)}</p></div>${pray(d.d)}`},
near(){const K={super:'Supermarchés',resto:'Manger',boul:'Boulangeries, sucreries',wc:'Toilettes',atm:'Distributeurs',phar:'Pharmacies',mosq:'Mosquées'};const o=me||(place((current()||{}).to)||{}).ll||P.taksim.ll;const L=(POI[nk]||[]).map(x=>({x,d:G.d(o,x)})).sort((a,b)=>a.d-b.d).slice(0,18);
 if(mOK&&tab==='near'){clearM();map.getSource('rt').setData(E);map.getSource('tr').setData(E);L.forEach((l,i)=>marker(l.x,`<span>${i+1}</span>`,'mk').onclick=()=>go([l.x[0],l.x[1]],l.x[2]||K[nk]));meMark();fit([o,...L.slice(0,8).map(l=>[l.x[0],l.x[1]])])}
 return`<div class="chips">${Object.keys(K).map(k=>`<button data-nk="${k}" aria-pressed="${k===nk}">${K[k]}</button>`).join('')}</div><h1>${me?'Autour de toi':'Autour de l’étape'}</h1>${me?'':'<p><button class="btn s" data-loc>Utiliser ma position</button></p>'}<p class="sm mut">Commerces d’OpenStreetMap. Un magasin peut avoir fermé depuis.</p>${L.map((l,i)=>`<div class="leg"><span class="ic" style="background:var(--blue)">${i+1}</span><div><p><b>${esc(l.x[2]||K[nk].slice(0,-1))}</b></p><p class="sm mut">${G.m(l.d)} à vol d’oiseau${l.x[3]&&l.x[3].length<40?' · '+esc(l.x[3]):''}${l.x[4]==='yes'?' · payant':l.x[4]==='no'?' · gratuit':''}</p></div><button class="go" data-ll="${l.x[0]},${l.x[1]}" data-nm="${esc(l.x[2]||K[nk])}">Y aller</button></div>`).join('')||'<p>Chargement des commerces.</p>'}`},
buy(){const K={sweet:'Douceurs',food:'Fromage, épices',wear:'Vêtements',meal:'Manger dehors'};return`<h1>Le bon prix, au bon endroit</h1><p>Choisis un produit et tape le prix demandé.</p><label for="pp">Produit</label><select id="pp">${D.buy.map((b,i)=>`<option value="${i}" ${i===bi?'selected':''}>${esc(b.n)}, par ${b.u}</option>`).join('')}</select><label for="pv">Prix demandé en livres</label><input id="pv" inputmode="decimal" placeholder="Exemple : 900" value="${esc(bv)}"><div id="pr" aria-live="polite">${verdict()}</div>
 <div class="chips" style="margin-top:20px">${Object.keys(K).map(k=>`<button data-bk="${k}" aria-pressed="${k===bk}">${K[k]}</button>`).join('')}</div>${D.buy.filter(b=>b.k===bk).map(b=>`<details><summary><span>${esc(b.n)}<br><span class="sm mut">${f(b.lo)} à ${f(b.hi)} TL, par ${b.u}</span></span></summary><p>${esc(b.w)}</p>${b.x?`<p>${esc(b.x)}</p>`:''}<p class="tr" lang="tr" style="font-size:22px">${esc(b.tr)}</p>${b.ma===1?'<p><span class="tag ok">Se transporte bien</span></p>':b.ma===0?'<p><span class="tag wa">Douane marocaine : à risque</span></p>':''}<p class="sm mut">Source : ${esc(b.s)}</p><div class="row">${b.pl?`<button class="btn s" data-go="${b.pl}">Y aller</button>`:''}<button class="btn s g" data-say="${esc(b.tr)}">Écouter</button></div><p></p></details>`).join('')}
 <div class="box wa"><p><b>Pour rentrer au Maroc.</b> Laitages frais, fromage et viande peuvent être refusés à la douane. Je n’ai pas trouvé de règle officielle récente : demande avant d’acheter beaucoup. Lokum, baklava, café et fruits secs sont le choix le plus sûr.</p></div>`},
more(){const plan=steps.reduce((a,s)=>a+s.c,0),pd=steps.filter(s=>done.has(s.id)),reel=pd.reduce((a,s)=>a+(spent[s.id]??s.c),0)+extra.reduce((a,x)=>a+x[1],0);
 return`<h1>Dépenses</h1><div class="big">${f(reel)} TL</div><p class="mut">${eur(reel)} dépensés sur ${eur(plan)} prévus, sans le logement</p><div class="bar"><i style="width:${Math.min(100,reel/plan*100)}%"></i></div>
 <label for="xn">Ajouter une dépense</label><div class="row" style="flex-wrap:nowrap"><input id="xn" placeholder="Quoi"><input id="xv" inputmode="decimal" placeholder="TL" style="max-width:110px"><button class="btn s" data-add>Ajouter</button></div>
 ${pd.length||extra.length?`<table>${pd.filter(s=>s.c||spent[s.id]).map(s=>`<tr><td>${esc(s.t)}</td><td class="n"><button class="btn s g" data-spent="${s.id}">${f(spent[s.id]??s.c)} TL</button></td></tr>`).join('')}${extra.map((x,i)=>`<tr><td>${esc(x[0])}</td><td class="n"><button class="btn s g" data-del="${i}">${f(x[1])} TL, retirer</button></td></tr>`).join('')}</table>`:''}
 <h2>Convertir</h2><label for="cv">Livres turques</label><input id="cv" inputmode="decimal" placeholder="Exemple : 500"><p id="cr" class="big" style="font-size:22px;margin-top:8px"></p>
 <h2>Taxi : prix normal</h2><label for="tk">Distance en kilomètres</label><input id="tk" inputmode="decimal" placeholder="Exemple : 6"><p id="tr" class="big" style="font-size:22px;margin-top:8px"></p>
 <h2>Ma maison</h2><p>${home?'Ton logement est enregistré sur ce téléphone.':'Une fois devant ton logement, touche le bouton. Le retour sera guidé d’ici.'}</p><div class="row"><button class="btn s" data-home>${home?'Changer pour ma position':'Je suis à la maison'}</button>${home?'<button class="btn s g" data-gohome>Rentrer</button>':''}</div>
 <h2>Parler turc</h2>${D.say.map(x=>`<button class="st" style="grid-template-columns:1fr auto" data-show="${esc(x[1])}"><span><b lang="tr">${esc(x[1])}</b><span class="sm mut">${esc(x[0])}</span></span><span class="p">Écouter</span></button>`).join('')}
 <h2>Arnaques</h2>${D.scam.map(x=>`<details><summary>${esc(x[0])}</summary><p>${esc(x[1])}</p></details>`).join('')}
 <h2>Urgences</h2><div class="row"><a class="btn r s" href="tel:112">112, urgences</a><a class="btn g s" href="tel:153">153, mairie et taxis</a><a class="btn g s" href="tel:175">175, consommateurs</a></div>
 <h2>Sans connexion</h2><p>Télécharge la carte du centre avant de sortir, sur le wifi.</p><button class="btn s" data-off>Télécharger la carte</button><p id="of" class="sm mut" aria-live="polite"></p>
 <h2>À savoir</h2><p class="sm mut">Prix relevés entre janvier et décembre 2026, la plupart dans des vidéos : l’affichage sur place fait foi. Pentes estimées par relief satellite. Pour calculer un chemin, ta position et ta destination partent vers le serveur d’itinéraires d’OpenStreetMap. La caméra n’enregistre et n’envoie rien. Carte © OpenStreetMap, OpenMapTiles, OpenFreeMap.</p>`}};
let nk='super',bk='sweet',bi=0,bv='',wx=LS.g('wx',{});
const num=v=>parseFloat(String(v).replace(/\s/g,'').replace(',','.'));
function verdict(){const v=num(bv),b=D.buy[bi];if(!(v>0))return`<div class="box"><p>Prix juste : <b>${f(b.lo)} à ${f(b.hi)} TL</b> par ${b.u}.</p></div>`;const o=Math.round((b.lo+b.hi)/2);if(v<=b.lo)return`<div class="box"><p><span class="tag ok">Bon prix</span></p><p>Goûte ou regarde bien la qualité avant de payer.</p></div>`;if(v<=b.hi)return`<div class="box"><p><span class="tag ok">Prix normal</span></p><p>Tu peux tenter <b>${f(b.lo)} TL</b>.</p></div>`;if(v<=b.hi*1.35)return`<div class="box wa"><p><span class="tag wa">Un peu cher</span></p><p>Propose <b>${f(o)} TL</b>. ${esc(b.w)}.</p></div>`;return`<div class="box ko"><p><span class="tag ko">Trop cher, pars</span></p><p>Le prix normal s’arrête à <b>${f(b.hi)} TL</b>. ${esc(b.w)}.</p></div>`}
const pray=d=>{const p=D.pray[d];if(!p)return'';const n=['Fajr','Lever','Dohr','Asr','Maghrib','Icha'];return`<h2>Prières</h2><table><tr>${n.map(x=>`<th class="sm">${x}</th>`).join('')}</tr><tr>${p.map(x=>`<td>${x}</td>`).join('')}</tr></table>`};
const TB=[['now','Maintenant','M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z'],['prog','Programme','M4 6h16M4 12h16M4 18h10'],['near','Autour','M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4'],['buy','Achats','M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0'],['more','Plus','M12 5v14M5 12h14']];
$('#tabs').innerHTML=TB.map(t=>`<button data-tab="${t[0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[2]}"/></svg>${t[1]}</button>`).join('');
function render(keep){const v=$('#view'),y=v.scrollTop;v.innerHTML=V[tab]();if(keep)v.scrollTop=y;else v.scrollTop=0;document.querySelectorAll('#tabs button').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function setTab(t){const o=tab;tab=t;if($('#sheet').dataset.h==='peek')$('#sheet').dataset.h='half';render();if(t==='now'||(t==='prog'&&o==='near'))drawStep(sel||current())}
function detail(s){sel=s;tab='prog';selDay=s.day;$('#sheet').dataset.h='half';const v=$('#view');v.innerHTML=`<p><button class="btn s g" data-back>Toute la journée</button></p>`+card(s);v.scrollTop=0;drawStep(s)}
const byId=i=>steps.find(s=>s.id===i);
document.addEventListener('click',e=>{const b=e.target.closest('button[data-tab],[data-go],[data-done],[data-det],[data-day],[data-back],[data-walk],[data-stops],[data-taxi],[data-nk],[data-loc],[data-ll],[data-bk],[data-say],[data-show],[data-add],[data-spent],[data-del],[data-home],[data-gohome],[data-off]');if(!b)return;const d=b.dataset;
 if('tab'in d)return setTab(d.tab);if('go'in d){const p=place(d.go);return go(p.ll,p.n,()=>render())}
 if('done'in d){const i=d.done;done.has(i)?done.delete(i):done.add(i);LS.s('done',[...done]);toast(done.has(i)?'Étape terminée':'Étape remise');tab='now';render();return drawStep(current())}
 if('det'in d)return detail(byId(d.det));if('day'in d){selDay=+d.day;render();return drawStep(steps.find(s=>s.day===selDay&&place(s.to)?.ll))}if('back'in d)return render();
 if('walk'in d){const[i,j]=d.walk.split('|'),g=byId(i).legs[j],r=R[g.r];return startNav(r,g.n,r.c[r.c.length-1],true)}
 if('stops'in d){const[i,j]=d.stops.split('|'),g=byId(i).legs[j];let h=-1;if(me){let m=700;g.s.forEach((x,k)=>{const q=G.d(me,[x[1],x[2]]);if(q<m){m=q;h=k}})}return dlg(`<h1>${g.l}, direction ${esc(g.dir)}</h1><p>Descends à <b>${esc(g.b)}</b>, au ${g.s.length-1}ᵉ arrêt.</p><ul class="stops" style="--c:${LC[g.l]}">${g.s.map((x,k)=>`<li class="${k===0?'in':k===g.s.length-1?'out':''} ${k===h?'here':''}">${esc(x[0])}${k===h?', tu es ici':''}</li>`).join('')}</ul>`)}
 if('taxi'in d)return taxi(d.taxi);if('nk'in d){nk=d.nk;return render()}if('loc'in d){compass();return locate(()=>render())}if('ll'in d)return go(d.ll.split(',').map(Number),d.nm);if('bk'in d){bk=d.bk;return render(1)}
 if('say'in d)return say(d.say,'tr-TR');if('show'in d){dlg(`<div class="tr" lang="tr">${esc(d.show)}</div><button class="btn w" data-say="${esc(d.show)}">Écouter encore</button>`);return say(d.show,'tr-TR')}
 if('add'in d){const v=num($('#xv').value);if(!(v>0))return toast('Écris un montant en livres');extra.push([$('#xn').value.trim()||'Divers',v]);LS.s('extra',extra);return render(1)}
 if('spent'in d){const s=byId(d.spent);dlg(`<h1>${esc(s.t)}</h1><label for="sv">Payé en vrai, en livres</label><input id="sv" inputmode="decimal" value="${Math.round(spent[s.id]??s.c)}"><p></p><button class="btn w" id="sb">Enregistrer</button>`);$('#sb').onclick=()=>{const v=num($('#sv').value);if(v>=0){spent[s.id]=v;LS.s('spent',spent)}$('#dlg').hidden=true;render(1)};return}
 if('del'in d){extra.splice(+d.del,1);LS.s('extra',extra);return render(1)}
 if('home'in d)return locate(()=>{home=[+me[0].toFixed(5),+me[1].toFixed(5)];LS.s('home',home);toast('Maison enregistrée');render(1)});if('gohome'in d)return go(home,'la maison');
 if('off'in d)return offline(b)});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='pv'){bv=t.value;$('#pr').innerHTML=verdict()}if(t.id==='pp'){bi=+t.value;$('#pr').innerHTML=verdict()}if(t.id==='cv'){const v=num(t.value);$('#cr').textContent=v>0?`${(v/D.rate.eur).toFixed(2).replace('.',',')} €, ${f(v/D.rate.mad)} DH`:''}if(t.id==='tk'){const v=num(t.value);$('#tr').textContent=v>0?`Environ ${f(Math.max(230,72+48*v))} TL`:''}});
/* panneau glissant */
{const s=$('#sheet'),g=$('#grip'),H=['peek','half','full'];let y0=null,h0,mv;g.onpointerdown=e=>{y0=e.clientY;h0=s.offsetHeight;mv=0;g.setPointerCapture(e.pointerId);s.classList.add('drag')};g.onpointermove=e=>{if(y0==null)return;mv=y0-e.clientY;s.style.height=Math.max(110,Math.min(innerHeight-90,h0+mv))+'px'};const up=()=>{if(y0==null)return;y0=null;s.classList.remove('drag');const h=s.offsetHeight/innerHeight;s.style.height='';s.dataset.h=Math.abs(mv)<8?H[(H.indexOf(s.dataset.h)+1)%3]:h<.32?'peek':h<.7?'half':'full'};g.onpointerup=up;g.onpointercancel=up;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();s.dataset.h=H[(H.indexOf(s.dataset.h)+1)%3]}}}
/* hors connexion */
async function offline(b){b.disabled=true;const o=$('#of');try{const tj=await(await fetch('https://tiles.openfreemap.org/planet')).json(),u=tj.tiles[0],L=[];for(let z=10;z<=14;z++){const n=2**z,x=l=>Math.floor((l+180)/360*n),y=l=>{const s=Math.sin(G.rad(l));return Math.floor((.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n)};for(let i=x(28.925);i<=x(29.045);i++)for(let j=y(41.062);j<=y(40.985);j++)L.push(u.replace('{z}',z).replace('{x}',i).replace('{y}',j))}
 let k=0,ko=0;const q=L.slice();await Promise.all([1,2,3,4].map(async()=>{while(q.length){try{const r=await fetch(q.pop());if(!r.ok)ko++;else await r.arrayBuffer()}catch(e){ko++}o.textContent=`${++k} morceaux sur ${L.length}`}}));o.textContent=ko?`${ko} morceaux manquent. Réessaie sur un meilleur wifi.`:'Carte du centre enregistrée. Le calcul d’un nouveau chemin demande toujours du réseau.'}catch(e){o.textContent='Téléchargement impossible. Vérifie le wifi.'}b.disabled=false}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
/* météo en direct */
fetch('https://api.open-meteo.com/v1/forecast?latitude=41.03&longitude=28.98&daily=temperature_2m_max,precipitation_probability_max,wind_gusts_10m_max&timezone=Europe%2FIstanbul&forecast_days=11').then(r=>r.json()).then(j=>{wx={};j.daily.time.forEach((d,i)=>wx[d]={t:Math.round(j.daily.temperature_2m_max[i]),p:j.daily.precipitation_probability_max[i],v:Math.round(j.daily.wind_gusts_10m_max[i])});LS.s('wx',wx);if(tab==='prog'&&!$('[data-back]'))render(1)}).catch(()=>{});
render();if(mOK)drawStep(current());
fetch('poi.json').then(r=>r.json()).then(j=>{POI=j;if(tab==='near')render()}).catch(()=>{});
setInterval(()=>{if(tab==='now'&&!NAV&&!document.hidden&&$('#dlg').hidden)render(1)},60000);
window.__app={startNav,get NAV(){return NAV},steps,R};
})();
