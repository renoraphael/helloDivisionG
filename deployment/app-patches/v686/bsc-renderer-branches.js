}else if(layout==='session-title'){
  /* v686: title slide that opens a session (Prepared Speech, Table Topics, Speech Evaluation, General Evaluation) */
  const t=text(item.title||'',720,400,96,1240,2,800,'middle'),bottom=400+(lines(t)-1)*128;
  body=quiet(text(item.eyebrow||'Session',720,280,26,1000,1,500,'middle'))+t+`<rect x="660" y="${bottom+52}" width="120" height="6" rx="3" fill="${fg}"/>`+(item.subtitle?quiet(text(item.subtitle,720,bottom+135,32,1100,2,400,'middle')):'');
 }else if(layout==='ge-role'){
  /* v686: one slide per speaker in the General Evaluation session */
  const t=text(item.title||'',110,380,72,1080,2,700),bottom=380+(lines(t)-1)*97;
  body=quiet(text(item.eyebrow||'General Evaluation',110,260,22,1000,1,600))+t+text(item.subtitle||'',110,bottom+85,36,1080,2,400);
 }else if(layout==='speaker'){
  /* v686: speaker card: speech title, pathway, level bar, timing lights and evaluator instead of one line of text */
  const code=String(item.projectCode||''),lm=code.match(/L\s*(\d)/i)||code.match(/^(\d)\s*[.\-]/),pm=code.match(/P\s*(\d+)/i)||code.match(/^\d\s*[.\-]\s*(\d+)/);
  const level=lm?Math.min(5,+lm[1]):0;
  const nums=(String(item.timing||'').match(/\d+(?:[.:]\d+)?/g)||[]).map(v=>/:/.test(v)?(+v.split(':')[0])+(+v.split(':')[1])/60:+v);
  const lo=nums.length>=2?nums[0]:null,hi=nums.length>=2?nums[1]:null;
  const mmss=m=>{const s=Math.round(m*60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  const ttl=String(item.title||'').trim(),generic=!ttl||/^prepared speech( \d+)?$/i.test(ttl);
  body=quiet(text(String(item.eyebrow||'Prepared Speaker').toUpperCase(),110,205,22,800,1,600))+text(item.speaker||item.subtitle,110,300,66,800,1,700)+(generic?'':text('“'+ttl+'”',110,375,32,1100,2,500));
  body+=`<rect x="110" y="430" width="1110" height="2" fill="#4a4a4a"/>`;
  let ly=488;
  if(item.pathway){body+=quiet(text('PATHWAY',110,ly,18,600,1,600))+text(item.pathway,110,ly+42,30,640,1,700);ly+=100;}
  const pname=item.projectName||(item.pathway?'':item.project);
  if(pname)body+=quiet(text('PROJECT',110,ly,18,600,1,600))+text(pname,110,ly+42,28,640,2,600);
  const rx=820;
  if(level){body+=quiet(text('LEVEL '+level+(pm?' · PROJECT '+pm[1]:''),rx,488,18,380,1,600));for(let i=0;i<5;i++)body+=`<rect x="${rx+i*72}" y="508" width="62" height="12" rx="6" fill="${i<level?fg:'#3a3a3a'}"/>`;}
  if(lo!=null&&hi>lo){body+=quiet(text('TIMING',rx,580,18,380,1,600));[[lo,'#008653','#ffffff'],[(lo+hi)/2,'#f4c349','#111111'],[hi,'#da1722','#ffffff']].forEach(([m,c,ink],i)=>{const cx=rx+44+i*120;body+=`<circle cx="${cx}" cy="645" r="42" fill="${c}"/><text x="${cx}" y="654" fill="${ink}" font-family="Montserrat" font-size="24" font-weight="800" text-anchor="middle">${mmss(m)}</text>`;});}
  else if(item.timing)body+=quiet(text('TIMING',rx,580,18,380,1,600))+text(item.timing,rx,622,28,380,1,700);
  if(item.evaluator)body+=quiet(text('EVALUATOR',1330,205,18,420,1,600,'end'))+text(item.evaluator,1330,250,30,420,1,700,'end');
 }else if(layout==='speaker-v469'){
