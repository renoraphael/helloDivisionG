/* ---- the maps ---- */
const d87Path=(key,fill,d,extra='')=>`<path data-key="${key}" d="${d}" fill="${fill}" fill-rule="evenodd"${extra}/>`;
function d87Svg(vb,kind,labels){
  const g=d87Data();
  if(!g)return '';
  const prov=`<g class="d87-prov">${g.provinces.map(d=>`<path d="${d}"/>`).join('')}</g>`;
  const coast=`<path class="d87-coast" d="${g.coast}"/>`;
  let fills;
  if(kind==='country')fills=['ID','MY','BN','TL'].map(k=>d87Path(k,D87_COL[k],g.cty[k])).join('');
  else if(kind==='division')fills=['M','J','K','G'].map(k=>d87Path(k,D87_COL[k],g.div[k])).join('')+d87Path('DS','url(#d87-ds)',g.div.D+g.div.S);
  else fills=['ID','MY','BN','TL'].map(k=>d87Path(k,'#8C98A8',g.cty[k],' class="d87-other"')).join('')+d87Path('G',D87_COL.G,g.div.G)+d87Path('DS','url(#d87-ds)',g.div.D+g.div.S,' class="d87-other"');
  return `<svg class="d87-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${kind==='g'?'Division G map':kind==='country'?'District 87 by country':'District 87 by division'}"><defs><pattern id="d87-ds" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#8B67BE"/><rect width="7" height="14" fill="#D0607C"/></pattern></defs>${fills}${prov}${coast}${labels||''}</svg>`;
}
/* Labels with a leader line, for wide screens; narrow screens use the legend below the map. */
function d87Label(x,y,ax,ay,title,sub,col){
  const w=Math.max(title.replace('&amp;','&').length*17,sub.length*11.5)+36,h=sub?62:40,bx=x-w/2,cx=x;
  return `<line x1="${ax}" y1="${ay}" x2="${x}" y2="${y}" stroke="#4A5B70" stroke-width="1.6"/><circle cx="${ax}" cy="${ay}" r="5" fill="#fff" stroke="#4A5B70" stroke-width="2"/><rect x="${bx.toFixed(0)}" y="${(y-h/2).toFixed(0)}" width="${w.toFixed(0)}" height="${h}" rx="10" fill="#fff" stroke="${col}" stroke-width="2.5"/>`+
    (sub?`<text x="${cx.toFixed(0)}" y="${y-5}" text-anchor="middle" font-size="27" font-weight="800" fill="${col}">${title}</text><text x="${cx.toFixed(0)}" y="${y+21}" text-anchor="middle" font-size="19" font-weight="600" fill="#4A5B70">${sub}</text>`
      :`<text x="${cx.toFixed(0)}" y="${y+9}" text-anchor="middle" font-size="27" font-weight="800" fill="${col}">${title}</text>`);
}
const D87_LEGEND={
  country:[['ID','Indonesia','',D87_COL.ID],['MY','Malaysia','Sarawak · Sabah · Labuan',D87_COL.MY],['BN','Brunei Darussalam','',D87_COL.BN],['TL','Timor-Leste','Includes Oecusse',D87_COL.TL]],
  division:[['M','Division M','All Sumatra · HQ Medan',D87_COL.M],['J','Division J','Jakarta · Banten · West Java',D87_COL.J],['G','Division G','Rest of Indonesia · Timor-Leste',D87_COL.G],['DS','Divisions D & S','Sarawak, shown as one area',null],['K','Division K','Sabah · Labuan · Brunei',D87_COL.K]]
};
function d87Labels(mode){
  const L=(a,b,c,d,e,f,h)=>d87Label(a,b,c,d,e,f,h);
  return mode==='country'
    ?L(1330,575,1150,430,'Indonesia','',D87_COL.ID)+L(560,55,760,215,'Malaysia','Sarawak · Sabah · Labuan',D87_COL.MY)+L(1130,45,858,128,'Brunei Darussalam','',D87_COL.BN)+L(1520,775,1350,712,'Timor-Leste','',D87_COL.TL)
    :L(150,560,240,330,'Division M','All Sumatra · HQ Medan',D87_COL.M)+L(330,760,520,618,'Division J','Jakarta · Banten · West Java',D87_COL.J)+L(1370,575,1160,420,'Division G','Rest of Indonesia · Timor-Leste',D87_COL.G)+L(470,110,740,225,'Divisions D &amp; S','Sarawak, shown as one area','#8B67BE')+L(1170,45,955,85,'Division K','Sabah · Labuan · Brunei',D87_COL.K);
}
function d87DistrictHTML(){
  const mode=d87State.mode;
  d87State.vb=D87_FULL;
  const legend=D87_LEGEND[mode].map(([k,t,s,col])=>`<div class="d87-key"><i style="${col?`background:${col}`:'background:repeating-linear-gradient(45deg,#8B67BE 0 4px,#D0607C 4px 8px)'}"></i><div><strong>${esc(t)}</strong>${s?`<small>${esc(s)}</small>`:''}</div></div>`).join('');
  return `<div class="d87-wrap">
    <div class="d87-tools"><div class="d87-seg" role="group" aria-label="District 87 map type"><button type="button" class="${mode==='country'?'on':''}" onclick="d87SetMode('country')" aria-pressed="${mode==='country'}">Countries</button><button type="button" class="${mode==='division'?'on':''}" onclick="d87SetMode('division')" aria-pressed="${mode==='division'}">Divisions</button></div></div>
    <div class="d87-stage">${d87Svg(D87_FULL,mode,`<g class="d87-labels" font-family="-apple-system,Segoe UI,Roboto,sans-serif">${d87Labels(mode)}</g>`)}</div>
    <div class="d87-legend">${legend}</div>
    <div class="dmap-note">District 87 by ${mode==='country'?'country':'division'}. Sarawak is shown as one area, Divisions D &amp; S, because the line between them has not been surveyed.${mode==='country'?' Timor-Leste includes Oecusse.':' Timor-Leste, including Oecusse, is in Division G.'} Read only: the same map for everyone.</div>
  </div>`;
}
function d87SetView(v){d87State.view=v;dmapOpenKey='';renderDivisionMap();}
function d87SetMode(m){d87State.mode=m;renderDivisionMap();}
function d87Switch(){
  return `<div class="d87-tools top"><div class="d87-seg" role="group" aria-label="Map"><button type="button" class="${d87State.view==='g'?'on':''}" onclick="d87SetView('g')" aria-pressed="${d87State.view==='g'}">Division G</button><button type="button" class="${d87State.view==='d87'?'on':''}" onclick="d87SetView('d87')" aria-pressed="${d87State.view==='d87'}">District 87</button></div></div>`;
}
function renderDivisionMapFull(){
  const host=$('communityDivisionMap');if(!host)return;
  const u=activeDashboardUser(),isAD=u.role==='area-director';
  if(d87State.view==='d87'){host.innerHTML=d87Switch()+d87DistrictHTML();return;}
  const counts=isAD?communityMapRegionCounts(u):{};
  const regions=COMMUNITY_MAP_REGIONS.filter(r=>counts[r]);
  const selected=isAD&&regions.length?communityMapSelectedIsland(u):'';
  d87State.vb=selected?d87IslandView(selected):D87_G;
  d87State.fine=selected==='Bali';
  const V=d87State.vb;
  const clubs=calendarScopedClubsForRole().filter(c=>!publicClubProfile(c).inactive);
  const groups=new Map(),regionCount=new Map();
  clubs.forEach(c=>{
    const pl=dmapPlace(c);
    if(!groups.has(pl.key))groups.set(pl.key,{...pl,clubs:[]});
    groups.get(pl.key).clubs.push(c);
    regionCount.set(pl.region,(regionCount.get(pl.region)||0)+1);
  });
  groups.forEach(g=>g.clubs.sort((a,b)=>divisionMapShortName(a).localeCompare(divisionMapShortName(b))));
  const regionOrder=['East Java','Bali','Kalimantan','Sulawesi','Nusa Tenggara','Timor-Leste'];
  const all=[...groups.values()];
  const placed=g=>Number.isFinite(g.x)&&Number.isFinite(g.y);
  const mapped=all.filter(placed).sort((a,b)=>regionOrder.indexOf(a.region)-regionOrder.indexOf(b.region)||a.label.localeCompare(b.label));
  const off=all.filter(g=>!placed(g));
  const shown=selected?mapped.filter(g=>g.region===selected):mapped;
  const regionLabels=[['Kalimantan',0.5,114.0,''],['Sulawesi',-2.0,120.6,''],['East Java',-9.6,112.8,' sea'],['Bali',-9.4,115.3,' sea']].filter(r=>regionCount.get(r[0])&&(!selected||r[0]===selected)).map(r=>{const p=dmapXY(r[1],r[2]);return `<span class="dmap-region${r[3]}" style="left:${p.x.toFixed(2)}%;top:${p.y.toFixed(2)}%">${esc(r[0])}</span>`;}).join('');
  const clubBtn=c=>{
    const p=divisionMapProfile(c),place=divisionMapLocationLabel(c);
    const sched=String(p.meetingSchedule||'').trim();
    const title=[c.name,place,sched].filter(Boolean).join(' · ');
    return `<button type="button" class="dmap-club" onclick="openClubDirectory('${esc(c.number)}')" title="${esc(title)}"><b>${esc(divisionMapShortName(c))}</b><small>${esc(c.area||'')}${place?` · ${esc(place)}`:''}</small></button>`;
  };
  const pins=shown.map(g=>{
    const flip=g.x>58?' flip':'',up=g.y>60?' up':'';
    const n=g.clubs.length;
    return `<button type="button" class="dmap-pin dir-${g.dir||'r'}" data-dkey="${esc(g.key)}" style="left:${g.x.toFixed(2)}%;top:${g.y.toFixed(2)}%" onclick="dmapTogglePin('${esc(g.key)}',event)" onmouseenter="dmapHover('${esc(g.key)}',true)" onmouseleave="dmapHover('${esc(g.key)}',false)" aria-label="${esc(g.label)}, ${n} club${n===1?'':'s'}"><i></i><span class="dmap-tag"><b>${esc(g.label)}</b><em>${n}</em></span></button>`+
      `<div class="dmap-pop${flip}${up}" data-dkey="${esc(g.key)}" style="left:${g.x.toFixed(2)}%;top:${g.y.toFixed(2)}%"><div class="dmap-pop-head"><strong>${esc(g.label)}</strong><span>${n} club${n===1?'':'s'}</span></div>${g.clubs.map(clubBtn).join('')}</div>`;
  }).join('');
  const online=groups.get('online')?.clubs||[];
  const other=groups.get('other')?.clubs||[];
  const listGroup=(label,list,key)=>`<div class="dmap-grp" ${key?`data-dkey="${esc(key)}" data-dopen="0"`:''} ${key?`onmouseenter="dmapHover('${esc(key)}',true)" onmouseleave="dmapHover('${esc(key)}',false)"`:''}><div class="dmap-grp-head"><strong>${esc(label)}</strong><span>${list.length}</span></div>${list.map(clubBtn).join('')}</div>`;
  const regionRows=regionOrder.concat(['Online','Other']).filter(r=>regionCount.get(r)).map(r=>`<div class="dmap-row"><span>${esc(r)}</span><b>${regionCount.get(r)}</b></div>`).join('');
  const listing=regionOrder.map(r=>mapped.filter(g=>g.region===r).map(g=>listGroup(`${g.label} · ${r}`,g.clubs,g.key)).join('')).join('')
    +(off.length?off.filter(g=>g.key!=='online'&&g.key!=='other').map(g=>listGroup(g.label,g.clubs)).join(''):'')
    +(online.length?listGroup('Online clubs',online):'')+(other.length?listGroup('Not yet placed',other):'');
  const approx=mapped.filter(g=>!g.exact).length;
  const toolbar=selected?`<div class="ad-map-island-toolbar"><div class="ad-map-island-title"><span>MAP FOCUS</span><strong>${esc(selected)}</strong></div><div class="ad-map-island-options">${regions.map(r=>`<button type="button" class="${r===selected?'active':''}" onclick="setCommunityMapIsland('${esc(r)}')" aria-pressed="${r===selected}">${esc(r)} <b>${counts[r]}</b></button>`).join('')}</div></div>`:'';
  host.innerHTML=`${d87Switch()}${toolbar}<div class="dmap-shell">
    <div class="dmap-stage" style="aspect-ratio:${V.w.toFixed(1)}/${V.h.toFixed(1)}">
      ${d87Svg(V,'g')}
      <div class="dmap-cap"><span>${selected?esc(selected):'Division G footprint'}</span><strong>${selected?'Area Director island view':'East Java · Bali · Kalimantan · Sulawesi'}</strong></div>
      ${regionLabels}${pins}
    </div>
    <aside class="dmap-side">
      <div class="dmap-card"><span class="dmap-eyebrow">Active footprint</span><strong class="dmap-big">${clubs.length} clubs</strong>${regionRows}</div>
      <div class="dmap-card"><span class="dmap-eyebrow">Clubs by location</span>${listing||'<div class="dmap-empty">No clubs in this scope.</div>'}</div>
      <div class="dmap-note">Pins sit at each city’s real latitude and longitude on the District 87 map, so distances between clubs are true to scale. Pins show the city, not the exact venue${approx?`; ${approx} location${approx===1?'':'s'} only list${approx===1?'s':''} a region, so ${approx===1?'it is':'they are'} shown near the region centre`:''}. Click a pin or a club to open it.</div>
    </aside>
  </div>`;
  dmapSync();
}
function renderDivisionMap(){
  const host=$('communityDivisionMap');if(!host)return;
  host.classList.remove('ad-island-map');
  renderDivisionMapFull();
  const mapBtn=$('communityViewMap');
  if(mapBtn)mapBtn.textContent=activeDashboardUser().role==='area-director'?'Island Map':'Division Map';
}

