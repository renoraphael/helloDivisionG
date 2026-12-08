}else if(layout==='hall-reveal'){
  /* v691: Hall of Fame in two clicks on the same layout: the category alone, then the same slide with the name */
  const name=String(item.name||'').trim();
  let t='',bottom=430;
  if(name){t=text(name,720,430,112,1240,2,600,'middle');bottom=430+(lines(t)-1)*150;}
  body=(logo?`<image href="${logo}" x="1165" y="80" width="165" height="140" preserveAspectRatio="xMidYMid meet"/>`:'')
   +text(item.category||item.title||'',720,275,48,1240,1,200,'middle')+t
   +(name&&item.subtitle?quiet(text(item.subtitle,720,bottom+100,30,1100,2,300,'middle')):'');
 }else if(layout==='theme-reveal'){
  /* v691: next theme in three clicks on the same layout: the date, then the theme, then its question */
  const step=+item.step||1;
  let t='',bottom=405;
  if(step>=2){t=text(item.title||'',720,405,70,1240,2,600,'middle');bottom=405+(lines(t)-1)*94;}
  body=((clubLogo&&isBsc)?`<image href="${clubLogo}" x="95" y="125" width="230" height="145" preserveAspectRatio="xMidYMid meet"/>`:'')
   +quiet(text('Next Theme is',356,205,45,700,1,200))+(item.forDate?quiet(text('for '+item.forDate,356,252,26,700,1,200)):'')
   +(logo?`<image href="${logo}" x="1160" y="108" width="155" height="135" preserveAspectRatio="xMidYMid meet"/>`:'')
   +t+(step>=3&&item.subtitle?text(item.subtitle,720,bottom+95,46,1100,3,200,'middle'):'');
