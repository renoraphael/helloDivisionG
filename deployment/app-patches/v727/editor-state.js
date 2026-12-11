 // The editor's working copy lives only in this closure. The client owns the
 // durable journal, optimistic replay, authorization and remote reconciliation.
 const workspace=window.hdgPersonalWorkspace;
 const {editorState,changesBetween}=window.hdgProjectsModel;
 let w=editorState([]), state, preview=null, message='', reading=false, generation=0;
 const W=()=>w;
 const initialUI=()=>({view:'overview',pid:'',mid:'',q:'',fp:'',showPast:false,af:'open'});
 const ui=initialUI();
 let before=structuredClone(w);
 const allowed=()=>workspace.snapshot().loaded && document.body.classList.contains('hdg-authorized');

 function setStatus(text){
  message=text;
  const status=$('pwSaved');
  if(status)status.textContent=statusText();
 }
 function statusText(){
  if(message)return message;
  if(state?.blockedRequest)return 'An edit needs attention before sync can continue.';
  if(state?.pending)return state.status==='unavailable'?'Saved on this device. Will retry when connected.':'Waiting to sync…';
  if(state?.importConflict)return 'Import could not finish because items already exist. Review Projects before trying another backup.';
  if(state?.status==='unavailable')return 'Could not refresh. Try Sync now.';
  return 'Synced';
 }
 function persist(){
  if(!allowed())return;
  const changes=changesBetween(before,w);
  if(!changes.length)return;
  message='';
  try{
   const saved=workspace.save(changes);
   // save() stages the edit before the IndexedDB write completes.
   w=editorState(workspace.snapshot().items);
   before=structuredClone(w);
   setStatus('Saving on this device…');
   void saved.catch(()=>saveFailed());
  }catch(_){saveFailed();}
 }
 function saveFailed(){
  if(!allowed())return;
  w=editorState(workspace.snapshot().items);
  before=structuredClone(w);
  render();
  setStatus('Could not save that edit. Review it and try again.');
 }
 function toolsHTML(){
  const counts=preview?.counts;
  const labels={projects:'projects',meetings:'meetings',actions:'action items',updates:'progress updates'};
  const total=counts && Object.values(counts).reduce((sum,n)=>sum+n,0);
  return `<div class="pw-cloud-tools no-print">
   <div class="pw-cloud-buttons"><button type="button" class="pw-btn small" data-act="sync">Sync now</button>
   ${!state?.imported&&!state?.importing?`<button type="button" class="pw-btn small" data-act="choose-backup" ${reading?'disabled':''}>Import from offline backup</button><input type="file" id="pwBackupFile" accept=".json,application/json" hidden>`:''}
   ${state?.blockedRequest?'<button type="button" class="pw-btn small danger" data-act="discard-blocked">Discard blocked edit</button>':''}
   </div>
   ${counts?`<section class="pw-import-preview"><h3>Review backup</h3>
    <p>${Object.entries(counts).map(([key,n])=>n+' '+labels[key]).join(' · ')}${preview.excludedStarter?' · '+preview.excludedStarter+' starter items skipped':''}</p>
    <p>${total?'You can import one offline backup into your Projects.':'This backup has no items to import.'}</p>
    <div class="pw-cloud-buttons"><button type="button" class="pw-btn small gold" data-act="confirm-import" ${total?'':'disabled'}>Confirm import</button><button type="button" class="pw-btn small" data-act="cancel-import">Cancel</button></div></section>`:''}
   ${state?.recovery?.length?`<details class="pw-recovery"><summary>Review conflicting edits (${state.recovery.length})</summary>
    <p>Newer edits were kept. You can copy the text below into your Projects editor.</p>
    ${state.recovery.map(entry=>`<article><time>${E(nice(entry.at?.slice(0,10)))}</time>${entry.changes.map(change=>
     `<p><strong>${E(change.kind)}</strong>${change.delete?' · attempted deletion':''}</p>${Object.entries(change.patch).map(([field,value])=>`<p><b>${E(field)}</b> ${E(value)}</p>`).join('')}`).join('')}</article>`).join('')}</details>`:''}
  </div>`;
 }
 async function chooseBackup(file){
  if(!allowed()||!file)return;
  const checked=generation;
  preview=null;
  reading=true;
  render();
  try{
   const prepared=await workspace.previewImport(JSON.parse(await file.text()));
   if(checked===generation&&allowed()){
    preview=prepared;
    setStatus('');
   }
  }catch(_){
   if(checked===generation&&allowed())setStatus('That file is not a supported offline Projects backup.');
  }finally{
   if(checked===generation&&allowed()){reading=false;render();}
  }
 }
 async function confirmImport(){
  if(!preview||!allowed())return;
  const prepared=preview, checked=generation;
  preview=null;
  render();
  try{await workspace.importBackup(prepared);}
  catch(_){if(checked===generation&&allowed())setStatus('Could not queue the import. Select the file and try again.');}
 }
 function refreshAccess(next){
  const root=$('pwRoot'), sec=$('projects'), link=$('v727ProjectsNav');
  if(!root||!sec||!link)return;
  const show=next.loaded&&document.body.classList.contains('hdg-authorized');
  const wasVisible=!link.hidden;
  const previous=state;
  link.hidden=!show;
  state=next;
  if(!show){
   generation++;
   w=editorState([]);
   before=structuredClone(w);
   preview=null;
   reading=false;
   message='';
   Object.assign(ui,initialUI());
   root.replaceChildren();
   const badge=$('pwNavBadge');
   badge.textContent='';
   badge.hidden=true;
   badge.classList.remove('has-urgent');
   if(location.hash==='#projects'){
    window._activateDashboardFromHash?.();
    if(location.hash==='#projects')history.replaceState(null,'',location.pathname+location.search);
   }
   return;
  }
  const latest=editorState(next.items);
  const changed=changesBetween(before,latest).length>0;
  w=latest;
  before=structuredClone(w);
  if(message==='Saving on this device…')message='';
  const active=document.activeElement;
  const editing=root.contains(active)&&active.matches('input:not([type=file]),select,textarea');
  const controlsChanged=!previous||previous.imported!==next.imported||previous.importing!==next.importing||
   previous.blockedRequest!==next.blockedRequest||previous.recovery.map(item=>item.request_id).join()!==next.recovery.map(item=>item.request_id).join();
  if(!sec.hidden&&(!wasVisible||!root.firstChild||((changed||controlsChanged)&&!editing)))render();
  else{
   if(!sec.hidden&&controlsChanged){
    const tools=root.querySelector('.pw-cloud-tools');
    if(tools)tools.outerHTML=toolsHTML();
   }
   setStatus(message);
   badge();
  }
 }
