  /* v688: the speaker's Pathways badge beside the path name; the project title is smaller */
  const badge=item.pathway&&typeof pathwayBadgeURI==='function'?(item.pathwayLogo||pathwayBadgeURI(item.pathway)||''):'';
  if(item.pathway){const px=badge?250:110;
   if(badge)body+=`<image href="${badge}" x="110" y="${ly-30}" width="120" height="120" preserveAspectRatio="xMidYMid meet"/>`;
   body+=quiet(text('PATHWAY',px,ly+8,18,560,1,600))+text(item.pathway,px,ly+52,30,520,2,700);ly+=badge?135:100;}
  const pname=item.projectName||(item.pathway?'':item.project);
  if(pname)body+=quiet(text('PROJECT',110,ly,18,600,1,600))+text(pname,110,ly+34,20,660,2,500);
