}else if(layout==='hall-category'){
  /* v687: first click of a Hall of Fame award: the category only; the next slide reveals the name */
  body=quiet(text('Hall of Fame',720,300,30,1000,1,500,'middle'))+text(item.title||'',720,430,96,1240,2,800,'middle');
 }else if(layout==='guest-comments'){
  body=quiet(text('Before we close',720,300,28,1000,1,500,'middle'))+text(item.title||'Guest Comments',720,430,104,1240,1,800,'middle')+quiet(text(item.subtitle||'',720,540,32,1100,2,400,'middle'));
 }else if(layout==='group-photo'){
  /* v687: everything at the top; the middle stays empty for people to gather in front of the screen */
  body=text(item.title||'Group Photo',720,150,56,1000,1,800,'middle');
 }else if(layout==='session-title'){
