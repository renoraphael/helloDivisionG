/* v730: the by-hand form. Scores are picked from the forms' fixed words; a stored value that is not among them is kept as is. */
function v730SetScore(id,value){
 const select=document.getElementById(id);if(!select)return;
 select.querySelectorAll('option[data-stored]').forEach(o=>o.remove());
 const text=String(value||'');
 if(text&&![...select.options].some(o=>o.value===text)){const o=new Option(text,text);o.dataset.stored='1';select.add(o);}
 select.value=text;
}
function v730FormState(editing){
 const title=document.getElementById('v730FormTitle');
 if(title)title.textContent=editing?'Editing a visit report':'Add a report by hand';
 const more=document.getElementById('v730FormMore');
 if(more)more.open=editing&&[...more.querySelectorAll('textarea')].some(t=>t.value.trim());
}
