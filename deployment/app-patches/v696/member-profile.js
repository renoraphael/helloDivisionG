/* v695 (owner request 9 December 2026): the member profile reads like the club profile and the iPhone app:
   a club-coloured avatar, a row of four status tiles (renewal, member since, club, Pathway), section icons
   instead of repeated eyebrow labels, icons and colours on every fact, and email / phone you can tap.
   The profile markup is unchanged; it is decorated after showMemberDetail draws it. */
(function(){
'use strict';
if(window.__hdgV695)return;window.__hdgV695=true;
const H=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const G=n=>{try{const f=window[n];return typeof f==='function'?f:null;}catch(_){return null;}};
const fn=(n,...a)=>{const f=G(n);try{return f?f(...a):undefined;}catch(_){return undefined;}};
const D=()=>{try{return typeof db!=='undefined'&&db?db:null;}catch(_){return null;}};
const norm=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
const low=v=>String(v||'').trim().toLowerCase();
const TONE={green:'#4fcc97',gold:'#f2b94b',red:'#ff8f84',cyan:'#5ac8fa',blue:'#8fbcff',violet:'#c4a2ff',grey:'#a9b9ce'};
const P={
 renew:'<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3h3M4 13a8 8 0 0 0 14.6 4.5M20 20v-3h-3"/>',
 since:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 club:'<path d="M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2"/>',
 path:'<path d="M5 20c0-6 14-4 14-10a4 4 0 0 0-8 0"/><circle cx="5" cy="20" r="1.5"/><path d="M11 10l2-2M11 10l2 2"/>',
 tag:'<path d="M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5z"/><circle cx="8" cy="8.5" r="1.5"/>',
 badge:'<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
 id:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
 phone:'<path d="M5 4h3.5l1.8 4.4-2.3 1.4a11 11 0 0 0 6.2 6.2l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>',
 pin:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
 note:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h5"/>',
 star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/>'};
const ic=(k,t)=>`<i class="v695-ic" style="--tone:${TONE[t]||TONE.blue}" aria-hidden="true"><svg viewBox="0 0 24 24">${P[k]||P.star}</svg></i>`;
const month=v=>fn('compactMonthYear',v)||'—';
function clubOf(no){const d=D();return d?(d.clubs||[]).find(c=>norm(c.number)===norm(no))||null:null;}
function brand(c){const p=c?fn('publicClubProfile',c):null;return (p&&p.calendarBrand&&p.calendarBrand.fill)||'';}
function rowsFor(key){const d=D();if(!d)return [];const all=d.memberRecords||[];const me=all.find(x=>x.key===key);if(!me)return [];
 return me.memberId?all.filter(x=>x.memberId&&norm(x.memberId)===norm(me.memberId)):[me];}
function renewal(rows){
 const act=rows.filter(r=>r.active!==false),best=(act.length?act:rows).map(r=>String(r.renewThrough||'').slice(0,10)).sort().pop()||'';
 if(!act.length)return {t:'red',v:'Lapsed',s:best?`Last paid through ${month(best)}`:'No current membership'};
 if(best>='2027-09')return {t:'green',v:`Paid to ${month(best)}`,s:'April renewal done'};
 if(best>='2027-03')return {t:'green',v:`Paid to ${month(best)}`,s:'Renews by 31 Mar 2027'};
 return {t:'gold',v:`Paid to ${month(best)}`,s:'Renewal due'};
}
function since(rows){const d=rows.map(r=>String(r.originalJoinDate||r.clubJoinDate||'').slice(0,10)).filter(Boolean).sort()[0];if(!d)return {v:'—',s:'Join date not recorded'};
 const y=+d.slice(0,4),yrs=Math.max(0,Math.floor((Date.now()-new Date(d))/31557600000));return {v:String(y),s:yrs<1?'Joined this year':`${yrs} year${yrs===1?'':'s'} in Toastmasters`};}
function roleOf(name,rows){
 for(const r of rows){const c=clubOf(r.clubNumber);if(!c)continue;const L=fn('clubLeadershipSummary',c)||[];
  const hit=L.find(x=>low(x.name)&&(low(x.name)===low(name)||low(x.name)===low(r.name)));if(hit)return (fn('roleLabel',hit.role)||hit.role)+(rows.length>1?` · ${c.name}`:'');}
 return '';
}
function tile(k,t,label,value,sub,extra){return `<div class="v695-tile" style="--tone:${TONE[t]||TONE.blue}">${extra||ic(k,t)}<div><span>${H(label)}</span><strong>${H(value)}</strong><small>${H(sub||'')}</small></div></div>`;}
function decorate(key){
 /* the body is redrawn on every open (also after an alias or Pathway change): decorate whenever the strip is missing */
 const body=document.getElementById('detailMemberBody');if(!body||body.querySelector('.v695-strip'))return;
 const rows=rowsFor(key);if(!rows.length)return;body.classList.add('v695');
 const act=rows.filter(r=>r.active!==false),main=(act[0]||rows[0]),c=clubOf(main.clubNumber),fill=brand(c);
 /* v696 (owner request 9 December 2026): Edit identity opened the same editor as the first club's Edit membership,
    so it goes; each membership card keeps its own Edit membership button. */
 const dup=body.querySelector('.member-profile-edit');if(dup)dup.remove();
 /* avatar in the club's colour */
 const av=body.querySelector('.member-profile-avatar');if(av&&fill)av.style.setProperty('--v695-club',fill);
 /* officer role pill */
 const name=(body.querySelector('.member-profile-name-line h3')||{}).textContent||main.name;
 const role=roleOf(name,act.length?act:rows),pills=body.querySelector('.member-profile-badges');
 if(role&&pills&&!pills.querySelector('.v695-role'))pills.insertAdjacentHTML('beforeend',`<span class="v695-role">${ic('star','cyan')}${H(role)}</span>`);
 /* four status tiles */
 const rn=renewal(rows),sn=since(rows);
 let path='',pathSub='Not recorded yet',badge='';
 /* the profile's own Pathway cards (the reader function is private to the profile script) */
 const cards=[...body.querySelectorAll('.member-pathway-card')],done=c=>c.classList.contains('is-completed');
 const pc=cards.find(c=>c.classList.contains('is-primary')&&!done(c))||cards.find(c=>!done(c))||cards[0];
 if(pc){const nm=pc.querySelector('.member-pathway-card-copy strong');path=String(nm?nm.textContent:'').trim().replace(/\s*\([A-Z]{2,4}\)$/,'');
  const open=cards.filter(c=>!done(c)).length;pathSub=done(pc)?'Completed':cards.length>1?`${open} ongoing · ${cards.length-open} completed`:'Ongoing';
  const img=pc.querySelector('img');if(img&&img.getAttribute('src'))badge=`<img class="v695-badge" src="${H(img.getAttribute('src'))}" alt="">`;}
 const clubName=c?c.name:(main.clubName||'—'),clubSub=[c&&c.area?'Area '+c.area:'',rows.length>1?`+${rows.length-1} more club${rows.length>2?'s':''}`:''].filter(Boolean).join(' · ');
 const clubIc=fill?`<i class="v695-ic v695-club-ic" style="--tone:${fill}" aria-hidden="true"><svg viewBox="0 0 24 24">${P.club}</svg></i>`:'';
 const strip=`<div class="v695-strip">${tile('renew',rn.t,'Membership',rn.v,rn.s)}${tile('since','violet','Member since',sn.v,sn.s)}${tile('club','blue','Club',clubName,clubSub,clubIc)}${tile('path',path?'cyan':'grey','Pathway',path||'None yet',pathSub,badge)}</div>`;
 const hero=body.querySelector('.member-profile-hero');if(hero&&!body.querySelector('.v695-strip'))hero.insertAdjacentHTML('afterend',strip);
 /* section icons */
 const SEC=[['member-alias-section','tag','violet'],['member-tm-identity-section','badge','gold'],['member-pathways-section','path','cyan'],['member-membership-section','people','green'],['member-contact-section','mail','blue'],['member-profile-notes','note','grey']];
 SEC.forEach(([cls,k,t])=>{const s=body.querySelector('.'+cls);if(!s)return;s.style.setProperty('--tone',TONE[t]);const h=s.querySelector('h4');if(h&&!h.querySelector('.v695-ic'))h.insertAdjacentHTML('afterbegin',ic(k,t));
  if(cls==='member-profile-notes'&&!s.querySelector('h4'))s.insertAdjacentHTML('afterbegin',`<h4>${ic(k,t)}Notes</h4>`);});
 /* facts with icons; empty values muted; email and phone tappable */
 const FACT={'credential':['badge','gold'],'member id':['id','blue'],'email':['mail','blue'],'phone':['phone','green'],'address':['pin','red'],'renew through':['cal','green'],'club join':['flag','violet'],'last seen':['eye','grey']};
 body.querySelectorAll('.member-tm-identity-grid>div,.member-profile-facts>div,.member-profile-membership-stat').forEach(el=>{
  const sp=el.querySelector('span'),st=el.querySelector('strong');if(!sp||!st||el.querySelector('.v695-ic'))return;const L=low(sp.textContent),f=FACT[L];
  let t=f?f[1]:'blue';
  if(L==='renew through'){const card=el.closest('.member-profile-membership-card');const past=card&&card.classList.contains('is-past');const v=low(st.textContent);t=past?'red':/sep 27|mar 28|sep 28/.test(v)?'green':/mar 27/.test(v)?'green':'gold';el.style.setProperty('--tone',TONE[t]);el.classList.add('v695-tinted');}
  el.insertAdjacentHTML('afterbegin',ic(f?f[0]:'star',t));el.classList.add('v695-fact');
  const v=st.textContent.trim();
  if(!v||v==='—'){st.textContent='Not recorded';st.classList.add('v695-empty');return;}
  if(L==='email'&&/@/.test(v))st.innerHTML=`<a href="mailto:${H(v)}">${H(v)}</a>`;
  if(L==='phone')st.innerHTML=`<a href="tel:${H(v.replace(/[^\d+]/g,''))}">${H(v)}</a>`;
 });
 body.querySelectorAll('.member-profile-membership-card').forEach(card=>{const nm=card.querySelector('.member-profile-membership-club strong');if(!nm||nm.querySelector('.v695-dot'))return;
  const no=(card.querySelector('.member-profile-membership-club small')||{}).textContent||'';const m=no.match(/#(\d+)/);const cc=m?clubOf(m[1]):null;const f=brand(cc);if(f)nm.insertAdjacentHTML('afterbegin',`<i class="v695-dot" style="background:${H(f)}"></i>`);});
 const empty=body.querySelector('.member-pathways-empty');if(empty&&!empty.querySelector('.v695-ic'))empty.insertAdjacentHTML('afterbegin',ic('path','cyan'));
}
function wrap(){
 const base=G('showMemberDetail');if(!base)return false;if(base.__v695)return true;
 const w=function(key){const r=base.apply(this,arguments);try{decorate(key);}catch(e){console.warn('v695 member profile',e);}return r;};
 w.__v695=true;window.showMemberDetail=w;try{showMemberDetail=w;}catch(_){}return true;
}
function start(n=0){if(!wrap()&&n<20)setTimeout(()=>start(n+1),1000);}
/* later scripts may replace showMemberDetail again: re-wrap */
setInterval(()=>{const f=G('showMemberDetail');if(f&&!f.__v695)wrap();},3000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>start(),{once:true});else start();
})();
