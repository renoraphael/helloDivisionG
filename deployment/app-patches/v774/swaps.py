# The v774 text swaps, shared by the source files and make_v774.py
WORKSPACE=[
("""  updates: ['update', 'date text']
};""","""  updates: ['update', 'date text'],
  taskNotes: ['tasknote', 'task_id snooze_until note created']
};
// Offline task notes use these names; the workspace columns use the values.
const offlineNames = {task_id: 'taskId', snooze_until: 'snoozeUntil'};"""),
("""  updates: 'text'
};""","""  updates: 'text',
  taskNotes: 'task_id snooze_until note'
};"""),
("""      const rows = workspace[collection];
      if (!Array.isArray(rows)""","""      // Backups made before v774 have no task notes.
      const rows = workspace[collection] ?? (kind === 'tasknote' ? [] : null);
      if (!Array.isArray(rows)"""),
("""        for (const key of fields.split(' ')) {
          const value = row[key];
          if (value == null) continue;""","""        for (const key of fields.split(' ')) {
          const value = row[kind === 'tasknote' ? offlineNames[key] ?? key : key];
          if (value == null || (key === 'snooze_until' && !/^\\d{4}-\\d{2}-\\d{2}$/.test(value))) continue;"""),
("""['goal', 'attendees', 'agenda', 'notes', 'decisions', 'text']""","""['goal', 'attendees', 'agenda', 'notes', 'decisions', 'text', 'note']"""),
("""        const originalLinks = {};""","""        // A note with no text and no reminder is nothing to bring over.
        if (kind === 'tasknote' && !patch.note && !patch.snooze_until) continue;
        const originalLinks = {};"""),
("""      counts[item.collection]++;""","""      counts[item.collection] = (counts[item.collection] || 0) + 1;"""),
]
MODEL=[
("""const collections = {project: 'projects', meeting: 'meetings', action: 'actions', update: 'updates'};""",
"""const collections = {project: 'projects', meeting: 'meetings', action: 'actions', update: 'updates', tasknote: 'taskNotes'};
// Task notes keep the app's own field names on screen.
const noteNames = {task_id: 'taskId', snooze_until: 'snoozeUntil'};"""),
("""  const result = {projects: [], meetings: [], actions: [], updates: []};""",
"""  const result = {projects: [], meetings: [], actions: [], updates: [], taskNotes: []};"""),
("""    const row = {...item.data, id: item.id, version: item.version};""",
"""    const row = {...item.data, id: item.id, version: item.version};
    if (item.kind === 'tasknote') {
      for (const [column, field] of Object.entries(noteNames)) {
        if (column in row) { row[field] = row[column] ?? ''; delete row[column]; }
      }
    }"""),
("""        const column = links[field] || field;
        const next = links[field] ? value || null : value;
        const previous = links[field] ? old?.[field] || null : old?.[field] ?? null;""",
"""        let column = links[field] || field;
        let next = links[field] ? value || null : value;
        let previous = links[field] ? old?.[field] || null : old?.[field] ?? null;
        if (kind === 'tasknote') {
          column = Object.keys(noteNames).find(key => noteNames[key] === field) || field;
          // "No reminder" is stored as null; an empty string is not a date.
          if (field === 'snoozeUntil') { next = value || null; previous = old?.[field] || null; }
        }"""),
]
TASKS=[
("""const PRIVATE_TASK_NOTES=!WEB;""","""const PRIVATE_TASK_NOTES=true; /* v774: the website stores them as the private kind tasknote (033) */"""),
("""const blank=()=>({projects:[],meetings:[],actions:[],updates:[]});""","""const blank=()=>({projects:[],meetings:[],actions:[],updates:[],taskNotes:[]});"""),
("""const noteOf=id=>PRIVATE_TASK_NOTES?W().taskNotes.find(n=>n.taskId===id&&n.userId===activeDashboardUser().id)||null:null;""",
"""/* offline, notes are per app user; online every item already belongs to the signed-in person */
const notesOn=()=>PRIVATE_TASK_NOTES&&(!WEB||canPrivate());
const noteOf=id=>notesOn()?W().taskNotes.find(n=>n.taskId===id&&(WEB||n.userId===activeDashboardUser().id))||null:null;"""),
(""" if(!n){n={id:newId('n'),taskId:id,userId:activeDashboardUser().id,note:'',snoozeUntil:''};W().taskNotes.push(n);}""",
""" if(!n){n={id:newId('n'),taskId:id,...(WEB?{}:{userId:activeDashboardUser().id}),note:'',snoozeUntil:''};W().taskNotes.push(n);}"""),
("""if(PRIVATE_TASK_NOTES&&isOpen(t))buttons.push""","""if(notesOn()&&isOpen(t))buttons.push"""),
("""${PRIVATE_TASK_NOTES&&t.type==='auto'?""","""${notesOn()&&t.type==='auto'?"""),
("""labels={projects:'projects',meetings:'meetings',actions:'action items',updates:'progress updates'};""",
"""labels={projects:'projects',meetings:'meetings',actions:'action items',updates:'progress updates',taskNotes:'task notes'};"""),
]
VISITS=[
("""const visitReports=()=>roleScopedReports().filter(r=>r.type==='clubVisit');""",
"""/* v774: on the website an Area Director sees their own Area only; unset (offline) or null means all */
const visitReports=()=>roleScopedReports().filter(r=>r.type==='clubVisit'&&(!window.hdgVisitAreas||window.hdgVisitAreas.includes(r.area)));"""),
]
# The website's cloud adapter: what the new module needs from it.
ADAPTER=[
 ("""if(out.database?.meta)for(const key of ['revision','lastSavedAt','storageModel'])delete out.database.meta[key];""",
  """if(out.database?.meta)for(const key of ['revision','lastSavedAt','storageModel'])delete out.database.meta[key];
 // v774: values filled in from the club directory are shown, never saved into the shared record.
 try{if(global.hdgDbStrip)global.hdgDbStrip(out);}catch(_){}"""),
 ("""sessionStorage.removeItem(sessionKey);try{caches.delete('hdg-app-v1');}catch(_){}""",
  """sessionStorage.removeItem(sessionKey);try{caches.delete('hdg-app-v1');caches.delete('hdg-data-v1');}catch(_){}"""),
 ("""cloud.accountId=()=>session&&session.user&&session.user.id||'';""",
  """cloud.accountId=()=>session&&session.user&&session.user.id||'';
// v774: table reads and saves (database stages 3-6), only while signed in and ready.
cloud.tables={account:()=>ready&&!signingOut&&session?.user?.id||'',request:(path,body)=>request(path,body)};"""),
]
# A design name saved in the table is not put back to the built-in one.
LIBRARY=[
 ("""if(row.kind==='built-in'||!row.kind){
            row.name=base.name;""","""if((row.kind==='built-in'||!row.kind)&&!row.fromTable){
            row.name=base.name;"""),
]
