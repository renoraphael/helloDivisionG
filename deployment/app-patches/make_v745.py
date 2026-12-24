"""Build v745 from a verified v744 file: the Meeting tools Timer gets a results board (one row per timed person, grouped, with range, recorded time, status pill and a window bar) and a full-screen Timer's report.
Same data model: it reads the existing timerLog. Works on the offline, community and member files (the member build already has Meeting tools).
Usage: python3 make_v745.py <verified v744 file> <private output path>"""
import argparse, re
from hashlib import sha256
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
here = Path(__file__).resolve().parent
data = args.source.read_bytes()
if args.source.resolve() == args.output.resolve() or args.output.resolve().is_relative_to(root / 'docs'):
    parser.error('Use a separate private output path')
KNOWN = ('65de26002d02', '604dee8a3898', '5f9213a23de6')  # offline, community, member (v744)
if not sha256(data).hexdigest().startswith(KNOWN):
    parser.error('Expected a verified v744 build')
html = data.decode()

def swap(old, new):
    global html
    assert html.count(old) == 1, (html.count(old), old[:100])
    html = html.replace(old, new)

# 1. The board sits directly under the timer controls, above manual entry (it used to be a 6-row log under the form)
swap('</form><div id="meetingTimerLog" class="meeting-timer-log"></div>', '</form>')
swap('<form id="meetingTimerManualForm"', '<div id="meetingTimerLog" class="meeting-timer-log v745-board"></div><form id="meetingTimerManualForm"')

# 2. Board renderer (replaces the log renderer inside the smart-timer scope, so it shares its helpers)
a = html.index("  renderMeetingTimerLog=function(record){\n    const el=$('meetingTimerLog');if(!el)return;const rows=agendaMeetingToolData(record,false)?.timerLog||[];\n    el.innerHTML=rows.length?rows.slice(0,8)")
endm = "automatically feed Ballot Counter.</div>';\n  };"
b = html.index(endm, a) + len(endm)
assert html.count("renderMeetingTimerLog=function(record){\n    const el=$('meetingTimerLog');if(!el)return;const rows=agendaMeetingToolData(record,false)?.timerLog||[];\n    el.innerHTML=rows.length?rows.slice(0,8)") == 1
board = r"""  /* v745: timer results board. Reads the existing timerLog; scheduled people come from smartTimerItems. */
  const V745_GROUPS=[['prepared','Prepared speeches'],['evaluation','Evaluations'],['topics','Table Topics'],['other','Other']];
  let v745Rows=[],v745Sel='';
  const v745T=s=>{s=Math.max(0,Math.round(Number(s)||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  const v745Mins=s=>String(Math.round(s/6)/10).replace(/\.0$/,'');
  function v745Row(cat,item,log){
    const green=Number(log?.green)||item.green,red=Number(log?.red)||item.red;
    const q0=smartTimerQualification(cat,Number(log?.seconds)||0,green,red);
    const min=Number(log?.qualificationMin)>=0&&log&&log.qualificationMin!==undefined?Number(log.qualificationMin):q0.min,max=log&&Number(log.qualificationMax)>0?Number(log.qualificationMax):q0.max;
    let state='none',seconds=null;
    if(log){seconds=Number(log.seconds)||0;const ok=typeof log.qualified==='boolean'?log.qualified:(seconds>=min&&seconds<=max);state=ok?'ok':(seconds<min?'short':'over');}
    const start=0,end=max+30,span=Math.max(1,end-start),at=s=>Math.max(0,Math.min(100,(s-start)/span*100));
    return {category:cat,item,name:item.name,label:item.detail||'',range:`${v745Mins(item.green)}–${v745Mins(item.red)} min`,seconds,state,
      fill:seconds===null?0:at(seconds),tickMin:at(min),tickMax:at(max)};
  }
  function v745Collect(record){
    const logs=agendaMeetingToolData(record,false)?.timerLog||[],used=new Set(),rows=[];
    V745_GROUPS.forEach(([cat])=>{smartTimerItems(record,cat).forEach(item=>{const log=smartTimerLatestLog(record,item);if(cat==='other'&&!log)return;if(log)used.add(log.id);rows.push(v745Row(cat,item,log));});});
    const seen=new Set();
    logs.forEach(log=>{
      if(used.has(log.id))return;const cat=['prepared','evaluation','topics'].includes(log.category)?log.category:'other',key=cat+'|'+normalized(log.person||'');
      if(seen.has(key)||rows.some(r=>r.category===cat&&normalized(r.name)===normalized(log.person||'')))return;seen.add(key);
      rows.push(v745Row(cat,{id:'adhoc:'+key,category:cat,candidateId:log.candidateId||'',name:log.person||'Unnamed',detail:log.preset&&log.preset!=='Manual time'?log.preset:'Not on the agenda',green:Number(log.green)||300,yellow:Number(log.yellow)||360,red:Number(log.red)||420,adhoc:true},log));
    });
    return rows;
  }
  const V745_LABEL={ok:'Qualified',short:'Too short',over:'Over time',none:'Not timed'};
  function v745RowHTML(r,i,clickable){
    return `<div class="v745-row st-${r.state}${clickable&&v745Sel===r.item.id?' sel':''}"${clickable?` role="button" tabindex="0" onclick="v745BoardPick(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();v745BoardPick(${i})}"`:''} data-state="${r.state}"><div class="v745-name"><strong>${esc(r.name)}</strong><small class="v745-sub">${esc([r.label,r.range].filter(Boolean).join(' · '))}</small></div><div class="v745-label" title="${esc(r.label)}">${esc(r.label)}</div><div class="v745-range">${esc(r.range)}</div><div class="v745-time">${r.seconds===null?'–':v745T(r.seconds)}</div><span class="v745-pill">${V745_LABEL[r.state]}</span><div class="v745-bar" aria-hidden="true"><i style="width:${r.fill.toFixed(1)}%"></i><b style="left:${r.tickMin.toFixed(1)}%"></b><b style="left:${r.tickMax.toFixed(1)}%"></b></div></div>`;
  }
  function v745Chips(rows){
    const n=s=>rows.filter(r=>r.state===s).length,timed=rows.filter(r=>r.state!=='none').length;
    return `<span class="v745-chip">${timed} of ${rows.length} timed</span><span class="v745-chip ok">${n('ok')} qualified</span>${n('short')?`<span class="v745-chip short">${n('short')} too short</span>`:''}${n('over')?`<span class="v745-chip over">${n('over')} over time</span>`:''}`;
  }
  function v745Groups(rows,clickable){
    return V745_GROUPS.map(([cat,title])=>{const part=rows.map((r,i)=>[r,i]).filter(([r])=>r.category===cat);return part.length?`<div class="v745-gh">${esc(title)}</div>${part.map(([r,i])=>v745RowHTML(r,i,clickable)).join('')}`:'';}).join('');
  }
  renderMeetingTimerLog=function(record){
    const el=$('meetingTimerLog');
    v745Rows=record?v745Collect(record):[];
    if(el){el.innerHTML=v745Rows.length?`<div class="v745-head"><div class="v745-chips">${v745Chips(v745Rows)}</div><button class="btn ghost" type="button" onclick="v745TimerReport()">Timer’s report</button></div>${v745Groups(v745Rows,true)}`:'<div class="v745-empty">People from the agenda will appear here, ready to be timed.</div>';}
    if($('v745-report'))v745PaintReport(record);
  };
  window.v745BoardPick=function(i){
    const r=v745Rows[i],record=communityAgendaCurrentRecord();if(!r||!record)return;
    smartTimerSetCategory(r.category);
    if(r.item.adhoc&&r.category==='topics'){const inp=$('smartTimerTopicName');if(inp)inp.value=r.name;smartTimerTopicNameChanged(r.name);}
    else smartTimerApplyItem(r.item,record);
    v745Sel=r.item.id;renderMeetingTimerLog(record);
    const t=$('meetingTimerManualTime');if(t){try{t.scrollIntoView({block:'nearest',behavior:'smooth'});t.focus({preventScroll:true});}catch(_){}}
  };
  /* Timer's report: full screen, large type, for reading aloud. Keeps the screen awake while it is open. */
  let v745Lock=null;
  async function v745Wake(on){try{if(on&&'wakeLock' in navigator&&!v745Lock&&document.visibilityState==='visible'){v745Lock=await navigator.wakeLock.request('screen');v745Lock.addEventListener('release',()=>{v745Lock=null;});}else if(!on&&v745Lock){const l=v745Lock;v745Lock=null;await l.release();}}catch(_){}}
  function v745PaintReport(record){
    const o=$('v745-report');if(!o||!record)return;
    const rows=v745Collect(record);
    o.querySelector('.v745-body').innerHTML=`<div class="v745-rh"><div><h2>Timer’s report</h2><div class="v745-sub">${esc(record.clubName||'')}${record.date?' · '+esc(record.date):''}</div></div><div class="v745-chips">${v745Chips(rows)}</div></div>${v745Groups(rows,false)}`;
  }
  window.v745TimerReport=function(){
    const record=communityAgendaCurrentRecord();if(!record)return;
    let o=$('v745-report');if(o)o.remove();
    o=document.createElement('div');o.id='v745-report';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Timer’s report');
    o.innerHTML='<button type="button" class="v745-x" onclick="v745CloseReport()">Close</button><div class="v745-body"></div>';
    document.body.appendChild(o);v745PaintReport(record);
    try{const rq=o.requestFullscreen||o.webkitRequestFullscreen;const p=rq?.call(o);p?.catch?.(()=>{});}catch(_){}
    v745Wake(true);
  };
  window.v745CloseReport=function(){
    const o=$('v745-report');if(o)o.remove();v745Wake(false);
    if((document.fullscreenElement||document.webkitFullscreenElement)){try{const ex=document.exitFullscreen||document.webkitExitFullscreen;const p=ex?.call(document);p?.catch?.(()=>{});}catch(_){}}
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('v745-report'))window.v745CloseReport();});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&$('v745-report')&&!window.__v745Opening)window.v745CloseReport();});"""
html = html[:a] + board + html[b:]

# 3. Styles, then the version label
close = html.rfind('</body>')
assert close > 0
html = html[:close] + '<style id="v745-board-style">\n' + (here / 'v745' / 'board.css').read_text() + '</style>\n' + html[close:]
for name in ('Hello Division G! v744', 'v744-community', 'v744-member'):
    html = re.sub(re.escape(name) + r'(?![-\w])', name.replace('v744', 'v745'), html)
args.output.write_text(html)
print(args.output, sha256(args.output.read_bytes()).hexdigest())
