/* Private Projects. Include before cloud-sync.js in a future protected leader build. */
(function (root) {
'use strict';

const itemsPath = '/rest/v1/rpc/hdg_load_personal_workspace';
const savePath = '/rest/v1/rpc/hdg_save_personal_workspace';
const markerPrefix = 'hdg.personal-workspace.epoch:';
const kinds = {
  projects: ['project', 'name status priority due goal progressMode progress created'],
  meetings: ['meeting', 'title date start end tz location attendees agenda notes decisions status repeat created'],
  actions: ['action', 'text owner due done doneAt created'],
  updates: ['update', 'date text']
};
const links = {projectId: ['project_id', 'projects'], meetingId: ['meeting_id', 'meetings'], nextId: ['next_id', 'meetings']};
const seedFields = {
  projects: 'name status priority due goal progressMode progress',
  meetings: 'title date start end tz location attendees agenda notes decisions status repeat',
  actions: 'text owner due done doneAt',
  updates: 'text'
};
// Fingerprints of the original starter fields. Leave out generated IDs and timestamps.
const starter = new Set([
  '440a2d7d7502f4a38c9d3fb823194996b5abbb3c513aad38b176921b379b5208',
  '42155341f53190492692c70891f8918e9bad77ff57f4e5e291b123778b7d801e',
  '8748bbbe9b26ab175faee07d717f34b617953c2d9b2db1937feb397161112f67',
  '986fd7fbeb8d0b794e5b44669513b97567c3f935d85a240dbc27272df58e1556',
  'cbcfca69a33ff7b1fd0c31220f7846501350550dba3572be83a445f428c6f15b',
  '8b463961b04cfe0f4007c236d78e3aefe87f321148179a87f68bc36d52c0c351',
  '93b9ac4dbd4b15f763fc94bc58dc1160632f2035be8a15fb04b58bf8ed528176',
  '79948666b8ced271201c24b309b2c0caaf4ce1afea8a443eb0f1f03740a7d97c',
  '7edaec6aecb081177bf6fbd30e5a36055fe5af649dfd8f4873792fd78404cce7',
  '1b5321ca166a75385508fa0a7c436c7701c44fbf570ee2986ea4db94f9823dec',
  'e28af42801a8a9ed0f3a360f3f248f0a2de020e5cd45bb46543b2ed5e248003e',
  '958941b00c49980cca32b126222e2bd4c380f764141a97e0db4ae45b052563a7',
]);
const encoder = new TextEncoder();
const bytes = text => encoder.encode(text).length;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const uuidFromHash = hash => [hash.slice(0, 8), hash.slice(8, 12), '4' + hash.slice(13, 16),
  '8' + hash.slice(17, 20), hash.slice(20, 32)].join('-');
async function hash(crypto, value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function openJournal(indexedDB, keyRange) {
  let connection;
  function open() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open('hdg-personal-workspace-v1', 1);
        request.onupgradeneeded = () => {
          const store = request.result.createObjectStore('pending', {keyPath: 'sequence', autoIncrement: true});
          store.createIndex('scope', 'scope');
        };
        request.onsuccess = () => {
          request.result.onversionchange = () => {
            request.result.close();
            connection = null;
          };
          resolve(request.result);
        };
        request.onerror = () => reject(request.error);
      }).catch(error => {
        connection = null;
        throw error;
      });
    }
    return connection;
  }
  async function transaction(mode, work) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('pending', mode);
      const request = work(tx.objectStore('pending'));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error || new Error('Private journal transaction aborted'));
    });
  }
  function remove(scope, requestId) {
    return transaction('readwrite', store => {
      const request = store.index('scope').openCursor(keyRange.only(scope));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (!requestId || cursor.value.job.p_request_id === requestId) cursor.delete();
        cursor.continue();
      };
    });
  }
  return {
    add: (scope, job) => transaction('readwrite', store => store.add({scope, job})),
    list: scope => transaction('readonly', store => store.index('scope').getAll(scope)),
    remove,
    wipe: scope => remove(scope)
  };
}

function createWorkspace({journal, storage, events, crypto, debounce = 700, withLock = (_, work) => work()}) {
  let current;
  let starting = 0;
  const listeners = new Set();
  let previews = new WeakMap();
  const assertCurrent = session => {
    if (!session || session !== current || session.controller.signal.aborted ||
        (storage.getItem(session.markerKey) || '') !== session.marker) {
      throw new Error('Private workspace session ended');
    }
  };
  function snapshot() {
    const session = current;
    try { assertCurrent(session); } catch (_) { return {status: 'closed', loaded: false, items: [], recovery: [], pending: 0}; }
    if (session.suspended) return {status: 'loading', loaded: false, items: [], recovery: [], pending: session.pending};
    return structuredClone({
      status: session.status, loaded: session.approved === true, items: session.items, recovery: session.recovery,
      imported: session.imported, pending: session.pending, blockedRequest: session.blockedRequest
    });
  }
  function publish() {
    for (const listener of listeners) {
      try { listener(snapshot()); } catch (_) { /* A rendering error must not interrupt sync. */ }
    }
  }
  async function close(session, invalidate) {
    if (session !== current) return;
    current = null;
    if (!session) return;
    session.controller.abort();
    clearTimeout(session.timer);
    session.items = [];
    session.recovery = [];
    session.pending = 0;
    previews = new WeakMap();
    // Invalidate a copied session and notify other tabs before any network logout.
    try {
      if (invalidate) storage.setItem(session.markerKey, JSON.stringify([crypto.randomUUID(), session.authSession]));
    } finally {
      publish();
      await session.writes;
      await journal.wipe(session.scope);
    }
  }
  async function load(session) {
    assertCurrent(session);
    const result = await session.request(itemsPath, {}, session.controller.signal);
    assertCurrent(session);
    if (session.suspended) throw new Error('Private workspace is suspended');
    if (!Array.isArray(result?.items) || !Array.isArray(result.recovery)) {
      throw new Error('Invalid private workspace response');
    }
    session.items = result.items;
    session.recovery = result.recovery;
    session.imported = result.imported;
    session.approved = true;
  }
  async function drain(session) {
    try {
      const opened = !session.approved;
      if (opened) await load(session);
      session.blockedRequest = undefined;
      let changed = false;
      while (true) {
        assertCurrent(session);
        if (session.suspended) return;
        const pending = await journal.list(session.scope);
        assertCurrent(session);
        if (session.suspended) return;
        session.pending = pending.length;
        const entry = pending[0];
        if (!entry) break;
        // A repeated request keeps its UUID and exact payload, including after a lost response.
        const result = await session.request(savePath, entry.job, session.controller.signal)
          .catch(error => {
            if ([400, 409, 413, 422].includes(error.status)) session.blockedRequest = entry.job.p_request_id;
            throw error;
          });
        assertCurrent(session);
        if (!['saved', 'conflict'].includes(result?.status)) throw new Error('Invalid private save response');
        await journal.remove(session.scope, entry.job.p_request_id);
        changed = true;
      }
      if (session.suspended) return;
      if (changed || !opened) await load(session);
      session.status = 'ready';
    } catch (error) {
      if (current !== session || session.controller.signal.aborted || session.suspended) return;
      if (error.status === 401 || error.status === 403) {
        await close(session, true);
        return;
      }
      session.status = session.blockedRequest ? 'blocked' : 'unavailable';
    } finally {
      if (current === session) publish();
    }
  }
  function sync() {
    const session = current;
    if (!session || session.suspended) return Promise.resolve();
    clearTimeout(session.timer);
    if (!session.running) {
      session.running = Promise.resolve().then(() => withLock(session.scope, () => drain(session)))
        .finally(() => { session.running = null; });
    }
    return session.running;
  }
  async function start({backend, uid, authSession, request}) {
    if (!uid || !authSession) throw new Error('Verified private workspace session required');
    if (current?.backend === backend && current.uid === uid && current.authSession === authSession) return sync();
    const generation = ++starting;
    if (current) await close(current, true);
    if (generation !== starting) return;
    const markerKey = markerPrefix + JSON.stringify([backend, uid]);
    const marker = storage.getItem(markerKey) || '';
    if (marker && JSON.parse(marker)[1] === authSession) return;
    current = {
      backend, uid, authSession, request, markerKey, marker,
      scope: JSON.stringify([backend, uid, marker]), controller: new AbortController(),
      writes: Promise.resolve(), items: [], recovery: [], pending: 0, status: 'loading'
    };
    publish();
    return sync();
  }
  async function enqueue(session, job) {
    assertCurrent(session);
    if (!session.approved || session.suspended) throw new Error('Private workspace is unavailable');
    const durable = session.writes.then(() => {
      assertCurrent(session);
      return journal.add(session.scope, job);
    });
    session.writes = durable.catch(() => {});
    await durable;
    assertCurrent(session);
    session.pending++;
    clearTimeout(session.timer);
    session.timer = setTimeout(() => {
      void Promise.resolve(session.running).catch(() => {}).then(() => {
        if (current === session) return sync();
      }).catch(() => {});
    }, debounce);
    publish();
    return job.p_request_id;
  }
  function save(changes) {
    if (!Array.isArray(changes) || changes.length < 1 || changes.length > 100) throw new Error('Invalid workspace batch');
    const copy = structuredClone(changes);
    if (bytes(JSON.stringify(copy)) > 262144) throw new Error('Workspace batch is too large');
    return enqueue(current, {p_request_id: crypto.randomUUID(), p_changes: copy});
  }
  async function discard(requestId) {
    const session = current;
    assertCurrent(session);
    if (session.running) await session.running;
    assertCurrent(session);
    if (session.blockedRequest !== requestId) throw new Error('No blocked save with that request ID');
    await journal.remove(session.scope, requestId);
    return sync();
  }

  async function previewImport(backup, {includeStarter = false} = {}) {
    const session = current;
    assertCurrent(session);
    if (!session.approved || session.imported) throw new Error('Workspace import is unavailable');
    const data = backup?.format === 'hello-division-dashboard' ? backup.data : backup;
    const workspace = data?.database?.workspaceV614;
    if (!object(workspace) || workspace.version !== 1) throw new Error('This backup has no supported Projects workspace');
    const all = new Map();
    for (const [collection, [kind, fields]] of Object.entries(kinds)) {
      const rows = workspace[collection];
      if (!Array.isArray(rows) || all.size + rows.length > 2000) throw new Error('Invalid workspace collection size');
      for (const row of rows) {
        if (!object(row) || typeof row.id !== 'string' || !row.id || row.id.length > 128 || all.has(row.id)) {
          throw new Error('Invalid or duplicate offline item ID');
        }
        const patch = {};
        for (const key of fields.split(' ')) {
          const value = row[key];
          if (value == null) continue;
          if (key === 'progress' ? !Number.isFinite(value) || value < 0 || value > 100
            : key === 'done' ? typeof value !== 'boolean'
            : typeof value !== 'string' || value.includes('\0') ||
              (['name', 'title'].includes(key) && Array.from(value).length > 256) ||
              bytes(value) > (['goal', 'attendees', 'agenda', 'notes', 'decisions', 'text'].includes(key) ? 16384 : 1024)) {
            throw new Error('Invalid offline workspace field');
          }
          patch[key] = value;
        }
        if (!Object.keys(patch).length || bytes(JSON.stringify(patch)) > 65536) throw new Error('Invalid offline item size');
        const originalLinks = {};
        for (const key of Object.keys(links)) {
          const value = row[key];
          if (value == null || value === '') continue;
          if (typeof value !== 'string' || value.length > 128 ||
              !(key === 'projectId' ? kind !== 'project' : key === 'meetingId' ? kind === 'action' : kind === 'meeting')) {
            throw new Error('Invalid offline workspace link');
          }
          originalLinks[key] = value;
        }
        const fingerprint = await hash(crypto, [collection, ...seedFields[collection].split(' ').map(key => patch[key] ?? '')]);
        all.set(row.id, {collection, kind, patch, originalLinks, skip: !includeStarter && starter.has(fingerprint)});
      }
    }
    // Retain the project needed to attach an edited progress update.
    for (const item of all.values()) {
      if (!item.skip && item.kind === 'update') {
        const project = all.get(item.originalLinks.projectId);
        if (!project || project.kind !== 'project') throw new Error('Offline progress update is missing its project');
        project.skip = false;
      }
    }
    const included = Array.from(all).filter(([, item]) => !item.skip).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    const digest = await hash(crypto, included);
    const ids = new Map(await Promise.all(included.map(async ([id]) => [id, uuidFromHash(await hash(crypto, [digest, id]))])));
    const counts = {projects: 0, meetings: 0, actions: 0, updates: 0};
    const changes = included.map(([id, item]) => {
      counts[item.collection]++;
      for (const [key, originalId] of Object.entries(item.originalLinks)) {
        const [field, target] = links[key];
        const linked = all.get(originalId);
        if (!linked) continue; // Older backups may point at a deleted occurrence.
        if (linked.collection !== target || id === originalId) throw new Error('Invalid offline link target');
        if (ids.has(originalId)) item.patch[field] = ids.get(originalId);
      }
      return {id: ids.get(id), kind: item.kind, version: 0, patch: item.patch, base: {}};
    });
    if (bytes(JSON.stringify(changes)) > 9437184) throw new Error('Offline workspace is too large');
    assertCurrent(session);
    const preview = {
      counts, excludedStarter: all.size - changes.length,
      items: changes.map(({id, kind, patch}) => ({id, kind, fields: structuredClone(patch)}))
    };
    previews.set(preview, {session, job: {p_request_id: uuidFromHash(digest), p_changes: changes, p_import: true}});
    return preview;
  }
  function importBackup(preview) {
    const prepared = previews.get(preview);
    if (!prepared || prepared.session !== current || current.imported || !prepared.job.p_changes.length) {
      throw new Error('Select and preview a backup before importing');
    }
    return enqueue(prepared.session, prepared.job);
  }

  const onSync = () => { void sync().catch(() => {}); };
  events.addEventListener('online', onSync);
  events.addEventListener('storage', event => {
    const session = current;
    if (session && (event.key === session.markerKey || event.key === null) &&
        (storage.getItem(session.markerKey) || '') !== session.marker) {
      void close(session, false).catch(() => {});
    }
  });
  events.addEventListener('pagehide', () => {
    if (!current) return;
    current.suspended = true;
    current.items = [];
    current.recovery = [];
    current.approved = false;
    previews = new WeakMap();
    current.status = 'loading';
    clearTimeout(current.timer);
    publish();
  });
  events.addEventListener('pageshow', event => {
    if (!event.persisted || !current) return;
    const session = current;
    try { assertCurrent(session); } catch (_) { void close(session, false).catch(() => {}); return; }
    session.suspended = false;
    session.items = [];
    session.recovery = [];
    session.approved = false;
    Promise.resolve(session.running).catch(() => {}).then(() => { if (current === session) onSync(); });
  });

  return {
    start, snapshot, save, sync, discard, previewImport, importBackup,
    signOut() {
      starting++;
      return close(current, true);
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(snapshot());
      return () => listeners.delete(listener);
    }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {createWorkspace, openJournal};
} else {
  root.hdgPersonalWorkspace = createWorkspace({
    journal: openJournal(root.indexedDB, root.IDBKeyRange),
    storage: {getItem: key => root.localStorage.getItem(key), setItem: (key, value) => root.localStorage.setItem(key, value)},
    events: root, crypto: root.crypto,
    withLock: root.navigator.locks ? (scope, work) => root.navigator.locks.request('hdg-private:' + scope, work) : undefined
  });
}
})(typeof window === 'undefined' ? globalThis : window);
