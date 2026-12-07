const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('../../docs/cloud-sync.js', 'file://' + __filename), 'utf8');

function fixture(mode, path = '') {
  const requests = [];
  const writes = [];
  const nodes = new Map();
  class Element {
    constructor() {
      this.children = [];
      this.dataset = {};
      this.value = "";
      this.classList = { add() {}, remove() {} };
    }
    set innerHTML(value) {
      for (const match of value.matchAll(/id="([^"]+)"/g)) nodes.set(match[1], new Element());
    }
    appendChild(node) {
      if (node.id) nodes.set(node.id, node);
      this.append(node);
    }
    append(...nodes) { this.children.push(...nodes); }
    remove() {}
    querySelector() { return this.heading ??= new Element(); }
    addEventListener() {}
    get childElementCount() { return this.children.length; }
  }
  const body = new Element();
  const confirmed = {
    access_token: 'fixture-token', expires_at: Date.now() / 1000 + 3600, user: { id: 'fixture' }
  };
  const context = {
    HDG_ENTRY_LOADER: true, TextDecoder, URLSearchParams, Date, structuredClone,
    crypto: { randomUUID: () => 'fixture-request-id' },
    location: { search: path, hash: '', protocol: 'https:' },
    sessionStorage: { getItem: key => mode && key==='hdg.cloud.session.v1:https://ovmdhkrkogivlvjnbqpj.supabase.co' ? JSON.stringify(confirmed) : null },
    document: {
      body, getElementById: id => nodes.get(id), createElement: () => new Element(),
      open() {}, write(html) { writes.push(html); }, close() {}, addEventListener() {}
    },
    setInterval() {}, addEventListener() {},
    async fetch(url, options) {
      requests.push({ url, headers: options.headers });
      const route = new URL(url).pathname;
      return {
        ok: true, headers: new Headers(),
        arrayBuffer: async () => new TextEncoder().encode(route.endsWith('/v987-member.html')
          ? '<script id="hdg-member-context">/* HDG_MEMBER_V632_CONTEXT */</script>'
          : '<script id="hdg-cloud-adapter">const CONFIG={url:"https://fixture.supabase.co",key:"fixture"};</script><script>window.__HDG_APP_RELEASE__="v987-community";</script>').buffer,
        json: async () => {
          if (route.endsWith('hdg_current_release')) {
            const channel = mode === 'leader' ? 'community' : 'member';
            return {channel, version:'v987', file:'v987-'+channel+'.html'};
          }
          if (route.endsWith('hdg_dcp_report')) return {year:'2026-2027', clubs:{}};
          if (route.endsWith('hdg_access_mode')) return mode;
          if (route.endsWith('hdg_member_community')) return { clubs: [{ name: 'Fixture Club' }], meetings: [], memberName:'Fixture Member' };
          if (route.endsWith('hdg_sync_state')) return [{ revision: 1 }];
          if (route.endsWith('hdg_open_ballot')) return { title: 'Fixture ballot', choices: {} };
          throw new Error('Unexpected request ' + route);
        }
      };
    }
  };
  context.window = context;
  vm.runInNewContext(source, context);
  return { requests, writes, nodes, body, cloud: context.HDGCloud };
}

async function verifyCacheOrder() {
  const { serializeCacheWrites } = require('../../docs/cloud-sync.js');
  const events = [];
  let finishFirst;
  const write = serializeCacheWrites(async value => {
    events.push('start ' + value);
    if (value === 'startup') await new Promise(resolve => { finishFirst = resolve; });
    events.push('finish ' + value);
    if (value === 'failed') throw Error('fixture write error');
  });
  const first = write('startup');
  const second = write('server');
  await Promise.resolve();
  assert.deepEqual(events, ['start startup']);
  finishFirst();
  await Promise.all([first, second]);
  assert.deepEqual(events, ['start startup', 'finish startup', 'start server', 'finish server']);
  await assert.rejects(write('failed'));
  await write('next');
  assert.equal(events.at(-1), 'finish next');
}

async function main() {
  await verifyCacheOrder();
  let app = fixture(null, '?view=signup');
  await app.cloud.boot();
  assert.equal(app.nodes.get('hdg-sign-in').textContent, 'Create account');
  assert.equal(app.nodes.get('hdg-password').autocomplete, 'new-password');
  assert.equal(app.requests.length, 0);

  app = fixture('none');
  await app.cloud.boot();
  assert.equal(app.requests.length, 1);
  assert.match(app.nodes.get('hdg-auth-message').textContent, /not matched/);
  assert.equal(app.writes.length, 0);

  app = fixture('member');
  await app.cloud.boot();
  assert.equal(app.requests.length, 4);
  assert.match(app.requests[1].url, /hdg_member_community$/);
  assert.match(app.requests[3].url, /v987-member\.html$/);
  assert.equal(app.writes.length, 1);
  assert.match(app.writes[0], /HDG_MEMBER_V632_CONTEXT=.*Fixture Club/);
  assert.match(app.writes[0], /"memberName":"Fixture Member"/);

  app = fixture('leader');
  await app.cloud.boot();
  assert.equal(app.requests.length, 4);
  assert.match(app.requests[3].url, /v987-community\.html$/);
  assert.equal(app.requests[3].headers.Authorization, 'Bearer fixture-token');
  assert.equal(app.writes.length, 1);

  const report = await app.cloud.dcpReport();
  assert.equal(report.year, '2026-2027');
  assert.equal(app.requests.at(-1).headers.Authorization, 'Bearer fixture-token');

  app = fixture(null);
  const ballot = await app.cloud.openBallot('fixture-token');
  assert.equal(ballot.title, 'Fixture ballot');
  assert.equal(app.requests[0].headers.Authorization, undefined);
  console.log('PASS: sign-up, unmatched login, member-only request, protected leader load, and anonymous ballot');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
