'use strict';

const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const {editorState, changesBetween} = require('../app-patches/v727/workspace-model.js');

const buildDir = process.env.HDG_V727_BUILD_DIR;
assert.ok(buildDir, 'Set HDG_V727_BUILD_DIR to the directory of the three built HTML files.');
const loadBuild = name => readFileSync(join(buildDir, name), 'utf8');
const community = loadBuild('v727-community.html');
function script(id) {
  const tag = '<script id="' + id + '">';
  assert.ok(community.includes(tag), id);
  const start = community.indexOf(tag) + tag.length;
  return community.slice(start, community.indexOf('</script>', start));
}

test('retains offline Projects, enables only Community, and scrubs the shared payload', () => {
  assert.match(loadBuild('HelloDivisionG_v727.html'), /<script id="v614-projects-workspace">/);
  for (const build of [community, loadBuild('v727-member.html')]) {
    assert.doesNotMatch(build, /id="manualTaskForm"|db\.database\.tasks\.(?:push|unshift)|function saveManualTask/);
    assert.match(build, /db\.database\.tasks=\[\];/);
    assert.match(build, /function dismissAutoTask/);
  }
  const member = loadBuild('v727-member.html');
  assert.doesNotMatch(member, /id="v727-personal-workspace-client"/);
  assert.match(member, /if\(id==='projects'\) return false;/);
  const module = {exports: {}};
  vm.runInNewContext(script('hdg-cloud-adapter'), {module});
  const original = {database: {tasks: ['legacy text'], workspaceV614: {private: true}, taskDismissals: ['kept']}};
  const clean = module.exports.shared(original);
  assert.deepEqual(JSON.parse(JSON.stringify(clean.database)), {tasks: [], taskDismissals: ['kept']});
  assert.equal(original.database.tasks.length, 1);
  assert.match(community, /p_payload:shared\(job.payload\)/);
  assert.match(community, /logout\?scope=local/);
});

test('maps field bases, in-batch recurring links, and server-side cascade deletes', () => {
  const rows = [
    {id: 'p', kind: 'project', version: 4, data: {name: 'Synthetic'}},
    {id: 'm', kind: 'meeting', version: 3, project_id: 'p', data: {title: 'Synthetic meeting', status: 'scheduled'}},
    {id: 'a', kind: 'action', version: 2, meeting_id: 'm', project_id: 'p', data: {text: 'Synthetic action'}},
    {id: 'u', kind: 'update', version: 1, project_id: 'p', data: {text: 'Synthetic update'}},
  ];
  const before = editorState(rows);
  const after = structuredClone(before);
  Object.assign(after.meetings[0], {status: 'done', nextId: 'next'});
  after.meetings.push({id: 'next', projectId: 'p', title: 'Next meeting', status: 'scheduled'});
  assert.deepEqual(changesBetween(before, after), [
    {id: 'm', kind: 'meeting', version: 3, patch: {status: 'done', next_id: 'next'}, base: {status: 'scheduled', next_id: null}},
    {id: 'next', kind: 'meeting', version: 0, patch: {project_id: 'p', title: 'Next meeting', status: 'scheduled'}, base: {}}
  ]);
  after.projects = [];
  after.updates = [];
  after.meetings = before.meetings.map(row => ({...row, projectId: ''}));
  after.actions = before.actions.map(row => ({...row, projectId: ''}));
  assert.deepEqual(changesBetween(before, after), [{id: 'p', kind: 'project', version: 4, patch: {}, base: {}, delete: true}]);
});

test('editor opens after a private load, saves an edit to the private client, and clears on close', () => {
  const closed = {loaded: false, recovery: [], items: [], pending: 0};
  const item = {id: 'test-project', kind: 'project', version: 1, data: {name: 'Owner <sentinel>', status: 'Active'}};
  let snapshot = closed, notify;
  const handlers = {}, saves = [];
  const root = {
    innerHTML: '', dataset: {},
    addEventListener(type, fn) { handlers[type] = fn; },
    replaceChildren() { this.innerHTML = ''; },
    contains() { return false; }
  };
  const link = {hidden: true};
  const badge = {hidden: true, textContent: '', classList: {toggle() {}, remove() {}}};
  const projects = {hidden: true};
  const nodes = {pwRoot: root, v727ProjectsNav: link, pwNavBadge: badge, projects};
  const location = {hash: '#projects', pathname: '/', search: ''};
  const document = {
    readyState: 'complete',
    getElementById: id => nodes[id],
    body: {classList: {contains: name => name === 'hdg-authorized'}}
  };
  const workspace = {
    snapshot: () => snapshot,
    subscribe(listener) { notify = listener; notify(snapshot); },
    save(changes) {
      saves.push(changes);
      snapshot = {...snapshot, items: [{...item, version: 2, data: {...item.data, ...changes[0].patch}}]};
      return Promise.resolve();
    }
  };
  vm.runInNewContext(script('v727-projects-editor'), {
    window: {hdgPersonalWorkspace: workspace, hdgProjectsModel: {editorState, changesBetween}},
    document, location, crypto: webcrypto, structuredClone,
    history: {replaceState() { location.hash = ''; }},
    MutationObserver: class { observe() {} },
    esc: value => String(value).replace(/</g, '&lt;').replace(/>/g, '&gt;')
  });
  assert.equal(link.hidden, true);
  assert.equal(location.hash, '');
  assert.equal(root.innerHTML, '');

  projects.hidden = false;
  snapshot = {...closed, loaded: true, status: 'ready', items: [item]};
  notify(snapshot);
  assert.equal(link.hidden, false);
  assert.match(root.innerHTML, /Owner &lt;sentinel&gt;/);
  assert.match(root.innerHTML, /Import from offline backup/);
  assert.doesNotMatch(root.innerHTML, /Export notes|Add to calendar/);
  handlers.input({target: {dataset: {k: 'project', f: 'name', id: item.id}, value: 'Owner revised'}});
  assert.deepEqual(saves[0], [{id: item.id, kind: 'project', version: 1, patch: {name: 'Owner revised'}, base: {name: 'Owner <sentinel>'}}]);

  location.hash = '#projects';
  snapshot = closed;
  notify(closed);
  assert.equal(link.hidden, true);
  assert.equal(location.hash, '');
  assert.equal(root.innerHTML, '');
  assert.equal(badge.textContent, '');
});

test('explicit sign-out syncs or discards edits and wipes before local-scope logout', async () => {
  for (const choice of ['cancel', 'sync', 'discard']) {
    let pending = 2, dialog, approve;
    const calls = [];
    const signedOut = new Promise(resolve => { approve = resolve; });
    const fakeDocument = {
      createElement() {
        const elements = {'[data-sync]': {}, '[role=status]': {}};
        dialog = {
          setAttribute() {},
          querySelector: selector => elements[selector],
          addEventListener(type, fn) { this[type+'Handler'] = fn; },
          remove() {},
          showModal() {},
          close(value) { this.returnValue = value; this.closeHandler(); }
        };
        return dialog;
      },
      body: {append() {}},
      getElementById() { return null; }
    };
    const workspace = {
      async pendingCount() { return pending; },
      async sync() { calls.push('sync'); pending = 0; },
      async signOut() { calls.push('wipe'); pending = 0; }
    };
    const window = {hdgPersonalWorkspace: workspace, addEventListener() {}};
    const ctx = {
      window, crypto: webcrypto, document: fakeDocument,
      sessionStorage: {setItem() {}, removeItem() {}},
      location: {pathname: '/', search: '', replace() { approve(); }},
      fetch: async url => {
        assert.ok(url.endsWith('/auth/v1/logout?scope=local'));
        calls.push('logout');
        return {ok: true, status: 200, async json() { return {}; }};
      },
      atob, setTimeout, clearTimeout
    };
    const adapter = script('hdg-cloud-adapter');
    const tail = "})(typeof window!=='undefined'?window:globalThis);";
    assert.ok(adapter.includes(tail));
    vm.runInNewContext(adapter.replace(tail, 'global.testOnly={setSession,signOut};\n'+tail), ctx);
    window.testOnly.setSession({access_token: 'test', user: {id: 'test'}, expires_at: Date.now()/1000+3600});
    const result = window.testOnly.signOut();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(dialog.innerHTML, /Sync now/);
    assert.match(dialog.innerHTML, /Discard and sign out/);
    if (choice === 'sync') await dialog.querySelector('[data-sync]').onclick();
    else dialog.close(choice);
    if (choice !== 'cancel') await signedOut;
    await result;
    assert.deepEqual(calls, choice === 'cancel' ? [] : choice === 'sync' ? ['sync', 'wipe', 'logout'] : ['wipe', 'logout']);
  }
});
