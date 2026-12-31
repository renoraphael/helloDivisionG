/* Field and version mapping between the Projects editor and private workspace RPC. */
(function (root) {
'use strict';

const collections = {project: 'projects', meeting: 'meetings', action: 'actions', update: 'updates', tasknote: 'taskNotes'};
// Task notes keep the app's own field names on screen.
const noteNames = {task_id: 'taskId', snooze_until: 'snoozeUntil'};
const links = {projectId: 'project_id', meetingId: 'meeting_id', nextId: 'next_id'};

function editorState(items) {
  const result = {projects: [], meetings: [], actions: [], updates: [], taskNotes: []};
  for (const item of items) {
    if (!Object.hasOwn(collections, item.kind)) continue;
    const row = {...item.data, id: item.id, version: item.version};
    if (item.kind === 'tasknote') {
      for (const [column, field] of Object.entries(noteNames)) {
        if (column in row) { row[field] = row[column] ?? ''; delete row[column]; }
      }
    }
    for (const [field, column] of Object.entries(links)) {
      if (item[column]) row[field] = item[column];
    }
    result[collections[item.kind]].push(row);
  }
  return result;
}

function changesBetween(before, after) {
  const changes = [];
  const deletedProjects = new Set(before.projects.filter(p => !after.projects.some(row => row.id === p.id)).map(p => p.id));
  const deletedMeetings = new Set(before.meetings.filter(m => !after.meetings.some(row => row.id === m.id)).map(m => m.id));
  for (const [kind, collection] of Object.entries(collections)) {
    const prior = new Map(before[collection].map(row => [row.id, row]));
    const current = new Set();
    for (const row of after[collection]) {
      current.add(row.id);
      const old = prior.get(row.id);
      const patch = {}, base = {};
      for (const [field, value] of Object.entries(row)) {
        if (field === 'id' || field === 'version') continue;
        // SQL already unlinks surviving items when their project is deleted.
        if (field === 'projectId' && !value && deletedProjects.has(old?.projectId)) continue;
        let column = links[field] || field;
        let next = links[field] ? value || null : value;
        let previous = links[field] ? old?.[field] || null : old?.[field] ?? null;
        if (kind === 'tasknote') {
          column = Object.keys(noteNames).find(key => noteNames[key] === field) || field;
          // "No reminder" is stored as null; an empty string is not a date.
          if (field === 'snoozeUntil') { next = value || null; previous = old?.[field] || null; }
        }
        if (next === previous || (!old && next === null)) continue;
        patch[column] = next;
        if (old) base[column] = previous;
      }
      if (Object.keys(patch).length) changes.push({id: row.id, kind, version: old?.version ?? 0, patch, base});
    }
    for (const row of prior.values()) {
      if (current.has(row.id) || (kind === 'action' && deletedMeetings.has(row.meetingId)) ||
          (kind === 'update' && deletedProjects.has(row.projectId))) continue;
      changes.push({id: row.id, kind, version: row.version, patch: {}, base: {}, delete: true});
    }
  }
  return changes;
}

const api = {editorState, changesBetween};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.hdgProjectsModel = api;
})(typeof window === 'undefined' ? globalThis : window);
