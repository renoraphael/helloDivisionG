}else if(layout==='group-photo'){
  /* v688: after the club's own slide: logo, motto, club number and Toastmasters logo across the top;
     the rest stays empty for people to gather in front of the screen. */
  const num=String(record.clubNumber||'').replace(/^0+/,'');
  body=((clubLogo&&isBsc)?`<image href="${clubLogo}" x="80" y="80" width="270" height="180" preserveAspectRatio="xMinYMid meet"/>`:text(record.clubName||'',80,170,40,300,3,700))
   +text('Let’s Level Up Together',415,175,48,720,1,700)+(num?quiet(text('club #'+num,418,222,22,500,1,400)):'')
   +(logo?`<image href="${logo}" x="1170" y="90" width="170" height="170" preserveAspectRatio="xMidYMid meet"/>`:'')
   +quiet(text(item.title||'Group Photo',82,728,18,400,1,400));
