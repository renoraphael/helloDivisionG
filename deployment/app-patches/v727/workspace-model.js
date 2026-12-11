/* Field and version mapping between the Projects editor and private workspace RPC. */
(function (root) {
'use strict';

const collections = {project: 'projects', meeting: 'meetings', action: 'actions', update: 'updates'};
const links = {projectId: 'project_id', meetingId: 'meeting_id', nextId: 'next_id'};

function editorState(items) {
  const result = {projects: [], meetings: [], actions: [], updates: []};
  for (const item of items) {
    if (!Object.hasOwn(collections, item.kind)) continue;
    const row = {...item.data, id: item.id, version: item.version};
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
        const column = links[field] || field;
        const next = links[field] ? value || null : value;
        const previous = links[field] ? old?.[field] || null : old?.[field] ?? null;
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
