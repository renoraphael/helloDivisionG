
  function art762(rows,page,total,count){
   const h=state.ratio==='1:1'?1080:1350,look=state.preset,light=look==='editorial',mosaic=look==='mosaic';
   const ink=light?'#172f48':'#ffffff',muted=light?'#43556a':'#e0e6ee',accent=light?'#772432':'#F2DF74';
   const [a,b]=dates(),fmt=(d,y)=>d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:y?'numeric':undefined});
   const span=fmt(a,false)+' – '+fmt(b,true);
   const name=state.mode==='upcoming'?'Upcoming events':state.period==='week'?'This week’s meetings':'This month’s meetings';
   const limit=(s,n)=>Array.from(String(s)).length<=n?s:Array.from(String(s)).slice(0,n-1).join('')+'…';
   const line=(s,x,y,size,weight,fill=ink,anchor='start')=>txt(s,x,y,{size,weight,fill,anchor});
   let svg=`<svg id="igGeneratedSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 ${h}" width="1080" height="${h}" role="img" aria-label="${xml(name+' · '+span)}"><defs><linearGradient id="paper762" x2=".32" y2="1"><stop stop-color="#772432"/><stop offset=".38" stop-color="#4a1620"/><stop offset="1" stop-color="#0b2a4a"/></linearGradient></defs><rect width="1080" height="${h}" fill="${light?'#f6f1e7':look==='modern'?'url(#paper762)':'#0b1e3d'}"/>`;
   if(mosaic)for(let i=0;i<12;i++)svg+=`<path d="M${i*90} 0h90v50z" fill="${['#772432','#004165','#F2DF74'][i%3]}"/>`;
   svg+=line(limit(scopeTitle().toUpperCase()+'  ·  ONE BIG FAMILY',48),64,99,25,700,accent);
   const heading=state.postTitle||name;
   const lines=igWrap(heading,29).slice(0,2).map(x=>limit(x,29));
   svg+=txt(lines,62,lines.length>1?161:192,{size:lines.length>1?48:Math.min(71,Math.floor(1470/heading.length)),weight:800,fill:ink,lineHeight:56});
   svg+=line(span,65,268,30,500,muted);
   const per=state.mode==='upcoming'?(h===1080?2:3):(h===1080?5:6),step=(h-398)/per;
   rows.forEach((r,i)=>{
    const y=312+i*step,cy=y+step/2,d=parse(r.date),tone=palette(r);
    svg+=`<path d="M64 ${y}H1016" stroke="${ink}" stroke-opacity=".28" stroke-width="2"/>`;
    if(state.useClubColors&&tone.known)svg+=`<rect x="64" y="${cy-39}" rx="8" width="9" height="78" fill="${tone.fill}"/>`;
    svg+=line(d.toLocaleDateString('en-GB',{weekday:'short'}).toUpperCase(),124,cy-6,24,700,accent,'middle')+line(String(d.getDate()),124,cy+35,41,800,ink,'middle');
    const detail=state.showTheme&&r.theme?'“'+r.theme+'”':r.mode==='Online'||/https?:/i.test(r.location||'')?'Online':r.kind==='meeting'?(r.city||'Club meeting'):r.city||kindLabel(r);
    const title=displayTitle(r);
    const labels=igWrap(title,25).slice(0,step>190?2:1).map(x=>limit(x,25));
    svg+=txt(labels.length===1?limit(title,25):labels,202,cy-(labels.length>1?43:7),{size:title.length>20?33:39,weight:760,fill:ink,lineHeight:41});
    svg+=line(limit(detail,37),202,cy+36,27,500,muted);
    svg+=line(limit(timeLabel({...r,endTime:''}),15),1015,cy-3,27,690,ink,'end');
    if(r.endTime)svg+=line('to '+limit(r.endTime,10),1015,cy+32,23,500,muted,'end');
   });
   const left=Math.max(0,(count??collect().length)-(page+1)*per);
   svg+=`<path d="M64 ${h-88}H1016" stroke="${ink}" stroke-opacity=".38" stroke-width="2"/>`;
   svg+=line(left?'+'+left+' more inside · swipe':`Page ${page+1} of ${total}`,64,h-38,25,650,accent)+line('Hello Division G',1016,h-38,25,650,ink,'end');
   return svg+'</svg>';
  }
  function generatedSvg(rows,page,total,count){
   if(!designs[state.preset])return original762(rows,page,total);
   if(state.mode!=='calendar')return art762(rows,page,total,count);
   return variedCalendarSvg(rows,page,total);
  }
