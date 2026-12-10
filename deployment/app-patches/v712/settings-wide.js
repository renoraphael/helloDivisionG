/* v712: shorter copy on the three theme cards. Layout is in settings-wide.css. */
(function(){
'use strict';
if(window.__hdgV712)return;window.__hdgV712=true;
const COPY={classic:['Division G blue',"Division G's own colours"],ti:['Loyal Blue','Official Toastmasters blue'],maroon:['True Maroon','Official Toastmasters maroon']};
function run(){
 document.querySelectorAll('#settings .v622-choice').forEach(c=>{
  const input=c.querySelector('input'),t=input&&COPY[input.value];if(!t)return;
  const name=c.querySelector('strong'),hint=c.querySelector('small');
  if(name&&name.textContent!==t[0])name.textContent=t[0];
  if(hint&&hint.textContent!==t[1])hint.textContent=t[1];
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(run,0));else run();
window.addEventListener('hashchange',()=>setTimeout(run,60));
})();
