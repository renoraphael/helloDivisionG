// Installed in the preview build only. Refuse an unsupported edit instead of discarding it.
function stage7Changes(before,after,shapes){
 const ops=[];
 const canon=x=>JSON.stringify(x,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const fields=(a,b,visit)=>{
  for(const key of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){
   const old=a?.[key]??null,value=b?.[key]??null;
   if(canon(old)!==canon(value))visit(key,old,value);
  }
 };
 const stop=()=>{throw Object.assign(new Error('This edit needs its dedicated editor. Local changes retained.'),{status:409});};
 const index=(xs,field='id')=>{
  const pairs=(xs||[]).map(x=>[String(x[field]??''),x]);
  if(pairs.some(([k])=>!k)||new Set(pairs.map(([k])=>k)).size!==pairs.length)stop();
  return Object.fromEntries(pairs);
 };
 const section=(name,a,b)=>{
  const push=(key,before,value)=>ops.push({type:'section',section:name,key,before,value});
  switch(shapes[name]){
   case 'list':{
    const x=index(a),y=index(b);
    const expected=[...a.filter(t=>Object.hasOwn(y,t.id)),...b.filter(t=>!Object.hasOwn(x,t.id))];
    if(canon(expected.map(t=>t.id))!==canon(b.map(t=>t.id)))stop();
    fields(x,y,push);break;
   }
   case 'object':fields(a,b,push);break;
   case 'value':push('value',a,b);break;
   default:stop();
  }
 };
 if(canon(before.settings)!==canon(after.settings))section('sharedSettings',before.settings,after.settings);
 fields(before.database,after.database,(name,a,b)=>{
  if(name==='meetingTools'){
   fields(a,b,(key,x,y)=>fields(x,y,(field,before,value)=>{
    if(!['timerLog','topics','ballots'].includes(field))stop();
    ops.push({type:'meeting',key,field:field==='timerLog'?'timer_log':field,before,value});
   }));return;
  }
  if(!['clubs','reports','tlis','contests','meetingAgendaRecords'].includes(name)){section(name,a,b);return;}
  const id=name==='clubs'?'number':'id';
  fields(index(a,id),index(b,id),(key,old,item)=>{
   if(!item)stop();
   if(name==='reports'){ops.push({type:'report',key,before:old,value:item});return;}
   if(name==='meetingAgendaRecords'){ops.push({type:'meeting',key,field:'agenda',before:old,value:item});return;}
   if(!old){
    if(name==='clubs')stop();
    const {officerAttendance,...value}=item;
    if(name==='contests'&&officerAttendance)stop();
    ops.push({type:'newEvent',kind:name==='tlis'?'tli_session':'contest',key,before:null,value});
    fields({},officerAttendance,(field,before,value)=>ops.push({type:'attendance',key,field,before,value}));
    return;
   }
   fields(old,item,(field,before,value)=>{
    if(name==='clubs'){
     if(['name','city','number','area','id'].includes(field))stop();
     ops.push({type:'club',key:key.replace(/^0+/,''),field,before,value});return;
    }
    if(field==='officerAttendance'){
     fields(before,value,(field,before,value)=>ops.push({type:'attendance',key,field,before,value}));return;
    }
    if(['areas','area','round','id'].includes(field))stop();
    ops.push({type:'event',kind:name==='tlis'?'tli_session':'contest',key,field:field==='name'?'title':field,before,value});
   });
  });
 });
 return ops;
}
if(typeof module!=='undefined')module.exports=stage7Changes;
