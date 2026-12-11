 function posterSpeakersArtV725(body,D){
  const speakers=(D.s.preparedSpeakersV725||[]).filter(row=>row.name?.trim()||row.title?.trim());
  if(!speakers.length)return body;
  const columns=speakers.length===1?1:2;
  const rowCount=Math.ceil(speakers.length/columns);
  const height=Math.min(365,108+rowCount*76);
  const scale=(H-height)/H;
  const foreground=posterLightV647(D.primary)?'#17212b':'#fff';
  const columnWidth=(W-104)/columns;
  const titleY=H-height+43;
  const rowHeight=(height-75)/rowCount;
  const font=Math.min(27,rowHeight*.39);
  const lines=speakers.map((speaker,i)=>{
   const x=52+(i%columns)*columnWidth,y=titleY+rowHeight*.75+Math.floor(i/columns)*rowHeight;
   const name=block(speaker.name||'',x,y,columnWidth-28,font,font*.72,1,800,foreground).svg;
   const title=block(speaker.title||'',x,y+(speaker.name?font*1.18:0),columnWidth-28,font*.87,font*.62,1,500,foreground).svg;
   return name+title;
  }).join('');
  return `<rect width="${W}" height="${H}" fill="${D.primary}"/><g transform="translate(${(W-W*scale)/2} 0) scale(${scale})">${body}</g>`
   +T('PREPARED SPEAKERS',52,titleY,24,800,foreground)+lines;
 }
