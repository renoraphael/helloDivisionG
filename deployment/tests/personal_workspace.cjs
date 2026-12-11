'use strict';

const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const {test} = require('node:test');
const {setTimeout: wait} = require('node:timers/promises');
const {createWorkspace} = require('../personal-workspace.js');

function fixture() {
  const entries = [];
  const markers = new Map();
  const tabs = [];
  const journal = {
    async list(scope) { return structuredClone(entries.filter(row => row.scope === scope)); },
    async add(scope, job) { entries.push(structuredClone({scope, job})); },
    async remove(scope, id) {
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i].scope === scope && (!id || entries[i].job.p_request_id === id)) entries.splice(i, 1);
      }
    },
    async wipe(scope) { await journal.remove(scope); }
  };
  function tab(debounce = 10000) {
    const handlers = {};
    const emit = (type, event = {}) => handlers[type]?.(event);
    const api = createWorkspace({
      journal, debounce, crypto: webcrypto,
      events: {addEventListener: (type, handler) => { handlers[type] = handler; }},
      storage: {
        getItem: key => markers.get(key),
        setItem(key, value) {
          markers.set(key, value);
          for (const other of tabs) {
            if (other !== emit) other('storage', {key});
          }
        }
      }
    });
    tabs.push(emit);
    return {api, emit};
  }
  return {journal, tab, entries};
}

function session(uid, request, {authSession = uid + '-session', backend = 'https://synthetic.invalid'} = {}) {
  return {backend, uid, authSession, request};
}
function response(...items) {
  return {items, imported: false, recovery: []};
}
const project = (name, id = webcrypto.randomUUID()) => ({id, kind: 'project', version: 0, patch: {name}, base: {}});
const isLoad = path => path.endsWith('/hdg_load_personal_workspace');
async function until(predicate) {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return;
    await wait(5);
  }
  assert.fail('Timed out waiting for workspace state');
}

test('journals immediately and debounces the network send', async () => {
  const {tab, entries} = fixture();
  const {api} = tab(20);
  const sent = [];
  await api.start(session('A', async (path, body) => {
    if (isLoad(path)) return response();
    sent.push(body);
    return {status: 'saved'};
  }));
  const id = await api.save([project('Durable first')]);
  assert.equal(entries[0].job.p_request_id, id);
  assert.equal(sent.length, 0);
  await until(() => sent.length === 1 && !entries.length);
  assert.equal(sent[0].p_request_id, id);
  await api.signOut();
});

test('replays FIFO across a reload with the same request ID after a lost response', async () => {
  const {tab, entries} = fixture();
  const first = tab();
  let offline = true;
  const requests = [];
  const applied = new Map();
  const request = async (path, body) => {
    if (isLoad(path)) return response(...applied.values());
    requests.push(body.p_request_id);
    if (!applied.has(body.p_request_id)) {
      const {id, kind, patch: data} = body.p_changes[0];
      applied.set(body.p_request_id, {id, kind, data, version: 1});
    }
    if (offline) throw new TypeError('Connection dropped after commit');
    return {status: 'saved'};
  };
  await first.api.start(session('A', request));
  const a = await first.api.save([project('First')]);
  const b = await first.api.save([project('Second')]);
  await first.api.sync();
  assert.deepEqual(requests, [a]);
  assert.equal(entries.length, 2);
  first.emit('pagehide');

  const reload = tab();
  await reload.api.start(session('A', request));
  assert.equal(reload.api.snapshot().pending, 2);
  offline = false;
  reload.emit('online');
  await until(() => reload.api.snapshot().status === 'ready');
  assert.deepEqual(requests, [a, a, a, b]);
  assert.deepEqual(reload.api.snapshot().items.map(row => row.data.name), ['First', 'Second']);
  assert.equal(entries.length, 0);
  await reload.api.signOut();
});

test('expires the tab, drops delayed responses and never replays A under B', async () => {
  const {tab, entries} = fixture();
  const first = tab();
  const second = tab();
  let finish;
  let saveSignal;
  const accountA = session('A', async (path, body, signal) => {
    if (isLoad(path)) return response({name: 'Private A'});
    saveSignal = signal;
    return new Promise(resolve => { finish = resolve; });
  });
  await Promise.all([first.api.start(accountA), second.api.start(accountA)]);
  const snapshots = [];
  second.api.subscribe(value => snapshots.push(value));
  await first.api.save([project('A unsent')]);
  const sending = first.api.sync();
  await until(() => finish);
  assert.equal(entries.length, 1);

  await first.api.signOut();
  assert.equal(saveSignal.aborted, true);
  assert.equal(second.api.snapshot().status, 'closed');
  assert.deepEqual(snapshots.at(-1).items, []);
  assert.equal(entries.length, 0);
  await second.api.start(accountA);
  assert.equal(second.api.snapshot().status, 'closed', 'a copied signed-out token cannot reopen');

  const sent = [];
  await first.api.start(session('B', async (path, body) => {
    if (isLoad(path)) return response({name: 'Private B'});
    sent.push(body);
    return {status: 'saved'};
  }));
  await first.api.save([project('B own edit')]);
  finish({status: 'saved'});
  await sending;
  assert.equal(entries.length, 1);
  await first.api.sync();
  assert.deepEqual(sent.map(body => body.p_changes[0].patch.name), ['B own edit']);
  assert.deepEqual(first.api.snapshot().items, [{name: 'Private B'}]);
  await first.api.signOut();
});

test('keeps back navigation empty until a fresh authorized load', async () => {
  const {tab} = fixture();
  const first = tab();
  let loads = 0;
  await first.api.start(session('A', async () => response({name: 'Load ' + ++loads})));
  first.emit('pagehide');
  assert.deepEqual(first.api.snapshot().items, []);
  first.emit('pageshow', {persisted: true});
  await until(() => first.api.snapshot().loaded);
  assert.deepEqual(first.api.snapshot().items, [{name: 'Load 2'}]);
  await first.api.signOut();
});

test('previews only Projects, remaps links and sends a single opt-in import batch', async () => {
  const {tab, entries} = fixture();
  const {api} = tab();
  const sent = [];
  await api.start(session('A', async (path, body) => {
    if (isLoad(path)) return {...response(), imported: sent.length > 0};
    sent.push(body);
    return {status: 'saved'};
  }));
  const backup = {format: 'hello-division-dashboard', data: {database: {
    tasks: [{text: 'Exclude this'}],
    workspaceV614: {
      version: 1, projects: [{id: 'p', name: 'Synthetic project', extra: 'Exclude this'}],
      meetings: [{id: 'm', title: 'Synthetic meeting', projectId: 'p'}],
      actions: [{id: 'a', text: 'Synthetic action', meetingId: 'm', done: false}],
      updates: []
    }
  }}};
  const original = structuredClone(backup);
  const preview = await api.previewImport(backup);
  assert.deepEqual(preview.counts, {projects: 1, meetings: 1, actions: 1, updates: 0});
  assert.equal(preview.excludedStarter, 0);
  assert.equal(entries.length, 0);
  const projectPreview = preview.items.find(value => value.kind === 'project');
  assert.equal(preview.items.find(value => value.kind === 'meeting').fields.project_id, projectPreview.id);
  assert.notEqual(projectPreview.id, 'p');
  assert.ok(!JSON.stringify(preview).includes('Exclude this'));
  assert.deepEqual(backup, original);
  assert.throws(() => api.importBackup(structuredClone(preview)), /preview/);
  const ref = await api.importBackup(preview);
  assert.equal(ref, entries[0].job.p_request_id);
  assert.equal(entries[0].job.p_import, true);
  await api.sync();
  assert.equal(sent.length, 1);
  await assert.rejects(api.previewImport(backup), /unavailable/);
  await api.signOut();
});

test('loads owner-only recovery on conflict and closes on revoked access', async () => {
  const {tab, entries} = fixture();
  const {api} = tab();
  let recovered;
  let revoked = false;
  await api.start(session('A', async (path, body) => {
    if (revoked) throw Object.assign(new Error('Denied'), {status: 403});
    if (isLoad(path)) return {...response(), recovery: recovered ? [recovered] : []};
    recovered = {request_id: body.p_request_id, changes: body.p_changes};
    return {status: 'conflict'};
  }));
  const id = await api.save([project('Held edit')]);
  await api.sync();
  assert.equal(api.snapshot().recovery[0].request_id, id);
  assert.equal(entries.length, 0);
  revoked = true;
  await api.save([project('Never replayed')]);
  await api.sync();
  assert.equal(api.snapshot().status, 'closed');
  assert.equal(entries.length, 0);
});

test('projects pending changes immediately and counts a journal before the workspace loads', async () => {
  const {tab, entries} = fixture();
  const first = tab();
  const binding = session('A', async () => response());
  await first.api.start(binding);
  const create = project('Offline draft');
  const saving = first.api.save([create]);
  assert.equal(first.api.snapshot().items[0].data.name, 'Offline draft');
  assert.equal(first.api.snapshot().items[0].version, 1);
  await saving;
  const change = {id: create.id, kind: create.kind, version: 1, patch: {name: 'Revised'}, base: {name: 'Offline draft'}};
  await first.api.save([change]);
  assert.equal(first.api.snapshot().items[0].data.name, 'Revised');
  assert.equal(first.api.snapshot().items[0].version, 2);
  first.emit('pagehide');
  assert.deepEqual(first.api.snapshot().items, []);

  const reload = tab();
  assert.equal(await reload.api.pendingCount(binding), 2);
  assert.equal(await reload.api.pendingCount({...binding, authSession: 'different-session'}), 0);
  await reload.api.signOut(binding);
  assert.equal(entries.length, 0);
  await reload.api.start(binding);
  assert.equal(reload.api.snapshot().loaded, false);
});

test('a second tab clears an optimistic journal entry drained by the first', async () => {
  const {tab, entries} = fixture();
  const a = tab(), b = tab();
  const rows = [];
  const binding = session('A', async (path, body) => {
    if (isLoad(path)) return response(...rows);
    const {id, kind, patch: data} = body.p_changes[0];
    rows.push({id, kind, data, version: 1});
    return {status: 'saved'};
  });
  await a.api.start(binding);
  await b.api.start(binding);
  await b.api.save([project('Second tab')]);
  assert.equal(entries.length, 1);
  await a.api.sync();
  await b.api.sync();
  assert.equal(b.api.snapshot().pending, 0);
  assert.equal(b.api.snapshot().items[0].version, 1);
  await a.api.signOut();
});

test('an explicit sign-out waits for a wipe already triggered by revocation', async () => {
  const {tab, journal, entries} = fixture();
  const {api} = tab();
  const wipe = journal.wipe;
  let finishWipe, denied = false;
  journal.wipe = scope => new Promise(resolve => {
    finishWipe = async () => { await wipe(scope); resolve(); };
  });
  const binding = session('A', async () => {
    if (denied) throw Object.assign(new Error('Revoked'), {status: 403});
    return response();
  });
  await api.start(binding);
  await api.save([project('Discard on revocation')]);
  denied = true;
  const checking = api.sync();
  await until(() => finishWipe);
  assert.equal(api.snapshot().loaded, false);
  assert.equal(entries.length, 1);
  let signedOut = false;
  const signingOut = api.signOut(binding).then(() => { signedOut = true; });
  await wait(0);
  assert.equal(signedOut, false);
  await finishWipe();
  await Promise.all([signingOut, checking]);
  assert.equal(entries.length, 0);
});
