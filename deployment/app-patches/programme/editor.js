function programmeSheet(d,refresh){
 peopleList();
 const el=s=>d.querySelector(s),shell=el('form');
 shell.id='programmeFields';
 const message=el('.v663-msg');
 el('.v663-tabs').after(message);
 d.querySelectorAll('.v663-sec>h3').forEach(h=>{
  const t=h.textContent;
  h.dataset.ic=/time|date|schedule/i.test(t)?'cal':/team|attendance|registration|lead/i.test(t)?'people':/venue|location|where/i.test(t)?'pin':/result/i.test(t)?'chart':/readiness/i.test(t)?'check':'report';
 });
 d.hidden=false;d.__isOpen=true;
 refresh();armDirty(d);refresh();
 const read=()=>snapshot(d).split(/[\u0001\u0002]/);
 const start=read();
 const changes=()=>read().reduce((n,x,i)=>n+(x!==start[i]),0);
 const close=d.close;
 d.close=()=>hdSheet.close(true);
 const clean=()=>{
  d.close=close;d.__dirty=null;
  $i('hdSheet').querySelector('[data-hds=save]').disabled=false;
  el('.v663-foot').prepend(message);
  d.classList.remove('hds-form');
  d.removeEventListener('click',sync);d.removeEventListener('input',sync);d.removeEventListener('change',sync);observer.disconnect();
  close();
 };
 function sync(){
  if(hdSheet.form()!==d)return;
  d.querySelectorAll('.v663-check').forEach(b=>{
   b.setAttribute('role','switch');b.setAttribute('aria-checked',b.getAttribute('aria-pressed'));
  });
  const dlg=$i('hdSheet');
  dlg.querySelector('[data-hds=save]').disabled=!changes();
  dlg.dispatchEvent(new Event('input'));
 }
 const observer=new MutationObserver(sync);
 if(!hdSheet.open({form:d,changeCount:changes,eyebrow:el('.v663-kicker').textContent,
   title:el('.v663-title').textContent,sub:el('.v663-sub').textContent,saveLabel:'Save',
   del:el('.v663-del').hidden?null:()=>d.__onDelete?.(),delLabel:'Delete '+el('.v663-title').textContent,closed:clean})){
  clean();return;
 }
 const dlg=$i('hdSheet');
 dlg.querySelector('[data-hds=save]').setAttribute('form',shell.id);
 d.addEventListener('click',sync);d.addEventListener('input',sync);d.addEventListener('change',sync);
 observer.observe(d,{attributes:true,subtree:true,attributeFilter:['aria-pressed','disabled','aria-selected','aria-invalid']});
 sync();
}
