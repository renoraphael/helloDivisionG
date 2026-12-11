function workspaceBinding(value=session){
 const part=value?.access_token?.split('.')[1];
 try{
  const authSession=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/'))).session_id;
  return authSession&&value.user?.id?{backend:CONFIG.url,uid:value.user.id,authSession}:null;
 }catch(_){return null;}
}
function assertPrivateSession(binding){
 if(!binding)return;
 binding.signal.throwIfAborted();
 const active=workspaceBinding();
 if(signingOut||active?.uid!==binding.uid||active?.authSession!==binding.authSession){
  throw Object.assign(new Error('Private workspace session ended.'),{status:401});
 }
}
function wipePersonalWorkspace(value=session){
 return global.hdgPersonalWorkspace.signOut(workspaceBinding(value));
}
function closeWorkspaceOnAuth(error){
 if(error.status===401||error.status===403)void wipePersonalWorkspace().catch(()=>{});
}
async function startPersonalWorkspace(){
 const startingSession=session;
 const binding=workspaceBinding();
 if(!binding||!ready||signingOut)return;
 try{
  const mode=await request('/rest/v1/rpc/hdg_access_mode',{});
  const active=workspaceBinding();
  if(!ready||signingOut||active?.uid!==binding.uid||active?.authSession!==binding.authSession)return;
  if(mode!=='leader'){await wipePersonalWorkspace();return;}
  await global.hdgPersonalWorkspace.start({...binding,
   request:(path,body,signal)=>request(path,body,true,true,undefined,{...binding,signal})});
 }catch(error){if(session===startingSession)closeWorkspaceOnAuth(error);}
}
function confirmPrivateSignOut(count){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.className='v727-signout no-print';
  dialog.setAttribute('aria-labelledby','v727SignOutHeading');
  dialog.innerHTML=`<form method="dialog"><h2 id="v727SignOutHeading">Unsynced Projects edits</h2>
   <p>${count===1?'One change is':count+' changes are'} waiting to sync from this device.</p>
   <p class="v727-signout-status" role="status"></p><div>
   <button class="btn primary" type="button" data-sync>Sync now</button>
   <button class="btn ghost" value="discard">Discard and sign out</button>
   <button class="btn ghost" value="cancel" autofocus>Stay signed in</button></div></form>`;
  const sync=dialog.querySelector('[data-sync]');
  sync.onclick=async()=>{
   sync.disabled=true;
   const status=dialog.querySelector('[role=status]');
   status.textContent='Syncing Projects…';
   try{
    const api=global.hdgPersonalWorkspace;
    await api.sync();
    if(!(await api.pendingCount(workspaceBinding()))){dialog.close('synced');return;}
    status.textContent='Some edits still need to sync. Stay signed in to try again.';
   }catch(_){status.textContent='Could not sync Projects. Stay signed in to try again.';}
   finally{sync.disabled=false;}
  };
  dialog.addEventListener('close',()=>{
   const proceed=['discard','synced'].includes(dialog.returnValue);
   dialog.remove();
   resolve(proceed);
  },{once:true});
  document.body.append(dialog);
  dialog.showModal();
 });
}
let signOutAttempt=null,signingOut=false;
function signOut(){
 if(signOutAttempt)return signOutAttempt;
 signOutAttempt=(async()=>{
  const api=global.hdgPersonalWorkspace;
  let count;
  try{count=await api.pendingCount(workspaceBinding());}
  catch(_){
   if(!confirm('Projects edits could not be checked. Discard local Projects edits and sign out?'))return;
  }
  if(count&&!(await confirmPrivateSignOut(count)))return;
  signingOut=true;
  ready=false;
  try{await wipePersonalWorkspace();}
  catch(_){
   signingOut=false;
   showStatus('Projects could not be cleared from this device. Try signing out again.','auth');
   return;
  }
  try{if(queue.snapshot())await preserveConflict();}catch(_){}
  let timer;
  try{
   await Promise.race([
    request('/auth/v1/logout?scope=local',{},true,false),
    new Promise(resolve=>{timer=setTimeout(resolve,2500);})
   ]);
  }catch(_){}
  finally{
   clearTimeout(timer);
   setSession(null);
   location.replace(location.pathname+location.search);
  }
 })().finally(()=>{
  signOutAttempt=null;
  const toolbar=el('hdgToolbarSignOut');
  if(toolbar&&!signingOut)toolbar.disabled=false;
 });
 return signOutAttempt;
}
