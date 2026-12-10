"""Install and verify private Projects on the provisioned synthetic TEST project."""
import copy
import json
import time
import uuid

from setup_test_project import ACCOUNTS
from test_env import ROOT, load_local, request, sql

SCHEMA = ROOT / 'deployment' / 'schema'
ITEMS = '/rest/v1/hdg_personal_workspace_items'
SHARED = '/rest/v1/hdg_sync_state?division_code=eq.G&select=payload,revision'
DENIED = (401, 403)
NEW = ('030_personal_workspace.sql', '031_shared_save_private_guard.sql')
ROLLBACK = ('031_shared_save_private_guard_rollback.sql', '030_personal_workspace_rollback.sql')


def uid():
    return str(uuid.uuid4())


def migration(files):
    return '\n'.join((SCHEMA / name).read_text() for name in files)


def expect(response, statuses, label):
    status, data = response
    assert status in statuses, f'{label}: HTTP {status}, expected {statuses}'
    return data


def change(item, kind, version, patch=None, base=None, delete=False):
    return {'id': item, 'kind': kind, 'version': version, 'patch': patch or {},
            'base': base or {}, 'delete': delete}


class Checks:
    def __init__(self, config):
        self.key = config['publishable_key']
        roles = ('dd_g', 'ad_g1', 'admin', 'member')
        self.ids = {role: str(uuid.UUID(config['accounts'][role]['id'])) for role in roles}
        self.tokens = {}
        for role in roles:
            account = config['accounts'][role]
            assert account['email'] == ACCOUNTS[role], f'Expected a synthetic {role} account'
            login = expect(self.http('POST', '/auth/v1/token?grant_type=password',
                                     body={'email': account['email'], 'password': account['password']}),
                           (200,), f'sign in {role}')
            assert login['user']['id'] == self.ids[role]
            self.tokens[role] = login['access_token']
        self.requests = set()
        self.items = set()
        self.quota_items = set()
        self.scope = (self.ids['dd_g'], self.ids['ad_g1'])
        self.original_access = None

    def http(self, method, path, role=None, body=None, headers=None):
        return request(method, path, self.key, self.tokens.get(role), body, headers)

    def rpc(self, role, name, body):
        return self.http('POST', '/rest/v1/rpc/' + name, role, body)

    def load(self, role):
        return expect(self.rpc(role, 'hdg_load_personal_workspace', {}), (200,), f'load {role}')

    def save(self, role, changes, status='saved', request_id=None, imported=False):
        ref = request_id or uid()
        self.requests.add(ref)
        self.items.update(row['id'] for row in changes)
        response = self.rpc(role, 'hdg_save_personal_workspace',
                            {'p_request_id': ref, 'p_changes': changes, 'p_import': imported})
        if isinstance(status, int):
            expect(response, (status,), f'rejected workspace save as {role}')
        else:
            result = expect(response, (200,), f'workspace save as {role}')
            assert result == {'status': status}, f'Expected workspace save {status} as {role}'
        return ref

    def rows(self, role, owner, item=None):
        path = f'{ITEMS}?user_id=eq.{self.ids[owner]}'
        if item:
            path += f'&id=eq.{item}'
        return expect(self.http('GET', path, role), (200,), f'direct select as {role}')

    def setup_approvals(self):
        first, second = self.scope
        target = f"division_code='G' and user_id in ('{first}','{second}')"
        self.original_access = sql(f'select * from public.hdg_officer_access where {target}')
        sql(f"""
            insert into public.hdg_officer_access(user_id,division_code,app_role,active)
            values ('{first}','G','administrator',true), ('{second}','G','officer',true)
            on conflict (user_id,division_code) do update set app_role=excluded.app_role, active=true;
        """)

    def cleanup(self):
        def match(values):
            return ','.join(f"'{value}'" for value in values) or 'null'

        if self.requests or self.items or self.quota_items:
            owners = match(self.scope)
            sql(f"""
                delete from hdg_personal_workspace_private.receipts
                where user_id in ({owners}) and request_id in ({match(self.requests)});
                delete from public.hdg_personal_workspace_items
                where user_id in ({owners}) and id in ({match(self.items | self.quota_items)});
            """)
        if self.original_access is not None:
            original = {entry['user_id']: entry for entry in self.original_access}
            for role, owner in zip(('dd_g', 'ad_g1'), self.scope):
                target = f"division_code='G' and user_id='{owner}'"
                if owner not in original:
                    sql(f'delete from public.hdg_officer_access where {target}')
                    continue
                row = original[owner]
                assert row['app_role'] in ('administrator', 'officer'), f'Unexpected {role} approval fixture'
                sql(f"update public.hdg_officer_access set app_role='{row['app_role']}', "
                    f"active={str(row['active']).lower()} where {target}")

    def access(self):
        a, b = 'dd_g', 'ad_g1'
        projects = {a: uid(), b: uid()}
        for role in (a, b):
            self.save(role, [change(projects[role], 'project', 0, {'name': f'Synthetic {role} project'})])
        for actor, other in ((a, b), (b, a)):
            target = projects[other]
            owner = self.ids[other]
            before, = self.rows(other, other, target)
            assert not self.rows(actor, other, target)
            assert not any(row['id'] == target for row in self.load(actor)['items'])
            path = f'{ITEMS}?user_id=eq.{owner}&id=eq.{target}'
            insert = {'user_id': owner, 'id': uid(), 'kind': 'project', 'data': {'name': 'Synthetic spoof'}}
            for method, uri, body in (('POST', ITEMS, insert), ('PATCH', path, {'data': {'name': 'Spoof'}}),
                                       ('DELETE', path, None)):
                expect(self.http(method, uri, actor, body, {'Prefer': 'return=representation'}),
                       DENIED, f'direct cross-owner {method}')
            self.save(actor, [change(target, 'project', 1, {'goal': 'Spoof'}, {'goal': None})], 'conflict')
            self.save(actor, [change(target, 'project', 1, delete=True)], 'conflict')
            forged = {**change(uid(), 'project', 0, {'name': 'Spoof'}), 'user_id': owner}
            self.save(actor, [forged], 400)
            self.save(actor, [change(uid(), 'meeting', 0, {'title': 'Spoof', 'project_id': target})], 400)
            assert self.rows(other, other, target) == [before], 'Cross-owner write changed the target'
        own = uid()
        self.save(b, [change(own, 'project', 0, {'name': 'B owns this'})])
        self.save(b, [change(own, 'project', 1, {'name': 'B updated it'}, {'name': 'B owns this'})])
        assert self.rows(b, b, own)[0]['data']['name'] == 'B updated it'
        self.save(b, [change(own, 'project', 2, delete=True)])
        assert not self.rows(b, b, own)
        for owner in (a, b):
            assert not self.rows('admin', owner)
        assert not ({projects[a], projects[b]} & {row['id'] for row in self.load('admin')['items']})
        expect(self.http('GET', ITEMS), (*DENIED, 404), 'anon direct select')
        for method, path, body in (
            ('POST', ITEMS, {'user_id': self.ids[a], 'id': uid(), 'kind': 'project', 'data': {'name': 'Anon'}}),
            ('PATCH', f'{ITEMS}?id=eq.{projects[a]}', {'data': {'name': 'Anon'}}),
            ('DELETE', f'{ITEMS}?id=eq.{projects[a]}', None),
        ):
            expect(self.http(method, path, body=body), (*DENIED, 404), f'anon {method}')
        expect(self.rpc(None, 'hdg_load_personal_workspace', {}), (*DENIED, 404), 'anon load')
        expect(self.rpc(None, 'hdg_save_personal_workspace',
                        {'p_request_id': uid(), 'p_changes': [change(uid(), 'project', 0, {'name': 'Anon'})]}),
               (*DENIED, 404), 'anon save')
        expect(self.rpc('member', 'hdg_load_personal_workspace', {}), DENIED, 'member load')
        sql(f"update public.hdg_officer_access set active=false where user_id='{self.ids[b]}' and division_code='G'")
        try:
            assert not self.rows(b, b)
            expect(self.rpc(b, 'hdg_load_personal_workspace', {}), DENIED, 'revoked leader load')
            self.save(b, [change(uid(), 'project', 0, {'name': 'Revoked'})], 403)
        finally:
            sql(f"update public.hdg_officer_access set active=true where user_id='{self.ids[b]}' and division_code='G'")
        return projects

    def versions(self, project):
        a, b = 'dd_g', 'ad_g1'
        original, = self.rows(a, a, project)
        first = [change(project, 'project', 1, {'goal': 'Own first edit'}, {'goal': None})]
        retry = self.save(a, first)
        self.save(a, first, request_id=retry)
        updated, = self.rows(a, a, project)
        assert updated['version'] == 2 and updated['updated_at'] > original['updated_at']
        self.save(a, [change(project, 'project', 1, {'due': '2026-12-12'}, {'due': None})])
        collision = [change(project, 'project', 1, {'goal': 'Own competing edit'}, {'goal': None})]
        recovery = self.save(a, collision, 'conflict')
        self.save(a, collision, 'conflict', request_id=recovery)
        self.save(a, collision, 400, request_id=retry)
        assert self.rows(a, a, project)[0]['version'] == 3
        assert any(entry['request_id'] == recovery for entry in self.load(a)['recovery'])
        assert not any(entry['request_id'] == recovery for entry in self.load(b)['recovery'])
        self.save(a, [change(project, 'project', 1, delete=True)], 'conflict')
        meeting, following, action, update = uid(), uid(), uid(), uid()
        self.save(a, [
            change(action, 'action', 0, {'text': 'Own action', 'project_id': project, 'meeting_id': meeting}),
            change(meeting, 'meeting', 0, {'title': 'Own meeting', 'project_id': project, 'next_id': following}),
            change(following, 'meeting', 0, {'title': 'Own recurring meeting'}),
            change(update, 'update', 0, {'text': 'Own progress', 'project_id': project}),
        ])
        self.save(a, [change(project, 'project', 3, delete=True)])
        assert not self.rows(a, a, project) and not self.rows(a, a, update)
        item, = self.rows(a, a, meeting)
        assert item['project_id'] is None and item['version'] == 2
        assert self.rows(a, a, action)[0]['project_id'] is None
        self.save(a, [change(following, 'meeting', 1, delete=True)])
        assert self.rows(a, a, meeting)[0]['next_id'] is None
        self.save(a, [change(meeting, 'meeting', 3, delete=True)])
        assert not self.rows(a, a, meeting) and not self.rows(a, a, action)
        self.save(a, [change(meeting, 'meeting', 3, {'title': 'Stale'}, {'title': 'Own meeting'})], 'conflict')

    def imports_and_limits(self):
        a, b = 'dd_g', 'ad_g1'
        for kind, fields in (
            ('project', {'name': 'x' * 257}), ('meeting', {'notes': 'é' * 8193}),
            ('meeting', {key: 'x' * 16384 for key in ('agenda', 'attendees', 'notes', 'decisions')}),
            ('action', {'done': 'true'}), ('project', {'unexpected': 'x'}),
        ):
            self.save(a, [change(uid(), kind, 0, fields)], 400)
        project, meeting = uid(), uid()
        batch = [change(project, 'project', 0, {'name': 'Imported synthetic project'}),
                 change(meeting, 'meeting', 0, {'title': 'Imported synthetic meeting', 'project_id': uid()})]
        self.save(a, batch, 400, imported=True)
        assert not self.rows(a, a, project) and not self.load(a)['imported'], 'Partial import persisted'
        batch[1]['patch']['project_id'] = project
        receipt = self.save(a, batch, imported=True)
        self.save(a, batch, request_id=receipt, imported=True)
        assert self.load(a)['imported'] and not self.load(b)['imported']
        self.save(a, [change(uid(), 'project', 0, {'name': 'Second import'})], 400, imported=True)

        owner = self.ids[b]
        for expression, count in (
            ("jsonb_build_object('name','Synthetic cap')",
             f"(select 2000-count(*) from public.hdg_personal_workspace_items where user_id='{owner}' and deleted_at is null)"),
            ("jsonb_build_object('notes',repeat('x',16000))", "523"),
        ):
            created = sql(f"""
                insert into public.hdg_personal_workspace_items(user_id,id,kind,data)
                select '{owner}',gen_random_uuid(),'meeting',{expression} from generate_series(1,{count})
                returning id
            """)
            self.quota_items = {row['id'] for row in created}
            self.save(b, [change(uid(), 'meeting', 0, {'notes': 'x' * 16384})], 400)
            ids = ','.join(f"'{item}'" for item in self.quota_items)
            if ids:
                sql(f"delete from public.hdg_personal_workspace_items where user_id='{owner}' and id in ({ids})")
            self.quota_items.clear()

    def shared(self):
        a = 'dd_g'
        row, = expect(self.http('GET', SHARED, a), (200,), 'read normal shared state')
        payload = copy.deepcopy(row['payload'])
        rev = row['revision']
        assert payload['database']['tasks'] == [] and 'workspaceV614' not in payload['database']
        if not payload['database']['taskDismissals']:
            payload['database']['taskDismissals'] = [
                {'id': 'synthetic-dismissal-1', 'reason': 'Compatibility fixture'},
                {'id': 'synthetic-dismissal-2', 'reason': 'Compatibility fixture'},
            ]
        dismissals = copy.deepcopy(payload['database']['taskDismissals'])

        def send(body, revision, request_id):
            return self.rpc(a, 'hdg_save_web_state', {'p_expected_revision': revision,
                                                     'p_payload': body, 'p_request_id': request_id})

        forbidden = []
        for key, value in (('workspaceV614', None), ('workspaceV614', {'version': 1}),
                           ('tasks', [{'id': 'synthetic-manual'}])):
            for base in (rev, rev - 1):
                invalid = copy.deepcopy(payload)
                invalid['database'][key] = value
                ref = uid()
                forbidden.append(ref)
                rejection = expect(send(invalid, base, ref), (400,), 'reject shared private fields')
                assert rejection.get('code') == '22023' and rejection.get('message', '').startswith('Private workspace')
        assert expect(self.http('GET', SHARED, a), (200,), 'unchanged shared state') == [row]
        request_ids = ','.join(f"'{item}'" for item in forbidden)
        counts, = sql(f"""
            select (select count(*) from hdg_sync_private.save_receipts where request_id in ({request_ids})) as receipts,
                   (select count(*) from hdg_sync_private.superseded_saves where request_id in ({request_ids})) as stale
        """)
        assert counts == {'receipts': 0, 'stale': 0}, 'Rejected records reached shared recovery'
        rev = expect(send(payload, rev, uid()), (200,), 'accept normal shared save')['revision']

        # iPhone CloudSync.saveContestPlacement reads the latest full payload, fills
        # the three contest buckets, merges one placement, and uses the same RPC.
        phone, = expect(self.http('GET', SHARED, a), (200,), 'phone fetch latest state')
        assert phone['revision'] == rev
        phone_payload = phone['payload']
        placements = phone_payload['database'].setdefault('contestResults', {})
        for scope in ('club', 'area', 'division'):
            placements.setdefault(scope, {})
        placements['club'].setdefault('synthetic-projects-test', {}).update({'first': 'Synthetic winner'})
        expected = expect(send(phone_payload, rev, uid()), (200,), 'accept iPhone contest write')['revision']
        final, = expect(self.http('GET', SHARED, a), (200,), 'verify shared state')
        assert final['revision'] == expected
        db = final['payload']['database']
        assert db['tasks'] == [] and db['taskDismissals'] == dismissals and 'workspaceV614' not in db


def main():
    config = load_local()
    suite = Checks(config)
    # Rehearse both migrations and roll back the transaction, then apply the pair
    # twice to exercise the idempotent path. Never apply rollback files on live data.
    sql('begin;\n' + migration(NEW) + '\nrollback;')
    sql('begin;\n' + migration(NEW) + '\ncommit;')
    sql('begin;\n' + migration(NEW) + '\ncommit;')
    writer, = sql("""
        select not rolcanlogin and not rolbypassrls and not rolsuper
         and not pg_has_role('authenticated',oid,'MEMBER')
         and not pg_has_role('anon',oid,'MEMBER')
         and not pg_has_role('service_role',oid,'MEMBER') as isolated
        from pg_roles where rolname='hdg_personal_workspace_writer'
    """)
    assert writer['isolated']
    acl = sql("""
        select role_name,
           has_table_privilege(role_name,'public.hdg_personal_workspace_items','SELECT') as can_read,
           has_table_privilege(role_name,'public.hdg_personal_workspace_items','INSERT, UPDATE, DELETE') as direct_write,
           has_function_privilege(role_name,'public.hdg_save_personal_workspace(uuid,jsonb,boolean)','EXECUTE') as can_save,
           has_function_privilege(role_name,'public.hdg_load_personal_workspace()','EXECUTE') as can_load
        from unnest(array['anon','authenticated','service_role']) as roles(role_name)
    """)
    for grant in acl:
        enabled = grant['role_name'] == 'authenticated'
        assert not grant['direct_write']
        assert grant['can_read'] == grant['can_save'] == grant['can_load'] == enabled
    tables = sql("""
        select relname, relrowsecurity and relforcerowsecurity
         and relowner <> (select oid from pg_roles where rolname='hdg_personal_workspace_writer') as protected
        from pg_class where oid in ('public.hdg_personal_workspace_items'::regclass,
                                  'hdg_personal_workspace_private.receipts'::regclass)
    """)
    assert len(tables) == 2 and all(table['protected'] for table in tables)
    try:
        suite.setup_approvals()
        # PostgREST reloads its schema cache asynchronously.
        for _ in range(20):
            if suite.rpc('dd_g', 'hdg_load_personal_workspace', {})[0] == 200:
                break
            time.sleep(0.5)
        projects = suite.access()
        suite.versions(projects['dd_g'])
        suite.imports_and_limits()
        suite.shared()
    finally:
        suite.cleanup()
    sql('begin;\n' + migration(ROLLBACK) + '\nrollback;')
    print('Private Projects access, versions, limits, import, rollback and shared-save checks passed on TEST.')


if __name__ == '__main__':
    main()
