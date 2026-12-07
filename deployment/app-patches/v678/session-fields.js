const tliDateDisplay = new Intl.DateTimeFormat('en-GB', {
  dateStyle:'full', timeZone:'UTC'
});
const tliMonthDisplay = new Intl.DateTimeFormat('en-GB', {
  month:'long', year:'numeric', timeZone:'UTC'
});

function tliDateValue(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
  const date=new Date(value+'T00:00:00Z');
  return !Number.isNaN(+date)&&date.toISOString().slice(0,10)===value?value:'';
}

function tliTimeValue(value){
  const match=value.trim().match(/^(\d{1,2})(?::(\d{1,2})|(\d{2}))?\s*(am|pm)?$/i);
  if(!match)return '';
  const period=match[4]?.toLowerCase();
  let hours=Number(match[1]);
  const minutes=Number(match[2]||match[3]||0);
  if(minutes>59 || (period ? hours<1||hours>12 : hours>23))return '';
  if(period)hours=(hours%12)+(period==='pm'?12:0);
  return [hours,minutes].map(n=>String(n).padStart(2,'0')).join(':');
}

function tliDateField(value){
  const date=tliDateValue(value||'');
  return `<div class="v663-f wide"><label for="v663TDate">Date</label>
   <div class="tli-date-row"><input id="v663TDate" type="text" placeholder="YYYY-MM-DD" value="${H(date)}" autocomplete="off">
    <button type="button" class="btn ghost tli-calendar-toggle" aria-label="Open calendar" aria-expanded="false" aria-controls="tli-date-calendar">${iconSVG('calendar')}</button>
   </div>
   <div id="tli-date-calendar" class="tli-date-calendar" aria-label="Calendar" hidden></div>
  </div>`;
}

function bindTliCalendar(d){
  const field=d.querySelector('#v663TDate');
  const toggle=d.querySelector('.tli-calendar-toggle');
  const calendar=d.querySelector('#tli-date-calendar');
  const today=()=>{
    const now=new Date(),part=n=>String(n).padStart(2,'0');
    return `${now.getFullYear()}-${part(now.getMonth()+1)}-${part(now.getDate())}`;
  };
  let month;
  const pick=(date)=>{
    field.value=date;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    close(true);
  };
  function close(restoreFocus){
    calendar.hidden=true;
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Open calendar');
    if(restoreFocus)toggle.focus();
  }
  function render(){
    const iso=month.toISOString().slice(0,7);
    const start=month.getUTCDay();
    const next=new Date(month);
    next.setUTCMonth(month.getUTCMonth()+1);
    next.setUTCDate(0);
    const selected=tliDateValue(field.value);
    const current=today();
    calendar.innerHTML=`
     <div class="tli-calendar-month">
      <button type="button" data-month="-1" aria-label="Previous month">‹</button>
      <strong aria-live="polite">${H(tliMonthDisplay.format(month))}</strong>
      <button type="button" data-month="1" aria-label="Next month">›</button>
     </div>
     <div class="tli-calendar-days">
      ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=>`<span>${day}</span>`).join('')}
      ${'<span aria-hidden="true"></span>'.repeat(start)}
      ${Array.from({length:next.getUTCDate()},(_,i)=>{
        const day=i+1, date=`${iso}-${String(day).padStart(2,'0')}`;
        return `<button type="button" data-date="${date}" aria-label="${H(tliDateDisplay.format(new Date(date+'T00:00:00Z')))}" aria-pressed="${selected===date}"${current===date?' aria-current="date"':''}>${day}</button>`;
      }).join('')}
     </div>
     <div class="tli-calendar-actions">
      <button type="button" class="btn ghost" data-date="${current}">Today</button>
      <button type="button" class="btn ghost" data-date="">Clear</button>
     </div>`;
  }
  toggle.addEventListener('click',()=>{
    if(!calendar.hidden){close(false);return;}
    month=new Date((tliDateValue(field.value)||today()).slice(0,7)+'-01T00:00:00Z');
    render();
    calendar.hidden=false;
    toggle.setAttribute('aria-expanded','true');
    toggle.setAttribute('aria-label','Close calendar');
    (calendar.querySelector('button[aria-pressed="true"]')||calendar.querySelector('[data-date]'))?.focus();
  });
  calendar.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-date')){pick(button.dataset.date);return;}
    const shift=Number(button.dataset.month);
    if(!shift)return;
    month.setUTCMonth(month.getUTCMonth()+shift);
    render();
    calendar.querySelector(`[data-month="${shift}"]`).focus();
  });
  calendar.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}
  });
}

function tliCityField(value){
  return `<div class="v663-f wide tli-city-field"><label for="v663TCity">City</label>
    <input id="v663TCity" type="text" value="${H(value)}" placeholder="Start typing a city" autocomplete="off"
     role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="tli-city-options">
    <div id="tli-city-options" role="listbox" aria-label="City suggestions" hidden></div>
  </div>`;
}

function tliCityMatches(query, localities){
  const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
  const needle=key(query);
  if(!needle)return [];
  const candidates=new Map();
  for(const [city,region] of Object.entries(tliDistrictLocalities))candidates.set(key(city),{city,region,district:true});
  for(const raw of localities){
    const city=String(raw||'').trim();
    if(city&&!candidates.has(key(city)))candidates.set(key(city),{city,region:'',district:false});
  }
  return [...candidates.values()].filter(x=>key(x.city).includes(needle)).sort((a,b)=>
    Number(b.district)-Number(a.district) ||
    Number(key(b.city).startsWith(needle))-Number(key(a.city).startsWith(needle)) ||
    a.city.localeCompare(b.city)
  ).slice(0,8);
}

function bindTliCity(d){
  const input=d.querySelector('#v663TCity'), list=d.querySelector('#tli-city-options');
  const savedCities=[...(db.clubs||[]),...(db.tlis||[])].map(x=>x.city);
  let matches=[], active=-1;
  function mark(index){
    active=index;
    list.querySelectorAll('[role=option]').forEach((option,i)=>option.setAttribute('aria-selected',String(i===active)));
    if(active>=0){
      const option=list.children[active];
      input.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest'});
    }else input.removeAttribute('aria-activedescendant');
  }
  function close(){
    mark(-1);
    list.hidden=true;
    input.setAttribute('aria-expanded','false');
  }
  function refresh(){
    matches=tliCityMatches(input.value,savedCities);
    list.innerHTML=matches.map(({city,region,district},i)=>
      `<div id="tli-city-option-${i}" role="option" aria-selected="false" data-index="${i}">
        <span>${H(city)}</span><small>${H([region,district?'District 87':''].filter(Boolean).join(' · '))}</small>
      </div>`).join('');
    mark(-1);
    list.hidden=!matches.length;
    input.setAttribute('aria-expanded',String(!list.hidden));
  }
  function choose(index){
    if(!matches[index])return;
    input.value=matches[index].city;
    close();
    input.focus();
  }
  input.addEventListener('input',refresh);
  input.addEventListener('blur',close);
  list.addEventListener('pointerdown',e=>e.preventDefault());
  list.addEventListener('click',e=>{
    const option=e.target.closest('[data-index]');
    if(option)choose(Number(option.dataset.index));
  });
  input.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if(list.hidden)refresh();
      if(!matches.length)return;
      e.preventDefault();
      const delta=e.key==='ArrowDown'?1:-1;
      mark(active<0?(delta===1?0:matches.length-1):(active+delta+matches.length)%matches.length);
    }else if(e.key==='Enter'&&!list.hidden&&active>=0){
      e.preventDefault();
      choose(active);
    }else if(e.key==='Escape'&&!list.hidden){
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
}
