"""Apply count-checked v727 changes to the hash-pinned v726 inputs."""
import re


def swap(text, old, new, count=1):
    actual = text.count(old)
    assert actual == count, f'Expected {count} of {old[:95]!r}, found {actual}'
    return text.replace(old, new)


def block(text, start, end, replacement=''):
    first = text.index(start)
    last = text.index(end, first + len(start))
    return swap(text, text[first:last], replacement)


def inline(kind, name, source):
    assert f'</{kind}' not in source.lower()
    return f'<{kind} id="{name}">\n{source.strip()}\n</{kind}>\n'


def remove_tasks(html):
    start = html.index('      <details class="editor-disclosure tasks-editor no-print" id="taskEditorDisclosure">')
    end = html.index('</details>', start) + len('</details>')
    html = swap(html, html[start:end], '')
    html = swap(html, '<div class="field"><label>Type</label><select id="taskFilterType" onchange="renderTasks()"><option value="">All</option><option value="auto">Automatic</option><option value="manual">Manual</option></select></div>', '')
    html = swap(html, '<option value="completed">Completed</option><option value="">All</option>', '<option value="">All</option>')
    html = swap(html, 'Automatic priorities from the dashboard plus tasks you add yourself.', 'Automatic priorities from the dashboard.')
    html = swap(html, '<small>Manual tasks remain until you complete or delete them.</small>', '')
    html = swap(html, 'Automatic and manual actions', 'Generated reminders')
    html = block(html, 'function manualTasksForUser(', 'function autoTaskDismissal(')
    html = swap(html, '[...generatedTasksForUser(u).map(t=>withTaskDismissalState(t,u)),...manualTasksForUser(u)]', 'generatedTasksForUser(u).map(t=>withTaskDismissalState(t,u))')
    html = block(html, "  const type=$('taskFilterType')", "  const priority=$('taskFilterPriority')")
    html = swap(html, "  if(type&&t.type!==type)return false;\n", "")
    html = swap(html, "  if(status==='completed'&&(!t.completed||t.dismissed))return false;\n", "")
    html = block(html, "    ?`Automatic priorities for", "  const all=visibleTasksForUser", "    ?`Automatic priorities for ${u.area}.`\n    :'Automatic Division priorities.';\n\n")
    html = block(html, 'function taskAssigneeLabel(', 'let taskListView=')
    html = block(html, 'function manualTaskOriginMeta(', 'function taskCompactSummary(')
    html = block(html, "  const manual=t.type==='manual';", '  const dismissed=!!t.dismissed;')
    html = block(html, '      ${manual?`<button class="task-check', '\n    </div>',
                 '      <span class="task-auto-icon" title="Automatically generated">↻</span>')
    html = swap(html, '        <span class="task-chip ${t.type}">${t.type===\'auto\'?\'Automatic\':\'Manual\'}</span>',
                '        <span class="task-chip auto">Automatic</span>')
    html = swap(html, '        ${assignee}\n        ${origin}\n', '')
    html = block(html, '      ${manual&&allowDelete?', '\n    </div>')
    html = block(html, 'function saveManualTask(', 'function openTaskTarget(')
    # Remove legacy task input on import and before local storage or export.
    html = swap(html, 'tasks:Array.isArray(x.tasks)?x.tasks:[],', 'tasks:[],')
    html = swap(html, 'tasks:Array.isArray(data.database.tasks)?data.database.tasks:fallback.tasks,', 'tasks:[],')
    html = swap(html, 'db.database.tasks=Array.isArray(db.database.tasks)?db.database.tasks:[];',
                'db.database.tasks=[];\n  delete db.database.workspaceV614;')
    html = swap(html, '  // Generic brand asset only. Division-specific knowledge is handled separately as a legacy migration.',
                '  delete data.database.workspaceV614;\n  // Generic brand asset only. Division-specific knowledge is handled separately as a legacy migration.')
    return html


def adapter_changes(adapter, assets):
    adapter = swap(adapter, ' // Director workspace records belong outside the officer-readable shared snapshot.\n if(out.database)delete out.database.workspaceV614;',
                   ' if(out.database){delete out.database.workspaceV614;out.database.tasks=[];}')
    adapter = swap(adapter, "if(kind==='auth'){ready=false;", "if(kind==='auth'){void wipePersonalWorkspace().catch(()=>{});ready=false;")
    adapter = swap(adapter, 'async function request(path,body,authenticated=true,retry=true,method){',
                   'async function request(path,body,authenticated=true,retry=true,method,binding){\n assertPrivateSession(binding);')
    adapter = swap(adapter, " const headers={apikey:CONFIG.key,'Content-Type':'application/json'};",
                   " assertPrivateSession(binding);\n const headers={apikey:CONFIG.key,'Content-Type':'application/json'};")
    adapter = swap(adapter, 'body:body===undefined?undefined:JSON.stringify(body)});',
                   'body:body===undefined?undefined:JSON.stringify(body),signal:binding?.signal});')
    adapter = swap(adapter, ' if(response.status===401&&authenticated&&retry){await refresh();return request(path,body,true,false,method);}',
                   ' assertPrivateSession(binding);\n if(response.status===401&&authenticated&&retry){await refresh();return request(path,body,true,false,method,binding);}')
    adapter = block(adapter, 'cloud.signOutMember=async()=>{', 'async function refresh(){',
                    (assets / 'adapter-workspace.js').read_text() + '\ncloud.signOutMember=signOut;\n')
    adapter = swap(adapter, 'const next=await request(\'/auth/v1/token?grant_type=refresh_token\',{refresh_token:session.refresh_token},false);setSession(next);',
                   """const previous=session;let next;
  try{next=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:previous.refresh_token},false);}
  catch(error){
   if(session===previous&&[400,401,403].includes(error.status)){
    void wipePersonalWorkspace(previous).catch(()=>{});
    error.status=401;
   }
   throw error;
  }
  if(session!==previous)throw Object.assign(new Error('Session changed.'),{status:401});
  setSession(next);""")
    adapter = swap(adapter, " b.onclick=()=>{b.disabled=true;const s=el('hdg-signout');if(s)s.click();else{try{sessionStorage.removeItem(sessionKey);}catch(_){}location.reload();}};",
                   " b.onclick=()=>{b.disabled=true;void signOut();};")
    adapter = swap(adapter, " el('hdg-signout').onclick=async()=>{if(queue.snapshot())await preserveConflict();try{await request('/auth/v1/logout',{});}catch(_){}setSession(null);location.reload();};",
                   " el('hdg-signout').onclick=signOut;")
    adapter = swap(adapter, " out.onclick=async()=>{try{await request('/auth/v1/logout',{});}catch(_){}setSession(null);location.reload();};",
                   " out.onclick=signOut;")
    adapter = swap(adapter, "p_payload:job.payload,p_request_id:job.id", "p_payload:shared(job.payload),p_request_id:job.id")
    adapter = swap(adapter, "recoveredDrafts.sort((a,b)=>", """recoveredDrafts=recoveredDrafts.map(draft=>({
  ...draft,payload:draft.payload?shared(draft.payload):null,
  request:draft.request?{...draft.request,payload:shared(draft.request.payload)}:null
 }));
 recoveredDrafts.sort((a,b)=>""")
    adapter = swap(adapter, 'const payload=queue.snapshot()||shared(canonicalStoragePayload(db));',
                   'const payload=shared(queue.snapshot()||canonicalStoragePayload(db));')
    adapter = swap(adapter, " const payload=queue.snapshot();if(!payload)return;\n const blob=", " const pending=queue.snapshot();if(!pending)return;\n const payload=shared(pending);\n const blob=")
    adapter = swap(adapter, 'queue.pending=saved.payload||null;queue.inflight=saved.request||null;',
                   """queue.pending=saved.payload?shared(saved.payload):null;
  queue.inflight=saved.request?{...saved.request,payload:shared(saved.request.payload)}:null;""")
    adapter = swap(adapter, "await connect();\n }catch(error){el('hdg-auth-message').textContent=error.message;}\n finally{el('hdg-sign-in')",
                   "await connect();\n }catch(error){closeWorkspaceOnAuth(error);el('hdg-auth-message').textContent=error.message;}\n finally{el('hdg-sign-in')")
    adapter = swap(adapter, " catch(error){el('hdg-auth-message').textContent=error.message;}\n setInterval",
                   " catch(error){closeWorkspaceOnAuth(error);el('hdg-auth-message').textContent=error.message;}\n setInterval")
    adapter = swap(adapter, "  setSession(result);await connect();", "  if(session)await wipePersonalWorkspace();\n  setSession(result);await connect();")
    adapter = swap(adapter, "  if(fragment.has('access_token')){\n   setSession(",
                   "  if(fragment.has('access_token')){\n   if(session&&session.access_token!==fragment.get('access_token'))await wipePersonalWorkspace();\n   setSession(")
    adapter = swap(adapter, '  setStorageBootGate(false);\n  showStatus(', '  setStorageBootGate(false);\n  void startPersonalWorkspace();\n  showStatus(')
    adapter = swap(adapter, ' setStorageBootGate(false);\n}', ' setStorageBootGate(false);\n void startPersonalWorkspace();\n}')
    adapter = swap(adapter, " setInterval(async()=>{await queue.flush();await poll();},30000);", """ const checkProjects=()=>{
  if(!ready||signingOut)return;
  const api=global.hdgPersonalWorkspace;
  if(api.snapshot().loaded)void api.sync().catch(()=>{});
  else void startPersonalWorkspace();
 };
 setInterval(async()=>{checkProjects();await queue.flush();await poll();},30000);""")
    adapter = swap(adapter, "if(!document.hidden)poll();", "if(!document.hidden){checkProjects();poll();}")
    return adapter


def editor_changes(editor, assets):
    editor = block(editor, ' /* v614 —', ' const $=', ' /* Hosted port of the v614 Projects editor. */\n')
    editor = swap(editor, ' const TZ={WIB:7,WITA:8,WIT:9};\n', '')
    editor = block(editor, ' const newId=', ' const clamp=', ' const newId=()=>crypto.randomUUID();\n')
    editor = block(editor, ' const W=', '\n const P=', (assets / 'editor-state.js').read_text())
    editor = block(editor, ' function icsText(', ' function onClick(')
    editor, count = re.subn(r'<button type="button" class="pw-btn" data-act="(?:ics|export-md)"[^>]*>[^<]+</button>', '', editor)
    assert count == 2
    editor = block(editor, "  else if(act==='ics')", "  else if(act==='dup-meeting')")
    editor = swap(editor, 'persist();render();flash(m.status===\'done\'&&m.nextId?\'Marked done — next meeting scheduled\':\'Updated\');', 'persist();render();')
    editor = swap(editor, '${m.status}"', '${Object.hasOwn(MSTAT,m.status)?m.status:\'\'}"', 2)
    editor = swap(editor, '${E(ui.saved)}', '${E(statusText())}')
    editor = swap(editor, 'if(!root)return;root.innerHTML=hero()+', 'if(!root||!allowed())return;root.innerHTML=hero()+toolsHTML()+')
    editor = swap(editor, 'No meetings scheduled yet. Use “New meeting” to plan the next one.', 'No meetings scheduled yet.')
    editor = swap(editor, 'Nothing is overdue. Nicely done.', 'Nothing needs your attention.')
    editor = swap(editor, 'b.date.localeCompare(a.date)', "String(b.date||'').localeCompare(String(a.date||''))")
    editor = swap(editor, 'const t=e.target.closest(\'[data-act]\');if(!t)return;', "const t=e.target.closest('[data-act]');if(!t||!allowed())return;")
    editor = swap(editor, "  if(act==='view')", """  if(act==='sync'){setStatus('');void workspace.sync().catch(()=>setStatus('Could not sync. Try again.'));}
  else if(act==='choose-backup')$('pwBackupFile')?.click();
  else if(act==='confirm-import')void confirmImport();
  else if(act==='cancel-import'){preview=null;render();}
  else if(act==='discard-blocked'&&confirm('Discard the edit that is blocking sync?'))void workspace.discard(state.blockedRequest).catch(()=>setStatus('Could not discard the edit.'));
  else if(act==='view')""")
    editor = swap(editor, "  if(el.id==='pwSearch')", "  if(!allowed())return;\n  if(el.id==='pwSearch')")
    # The change event handles selections and date/time, including linked action reassignment.
    editor = swap(editor, "  const k=el.dataset.k;if(!k)return;\n  const f=el.dataset.f,id=el.dataset.id;\n  const obj=",
                  "  const k=el.dataset.k;if(!k||el.tagName==='SELECT'||el.type==='date'||el.type==='time')return;\n  const f=el.dataset.f,id=el.dataset.id;\n  const obj=")
    editor = swap(editor, "  if(el.id==='pwFilterProject')", "  if(!allowed())return;\n  if(el.id==='pwBackupFile'){void chooseBackup(el.files[0]);return;}\n  if(el.id==='pwFilterProject')")
    editor = block(editor, "  {const obj=k==='meeting'?", "  if(k==='meeting'&&(f==='title'", """  const obj=k==='meeting'?M(id):k==='project'?P(id):W().actions.find(a=>a.id===id);
  if(!obj)return;
  obj[f]=el.type==='range'?clamp(el.value):el.value;
  if(k==='meeting'&&f==='projectId'){
   actionsOfMeeting(id).forEach(a=>{a.projectId=obj.projectId;});
   persist();renderDetail();renderList();return;
  }
  persist();
""")
    editor = block(editor, '  seed();', ' if(document.readyState', """  const sec=$('projects');
  new MutationObserver(()=>{if(!sec.hidden&&allowed())render();}).observe(sec,{attributes:true,attributeFilter:['hidden']});
  workspace.subscribe(refreshAccess);
 }
""")
    editor = swap(editor, ' setTimeout(badge,600);\n', '')
    return editor


def apply(html, offline_html, assets, community=False, offline=False):
    if offline:
        return html
    html = remove_tasks(html)
    if not community:
        return swap(html, "    if(id==='projects' && u.role!=='division-director') return false; /* v614: private to the Division Director */",
                    "    if(id==='projects') return false;")
    section = '<script id="hdg-cloud-adapter">'
    begin = html.index(section) + len(section)
    end = html.index('</script>', begin)
    old_adapter = html[begin:end]
    adapter = adapter_changes(old_adapter, assets)
    client = (assets.parents[1] / 'personal-workspace.js').read_text()
    html = swap(html, section+old_adapter, inline('script', 'v727-personal-workspace-client', client)+section+adapter)
    html = swap(html, "    if(id==='projects') return false; /* Hosted workspace requires server-side authorization. */",
                "    if(id==='projects') return document.body.classList.contains('hdg-authorized') && window.hdgPersonalWorkspace.snapshot().loaded;")
    html = swap(html,
                "    if(u.role==='member') return id==='community';\n    if(id==='projects') return document.body.classList.contains('hdg-authorized') && window.hdgPersonalWorkspace.snapshot().loaded;",
                "    if(id==='projects') return document.body.classList.contains('hdg-authorized') && window.hdgPersonalWorkspace.snapshot().loaded;\n    if(u.role==='member') return id==='community';")
    old_link = next(line for line in offline_html.splitlines() if 'data-tab="projects"' in line and 'pwNavBadge' in line)
    anchor, count = re.subn(r'<a ', '<a id="v727ProjectsNav" hidden ', old_link, count=1)
    assert count == 1
    community_link = '        <a class="nav-link nav-primary" href="#community" data-tab="community">Community</a>'
    html = swap(html, community_link, community_link+'\n'+anchor)
    html = swap(html, 'body.role-area-director .nav-link[data-tab="projects"],body.role-member .nav-link[data-tab="projects"]{display:none!important}', '')
    start = '<script id="v614-projects-workspace">'
    begin = offline_html.index(start)+len(start)
    end = offline_html.index('</script>',begin)
    editor = editor_changes(offline_html[begin:end], assets)
    scripts = inline('script','v727-projects-model',(assets/'workspace-model.js').read_text())
    scripts += inline('script','v727-projects-editor',editor)
    scripts += inline('style','v727-projects-style',(assets/'workspace.css').read_text())
    closing = html[html.rindex('</body>'):]
    assert re.fullmatch(r'</body>\s*</html>\s*', closing)
    return swap(html, closing, scripts+closing)
