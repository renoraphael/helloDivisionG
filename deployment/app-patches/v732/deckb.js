/* ---------- v732: District Officer Training deck ---------- */
/* Every figure is worked out here from the app's own models and the map data; nothing is typed in. */
const WORDMARK='data:image/svg+xml;charset=utf-8,__WORDMARK_WHITE__';
const TAGLINE='One Big Family';
const withTagline=c=>({...c,html:c.html.replace('</div><div class="v728-cover-sub">',`</div><div class="v732-tagline">${TAGLINE}</div><div class="v728-cover-sub">`)});
const HDG_SITE='renoraphael.github.io/helloDivisionG';
const seaColour=()=>document.documentElement.classList.contains('theme-maroon')?'#4d1a22':'#0a3b6e';
const mapCache=new Map();
/* A stand-alone SVG (its own sea, strokes and stripes) so it can sit in an <img>, and the PowerPoint export can turn it into a picture. */
function trainingMapSvg(kind,vb){
 const g=d87Data();if(!g)return '';
 const key=`${kind}|${seaColour()}|${vb.x},${vb.y},${vb.w}`;
 if(mapCache.has(key))return mapCache.get(key);
 const path=(fill,d,extra='')=>`<path d="${d}" fill="${fill}" fill-rule="evenodd"${extra}/>`;
 let fills;
 if(kind==='division')fills=['M','J','K','G'].map(k=>path(D87_COL[k],g.div[k])).join('')+path('url(#ds)',g.div.D+g.div.S);
 else if(kind==='focus')fills=`<g opacity=".35">${['M','J','K'].map(k=>path('#8C98A8',g.div[k])).join('')+path('#8C98A8',g.div.D+g.div.S)}</g>`+path(D87_COL.G,g.div.G);
 else fills=`<g opacity=".5">${['ID','MY','BN','TL'].map(k=>path('#8C98A8',g.cty[k])).join('')+path('#8C98A8',g.div.D+g.div.S)}</g>`+path(D87_COL.G,g.div.G);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${vb.w}" height="${vb.h}" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet"><defs><pattern id="ds" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#8B67BE"/><rect width="7" height="14" fill="#D0607C"/></pattern></defs><rect x="0" y="0" width="2000" height="808" fill="${seaColour()}"/>${fills}<g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round">${g.provinces.map(d=>`<path d="${d}" vector-effect="non-scaling-stroke"/>`).join('')}</g><path d="${g.coast}" fill="none" stroke="#1F3550" stroke-opacity=".6" stroke-width="1.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
 mapCache.set(key,svg);
 return svg;
}
const mapImg=(kind,vb,w,label)=>{
 const h=Math.round(w*vb.h/vb.w);
 return `<img class="v732-map" data-svg="1" alt="${E(label)}" style="width:${w}px;height:${h}px" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(trainingMapSvg(kind,vb))}">`;
};
const framePct=(lat,lon,vb)=>{const f=d87Frame(lat,lon);return {x:(f.x-vb.x)/vb.w*100,y:(f.y-vb.y)/vb.h*100};};

/* share of the mapped land, as the pixel area of each division's outline */
let shareCache=null;
function landShare(){
 if(shareCache)return shareCache;
 const g=d87Data();if(!g)return null;
 const W=1000,H=404,count={};
 for(const k of ['M','J','G','D','S','K']){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const x=cv.getContext('2d');x.scale(W/2000,H/808);x.fill(new Path2D(g.div[k]),'evenodd');
  const d=x.getImageData(0,0,W,H).data;let c=0;for(let i=3;i<d.length;i+=4)if(d[i]>127)c++;
  count[k]=c;
 }
 const total=Object.values(count).reduce((a,b)=>a+b,0);
 return shareCache={share:count.G/total,count,total};
}
function shareWords(s){
 const p=Math.round(s*100);
 return s>=.8?'over four-fifths':s>=.72?'about three-quarters':s>=.6?'about two-thirds':s>=.55?'more than half':s>=.45?'about half':s>=.38?'about two-fifths':s>=.28?'about a third':`about ${p}%`;
}
const km=(a,b)=>{const r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lon-a.lon)*r,h=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 2*6371*Math.asin(Math.sqrt(h));};
const zoneOf=lon=>lon<114.3?'WIB':lon<125.2?'WITA':'UTC+9';
const ZONES={WIB:'WIB · UTC+7',WITA:'WITA · UTC+8','UTC+9':'Timor-Leste · UTC+9'};

/* the club cities, exactly as the Division G map places them */
function clubPlaces(){
 const fine=d87State.fine;d87State.fine=false;
 try{
  const clubs=(db.clubs||[]).filter(c=>!publicClubProfile(c).inactive),groups=new Map();
  clubs.forEach(c=>{const pl=dmapPlace(c);if(!groups.has(pl.key))groups.set(pl.key,{...pl,clubs:[]});groups.get(pl.key).clubs.push(c);});
  const all=[...groups.values()],online=all.find(g=>g.region==='Online')?.clubs||[];
  const pinned=all.filter(g=>g.region!=='Online'&&Number.isFinite(g.lat)&&Number.isFinite(g.lon));
  return {clubs,all,online,pinned,exact:pinned.filter(g=>g.exact)};
 }finally{d87State.fine=fine;}
}
const shortNames=list=>list.map(c=>divisionMapShortName(c)).sort((a,b)=>a.localeCompare(b));
function geography(){
 const {exact,pinned}=clubPlaces();
 const regions=[...new Set(pinned.map(g=>g.region))];
 if(exact.length<2)return {regions,km:0,west:null,east:null,zones:{}};
 const west=exact.reduce((a,b)=>b.lon<a.lon?b:a),east=exact.reduce((a,b)=>b.lon>a.lon?b:a);
 const zones={};exact.forEach(g=>{const z=zoneOf(g.lon);zones[z]=(zones[z]||0)+g.clubs.length;});
 return {regions,km:Math.round(km(west,east)/100)*100,west,east,zones};
}

const FEATURES=[['Dashboard','Membership, renewals, club health and recognition in one view.'],['Clubs and Areas','Every club, Area and officer roster, with Area Director views.'],['Visit reports','Area Director visits and Club Success Plans, recorded once.'],['Officer training','TLI sessions, officer attendance and club credit.'],['Contests','The contest schedule for clubs, Areas and the Division.'],['Community','Meeting calendar, District 87 and Division G maps, leaders.'],['Member view','Members see their club, agenda, calendar and leaders.']];

function trainingDeck(u){
 const clubs=db.clubs||[],areas=db.areas||[],director=u.name||'Division G Director',role=u.label||'Division G Director';
 const geo=geography(),places=clubPlaces(),sh=landShare(),stats=areas.map(a=>({a,s:areaStats(a.code)}));
 const out=[withTagline(cover('title','Toastmasters · District 87 · Region 9','Division G · District Officer Training',`${director} · ${role} · 2026–2027`,'Provided by Hello Division G!'))];

 /* 2. District 87 */
 const key=[['M','Division M','All Sumatra'],['J','Division J','Jakarta · Banten · West Java'],['G','Division G','Rest of Indonesia · Timor-Leste'],['DS','Divisions D & S','Sarawak, one area'],['K','Division K','Sabah · Labuan · Brunei']];
 const swatch=k=>k==='DS'?'background:repeating-linear-gradient(45deg,#8B67BE 0 5px,#D0607C 5px 10px)':`background:${D87_COL[k]}`;
 out.push(slide('District 87','District 87 has six divisions: M, J, G, D, S and K',
  `<div class="v732-center">${mapImg('division',D87_FULL,1000,'District 87 by division')}</div><div class="v732-legend">${key.map(([k,t,s])=>`<div class="v732-key"><i style="${swatch(k)}"></i><div><div class="v728-strong">${E(t)}</div><div class="v728-dim">${E(s)}</div></div></div>`).join('')}</div><div class="v732-fine v732-note">D and S share Sarawak; the line between them isn’t drawn yet.</div>`));

 /* 3. This is Division G */
 const pctShare=sh?Math.round(sh.share*1000)/10:0;
 const mapped=places.pinned.reduce((s,g)=>s+g.clubs.length,0);
 const byZone={};places.exact.forEach(g=>{const z=zoneOf(g.lon);(byZone[z]=byZone[z]||new Set()).add(g.label);});
 const zoneBox=z=>`<div class="v732-zone"><div class="v728-label">${E(ZONES[z])}</div><div class="v728-strong">${E([...byZone[z]].sort().join(' · '))}</div></div>`;
 const zoneStrip=`<div class="v732-zones"><div class="v728-label v732-zones-t">${Object.keys(byZone).length>1?'The only division in District 87 with two time zones':'Time zones'}</div><div class="v732-zrow">${['WIB','WITA'].filter(z=>byZone[z]).map(zoneBox).join('')}${byZone['UTC+9']?zoneBox('UTC+9'):`<div class="v732-zone soon"><div class="v728-label">Soon · ${ZONES['UTC+9']}</div><div class="v728-dim">Division G and District 87 are working on it.</div></div>`}</div></div>`;
 out.push(slide('This is Division G',sh?`Division G covers ${shareWords(sh.share)} of District 87’s land area`:'This is Division G',
  `<div class="v732-split"><div class="v732-left">${mapImg('focus',D87_FULL,760,'Division G in full colour, other divisions in grey')}<div class="v732-fine">Share of mapped land: ${pctShare}% (pixel area of the Division G outline over all division land on this map).</div>${zoneStrip}</div>
  <div class="v732-stack">${tile({label:'Islands and regions with clubs',value:String(geo.regions.length),sub:geo.regions.join(' · ')||'No club cities placed yet',tone:'green'})}
  ${tile({label:'West to east between club cities',value:geo.km?`${geo.km.toLocaleString('en-US')} km`:'—',sub:geo.west?`${geo.west.label} to ${geo.east.label}, great-circle distance`:'Needs two placed club cities',tone:'accent'})}
  ${tile({label:'Active clubs',value:String(places.clubs.length),sub:`${places.online.length} online · ${mapped} placed on the map`,tone:'gold'})}</div></div>`,TAGLINE));

 /* 4. Who we are */
 const members=stats.reduce((s,x)=>s+x.s.members,0),base=stats.reduce((s,x)=>s+x.s.base,0),d=members-base;
 out.push(slide('Who we are',`${areas.length} Areas, ${clubs.length} clubs and ${members} members`,
  `<div class="v728-tiles v728-3 v728-short">${tile({label:'Areas',value:String(areas.length),sub:areas.map(a=>a.code).join(' · '),tone:'accent'})}${tile({label:'Clubs',value:String(clubs.length),sub:`${places.online.length} online${clubs.length>places.clubs.length?` · ${clubs.length-places.clubs.length} not active`:''}`,tone:'green'})}${tile({label:'Members now',value:String(members),sub:`1 July base ${base} · ${signed(d)}`,tone:d<0?'red':d>0?'green':'gold'})}</div>`
  +table('1.1fr 2.2fr 1fr 1fr 1fr 1fr',['Area','Area Director','Clubs','Members now','1 Jul base','Change'],stats.map(({a,s})=>{const dd=s.members-s.base;const online=s.clubs.filter(c=>places.online.includes(c)).length;return [name(a.code),`<div class="v728-strong">${E(a.director||'Area Director')}</div>`,`<div class="v728-strong">${s.clubs.length}</div>${online?`<div class="v728-dim">${online} online</div>`:''}`,`<div class="v728-strong">${s.members}</div>`,`<div class="v728-strong">${s.base}</div>`,`<div class="v728-strong t-${dd<0?'red':dd>0?'green':'grey'}-text">${signed(dd)}</div>`];}),'v728-tall')));

 /* 5. Our clubs and islands */
 const G=D87_G,W5=640,H5=Math.round(W5*G.h/G.w),regionOrder=['East Java','Bali','Kalimantan','Sulawesi','Nusa Tenggara','Timor-Leste'];
 const pins=places.pinned.map(g=>{const p=framePct(g.lat,g.lon,G);return `<div class="v732-pt" style="left:${p.x.toFixed(2)}%;top:${p.y.toFixed(2)}%"><i class="v732-dot"></i><span class="v732-pl d-${g.dir||'r'}">${E(g.label)} ${g.clubs.length}</span></div>`;}).join('');
 const rows=regionOrder.map(r=>[r,places.pinned.filter(g=>g.region===r).flatMap(g=>g.clubs)]).filter(([,l])=>l.length);
 if(places.online.length)rows.push(['Online',places.online]);
 out.push(slide('Our clubs and islands',`${places.clubs.length} active clubs: ${places.clubs.length-places.online.length} across ${geo.regions.length} island regions${places.online.length?`, ${places.online.length} online`:''}`,
  `<div class="v732-split v732-clubs"><div class="v732-mapbox" style="width:${W5}px;height:${H5}px">${mapImg('g',G,W5,'Division G with club cities')}${pins}</div>
  <div class="v732-islands">${rows.map(([r,l])=>`<div class="v732-island"><div class="v732-island-h"><span class="v728-strong">${E(r)}</span><span class="v732-count">${l.length}</span></div><div class="v728-dim">${E(shortNames(l).join(' · '))}${r==='Online'?' · join link, no pin':''}</div></div>`).join('')}</div></div>`));

 /* 6. Challenges and opportunities */
 const ren=__v728Renewal(),marSec=clubs.reduce((s,c)=>s+mar27SecuredCount(c),0);
 const risk=clubs.filter(c=>isSuspensionRisk(c)),recov=clubs.filter(c=>suspensionAssessment(c).recoveryNeeded&&!isSuspensionRisk(c));
 const zones=Object.entries(geo.zones).map(([z,k])=>`${z} ${plural(k,'club')}`).join(' · ');
 const ch=[
  risk.length&&{n:risk.length,t:`${risk.length===1?'club is':'clubs are'} at suspension risk`,s:risk.map(c=>c.name).join(', ')},
  recov.length&&{n:recov.length,t:`${recov.length===1?'club needs':'clubs need'} membership recovery`,s:recov.map(c=>c.name).join(', ')},
  {n:Math.max(0,ren.base-marSec),t:'July members still to renew for March 2027',s:`${marSec} of ${ren.base} renewed so far (${P(marSec,ren.base)}%)`},
  geo.km&&{n:`${geo.km.toLocaleString('en-US')} km`,t:`between our westernmost and easternmost club cities`,s:`${geo.west.label} to ${geo.east.label}${zones?` · ${zones}`:''}`}
 ].filter(Boolean).slice(0,4);
 const leads=db.prospects||[],moves=takeovers(),fresh=leads.filter(p=>!moves.some(x=>x.p.id===p.id)),near=fresh.filter(p=>p.stage==='Demo meeting'||p.stage==='Planning');
 const outlook=clubs.map(clubOutlook),reach=outlook.filter(x=>x.group==='reach'),done=outlook.filter(x=>x.group==='done');
 const tli=__v728Tli().g;
 const op=[
  fresh.length&&{n:fresh.length,t:`possible new ${fresh.length===1?'club':'clubs'} in the pipeline`,s:near.length?`${near.length} in demo or planning`:'none in demo or planning yet'},
  (reach.length||done.length)&&{n:reach.length+done.length,t:`${reach.length+done.length===1?'club is':'clubs are'} Distinguished or within reach`,s:`${done.length} meet${done.length===1?'s':''} it now, ${reach.length} can still make it`},
  (tli.earned.length||tli.almost.length)&&{n:tli.earned.length+tli.almost.length,t:`${tli.earned.length+tli.almost.length===1?'club has':'clubs have'} earned or are close to TLI credit`,s:`${tli.earned.length} earned, ${tli.almost.length} almost there`},
  places.online.length&&{n:places.online.length,t:`online ${places.online.length===1?'club reaches':'clubs reach'} members beyond the islands`,s:shortNames(places.online).join(', ')}
 ].filter(Boolean).slice(0,4);
 const col=(title,tone,items)=>`<div class="v732-col b-${tone}"><div class="v732-col-t t-${tone}-text">${title}</div>${items.length?items.map(x=>`<div class="v732-bullet"><div class="v732-bn">${E(x.n)}</div><div><div class="v728-strong">${E(x.t)}</div><div class="v728-dim">${E(x.s)}</div></div></div>`).join(''):'<div class="v728-dim">Nothing to report from the data yet.</div>'}</div>`;
 out.push(slide('Challenges and opportunities','Where we need to work, and where we can grow',`<div class="v732-cols">${col('Challenges','gold',ch)}${col('Opportunities','green',op)}</div>`));

 /* 7. Leadership team: the Director, every officer the Director appointed (Community > Leaders data), then the Area Directors */
 let divTeam=[];try{divTeam=leadershipTeamRows('division','G');}catch(e){}
 const card=(role,nm,cls='')=>`<div class="v732-oc ${cls}"><div class="v732-avatar">${E(String(nm||'?').trim().charAt(0).toUpperCase()||'?')}</div><div class="v732-pn"><div class="v728-label">${E(role)}</div><div class="v728-strong v732-nm">${E(nm||'Not assigned')}</div></div></div>`;
 const cols=divTeam.length>8?5:divTeam.length>6?4:Math.max(1,Math.min(4,divTeam.length));
 out.push(slide('Leadership team','The Division G team',
  `<div class="v732-org"><div class="v732-orow v732-top">${card(role,director,'lg')}</div>
  ${divTeam.length?`<div class="v732-olab v728-label">Appointed by the Division Director</div><div class="v732-orow v732-appt" style="--n:${cols}">${divTeam.map(x=>card(x.role,x.name)).join('')}</div>`:''}
  <div class="v732-olab v728-label">Area Directors</div><div class="v732-orow v732-ads" style="--n:${Math.max(1,areas.length)}">${areas.map(a=>card(`Area ${a.code} Director`,a.director||'Area Director')).join('')}</div></div>`));

 /* 8. Situation report, short */
 out.push(glance(''));
 const order=[...stats].sort((x,y)=>y.s.renewal-x.s.renewal),best=order[0],worst=order[order.length-1];
 const att=attentionRows(''),gap=__v728Attention().d.gap;
 const attHead=att.length?`${plural(att.length,'club')} ${att.length===1?'needs':'need'} attention${gap?`; ${plural(gap,'member')} would close the recovery gap`:''}`:'No club needs urgent attention';
 out.push(slide('Area readiness and attention',best?(best.s.renewal===worst.s.renewal?`All Areas are at ${best.s.renewal}% renewed to March 2027`:`${best.a.code} leads renewals at ${best.s.renewal}%; ${worst.a.code} has the most ground to make up at ${worst.s.renewal}%`):attHead,
  `<div class="v732-cols v732-readiness"><div class="v732-col">${table('.9fr 1.8fr 1.2fr',['Area','Renewed to Mar 2027','Good standing'],stats.map(({a,s})=>[name(a.code),ratio(s.secured,s.base,toneMar(s.renewal)),`<div class="v728-strong">${s.goodStanding}/${s.clubs.length}</div>`]),'v732-fill')}</div>
  <div class="v732-col">${KINDS.map(([kind,label,tone])=>{const l=att.filter(r=>r.kind===kind);return `<div class="v732-att b-${tone}"><div class="v728-strong">${label} <span class="t-${tone}-text">${l.length}</span></div>${l.slice(0,3).map(r=>`<div class="v728-dim">${E(r.name)} · ${E(r.fact)}</div>`).join('')}${l.length>3?`<div class="v728-dim">+${l.length-3} more</div>`:''}</div>`;}).join('')}</div></div>`));
 out.push(keyDatesSlide());

 /* 9. Hello Division G */
 out.push(slide('Hello Division G!','One app and website for the Division’s officers and members',
  `<div class="v732-hello"><div class="v732-feats">${FEATURES.map(([t,x])=>`<div class="v732-feat"><div class="v728-strong">${E(t)}</div><div class="v728-dim">${E(x)}</div></div>`).join('')}</div>
  <div class="v732-access"><div class="v728-label">How officers get access</div><div class="v732-step"><span class="v732-sn">1</span><div>Open the sign-in page<div class="v728-strong v732-url">${E(HDG_SITE)}</div></div></div><div class="v732-step"><span class="v732-sn">2</span><div>Create your account</div></div><div class="v732-step"><span class="v732-sn">3</span><div>Access opens once approved and follows your role</div></div><div class="v728-dim">An unofficial District 87 tool.</div></div></div>`));
 out.push(promo(),withTagline(cover('thanks','Toastmasters · District 87 · Region 9','Thank you',`${director} · ${role}`,'Provided by Hello Division G!')));
 return out;
}
/* The PowerPoint export has no way to draw an SVG, so each map becomes a picture first. */
async function rasterMaps(root){
 for(const img of root.querySelectorAll('img[data-svg]')){
  try{
   await img.decode();
   const r=img.getBoundingClientRect(),k=2,cv=document.createElement('canvas');cv.width=Math.round(r.width*k);cv.height=Math.round(r.height*k);
   cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
   img.src=cv.toDataURL('image/png');img.removeAttribute('data-svg');await img.decode();
  }catch(e){console.warn('map picture',e);}
 }
}
window.hdgStartDeck=function(kind){window.__hdgDeck=kind==='training'?'training':'situation';openPresentation();};
{const close=window.closePresentation;if(typeof close==='function')window.closePresentation=function(){window.__hdgDeck='situation';return close.apply(this,arguments);};}

