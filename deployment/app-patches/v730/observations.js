/* v730 part 8: a visit note written as "Item: Rating — comment. Item: Rating." is shown one row per item.
   The iPhone app follows the same rules. Nothing is dropped, reordered or invented; the raw field stays one tap away. */
const v730Phrases=()=>Object.keys(V730_RATING).sort((a,b)=>b.length-a.length);
function v730Entry(part){
 const head=part.match(/^([^.:]{2,60}):\s+/);
 if(!head)return {label:'',ratingText:'',separator:'',comment:part,level:0,word:''};
 const label=head[1],rest=part.slice(head[0].length);
 for(const phrase of v730Phrases()){
  const found=rest.match(new RegExp('^'+phrase.replace(/ /g,'\\s+').replace(/expectations$/,'expectations?')+'(?![A-Za-z])','i'));
  if(!found)continue;
  const after=rest.slice(found[0].length),separator=after.match(/^\s*(?:—|–|-(?=\s)|[.,;:](?=\s|$))?\s*/)[0];
  return {label,ratingText:found[0],separator,comment:after.slice(separator.length),level:V730_RATING[phrase],word:V730_SHORT[phrase]};
 }
 return {label,ratingText:'',separator:'',comment:rest,level:0,word:''};
}
/* Null unless at least two items carry a known rating. */
function v730Entries(text){
 const parts=String(text||'').trim().split(/(?<=\.)\s+(?=[A-Z][^.:]{2,60}:\s)/).filter(Boolean);
 const entries=parts.map(v730Entry);
 return entries.filter(e=>e.label&&e.level).length>=2?entries:null;
}
function v730EntryRows(entries,show){
 const tally=[...new Set(entries.filter(e=>e.level).sort((a,b)=>b.level-a.level).map(e=>e.word))].map(word=>`${entries.filter(e=>e.word===word).length} ${word}`).join(' · ');
 return `<div class="v730-tally">${esc(tally)}</div><div class="v730-items">${entries.map(e=>`<div class="v730-item${e.level===1?' low':''}">${e.label?`<div class="v730-item-head"><span class="v730-item-label">${esc(e.label)}</span>${e.level?`<span class="v730-pill t-${['low','mid','high','top'][e.level-1]}">${esc(e.word)}</span>`:''}</div>`:''}${e.comment.trim()?`<div class="v730-item-text">${esc(show(e.comment.trim()))}</div>`:''}</div>`).join('')}</div>`;
}
