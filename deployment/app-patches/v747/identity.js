 /* ---- v748: who the page says you are. The Director's name and title are shown only to the Director's own account. ---- */
 let viewer=null,viewerSig='';
 const firstWord=s=>String(s||'').trim().split(/\s+/)[0]||'';
 function refreshViewer(){
  if(!live||isMemberBuild())return false;
  const r=liveIdentity(),nv=(r.matched&&!r.team)?null:{id:r.id,name:r.name,first:r.first,role:r.role,avatar:(r.first||r.name||'?').charAt(0).toUpperCase()||'?'};
  const sig=JSON.stringify(nv),changed=sig!==viewerSig;viewer=nv;viewerSig=sig;return changed;
 }
 /* the dashboard user the page works with keeps its view and id; only the display fields are the signed-in person's */
 if(live)window.dashboardUserCatalog=function(){
  const out=baseCatalog.apply(this,arguments);
  if(viewer&&out[viewer.id])out[viewer.id]=Object.assign({},out[viewer.id],{name:viewer.name,shortName:viewer.first,label:viewer.role,avatar:viewer.avatar});
  return out;
 };
 let overviewOrig=null;
 function paintOverview(r){
  const bar=document.querySelector('#overview .dvd-greeting-bar');if(!bar)return;
  const h=bar.querySelector('h2'),sp=bar.querySelector('.dvd-greeting-identity span'),st=bar.querySelector('.dvd-greeting-identity strong');
  if(!overviewOrig)overviewOrig=[h&&h.textContent,sp&&sp.textContent,st&&st.textContent];
  if(!viewer){if(h)h.textContent=overviewOrig[0];if(sp)sp.textContent=overviewOrig[1];if(st)st.textContent=overviewOrig[2];return;}
  if(h)h.textContent='Hello'+(r.first?' '+r.first:'')+'!';
  if(sp)sp.textContent=String(r.role||'Leader').toUpperCase();
  if(st)st.textContent=r.first?r.name:'';
 }
