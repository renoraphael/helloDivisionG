/* v686 (owner request 8 December 2026), Bali Speakers Club deck:
   - a title slide opens each session: Prepared Speech, Table Topics, Speech Evaluation, General Evaluation;
   - the General Evaluation session has one slide per speaker (Table Topics Evaluator when there is one,
     Grammarian, Ah-Counter, Timer, then the General Evaluator), in the agenda's order, instead of one grid;
   - the next-theme reveal comes after the whole Club Business session (after "Interested to join?");
   - the Hall of Fame title slide is not secret (it shows only the words "Hall of Fame").
   The renderer (v469) draws the new layouts; the agenda QR moved to the bottom right and is twice as big. */
(function(){
'use strict';
const prev=window.agendaPresentationSlides;
if(typeof prev!=='function'||prev.__v686)return;
const STORE='hdg_hidden_slides_v481';
const load=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){return {};}};
function person(record,k){try{const v=agendaPresentationPerson(record.roles?.[k],record);return v&&!/^unassigned$/i.test(v)?v:'';}catch(_){return '';}}
function bsc(deck,record){
 const hid=load()[record.id]||{},tone='bsc';
 const mk=(s,key,hiddenByDefault)=>Object.assign({tone},s,{v481key:key,defaultHidden:!!hiddenByDefault,hiddenV481:Object.prototype.hasOwnProperty.call(hid,key)?!!hid[key]:!!hiddenByDefault});
 let out=deck.filter(s=>!['section-prepared','section-evaluation','ge-report'].includes(s.v481key));
 const at=key=>out.findIndex(s=>s.v481key===key);
 const firstOf=test=>out.findIndex(test);
 const insert=(i,...items)=>{if(i<0)i=out.length;out.splice(i,0,...items);};
 const speakers=out.filter(s=>/^speaker-\d+$/.test(s.v481key||'')).length;
 const ttm=person(record,'ttm'),ge=person(record,'ge');
 /* Prepared Speech: before the first speaker (or the Prepared timer report when no speaker is set). */
 let i=firstOf(s=>/^speaker-\d+$/.test(s.v481key||''));if(i<0)i=at('timer-prepared');
 insert(i,mk({layout:'session-title',type:'session',eyebrow:'Session',title:'Prepared Speech',subtitle:speakers?`${speakers} prepared speaker${speakers===1?'':'s'}`:''},'session-prepared'));
 /* Table Topics */
 i=firstOf(s=>s.layout==='table-topics');if(i<0)i=at('timer-topics');
 insert(i,mk({layout:'session-title',type:'session',eyebrow:'Session',title:'Table Topics',subtitle:ttm?`with Table Topics Master ${ttm}`:''},'session-topics'));
 /* Speech Evaluation */
 i=at('speech-eval');if(i<0)i=at('timer-evaluation');
 const evaluators=new Set((record.speakers||[]).map(s=>{try{return agendaPresentationPerson(s.evaluator,record);}catch(_){return '';}}).filter(Boolean)).size;
 insert(i,mk({layout:'session-title',type:'session',eyebrow:'Session',title:'Speech Evaluation',subtitle:evaluators?`${evaluators} evaluator${evaluators===1?'':'s'}`:''},'session-evaluation'));
 /* General Evaluation: title, then each speaker in the agenda's order. */
 const roles=[];
 let tte='';try{tte=agendaHasTteV407(record)?person(record,'tableTopicsEvaluator'):'';}catch(_){}
 if(tte)roles.push(['tte','Table Topics Evaluator’s Report',tte]);
 [['grammarian','Grammarian’s Report'],['ahCounter','Ah-Counter’s Report'],['timer','Timer’s Report']].forEach(([k,l])=>{const p=person(record,k);if(p)roles.push([k,l,p]);});
 roles.push(['ge','General Evaluator’s Report',ge||'General Evaluator']);
 const geSlides=[mk({layout:'session-title',type:'session',eyebrow:'Session',title:'General Evaluation',subtitle:ge?`led by General Evaluator ${ge}`:''},'session-ge')]
  .concat(roles.map(([k,l,p],n)=>mk({layout:'ge-role',type:'general evaluation',eyebrow:`General Evaluation · ${n+1} of ${roles.length}`,title:p,subtitle:l},'ge-role-'+k)));
 i=at('vote');insert(i<0?at('club-business'):i+1,...geSlides);
 /* Next theme reveal after the Club Business session. */
 i=at('next-theme-result');
 if(i>=0){const [reveal]=out.splice(i,1);let end=-1;['club-business','membership','pathways','join'].forEach(k=>{end=Math.max(end,at(k));});insert(end<0?i:end+1,reveal);}
 /* Hall of Fame title is not secret. */
 out=out.map(s=>s.v481key==='hall'?Object.assign({},s,{secret:false}):s);
 return out;
}
const next=function(record,key){
 const deck=prev.apply(this,arguments);
 if(key!=='bsc'||!record||!Array.isArray(deck))return deck;
 try{return bsc(deck,record);}catch(e){console.error('v686 BSC sessions',e);return deck;}
};
next.__v686=true;window.agendaPresentationSlides=next;
})();
