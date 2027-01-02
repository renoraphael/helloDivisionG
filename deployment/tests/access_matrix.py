#!/usr/bin/env python3
"""Automatic access tests: sign in as each role and check what it can and cannot reach.

Runs against the TEST project only (synthetic data). Exit code 1 if any check fails,
which blocks a release (project/DISTRICT_PLAN.md rule 29).
Usage: python3 deployment/tests/setup_test_project.py   (once, or after a reset)
       python3 deployment/tests/access_matrix.py
"""
import re, sys, time, uuid
from concurrent.futures import ThreadPoolExecutor
from test_env import request, load_local

cfg = load_local()
KEY = cfg['publishable_key']
ROLES = list(cfg['accounts'])
results = []


def check(name, ok, detail=''):
    results.append((ok, name, detail))


def token(role):
    a = cfg['accounts'][role]
    s, r = request('POST', '/auth/v1/token?grant_type=password', KEY, body={'email': a['email'], 'password': a['password']})
    return r.get('access_token') if s == 200 else None


def rpc(fn, tok, body=None):
    return request('POST', f'/rest/v1/rpc/{fn}', KEY, tok, body or {})


T = {r: token(r) for r in ROLES}
T['signed_out'] = None
for r in ROLES:
    check(f'{r} can sign in', bool(T[r]))

# 1. Access mode for every role
# A deactivated officer who is still an active club member drops back to member access.
expected_mode = {'admin': 'leader', 'officer': 'leader', 'inactive_officer': 'member', 'member': 'member',
                 'past_member': 'none', 'beta': 'member', 'outsider': 'none'}
for r, want in expected_mode.items():
    s, got = rpc('hdg_access_mode', T[r])
    check(f'{r} access mode is {want}', s == 200 and got == want, f'{s} {got}')
s, got = rpc('hdg_access_mode', None)
check('signed-out cannot get a leader or member mode', got not in ('leader', 'member'), f'{s} {got}')

# 2. The shared division record (all member data) is readable by leaders only
for r in list(expected_mode) + ['signed_out']:
    s, rows = request('GET', '/rest/v1/hdg_sync_state?select=division_code', KEY, T[r])
    n = len(rows) if isinstance(rows, list) else 0
    want = 1 if expected_mode.get(r) == 'leader' else 0
    check(f'{r} sees {want} shared division record(s)', n == want, f'{s} {n}')

# 3. Officer approvals: each account sees only its own active row
for r in expected_mode:
    s, rows = request('GET', '/rest/v1/hdg_officer_access?select=user_id', KEY, T[r])
    ids = {x['user_id'] for x in rows} if isinstance(rows, list) else set()
    own = cfg['accounts'][r]['id']
    check(f'{r} sees no other account approvals', ids <= {own}, f'{s} {len(ids)}')

# 4. Member Community projection: members and leaders only
for r, mode in expected_mode.items():
    s, body = rpc('hdg_member_community', T[r])
    allowed = mode in ('leader', 'member')
    check(f'{r} {"can" if allowed else "cannot"} open the Community projection', (s == 200) == allowed, str(s))
s, body = rpc('hdg_member_community', None)
check('signed-out cannot open the Community projection', s != 200, str(s))
s, body = rpc('hdg_member_community', T['member'])
if s == 200:
    text = str(body)
    check('Community projection carries no member emails', '@example.com' not in text.replace(cfg['accounts']['officer']['email'], ''), '')

# 041. Test Cross exists only in the individual G membership table, with a role in K.
# The inactive approval fixture is still a G member. Neither receives leader access.
if s == 200:
    clubs = {c['number'] for c in body['clubs']}
    check('041 only approved G clubs appear in Community', clubs == {'09000001', '09000002'})
    roster = {m['name'] for m in body['agendaMembers']}
    check('041 table-only active member appears in the agenda', 'Test Cross' in roster)
    check('041 past and other-division members are excluded',
          not roster.intersection({'Test Past Member', 'Test Member K'}))
    check('041 no raw member records in Community',
          all(set(m) == {'name', 'clubNumber', 'nicknames'} for m in body['agendaMembers']))
for role, expected in [('cross', 'member'), ('member_k', 'none')]:
    status, mode = rpc('hdg_access_mode', token(role))
    check(f'041 {role} access follows approved G membership', status == 200 and mode == expected)

# 043. An approved login by itself is not a division editing assignment.
for role in ('officer', 'ad_g1', 'member', 'council_k', 'signed_out', 'dd_k'):
    bearer = T.get(role) or (token(role) if role != 'signed_out' else None)
    status, _ = rpc('hdg_save_division_section', bearer, {
        'p_division': 'G', 'p_section': 'syntheticProbe', 'p_items': {'': True}, 'p_shape': 'value'})
    check(f'043 {role} cannot edit G-wide settings', status in (401, 403))
for role in ('admin', 'dd_g'):
    bearer = T[role]
    status, saved = rpc('hdg_save_division_section', bearer, {
        'p_division': 'G', 'p_section': 'syntheticProbe', 'p_items': {'': True}, 'p_shape': 'value'})
    check(f'043 {role} has scoped G section access', status == 200 and saved.get('value') is True)
for role in ('officer', 'member', 'ad_g1', 'dd_k'):
    status, rows = request('GET', '/rest/v1/hdg_division_section_items?section=eq.syntheticProbe', KEY, T[role])
    check(f'043 {role} cannot read the G probe', status == 200 and rows == [])

# Stage 7 private routines stay unavailable to every app role.
from test_env import sql
private7 = sql("""select count(*) n from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 cross join (values ('anon'),('authenticated'),('service_role')) r(role)
 where n.nspname='hdg_sync_private' and p.proname in ('stage7_refresh','stage7_batch','guard_frozen')
 and has_function_privilege(r.role,p.oid,'execute')""")
check('Stage 7 copy and internal writers are administrator only', private7 and int(private7[0]['n']) == 0)
for name in ('hdg_stage7_apply', 'hdg_stage7_resume', 'hdg_stage7_state'):
    args = {} if name.endswith('state') else {'p_request_id':str(uuid.uuid4()),'p_changes':[]}
    for r in ('signed_out','member','admin'):
        status, _ = rpc(name, T[r], args)
        check(f'{name} is closed to {r} before switch',status in (401,403))
# 5. Saving the shared record: active officers only; private tables are not reachable
for r in ('member', 'beta', 'outsider', 'inactive_officer', 'past_member'):
    s, body = rpc('hdg_save_web_state', T[r], {'p_expected_revision': 1, 'p_payload': {}, 'p_request_id': str(uuid.uuid4())})
    check(f'{r} cannot save the shared record', s != 200, str(s))
s, rows = request('GET', '/rest/v1/hdg_sync_state?select=revision,payload', KEY, T['officer'])
if s == 200 and rows:
    import time
    t0 = time.time()
    old_rev = rows[0]['revision'] - 1
    late = dict(rows[0]['payload']); late['settings'] = dict(late['settings'], divisionDirector='Late Edit')
    s, body = rpc('hdg_save_web_state', T['officer'], {'p_expected_revision': old_rev,
                  'p_payload': late, 'p_request_id': str(uuid.uuid4())})
    quick = time.time() - t0 < 10
    check('a late save answers at once with no error', s == 200 and quick, f'{s} {round(time.time() - t0, 1)}s')
    check('a late save is marked set aside and keeps the app on its old revision (so it reloads)',
          isinstance(body, dict) and body.get('superseded') is True and body.get('revision') == old_rev, str(body)[:120])
    s2, now_rows = request('GET', '/rest/v1/hdg_sync_state?select=revision,payload', KEY, T['officer'])
    check('a late save does not change the newer shared data',
          now_rows[0]['revision'] == rows[0]['revision'] and now_rows[0]['payload']['settings'].get('divisionDirector') != 'Late Edit', '')
    # v771 (database plan stage 2): the app leaves its built-in logos out of the shared record.
    cur = now_rows[0]
    slim = dict(cur['payload']); slim['database'] = dict(slim['database'], assets={})
    s, body = rpc('hdg_save_web_state', T['officer'], {'p_expected_revision': cur['revision'],
                  'p_payload': slim, 'p_request_id': str(uuid.uuid4())})
    s2, after = request('GET', '/rest/v1/hdg_sync_state?select=revision,payload', KEY, T['officer'])
    check('a save without the built-in logos is accepted and keeps an empty assets list',
          s == 200 and isinstance(body, dict) and not body.get('superseded') and after[0]['revision'] == cur['revision'] + 1
          and after[0]['payload']['database'].get('assets') == {}, str(body)[:120])
    gone = dict(after[0]['payload']); gone['database'] = {k: v for k, v in gone['database'].items() if k != 'assets'}
    s, body = rpc('hdg_save_web_state', T['officer'], {'p_expected_revision': after[0]['revision'],
                  'p_payload': gone, 'p_request_id': str(uuid.uuid4())})
    check('a save that drops the assets field altogether is still refused', s != 200, str(s))
for schema, table in (('hdg_sync_private', 'revision_history'), ('hdg_community_private', 'votes'), ('hdg_private', 'web_imports')):
    for r in ('admin', 'member', 'signed_out'):
        s, body = request('GET', f'/rest/v1/{table}?select=*', KEY, T[r], headers={'Accept-Profile': schema})
        check(f'{r} cannot read {schema}.{table} directly', s != 200, str(s))

# 6. Officer management: administrators only
s, body = rpc('hdg_manage_officer', T['officer'], {'p_email': cfg['accounts']['outsider']['email'], 'p_active': True})
check('officer cannot approve new officers', s != 200, str(s))
s, body = rpc('hdg_manage_officer', T['member'], {'p_email': cfg['accounts']['outsider']['email'], 'p_active': True})
check('member cannot approve officers', s != 200, str(s))

# 7. Protected app files
files = {'v645-community.html': 'leader', 'v645-member.html': 'member'}
for r, mode in list(expected_mode.items()) + [('signed_out', 'none')]:
    for f, who in files.items():
        s, _ = request('GET', f'/storage/v1/object/authenticated/hdg-private-app/{f}', KEY, T[r] or KEY)
        allowed = mode == who
        check(f'{r} {"can" if allowed else "cannot"} download {f}', (s == 200) == allowed, str(s))

# 8. Ballots: leaders publish; anyone with the link votes once per browser; votes stay anonymous
MEETING = 'test-meeting-' + uuid.uuid4().hex[:8]
s, b = rpc('hdg_manage_ballot', T['member'], {'p_meeting_id': MEETING, 'p_action': 'publish', 'p_title': 'X',
                                              'p_choices': {'prepared': [], 'evaluation': [], 'topics': []}})
check('member cannot publish a ballot', s != 200, str(s))
choices = {'prepared': [{'id': 'p1', 'name': 'Speaker One'}], 'evaluation': [], 'topics': []}
s, b = rpc('hdg_manage_ballot', T['officer'], {'p_meeting_id': MEETING, 'p_action': 'publish', 'p_title': 'Test ballot', 'p_choices': choices})
check('officer can publish a ballot', s == 200 and isinstance(b, dict), str(s))
if s == 200:
    tok = b['token']
    s, o = rpc('hdg_open_ballot', None, {'p_token': tok})
    check('signed-out guest can open the ballot link', s == 200 and o and o.get('title') == 'Test ballot', str(s))
    browser = str(uuid.uuid4())
    vote = {'p_token': tok, 'p_browser_id': browser, 'p_choices': {'prepared': 'p1', 'evaluation': '', 'topics': ''}}
    s1, _ = rpc('hdg_cast_ballot', None, vote)
    s2, _ = rpc('hdg_cast_ballot', None, vote)
    s, st = rpc('hdg_manage_ballot', T['officer'], {'p_meeting_id': MEETING, 'p_action': 'status'})
    responses = st.get('responses') if isinstance(st, dict) else None
    check('a vote sent twice from one browser counts once', s1 == 200 and s2 == 200 and responses == 1, f'{responses}')
    s, st = rpc('hdg_manage_ballot', T['admin'], {'p_meeting_id': MEETING, 'p_action': 'status'})
    # 015: a meeting has one ballot, so another leader sees the same count (owner request 25 November 2026).
    check("another leader sees the same meeting's ballot count", isinstance(st, dict) and st.get('token') == tok and st.get('responses') == 1, str(s))
    rpc('hdg_manage_ballot', T['officer'], {'p_meeting_id': MEETING, 'p_action': 'close'})
    s, o = rpc('hdg_open_ballot', None, {'p_token': tok})
    check('a closed ballot link no longer opens', o in (None, ''), str(s))

# ---------------------------------------------------------------- 002 foundation: scoped access
P = cfg['people']
for r in ('dd_g', 'ad_g1', 'am', 'prm', 'cross', 'member_k', 'chair', 'past_ad', 'dd_k', 'council_k'):
    T[r] = token(r)


def seen_people(r):
    s, rows = request('GET', '/rest/v1/hdg_people?select=id', KEY, T[r])
    return {x['id'] for x in rows} if isinstance(rows, list) else set()


ALPHA = {P[k] for k in ('admin', 'officer', 'member', 'ad_g1', 'cross')}
BETA = {P[k] for k in ('inactive_officer', 'past_member', 'dd_g', 'prm', 'past_ad')}
KAPPA = {P[k] for k in ('am', 'member_k', 'chair', 'kappa_no_account')}      # area K1
KAPPA2 = {P[k] for k in ('dd_k', 'kappa2_no_account', 'council_k')}          # area K2
expect_people = {
    'member': {P['member']},                        # own record only
    'officer': ALPHA,                               # club officer: own club
    'ad_g1': ALPHA,                                 # Area Director G1: clubs in G1
    'dd_g': ALPHA | BETA,                           # Division Director G: all of G, not K
    'am': ALPHA | BETA | KAPPA | KAPPA2 | {P['pqd']},  # Administration Manager: everyone (the PQD has no club)
    'prm': {P['prm']},                              # PRM: roll-ups only, so own record only
    'cross': {P['cross']} | KAPPA,                  # member in G (own record) + Area Director in K1, not K2
    'dd_k': KAPPA | KAPPA2,                         # Division Director K: every area in K, not G
    'council_k': KAPPA | KAPPA2,                    # Division K council member: reads all of K, not G
    'admin': {P['admin']},                          # maintainer: no silent access; uses the logged function
    'past_ad': {P['past_ad']},                      # last year's Area Director: term ended
    'outsider': set(),
}
for r, want in expect_people.items():
    got = seen_people(r)
    check(f'{r} sees exactly the people in their scope ({len(want)})', got == want, f'got {len(got)}')

s, rows = request('GET', '/rest/v1/hdg_clubs?select=club_number', KEY, T['member_k'])
check('a member sees every club in the district', isinstance(rows, list) and len(rows) == 4, str(len(rows) if isinstance(rows, list) else s))
s, rows = request('GET', '/rest/v1/hdg_clubs?select=club_number', KEY, T['outsider'])
check('an unknown account sees no clubs', rows == [], str(rows)[:80])
s, rows = request('GET', '/rest/v1/hdg_people?select=*', KEY, None)
check('signed-out sees no people', s != 200 or rows == [], str(s))

# Maintainer reads through a function that logs every use
s, rows = rpc('hdg_maintainer_people', T['admin'], {'p_division': 'K'})
check('maintainer can read Division K people through the logged function', s == 200 and {x['id'] for x in rows} == KAPPA | KAPPA2, str(s))
s, rows = rpc('hdg_maintainer_people', T['am'], {'p_division': 'K'})
check('non-maintainer cannot use the maintainer function', s != 200, str(s))


def person(r, pid):
    s, rows = request('GET', f'/rest/v1/hdg_people?id=eq.{pid}&select=*', KEY, T[r])
    return rows[0] if isinstance(rows, list) and rows else None


# Profiles and manual fields
me = person('member', P['member'])
s, res = rpc('hdg_update_my_profile', T['member'], {'p_person': P['member'], 'p_patch': {'nickname': 'Tester', 'aliases': ['T1', 'T2']}, 'p_expected_updated_at': me['updated_at']})
check('a member can set their own nickname and aliases', s == 200 and res.get('applied') is True, str(res)[:120])
ts = res.get('updated_at') if isinstance(res, dict) else None
s, res = rpc('hdg_update_my_profile', T['member'], {'p_person': P['member'], 'p_patch': {'nickname': 'Again'}, 'p_expected_updated_at': me['updated_at']})
check('a late edit of the same field answers with no error', s == 200, str(s))
check('a late edit of the same field keeps the newer value and sets the late one aside',
      isinstance(res, dict) and res.get('applied') is False and res.get('set_aside') == ['nickname']
      and person('member', P['member'])['nickname'] == 'Tester', str(res)[:120])
s, res = rpc('hdg_update_person', T['officer'], {'p_person': P['member'], 'p_patch': {'city': 'Testville'}, 'p_expected_updated_at': me['updated_at']})
merged = person('officer', P['member'])
check('a late edit of a different field is still saved (both changes kept)',
      s == 200 and res.get('applied') is True and merged['city'] == 'Testville' and merged['nickname'] == 'Tester', str(res)[:120])
s, _ = rpc('hdg_update_my_profile', T['member'], {'p_person': P['member'], 'p_patch': {'email': 'x@example.com'}, 'p_expected_updated_at': ts})
check('a member cannot change TI fields through their profile', s != 200, str(s))
s, _ = rpc('hdg_update_my_profile', T['member'], {'p_person': P['officer'], 'p_patch': {'nickname': 'X'}, 'p_expected_updated_at': me['updated_at']})
check("a member cannot edit someone else's profile", s != 200, str(s))

target = person('officer', P['member'])
s, ts2 = rpc('hdg_update_person', T['officer'], {'p_person': P['member'], 'p_patch': {'name': 'Test Member Corrected'}, 'p_expected_updated_at': target['updated_at']})
after = person('officer', P['member'])
check('a club officer can correct a member of their club', s == 200 and ts2.get('applied') is True, str(ts2)[:120])
check('a hand-corrected TI field is recorded for the next import', bool(after and 'name' in after['hand_corrected']), '')
check('manual nickname survives a leader edit', bool(after and after['nickname'] == 'Tester'), '')
k = person('am', P['member_k'])
s, _ = rpc('hdg_update_person', T['ad_g1'], {'p_person': P['member_k'], 'p_patch': {'nickname': 'X'}, 'p_expected_updated_at': k['updated_at']})
check('an Area Director cannot edit a member in another division', s != 200, str(s))
s, _ = rpc('hdg_update_person', T['cross'], {'p_person': P['member_k'], 'p_patch': {'nickname': 'Kay'}, 'p_expected_updated_at': k['updated_at']})
check('a cross-division role holder can edit inside their K1 area', s == 200, str(s))
k2 = person('dd_k', P['kappa2_no_account'])
s, _ = rpc('hdg_update_person', T['cross'], {'p_person': P['kappa2_no_account'], 'p_patch': {'nickname': 'X'}, 'p_expected_updated_at': k2['updated_at']})
check('the K1 Area Director cannot edit a member in area K2', s != 200, str(s))
s, _ = rpc('hdg_update_person', T['dd_k'], {'p_person': P['kappa2_no_account'], 'p_patch': {'nickname': 'Kay Two'}, 'p_expected_updated_at': k2['updated_at']})
check('the Division K Director can edit a member in any K area', s == 200, str(s))
s, _ = rpc('hdg_update_person', T['dd_k'], {'p_person': P['member'], 'p_patch': {'nickname': 'X'}, 'p_expected_updated_at': merged['updated_at']})
check('the Division K Director cannot edit a Division G member', s != 200, str(s))

# Edit history and undo
s, hist = rpc('hdg_edit_history', T['officer'], {'p_table': 'hdg_people', 'p_key': P['member']})
check('an officer can see the edit history of their club member', s == 200 and isinstance(hist, list) and len(hist) >= 2, str(s))
s, hist2 = rpc('hdg_edit_history', T['member_k'], {'p_table': 'hdg_people', 'p_key': P['member']})
check("a member cannot see another person's edit history", s == 200 and hist2 == [], str(hist2)[:80])
if isinstance(hist, list) and hist:
    last = hist[0]
    s, _ = rpc('hdg_undo_edit', T['officer'], {'p_history_id': last['id']})
    restored = person('officer', P['member'])
    check('the officer can undo their own edit', s in (200, 204) and restored['name'] != 'Test Member Corrected', str(s))
    s, _ = rpc('hdg_undo_edit', T['member_k'], {'p_history_id': last['id'] - 1})
    check("a member cannot undo someone else's edit", s != 200, str(s))

# Clubs
alpha = request('GET', '/rest/v1/hdg_clubs?club_number=eq.9000001&select=*', KEY, T['officer'])[1][0]
s, _ = rpc('hdg_update_club', T['officer'], {'p_club': '9000001', 'p_patch': {'details': {'venue': 'Test Hall'}}, 'p_expected_updated_at': alpha['updated_at']})
check('a club officer can edit their club details', s == 200, str(s))
beta = request('GET', '/rest/v1/hdg_clubs?club_number=eq.9000002&select=*', KEY, T['officer'])[1][0]
s, _ = rpc('hdg_update_club', T['officer'], {'p_club': '9000002', 'p_patch': {'details': {'venue': 'X'}}, 'p_expected_updated_at': beta['updated_at']})
check('a club officer cannot edit another club', s != 200, str(s))
s, _ = rpc('hdg_update_club', T['member'], {'p_club': '9000001', 'p_patch': {'details': {'venue': 'X'}}, 'p_expected_updated_at': alpha['updated_at']})
check('a member cannot edit club details', s != 200, str(s))
s, _ = rpc('hdg_update_club', T['dd_g'], {'p_club': '9000002', 'p_patch': {'timezone': 'Mars/Base'}, 'p_expected_updated_at': beta['updated_at']})
check('only supported time zones are accepted', s != 200, str(s))
s, lab = rpc('hdg_timezone_label', T['member'], {'tz': 'Asia/Kuala_Lumpur'})
check('Malaysian clubs show MYT', lab == 'MYT', str(lab))

# Roles and terms
def assign(r, person_key, role, code, year):
    return rpc('hdg_assign_role', T[r], {'p_person': P[person_key], 'p_role': role, 'p_scope_code': code, 'p_year': year})

s, rid = assign('ad_g1', 'member', 'club_vpe', '9000001', 2026)
check('an Area Director can give a club role inside their area', s == 200, str(rid)[:120])
s, _ = assign('ad_g1', 'member_k', 'club_vpe', '9000003', 2026)
check('an Area Director cannot give a role in another division', s != 200, str(s))
s, _ = assign('dd_g', 'prm', 'area_director', 'G2', 2026)
check('a Division Director can give an Area Director role in their division', s == 200, str(s))
s, _ = assign('dd_g', 'member', 'pqd', '87', 2026)
check('a Division Director cannot give district roles', s != 200, str(s))
s, _ = assign('officer', 'member', 'club_saa', '9000001', 2026)
check('a club officer cannot give roles', s != 200, str(s))
s, _ = assign('am', 'member', 'pqd', '87', 2027)
check("next year's officers are refused before the transition window opens", s != 200 and 'can be entered from' in str(_), str(_)[:120])
s, _ = assign('am', 'member_k', 'club_president', '9000003', 2026)
check('the Administration Manager can give any role', s == 200, str(s))
s, _ = assign('am', 'member', 'maintainer', 'system', 2026)
check('only a maintainer can give the maintainer role', s != 200, str(s))
if s != 200:
    s, rows = request('GET', f"/rest/v1/hdg_roles?role=eq.maintainer&select=id", KEY, T['admin'])
    mid = rows[0]['id'] if isinstance(rows, list) and rows else None
    s, _ = rpc('hdg_end_role', T['admin'], {'p_role_id': mid, 'p_ends_on': '2026-12-31'})
    check('the last maintainer cannot be removed', s != 200, str(s))
s, d = rpc('hdg_leadership_directory', T['member_k'], {})
roles = {(x['role'], x['scope_code']) for x in d} if isinstance(d, list) else set()
check('the leadership directory lists current leaders', {('division_director', 'G'), ('division_director', 'K'), ('area_director', 'K1')} <= roles, str(len(roles)))
check('the leadership directory does not list the maintainer', ('maintainer', 'system') not in roles, '')
s, d = rpc('hdg_leadership_directory', T['outsider'], {})
check('an unknown account gets an empty leadership directory', d == [], str(d)[:60])

# Realignment
s, _ = rpc('hdg_set_alignment', T['chair'], {'p_year': 2027, 'p_club': '9000002', 'p_area': 'G1'})
check('the Alignment Chair can draft next year\'s alignment', s in (200, 204), str(_)[:120])
s, _ = rpc('hdg_set_alignment', T['dd_g'], {'p_year': 2027, 'p_club': '9000001', 'p_area': 'K2'})
check('a Division Director cannot realign clubs', s != 200, str(s))
s, rows = request('GET', '/rest/v1/hdg_club_alignment?year_start=eq.2027&select=club_number,status', KEY, T['member'])
check('members do not see draft alignments', rows == [], str(rows)[:80])
s, rows = request('GET', '/rest/v1/hdg_club_alignment?year_start=eq.2027&select=club_number,status', KEY, T['am'])
check('the Administration Manager sees draft alignments', isinstance(rows, list) and len(rows) == 1 and rows[0]['status'] == 'draft', str(rows)[:80])
s, _ = rpc('hdg_set_alignment', T['chair'], {'p_year': 2026, 'p_club': '9000001', 'p_area': 'G2'})
check('mid-year realignment of an existing club is refused', s != 200, str(s))
s, n = rpc('hdg_approve_alignment', T['chair'], {'p_year': 2027})
check('the Alignment Chair can approve next year\'s alignment', s == 200 and n == 1, str(n))

# ---------------------------------------------------------------- 006 error reports
report = {'p_release': 'v645-community', 'p_page': '/ballot.html#vote=11111111-2222-4333-8444-555555555555',
          'p_message': 'TypeError: cannot read name of hdg-member@example.com, member 12345678, +62 812 3456 7890',
          'p_stack': 'at render (app.html:120:7)', 'p_browser': 'Test browser'}
s1, _ = rpc('hdg_report_error', None, report)
s2, _ = rpc('hdg_report_error', T['member'], dict(report, p_stack='at render (app.html:121:9)'))
check('anyone, even signed out, can send an error report', s1 in (200, 204) and s2 in (200, 204), f'{s1} {s2}')
s, reps = rpc('hdg_error_reports', T['admin'], {})
rep = reps[0] if isinstance(reps, list) and len(reps) == 1 else {}
check('the same error is grouped into one report with a count', rep.get('times') == 2, str(reps)[:160])
text = ' '.join(str(rep.get(k)) for k in ('page', 'message', 'stack'))
check('error reports carry no emails, member IDs, phone numbers or ballot links',
      '@' not in text and '12345678' not in text and '3456' not in text and 'vote=' not in text and '1111' not in text, text[:200])
for r in ('officer', 'member', 'am', 'signed_out'):
    s, body = rpc('hdg_error_reports', T[r], {})
    check(f'{r} cannot read error reports', s != 200, str(s))
s, _ = rpc('hdg_resolve_error', T['admin'], {'p_fingerprint': rep.get('fingerprint'), 'p_release': 'v646'})
s, reps = rpc('hdg_error_reports', T['admin'], {})
check('a resolved error leaves the open list', s == 200 and reps == [], str(reps)[:80])
rpc('hdg_report_error', None, report)
s, reps = rpc('hdg_error_reports', T['admin'], {})
check('a resolved error that happens again reopens', isinstance(reps, list) and len(reps) == 1 and reps[0]['times'] == 3, str(reps)[:80])

# ---------------------------------------------------------------- 007 releases and rollback
def current(r):
    s, body = rpc('hdg_current_release', T[r], {})
    return body.get('file') if isinstance(body, dict) else None

def download(r, f):
    return request('GET', f'/storage/v1/object/authenticated/hdg-private-app/{f}', KEY, T[r] or KEY)[0]

check('a leader is told to load the current community file', current('officer') == 'v645-community.html', str(current('officer')))
check('a member is told to load the current member file', current('member') == 'v645-member.html', str(current('member')))
check('an unknown account is told no file', current('outsider') is None, '')
check('an uploaded but not yet current release cannot be downloaded', download('officer', 'v646-community.html') != 200, '')
s, _ = rpc('hdg_set_release', T['officer'], {'p_channel': 'community', 'p_version': 'v646'})
check('only the maintainer can switch releases', s != 200, str(s))
s, _ = rpc('hdg_set_release', T['admin'], {'p_channel': 'community', 'p_version': 'v646'})
check('the maintainer can make a new release current', s == 200 and current('officer') == 'v646-community.html', str(s))
check('leaders can download the new current file', download('officer', 'v646-community.html') == 200, '')
check('members cannot download the community file', download('member', 'v646-community.html') != 200, '')
check('members keep their own channel', current('member') == 'v645-member.html', '')
s, back = rpc('hdg_rollback_release', T['admin'], {'p_channel': 'community'})
check('rollback is one step back to the previous release', s == 200 and current('officer') == 'v645-community.html', str(back)[:120])
# The storage CDN can repeat a cached answer for the exact same address and sign-in token, so check with a fresh request.
check('after rollback the newer file is no longer downloadable', download('officer', 'v646-community.html?after=rollback') != 200, '')
s, _ = rpc('hdg_rollback_release', T['admin'], {'p_channel': 'member'})
check('rollback with no earlier release is refused', s != 200, str(s))

# ---------------------------------------------------------------- 010 temporary access while a division is set up
T['k_new'] = token('k_new')
s, mode = rpc('hdg_access_mode', T['k_new'])
check('a new Division K leader without a record has no access yet', mode == 'none', str(mode))
s, _ = rpc('hdg_add_provisional_person', T['dd_g'], {'p_name': 'Test K Director', 'p_email': cfg['accounts']['k_new']['email']})
check('a Division Director cannot add provisional people', s != 200, str(s))
s, pid = rpc('hdg_add_provisional_person', T['admin'], {'p_name': 'Test K Director', 'p_email': cfg['accounts']['k_new']['email'].upper()})
check('the maintainer can add a provisional person by email', s == 200 and isinstance(pid, str), str(pid)[:80])
s, pid2 = rpc('hdg_add_provisional_person', T['admin'], {'p_name': 'Again', 'p_email': cfg['accounts']['k_new']['email']})
check('adding the same email again reuses the record', pid2 == pid, '')
s, mode = rpc('hdg_access_mode', T['k_new'])
check('a provisional person without a role still has no access', mode == 'none', str(mode))
s, _ = rpc('hdg_assign_role', T['admin'], {'p_person': pid, 'p_role': 'division_director', 'p_scope_code': 'K', 'p_year': 2026})
s, mode = rpc('hdg_access_mode', T['k_new'])
check('with a temporary Division Director role they get the setup mode', mode == 'setup', str(mode))
s, ctx = rpc('hdg_my_context', T['k_new'])
divs = {d['code']: d for d in ctx.get('divisions', [])} if isinstance(ctx, dict) else {}
check('the setup page shows only their division, with its clubs and areas', set(divs) == {'K'} and divs['K']['clubs'] == 2
      and divs['K']['areas'] == 2 and ctx.get('provisional') is True, str(ctx)[:160])
check('the setup page carries no member names or emails', '@' not in str(ctx) and 'Test Member' not in str(ctx), '')
for f in ('v646-community.html', 'v645-member.html'):
    st, _ = request('GET', f'/storage/v1/object/authenticated/hdg-private-app/{f}?setup=1', KEY, T['k_new'])
    check(f'the setup mode cannot download {f}', st != 200, str(st))
s, rows = request('GET', '/rest/v1/hdg_sync_state?select=division_code', KEY, T['k_new'])
check('the setup mode cannot read the Division G shared record', rows == [], str(rows)[:60])
for r, want in (('admin', 'leader'), ('officer', 'leader'), ('member', 'member'), ('outsider', 'none')):
    s, mode = rpc('hdg_access_mode', T[r])
    check(f'{r} keeps access mode {want}', mode == want, str(mode))
s, ctx = rpc('hdg_my_context', T['outsider'])
check('an unknown account gets onboarding context without district setup details',
      s == 200 and ctx.get('accessMode') == 'none' and ctx.get('name') is None
      and ctx.get('roles') == [] and ctx.get('divisions') == [])

# ---------------------------------------------------------------- 011 division council: read-only, edit by exception
kk = person('dd_k', P['kappa2_no_account'])
s, res = rpc('hdg_update_person', T['council_k'], {'p_person': P['kappa2_no_account'], 'p_patch': {'nickname': 'Council edit'}, 'p_expected_updated_at': kk['updated_at']})
check('a division council member cannot edit by default', s != 200, str(s))
s, rows = request('GET', f"/rest/v1/hdg_roles?person_id=eq.{P['council_k']}&role=eq.division_council&select=id,title", KEY, T['council_k'])
council_role = rows[0]['id'] if isinstance(rows, list) and rows else None
check('the council role carries its title', isinstance(rows, list) and rows and rows[0]['title'] == 'Assistant Director Program Quality', str(rows)[:120])
for r in ('dd_g', 'cross', 'council_k'):
    s, _ = rpc('hdg_grant_role_edit', T[r], {'p_role_id': council_role, 'p_granted': True})
    check(f'{r} cannot grant editing to a Division K council member', s != 200, str(s))
s, _ = rpc('hdg_grant_role_edit', T['dd_k'], {'p_role_id': council_role, 'p_granted': True})
check('the Division K Director can grant editing to their council member', s in (200, 204), str(s))
kk = person('dd_k', P['kappa2_no_account'])
s, res = rpc('hdg_update_person', T['council_k'], {'p_person': P['kappa2_no_account'], 'p_patch': {'nickname': 'Council edit'}, 'p_expected_updated_at': kk['updated_at']})
check('with the exception granted, the council member can edit in Division K', s == 200 and res.get('applied') is True, str(res)[:100])
s, _ = rpc('hdg_update_person', T['council_k'], {'p_person': P['member'], 'p_patch': {'nickname': 'X'}, 'p_expected_updated_at': kk['updated_at']})
check('even with editing granted, a Division K council member cannot edit Division G', s != 200, str(s))
rpc('hdg_grant_role_edit', T['dd_k'], {'p_role_id': council_role, 'p_granted': False})
kk = person('dd_k', P['kappa2_no_account'])
s, _ = rpc('hdg_update_person', T['council_k'], {'p_person': P['kappa2_no_account'], 'p_patch': {'nickname': 'Again'}, 'p_expected_updated_at': kk['updated_at']})
check('after the exception is withdrawn, editing is refused again', s != 200, str(s))
s, nid = rpc('hdg_assign_role', T['dd_k'], {'p_person': P['kappa2_no_account'], 'p_role': 'division_council', 'p_scope_code': 'K', 'p_year': 2026})
check('the Division K Director can add a council member', s == 200, str(nid)[:80])
s, _ = rpc('hdg_assign_role', T['dd_g'], {'p_person': P['kappa2_no_account'], 'p_role': 'division_council', 'p_scope_code': 'K', 'p_year': 2026})
check('the Division G Director cannot add Division K council members', s != 200, str(s))
s, _ = rpc('hdg_assign_role', T['cross'], {'p_person': P['kappa2_no_account'], 'p_role': 'division_council', 'p_scope_code': 'K', 'p_year': 2026})
check('an Area Director cannot add council members', s != 200, str(s))
s, _ = rpc('hdg_set_role_title', T['dd_k'], {'p_role_id': nid, 'p_title': 'Public Relations Manager'})
s, d = rpc('hdg_leadership_directory', T['member_k'], {})
titles = {(x['role'], x['scope_code'], x.get('title')) for x in d} if isinstance(d, list) else set()
check('the leadership directory shows council members with their titles',
      ('division_council', 'K', 'Assistant Director Program Quality') in titles and ('division_council', 'K', 'Public Relations Manager') in titles, str(titles)[:160])
s, mode = rpc('hdg_access_mode', T['council_k'])
check('a council member without Division G membership gets the setup page', mode == 'setup', str(mode))
s, ctx = rpc('hdg_my_context', T['council_k'])
check("the council member's setup page shows Division K and the title",
      isinstance(ctx, dict) and [x['code'] for x in ctx.get('divisions', [])] == ['K'] and any(r.get('title') for r in ctx.get('roles', [])), str(ctx)[:160])

# ---------------------------------------------------------------- 012 district team: no member records, listed with a title
s, tid = rpc('hdg_assign_role', T['dd_k'], {'p_person': P['past_member'], 'p_role': 'district_team', 'p_scope_code': '87', 'p_year': 2026})
check('a Division Director cannot give district team roles', s != 200, str(s))
s, tid = rpc('hdg_assign_role', T['am'], {'p_person': P['past_member'], 'p_role': 'district_team', 'p_scope_code': '87', 'p_year': 2026})
check('a district admin can give a district team role', s == 200, str(tid)[:80])
s, _ = rpc('hdg_set_role_title', T['am'], {'p_role_id': tid, 'p_title': 'Club Retention Chair'})
check('a district admin can set the district team title', s in (200, 204), str(s))
s, d = rpc('hdg_leadership_directory', T['member'], {})
rows = {(x['role'], x.get('title')) for x in d} if isinstance(d, list) else set()
check('the leadership directory lists district team members with their title', ('district_team', 'Club Retention Chair') in rows, str(rows)[:160])
check('the leadership directory still leaves out the maintainer', not any(x[0] == 'maintainer' for x in rows), '')
check('a district team role gives no extra member records', seen_people('past_member') == {P['past_member']}, f"got {len(seen_people('past_member'))}")

# ---------------------------------------------------------------- 013 division apps: only that division's leaders
def fresh(r, f):
    return request('GET', f'/storage/v1/object/authenticated/hdg-private-app/{f}?t={uuid.uuid4().hex[:8]}', KEY, T[r] or KEY)[0]
s, rel = rpc('hdg_current_release', T['k_new'], {})
check('a Division K leader is told to open the Division K app', isinstance(rel, dict) and rel.get('file') == 'v655-division-k.html' and rel.get('division') == 'K', str(rel)[:120])
s, rel = rpc('hdg_current_release', T['council_k'], {})
check('a Division K council member is told to open the Division K app', isinstance(rel, dict) and rel.get('division') == 'K', str(rel)[:120])
for r in ('k_new', 'council_k'):
    check(f'{r} can download the Division K app', fresh(r, 'v655-division-k.html') == 200, '')
for r in ('admin', 'officer', 'member', 'dd_g', 'outsider', 'signed_out'):
    check(f'{r} cannot download the Division K app', fresh(r, 'v655-division-k.html') != 200, '')
s, rel = rpc('hdg_current_release', T['officer'], {})
check('Division G leaders keep their own app', isinstance(rel, dict) and rel.get('channel') == 'community', str(rel)[:120])
s, _ = rpc('hdg_add_division_release', T['dd_k'], {'p_division': 'K', 'p_version': 'v656', 'p_file': 'v656-division-k.html', 'p_sha256': None})
check('only the maintainer can register a division app', s != 200, str(s))
s, _ = rpc('hdg_clear_division_release', T['admin'], {'p_division': 'K'})
s, rel = rpc('hdg_current_release', T['k_new'], {})
check('with no current Division K app, the leader is told nothing (setup page stays)', rel in (None, ''), str(rel)[:80])
check('with no current Division K app, its file cannot be downloaded', fresh('k_new', 'v655-division-k.html') != 200, '')
s, _ = rpc('hdg_set_division_release', T['admin'], {'p_division': 'K', 'p_version': 'v655'})
check('the maintainer can make the Division K app current again', s == 200, str(s))

# ---------------------------------------------------------------- 014 division data feed
s, feed = rpc('hdg_division_community', T['k_new'], {'p_division': 'K'})
clubs = {c['number']: c for c in feed.get('clubs', [])} if isinstance(feed, dict) else {}
check('a Division K leader gets the Division K clubs only', set(clubs) == {'9000003', '9000004'}, str(sorted(clubs))[:80])
check('each club carries its area and time zone label', clubs.get('9000003', {}).get('area') == 'K1' and clubs.get('9000003', {}).get('timezone') == 'MYT', str(clubs.get('9000003'))[:160])
leaders = {(l['role'], l['scope']): l['name'] for l in feed.get('leaders', [])} if isinstance(feed, dict) else {}
check('the feed names the Division Director and lists every area', leaders.get(('Division Director', 'K')) == 'Test K Director'
      and ('Area Director', 'K1') in leaders and ('Area Director', 'K2') in leaders, str(leaders)[:200])
check('the feed carries no emails', '@' not in str(feed), '')
check('agenda names include Division K members only', isinstance(feed, dict) and all(m['clubNumber'] in ('9000003', '9000004') for m in feed.get('agendaMembers', []))
      and len(feed.get('agendaMembers', [])) >= 1, str(len(feed.get('agendaMembers', []) if isinstance(feed, dict) else 0)))
s, f2 = rpc('hdg_division_community', T['council_k'], {'p_division': 'K'})
check('a Division K council member gets the feed', isinstance(f2, dict) and len(f2.get('clubs', [])) == 2, str(s))
for r, div in (('dd_g', 'K'), ('member', 'K'), ('outsider', 'K'), ('k_new', 'G'), ('past_member', 'K')):
    s, f3 = rpc('hdg_division_community', T[r], {'p_division': div})
    check(f'{r} gets no Division {div} feed', f3 in (None, ''), str(f3)[:60])
s, f4 = rpc('hdg_division_community', None, {'p_division': 'K'})
check('signed-out visitors get no feed', s != 200 or f4 in (None, ''), str(s))
s, f5 = rpc('hdg_division_community', T['admin'], {'p_division': 'K'})
check('the maintainer can read the feed', isinstance(f5, dict) and len(f5.get('clubs', [])) == 2, str(s))

# ---------------------------------------------------------------- 015 meetings: one record per meeting, role takers per meeting
from test_env import sql
sql("delete from public.hdg_meetings where club_number in ('9000001', '9000002', '9000003'); "
    "delete from hdg_community_private.votes where ballot_id in (select id from hdg_community_private.ballots where meeting_id like 'agenda-9000001-%'); "
    "delete from hdg_community_private.ballots where meeting_id like 'agenda-9000001-%'; "
    "update public.hdg_people set nickname = null where nickname = 'Twin'")
TODAY = sql("select hdg_sync_private.today()::text d")[0]['d']
MID = f'agenda-9000001-{TODAY}'
# Role takers hold no standing role over the club: a former Area Director, a member from another area's scope, a past member.
ROLES_TODAY = {'timer': 'Test Past Ad', 'ballotCounter': 'Test Cross (BTC)', 'tom': 'Test Past Member', 'ttm': 'Test Officer'}
def save_meeting(r, mid, patch, expected=None, date=TODAY):
    return rpc('hdg_save_meeting', T[r], {'p_meeting_id': mid, 'p_meeting_date': date, 'p_patch': patch, 'p_expected_updated_at': expected})
s, first = save_meeting('officer', MID, {'agenda': {'theme': 'Courage', 'roles': ROLES_TODAY}, 'downloaded': True})
check('a Division G leader saves a new meeting under its meeting code', s == 200 and first.get('applied') and first.get('created'), str(first)[:120])
s, again = save_meeting('officer', MID, {'agenda': {'theme': 'Courage, updated', 'roles': ROLES_TODAY}}, first.get('updated_at'))
check('saving the same meeting again updates the same record', s == 200 and again.get('applied') and not again.get('created'), str(again)[:120])
n = sql(f"select count(*)::int n, bool_and(first_downloaded_at is not null) d from public.hdg_meetings where meeting_id = '{MID}'")[0]
check('one record per meeting, first download recorded', n['n'] == 1 and n['d'], str(n))
for r in ('outsider', 'member_k', 'signed_out'):
    s, _ = rpc('hdg_save_meeting', T[r], {'p_meeting_id': MID, 'p_meeting_date': TODAY, 'p_patch': {'agenda': {}}, 'p_expected_updated_at': None})
    check(f'{r} cannot save the meeting', s != 200, str(s))
s, acc = rpc('hdg_my_meeting_access', T['past_ad'], {'p_meeting_id': MID})
check('today\'s Timer (from another club) runs the tools, fixes only their own line, adds ballots without seeing results',
      isinstance(acc, dict) and acc.get('canSaveTimer') and acc.get('canSaveTopics') and acc.get('ballots') == 'append'
      and acc.get('agenda') == 'own' and not acc.get('canSeeResults') and not acc.get('leader'), str(acc)[:200])
s, acc = rpc('hdg_my_meeting_access', T['cross'], {'p_meeting_id': MID})
check('today\'s Ballot Counter (name with a club suffix) gets the ballot and results', isinstance(acc, dict) and acc.get('canSaveBallots')
      and acc.get('ballots') == 'replace' and acc.get('canSeeResults') and acc.get('agenda') == 'own', str(acc)[:200])
s, acc = rpc('hdg_my_meeting_access', T['past_member'], {'p_meeting_id': MID})
check('the Toastmaster of the Meeting edits the whole agenda and sees results', isinstance(acc, dict) and acc.get('agenda') == 'full'
      and acc.get('canSeeResults') and acc.get('ballots') == 'replace', str(acc)[:200])
cur = again.get('updated_at')
s, t1 = save_meeting('past_ad', MID, {'timer_log': [{'id': 'time-1', 'person': 'Speaker', 'seconds': 400}]}, cur)
check('the Timer saves the timer times', s == 200 and t1.get('applied'), str(t1)[:120])
s, b1 = save_meeting('cross', MID, {'ballots': [{'id': 'ballot-1', 'prepared': 'p0'}]}, cur)
check('the Ballot Counter saves at the same time without overwriting the timer (both kept)', s == 200 and b1.get('applied') and not b1.get('set_aside'), str(b1)[:120])
row = sql(f"select jsonb_array_length(timer_log) t, jsonb_array_length(ballots) b from public.hdg_meetings where meeting_id = '{MID}'")[0]
check('timer times and ballots are both in the meeting', row == {'t': 1, 'b': 1}, str(row))
for r, patch in (('member_k', {'timer_log': []}), ('outsider', {'ballots': []}), ('member_k', {'agenda': {}})):
    s, _ = save_meeting(r, MID, patch, None)
    check(f'{r} (another club, no role) cannot save {list(patch)[0]}', s != 200, str(s))
s, helper = save_meeting('past_ad', MID, {'ballots': []}, None)
row = sql(f"select jsonb_array_length(ballots) b from public.hdg_meetings where meeting_id = '{MID}'")[0]
check('a helper sending an empty ballot list removes nobody\'s ballots', s == 200 and row['b'] == 1, f'{helper} {row}')
s, late = save_meeting('officer', MID, {'agenda': {'theme': 'Late copy', 'roles': ROLES_TODAY}}, first.get('updated_at'))
row = sql(f"select agenda->>'theme' t from public.hdg_meetings where meeting_id = '{MID}'")[0]
check('a late agenda save answers normally, keeps the newer agenda and sets the late one aside', s == 200 and late.get('set_aside') == ['agenda']
      and row['t'] == 'Courage, updated', f'{late} {row}')
s, lst = rpc('hdg_meetings_list', T['past_ad'], {'p_meeting_id': MID})
check('the Timer reads the meeting but not the ballots', isinstance(lst, list) and len(lst) == 1 and lst[0]['ballots'] == [] and lst[0]['myRoles'] == ['timer'], str(lst)[:160])
s, lst = rpc('hdg_meetings_list', T['cross'], {'p_meeting_id': MID})
check('the Ballot Counter reads the ballots', isinstance(lst, list) and len(lst) == 1 and len(lst[0]['ballots']) == 1, str(lst)[:160])
s, lst = rpc('hdg_meetings_list', T['outsider'], {})
check('an outsider reads no meetings', lst == [], str(lst)[:80])
s, lst = rpc('hdg_meetings_list', T['dd_g'], {'p_club': '00009000001'})
check('a Division Director reads the club\'s meetings (leading zeros ignored)', isinstance(lst, list) and len(lst) == 1, str(lst)[:80])
# Next meeting, different role takers: last week's Timer has no function in it.
NEXT = sql("select (hdg_sync_private.today())::text d")[0]['d']
MID2 = f'agenda-9000001-{NEXT}-b'
save_meeting('officer', MID2, {'agenda': {'roles': {'timer': 'Test Cross', 'ballotCounter': 'Test Past Ad'}}})
s, acc = rpc('hdg_my_meeting_access', T['past_ad'], {'p_meeting_id': MID2})
check('roles follow each meeting: the same member is Ballot Counter in another meeting', isinstance(acc, dict) and acc.get('roles') == ['ballotCounter']
      and acc.get('ballots') == 'replace' and acc.get('canSeeResults'), str(acc)[:160])
OLD = sql("select (hdg_sync_private.today() - 10)::text d")[0]['d']
MID3 = f'agenda-9000001-{OLD}'
save_meeting('officer', MID3, {'agenda': {'roles': {'timer': 'Test Past Ad'}}}, None, OLD)
s, acc = rpc('hdg_my_meeting_access', T['past_ad'], {'p_meeting_id': MID3})
check('a role in a meeting 10 days ago no longer works', isinstance(acc, dict) and not acc.get('canSaveTimer'), str(acc)[:160])
sql(f"update public.hdg_people set nickname = 'Twin' where id in ('00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001')")
MID4 = f'agenda-9000001-{TODAY}-twin'
save_meeting('officer', MID4, {'agenda': {'roles': {'timer': 'Twin'}}})
s, acc = rpc('hdg_my_meeting_access', T['cross'], {'p_meeting_id': MID4})
check('a name that fits two members gives nobody the role', isinstance(acc, dict) and 'timer' not in (acc.get('roles') or []), str(acc)[:160])
sql("update public.hdg_people set nickname = null where nickname = 'Twin'")

# 016: own agenda lines, the Toastmaster's agenda, club members signing up and stepping in.
def meeting(mid):
    return sql(f"select agenda, ballots from public.hdg_meetings where meeting_id = '{mid}'")[0]
MID6 = f'agenda-9000001-{TODAY}-own'
base = {'theme': 'Stored theme', 'roles': {'timer': 'Test Past Ad', 'ballotCounter': 'Test Officer', 'tom': 'Test Past Member'},
        'speakers': [{'name': 'Test Past Ad', 'title': 'Old title', 'evaluator': 'Test Officer'}, {'name': 'Test Officer', 'title': 'Officer speech'}]}
s, m6 = save_meeting('officer', MID6, {'agenda': base})
try_agenda = {'theme': 'Changed by the Timer',
              'roles': {'timer': 'Test Past Ad (Area)', 'ballotCounter': 'Test Past Ad', 'tom': 'Test Past Member', 'ge': 'Test Past Ad'},
              'speakers': [{'name': 'Test Past Ad', 'title': 'My new title', 'evaluator': 'Test Past Ad'}, {'name': 'Test Officer', 'title': 'Edited by someone else'}]}
s, own = save_meeting('past_ad', MID6, {'agenda': try_agenda}, m6.get('updated_at'))
a = meeting(MID6)['agenda']
check('a role taker\'s agenda save is answered normally and reported as trimmed', s == 200 and own.get('applied') and own.get('trimmed') == ['agenda'], str(own)[:160])
check('a role taker fixes their own speech title and role spelling', a['speakers'][0]['title'] == 'My new title' and a['roles']['timer'] == 'Test Past Ad (Area)', str(a)[:200])
check('a role taker signs up for an empty role', a['roles'].get('ge') == 'Test Past Ad', str(a['roles']))
check('a role taker cannot change the theme, another person\'s role, speech or evaluator part',
      a['theme'] == 'Stored theme' and a['roles']['ballotCounter'] == 'Test Officer' and a['speakers'][1]['title'] == 'Officer speech'
      and a['speakers'][0]['evaluator'] == 'Test Officer', str(a)[:240])
cur6 = sql(f"select updated_at::text u from public.hdg_meetings where meeting_id = '{MID6}'")[0]['u']
s, tm = save_meeting('past_member', MID6, {'agenda': dict(a, theme='Toastmaster theme')}, cur6)
check('the Toastmaster of the Meeting changes the whole agenda', s == 200 and meeting(MID6)['agenda']['theme'] == 'Toastmaster theme', str(tm)[:120])
# A club member with no role in the meeting.
MID5 = f'agenda-9000001-{TODAY}-open'
s, m5 = save_meeting('officer', MID5, {'agenda': {'theme': 'Open meeting', 'roles': {'timer': ''}, 'speakers': []}})
s, acc = rpc('hdg_my_meeting_access', T['cross'], {'p_meeting_id': MID5})
check('a club member without a role reads the meeting, signs up and steps in, but sees no results',
      isinstance(acc, dict) and acc.get('clubMember') and acc.get('agenda') == 'own' and acc.get('canSaveTimer')
      and acc.get('ballots') == 'append' and not acc.get('canSeeResults'), str(acc)[:200])
s, su = save_meeting('cross', MID5, {'agenda': {'theme': 'Member theme', 'roles': {'timer': 'Test Cross'}, 'speakers': [{'name': 'Test Cross', 'title': 'My speech', 'evaluator': 'Test Officer'}]}}, m5.get('updated_at'))
a = meeting(MID5)['agenda']
check('a club member puts themselves into an empty role and a new speaker line', a['roles'].get('timer') == 'Test Cross'
      and len(a['speakers']) == 1 and a['speakers'][0]['title'] == 'My speech' and 'evaluator' not in a['speakers'][0], str(a)[:200])
check('a club member cannot change the theme', a['theme'] == 'Open meeting', a.get('theme'))
for r in ('past_ad', 'outsider', 'member_k'):
    s, acc = rpc('hdg_my_meeting_access', T[r], {'p_meeting_id': MID5})
    check(f'{r} (other club, no role) gets nothing in the club\'s meeting', isinstance(acc, dict) and acc.get('agenda') == 'none'
          and not acc.get('canSaveTimer') and acc.get('ballots') == 'none' and not acc.get('read'), str(acc)[:160])
    s, _ = save_meeting(r, MID5, {'agenda': {'roles': {'ge': 'Test Past Ad'}}}, None)
    check(f'{r} cannot sign up in another club\'s meeting', s != 200, str(s))
s, h1 = save_meeting('cross', MID5, {'ballots': [{'id': 'ballot-h1', 'prepared': 'p0'}], 'timer_log': [{'id': 'time-h1', 'seconds': 300}]}, None)
cur5 = sql(f"select updated_at::text u from public.hdg_meetings where meeting_id = '{MID5}'")[0]['u']
s, h2 = save_meeting('officer', MID5, {'ballots': [{'id': 'ballot-h1', 'prepared': 'p0'}, {'id': 'ballot-o1', 'prepared': 'p0'}]}, cur5)
s, h3 = save_meeting('cross', MID5, {'ballots': [{'id': 'ballot-h2', 'prepared': 'p0'}]}, None)
check('a stepping-in member adds ballots without removing others', len(meeting(MID5)['ballots']) == 3, str(meeting(MID5)['ballots'])[:160])
s, lst = rpc('hdg_meetings_list', T['cross'], {'p_meeting_id': MID5})
check('a stepping-in member does not see the ballots', isinstance(lst, list) and lst[0]['ballots'] == [], str(lst)[:120])
s, lst = rpc('hdg_meetings_list', T['cross'], {'p_meeting_id': MID3})
check('a club member reads the club\'s recent meetings', isinstance(lst, list) and len(lst) == 1, str(lst)[:80])
s, lst = rpc('hdg_meetings_list', T['past_ad'], {'p_meeting_id': MID3})
check('a role taker from another club no longer reads a past meeting', lst == [], str(lst)[:80])
# Phone votes: one ballot per meeting, whoever publishes.
CH = {'prepared': [{'id': 'p0', 'name': 'Speaker One'}], 'evaluation': [], 'topics': []}
s, pub = rpc('hdg_manage_ballot', T['officer'], {'p_meeting_id': MID, 'p_action': 'publish', 'p_title': 'Test ballot', 'p_choices': CH})
check('a leader publishes the meeting\'s voting link', s == 200 and isinstance(pub, dict) and pub.get('token'), str(s))
s, pub2 = rpc('hdg_manage_ballot', T['dd_g'], {'p_meeting_id': MID, 'p_action': 'publish', 'p_title': 'Test ballot', 'p_choices': CH})
check('publishing again from another account keeps the same link', isinstance(pub2, dict) and pub2.get('token') == pub.get('token'), str(s))
token_id = pub.get('token') if isinstance(pub, dict) else None
code = (pub or {}).get('code') or ''
check('026 publish assigns a five-character code and republish keeps it',
      bool(re.fullmatch(r'[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}',code)) and (pub2 or {}).get('code') == code)
s, by_code = rpc('hdg_open_ballot_by_code', None, {'p_code': code.lower()})
check('026 signed-out lowercase lookup returns only the token and voter fields',
      s == 200 and by_code == {'token':token_id,'title':'Test ballot','choices':CH})
s, member_code = rpc('hdg_open_ballot_by_code', T['outsider'], {'p_code': code})
check('026 signed-in voters receive the same public shape',s == 200 and bool(by_code) and member_code == by_code)
s, _ = rpc('hdg_manage_ballot', None, {'p_meeting_id':MID,'p_action':'status'})
check('026 opening by code grants no anonymous counter access',s != 200)
vote = {'p_token':(by_code or {}).get('token'), 'p_browser_id':str(uuid.uuid4()),
        'p_choices':{'prepared':'p0','evaluation':'','topics':''}}
first_vote = rpc('hdg_cast_ballot', None, vote)
retry_vote = rpc('hdg_cast_ballot', None, vote)
check('026 a code can feed the existing anonymous vote and retry path',first_vote == retry_vote == (200,True))
for r in ('cross', 'past_member', 'dd_g'):
    s, st = rpc('hdg_manage_ballot', T[r], {'p_meeting_id': MID, 'p_action': 'status'})
    check(f'{r} sees the phone votes of the meeting', isinstance(st, dict) and st.get('responses') == 1, str(s))
for r in ('past_ad', 'outsider', 'member_k'):
    s, st = rpc('hdg_manage_ballot', T[r], {'p_meeting_id': MID, 'p_action': 'status'})
    check(f'{r} cannot see the phone votes', s != 200, str(s))
s, _ = rpc('hdg_manage_ballot', T['past_member'], {'p_meeting_id': MID, 'p_action': 'close'})
check('the Toastmaster of the Meeting cannot close voting', s != 200, str(s))
s, op = rpc('hdg_open_ballot', None, {'p_token': token_id})
check('the voting link opens for phones without sign-in', isinstance(op, dict) and op.get('title'), str(op)[:80])
s, cl = rpc('hdg_manage_ballot', T['cross'], {'p_meeting_id': MID, 'p_action': 'close'})
check('the Ballot Counter can close voting', isinstance(cl, dict) and cl.get('open') is False, str(s))
check('026 a closed code returns null',rpc('hdg_open_ballot_by_code', None, {'p_code':code}) == (200,None))
updated_choices = {**CH,'prepared':[*CH['prepared'],{'id':'p1','name':'Fictional second speaker'}]}
publish = {'p_meeting_id':MID,'p_action':'publish','p_title':'Updated fictional ballot','p_choices':updated_choices}
s, reopened = rpc('hdg_manage_ballot', T['officer'], publish)
check('026 reopening or updating candidates retains code, token and votes',
      s == 200 and reopened.get('code')==code and reopened.get('token')==token_id
      and reopened.get('responses')==1 and reopened.get('choices')==updated_choices)
sql(f"update hdg_community_private.ballots set expires_at=now()-interval '1 minute' where id='{uuid.UUID(str(token_id))}'")
check('026 an expired code returns null',rpc('hdg_open_ballot_by_code', None, {'p_code':code}) == (200,None))
s, reopened = rpc('hdg_manage_ballot', T['officer'], publish)
check('026 reopening an expired ballot keeps its reserved code',s == 200 and reopened.get('code')==code)
s, other = rpc('hdg_manage_ballot', T['officer'], dict(publish,p_meeting_id=MID2))
check('026 separate open ballots use different codes',s == 200 and bool(other.get('code')) and other.get('code')!=code)

# Use a quick burst on the real anonymous API. Retry only if a fixed window
# rolls over during the exercise. Clearing private counters is test-only.
reset_code_budget = ("delete from hdg_community_private.ballot_code_requesters; "
                     "update hdg_community_private.ballot_code_budget set window_start='-infinity',attempts=0")
wrong = ['AAAAA','BBBBB','CCCCC','DDDDD']
wrong_code = next(candidate for candidate in wrong if candidate not in (code,(other or {}).get('code')))
try:
    for attempt in range(2):
        sql(reset_code_budget)
        before = int(time.time() // 60)
        with ThreadPoolExecutor(max_workers=6) as pool:
            misses = list(pool.map(lambda _: rpc('hdg_open_ballot_by_code', None, {'p_code':wrong_code}),range(30)))
        throttled = rpc('hdg_open_ballot_by_code', None, {'p_code':code})
        if int(time.time() // 60) == before:
            break
    check('026 thirty wrong lookups throttle a valid code with the same null response',
          all(result == (200,None) for result in misses) and throttled == (200,None))
    # An expired window permits a valid lookup again without sleeping a minute.
    sql("update hdg_community_private.ballot_code_budget set window_start=window_start-interval '1 minute'")
    s, recovery = rpc('hdg_open_ballot_by_code', None, {'p_code':code})
    check('026 a new window permits lookup again',s == 200 and (recovery or {}).get('token')==token_id)
finally:
    sql(reset_code_budget)

sql("delete from public.hdg_meetings where club_number = '9000001'; "
    "delete from hdg_community_private.votes where ballot_id in (select id from hdg_community_private.ballots where meeting_id like 'agenda-9000001-%'); "
    "delete from hdg_community_private.ballots where meeting_id like 'agenda-9000001-%'")

# 017: clubs manage their own Exco. Any current officer of the club, at once; newer of club change and officer list wins.
C1 = '9000001'
def exco(r):
    return rpc('hdg_club_exco', T[r], {'p_club': C1})
def seat(e, role):
    return next((x for x in (e or {}).get('seats') or [] if x.get('role') == role), {}) if isinstance(e, dict) else {}
def set_seat(r, role, person):
    return rpc('hdg_set_club_officer', T[r], {'p_club': C1, 'p_role': role, 'p_person': person})
s, mine = rpc('hdg_my_exco_clubs', T['officer'])
check('017 an officer gets their club for the Club Exco tab', s == 200 and any(c.get('club') == C1 for c in mine), str(mine)[:120])
s, mine = rpc('hdg_my_exco_clubs', T['outsider'])
check('017 someone with no seat gets no Club Exco tab', s == 200 and mine == [], str(mine)[:120])
s, e = exco('cross')
check('017 a member without a seat cannot open the club Exco editor', s != 200, str(s))
s, _ = set_seat('cross', 'club_treasurer', P['cross'])
check('017 a member without a seat cannot take a seat', s != 200, str(s))
s, e = exco('officer')
check('017 a club officer sees the Exco and may edit', s == 200 and e.get('canEdit') is True and seat(e, 'club_president').get('person') == P['officer'], str(e)[:160])
check('017 the officer gets the club\'s active members to choose from', s == 200 and P['cross'] in [c['person'] for c in e.get('candidates', [])]
      and P['past_member'] not in [c['person'] for c in e.get('candidates', [])], str(e.get('candidates'))[:160])
s, _ = set_seat('officer', 'club_secretary', P['past_member'])
check('017 a seat only goes to an active member of the club', s != 200, str(s))
s, e = set_seat('officer', 'club_treasurer', P['cross'])
check('017 a club officer gives a seat to a club member', s == 200 and seat(e, 'club_treasurer').get('person') == P['cross']
      and seat(e, 'club_treasurer').get('source') == 'club', str(e)[:200])
s, e = exco('cross')
check('017 the new officer has access at once', s == 200 and e.get('canEdit') is True, str(s))
s, e = set_seat('cross', 'club_saa', P['officer'])
check('017 any officer (not only the President) can change a seat', s == 200 and seat(e, 'club_saa').get('person') == P['officer'], str(e)[:160])
for r in ('member_k', 'outsider', 'past_member', 'past_ad'):
    s, _ = set_seat(r, 'club_vpe', P[r] if r in P else None)
    check(f'017 {r} cannot change this club\'s Exco', s != 200, str(s))
s, e = set_seat('ad_g1', 'club_vpe', P['admin'])
check('017 the club\'s Area Director can change a seat (source leader)', s == 200 and seat(e, 'club_vpe').get('source') == 'leader', str(e)[:160])
s, _ = rpc('hdg_import_club_officers', T['cross'], {'p_club': C1, 'p_as_of': TODAY, 'p_seats': []})
check('017 a club officer cannot import an officer list', s != 200, str(s))
YDAY = sql("select (hdg_sync_private.today() - 1)::text d")[0]['d']
mid = lambda k: sql(f"select ti_member_id m from public.hdg_people where id = '{P[k]}'")[0]['m']
listed = [{'role': 'club_president', 'memberId': mid('officer')}, {'role': 'club_treasurer', 'memberId': mid('admin')},
          {'role': 'club_saa', 'memberId': mid('officer')}, {'role': 'club_vpe', 'memberId': mid('admin')}, {'role': 'club_secretary', 'memberId': '999999999'}]
s, res = rpc('hdg_import_club_officers', T['ad_g1'], {'p_club': C1, 'p_as_of': YDAY, 'p_seats': listed})
s2, e = exco('officer')
check('017 an older officer list keeps the club\'s newer change', s == 200 and seat(e, 'club_treasurer').get('person') == P['cross']
      and any(k['role'] == 'club_treasurer' for k in res.get('kept', [])), str(res)[:200])
check('017 the list\'s unknown member ID is reported, not applied', any(u['role'] == 'club_secretary' for u in res.get('unmatched', [])), str(res)[:200])
check('017 the president from the list stays (same person, now from the list)', seat(e, 'club_president').get('person') == P['officer']
      and seat(e, 'club_president').get('source') == 'import', str(seat(e, 'club_president'))[:120])
sql(f"update public.hdg_roles set source_at = now() - interval '10 days' where scope_code = '{C1}' and role = 'club_treasurer' and person_id = '{P['cross']}'")
s, res = rpc('hdg_import_club_officers', T['ad_g1'], {'p_club': C1, 'p_as_of': YDAY, 'p_seats': listed})
s2, e = exco('officer')
check('017 a newer officer list replaces an older club change', s == 200 and seat(e, 'club_treasurer').get('person') == P['admin'], str(e)[:200])
check('017 a seat missing from a newer list is left empty', not seat(e, 'club_vppr').get('person'), str(seat(e, 'club_vppr')))
s, _ = set_seat('cross', 'club_vppr', P['cross'])
check('017 the replaced officer loses Exco access at once', s != 200, str(s))
s, ch = rpc('hdg_exco_changes', T['ad_g1'], {'p_since': None})
check('017 leaders see club-made Exco changes', s == 200 and any(c['club'] == C1 and c['source'] == 'club' for c in ch), str(ch)[:160])
s, ch = rpc('hdg_exco_changes', T['member_k'], {'p_since': None})
check('017 others see no Exco changes', s == 200 and ch == [], str(ch)[:120])
s, _ = rpc('hdg_club_exco', None, {'p_club': C1})
check('017 signed out: no Exco', s != 200, str(s))
sql(f"delete from public.hdg_roles where scope_type = 'club' and scope_code = '{C1}'; "
    f"insert into public.hdg_roles(person_id, role, scope_type, scope_code, year_start, starts_on, ends_on) "
    f"values ('{P['officer']}', 'club_president', 'club', '{C1}', 2026, make_date(2026, 7, 1), make_date(2027, 6, 30)); "
    f"delete from public.hdg_import_freshness where club_number = '{C1}' and kind = 'officers'")

# 018: member list import into the per-record tables. Leaders of the club only; city only; member ID match;
# hand-corrected fields are asked about; newest list wins; snapshot marks missing members as past; undo.
C2 = '9000002'
def imp(r, rows, as_of=None, snap=True, club=C2):
    return rpc('hdg_import_club_members', T[r], {'p_club': club, 'p_as_of': as_of or YDAY, 'p_rows': rows, 'p_snapshot': snap})
def mstatus(k, club=C2):
    x = sql(f"select status from public.hdg_memberships where person_id = '{P[k]}' and club_number = '{club}'")
    return x[0]['status'] if x else None
def joiner():
    return sql("select p.id, p.ti_member_id, m.status from public.hdg_people p left join public.hdg_memberships m on m.person_id = p.id "
               "where ltrim(p.ti_member_id, '0') = '1234567'")
sql(f"update public.hdg_people set hand_corrected = '{{\"name\": {{\"value\": \"Hand Name\"}}}}' where id = '{P['dd_g']}'")
NAME_DDG = sql(f"select name from public.hdg_people where id = '{P['dd_g']}'")[0]['name']
ROWS = [{'memberId': mid('dd_g'), 'name': 'TI Spelling Of DD', 'active': True},
        {'memberId': mid('past_ad'), 'name': 'Test Past AD', 'active': False, 'paidUntil': '2026-09-30'},
        {'memberId': '1234567', 'name': 'Test New Joiner', 'email': 'NEW.JOINER@example.com ', 'city': 'Denpasar', 'active': True, 'joinedOn': '2026-11-20'},
        {'memberId': '', 'name': 'No ID Row'}]
for r in ('member', 'cross', 'past_ad', 'ad_g1', 'member_k', 'signed_out'):
    s, _ = imp(r, ROWS) if r != 'signed_out' else rpc('hdg_import_club_members', None, {'p_club': C2, 'p_as_of': YDAY, 'p_rows': ROWS, 'p_snapshot': True})
    check(f'018 {r} cannot import this club\'s member list', s != 200, str(s))
s, _ = imp('dd_g', [{'memberId': '1234567', 'name': 'X', 'phone': '0812'}])
check('018 a row with a phone number is refused (city only)', s != 200, str(s))
s, _ = imp('dd_g', [{'memberId': '1234567', 'name': 'X', 'address': 'Jl. Test 1'}])
check('018 a row with a street address is refused', s != 200, str(s))
s, _ = imp('dd_g', ROWS, as_of=sql("select (hdg_sync_private.today() + 1)::text d")[0]['d'])
check('018 a list dated in the future is refused', s != 200, str(s))
s, res = imp('dd_g', ROWS)
j = joiner()
check('018 the Division Director imports the club\'s list', s == 200 and res.get('newPeople') == 1 and res.get('skipped') == 1, str(res)[:200])
check('018 a new joiner gets a person (member ID padded to 8 digits) and an active membership',
      len(j) == 1 and j[0]['ti_member_id'] == '01234567' and j[0]['status'] == 'active', str(j))
nj = sql("select email, city from public.hdg_people where ti_member_id = '01234567'")
check('018 email is tidied and only the city is kept', nj and nj[0]['email'] == 'new.joiner@example.com' and nj[0]['city'] == 'Denpasar', str(nj))
check('018 a member marked not active becomes lapsed', mstatus('past_ad') == 'lapsed', str(mstatus('past_ad')))
check('018 a member missing from the list becomes past (snapshot)', mstatus('prm') == 'past', str(mstatus('prm')))
check('018 a hand-corrected name is kept and asked about',
      sql(f"select name from public.hdg_people where id = '{P['dd_g']}'")[0]['name'] == NAME_DDG
      and any(c['field'] == 'name' and c['ti'] == 'TI Spelling Of DD' for c in res.get('conflicts', [])), str(res.get('conflicts'))[:200])
fr = sql(f"select as_of::text a from public.hdg_import_freshness where club_number = '{C2}' and kind = 'roster'")
check('018 the list date is recorded for the club', fr and fr[0]['a'] == YDAY, str(fr))
s, e = rpc('hdg_club_exco', T['dd_g'], {'p_club': C2})
check('018 the new joiner can be chosen for an Exco seat at once', s == 200 and j and j[0]['id'] in [c['person'] for c in e.get('candidates', [])], str(e)[:160])
OLDER = sql("select (hdg_sync_private.today() - 5)::text d")[0]['d']
s, old = imp('dd_g', [{'memberId': mid('prm'), 'name': 'Test PRM', 'active': True}], as_of=OLDER)
check('018 an older list changes nothing', s == 200 and old.get('stale') is True and mstatus('prm') == 'past', str(old)[:160])
s, _ = rpc('hdg_undo_member_import', T['ad_g1'], {'p_import': res.get('import')})
check('018 someone else cannot undo the import', s != 200, str(s))
s, u = rpc('hdg_undo_member_import', T['dd_g'], {'p_import': res.get('import')})
check('018 the importer undoes it: memberships back, new joiner gone, list date cleared',
      s == 200 and mstatus('prm') == 'active' and mstatus('past_ad') == 'active' and not joiner()
      and not sql(f"select 1 from public.hdg_import_freshness where club_number = '{C2}' and kind = 'roster'"), str(u))
s, _ = rpc('hdg_undo_member_import', T['dd_g'], {'p_import': res.get('import')})
check('018 an import is undone only once', s != 200, str(s))
s, res = imp('dd_g', ROWS, snap=False)
check('018 update-only mode never marks missing members as past', s == 200 and mstatus('prm') == 'active', str(res)[:160])
s, _ = rpc('hdg_resolve_import_conflict', T['ad_g1'], {'p_person': P['dd_g'], 'p_field': 'name', 'p_ti_value': 'TI Spelling Of DD', 'p_take': True})
check('018 a leader outside the club cannot settle its differences', s != 200, str(s))
s, _ = rpc('hdg_resolve_import_conflict', T['dd_g'], {'p_person': P['dd_g'], 'p_field': 'name', 'p_ti_value': 'TI Spelling Of DD', 'p_take': False})
s2, again = imp('dd_g', ROWS, snap=False)
check('018 "keep mine" is remembered: the same difference is not asked again', s in (200, 204) and s2 == 200 and again.get('conflicts') == [], str(again)[:160])
s, _ = rpc('hdg_resolve_import_conflict', T['dd_g'], {'p_person': P['dd_g'], 'p_field': 'name', 'p_ti_value': 'TI Spelling Of DD', 'p_take': True})
check('018 "take TI\'s" applies the list\'s value', s in (200, 204) and sql(f"select name from public.hdg_people where id = '{P['dd_g']}'")[0]['name'] == 'TI Spelling Of DD', str(s))
sql(f"update public.hdg_people set name = '{NAME_DDG}', hand_corrected = '{{}}' where id = '{P['dd_g']}'; "
    f"update public.hdg_memberships set status = 'active' where club_number = '{C2}' and person_id in ('{P['prm']}', '{P['past_ad']}', '{P['dd_g']}'); "
    "delete from public.hdg_people where ltrim(ti_member_id, '0') = '1234567'; "
    f"delete from public.hdg_import_freshness where club_number = '{C2}'; delete from hdg_sync_private.member_imports where club_number = '{C2}'")

# A stopped synthetic run can leave its fictional notice active.
sql("delete from hdg_sync_private.privacy_notices where version ~ '^test-(gate-|leader-|[0-9a-f]{12}-)'")
# 019: lists for clubs outside Division G. A division's imports open only when the maintainer opens them (PDPA first);
# leaders import only clubs they lead.
CK = '9000003'
K_ROWS = [{'memberId': mid('member_k'), 'name': 'Test Member K', 'active': True}, {'memberId': '7654321', 'name': 'Test Kappa Joiner', 'active': True}]
def club_row(r, club):
    s, cl = rpc('hdg_import_clubs', T[r])
    return s, next((c for c in (cl or []) if isinstance(cl, list) and c.get('club') == club), {})
s, k = club_row('dd_k', CK)
check('019 every club is listed for imports, Division K closed for now', s == 200 and k.get('division') == 'K' and k.get('canImport') is False
      and k.get('reason') == 'closed', str(k))
s, g = club_row('dd_k', C2)
check('019 a club outside the leader\'s scope says so', s == 200 and g.get('canImport') is False and g.get('reason') == 'scope', str(g))
s, _ = imp('dd_k', K_ROWS, club=CK)
check('019 Division K member lists are refused until the division is opened', s != 200
      and not sql("select 1 from public.hdg_people where ltrim(ti_member_id, '0') = '7654321'"), str(s))
s, _ = rpc('hdg_import_club_officers', T['dd_k'], {'p_club': CK, 'p_as_of': YDAY, 'p_seats': []})
check('019 Division K officer lists are refused until the division is opened', s != 200, str(s))
for r in ('dd_k', 'dd_g', 'am'):
    s, _ = rpc('hdg_set_division_import', T[r], {'p_division': 'K', 'p_open': True})
    check(f'019 {r} cannot open a division\'s imports', s != 200, str(s))
s, _ = rpc('hdg_set_division_import', T['admin'], {'p_division': 'K', 'p_open': True})
check('020 Division K cannot open until a privacy notice is published', s != 200 and s != 204)
gate_notice = 'test-gate-' + uuid.uuid4().hex[:12]
s, _ = rpc('hdg_publish_privacy_notice', T['admin'], {'p_version': gate_notice, 'p_body': 'Fictional import gate notice.'})
assert s in (200, 204), f'Could not publish synthetic import gate notice: HTTP {s}'
s, _ = rpc('hdg_set_division_import', T['admin'], {'p_division': 'K', 'p_open': True})
check('019 the maintainer opens Division K imports', s in (200, 204) and club_row('dd_k', CK)[1].get('canImport') is True, str(s))
s, _ = imp('dd_g', K_ROWS, club=CK)
check('019 the Division G Director cannot import a Division K club', s != 200, str(s))
s, _ = imp('ad_g1', K_ROWS, club=CK)
check('019 an Area Director of another division cannot either', s != 200, str(s))
s, res = imp('dd_k', K_ROWS, club=CK)
check('019 the Division K Director imports a Division K club once open', s == 200 and res.get('newPeople') == 1, str(res)[:160])
s, res = imp('admin', K_ROWS, club=CK, as_of=TODAY)
check('019 the maintainer can import it too', s == 200 and res.get('newPeople') == 0, str(res)[:160])
s, res = imp('dd_g', ROWS)
check('019 Division G imports keep working', s == 200 and 'import' in res, str(res)[:160])
s, _ = rpc('hdg_import_clubs', None)
check('019 signed out: no club list for imports', s != 200 or _ == [], str(s))
sql("update public.hdg_divisions set config = '{}' where code = 'K'; "
    "delete from public.hdg_people where ltrim(ti_member_id, '0') = '7654321'; "
    f"update public.hdg_memberships set status = 'active' where club_number = '{C2}' and person_id in ('{P['prm']}', '{P['past_ad']}', '{P['dd_g']}'); "
    "delete from public.hdg_people where ltrim(ti_member_id, '0') = '1234567'; "
    f"update public.hdg_people set name = '{NAME_DDG}', hand_corrected = '{{}}' where id = '{P['dd_g']}'; "
    f"delete from public.hdg_import_freshness where club_number in ('{C2}', '{CK}'); delete from hdg_sync_private.member_imports where club_number in ('{C2}', '{CK}')")

sql(f"delete from hdg_sync_private.privacy_notices where version='{gate_notice}'")

# 020: privacy rights, retention and onboarding on fictional data.
from test_env import keys
from secrets import token_urlsafe

stamp = uuid.uuid4().hex[:12]
v1, v2 = f'test-{stamp}-1', f'test-{stamp}-2'
for fn in ('hdg_privacy_notice', 'hdg_my_privacy', 'hdg_export_my_data', 'hdg_remove_my_details',
           'hdg_request_deletion', 'hdg_privacy_deletion_queue', 'hdg_privacy_correction_queue', 'hdg_my_context'):
    s, _ = rpc(fn, None)
    check(f'020 signed out cannot call {fn}', s not in (200, 204), str(s))
s, _ = rpc('hdg_publish_privacy_notice', T['member'], {'p_version': v1, 'p_body': 'Fictional notice version one.'})
check('020 member cannot publish a notice', s not in (200, 204), str(s))
s, _ = rpc('hdg_publish_privacy_notice', T['admin'], {'p_version': v1, 'p_body': 'Fictional notice version one.'})
check('020 maintainer can publish a notice', s in (200, 204), str(s))
s, n = rpc('hdg_privacy_notice', T['member'])
check('020 current notice includes version and text and is unaccepted at first', s == 200 and n.get('version') == v1
      and n.get('body') == 'Fictional notice version one.' and n.get('acceptedAt') is None, str(s))
s, accepted = rpc('hdg_accept_privacy_notice', T['member'], {'p_version': v1})
s2, duplicate = rpc('hdg_accept_privacy_notice', T['member'], {'p_version': v1})
s3, other_notice = rpc('hdg_privacy_notice', T['officer'])
check('020 acceptance has a timestamp, retries preserve it, and it is isolated per account',
      s == s2 == s3 == 200 and accepted and accepted == duplicate and other_notice.get('acceptedAt') is None)
s, _ = rpc('hdg_publish_privacy_notice', T['admin'], {'p_version': v2, 'p_body': 'Fictional notice version two.'})
s2, changed = rpc('hdg_privacy_notice', T['member'])
s3, _ = rpc('hdg_accept_privacy_notice', T['member'], {'p_version': v1})
check('020 new version requires acceptance again and a stale version cannot be accepted',
      s in (200, 204) and s2 == 200 and changed.get('version') == v2 and changed.get('acceptedAt') is None and s3 != 200)
s, _ = rpc('hdg_accept_privacy_notice', T['member'], {'p_version': v2})
check('020 the new notice is accepted separately', s == 200)

s, _ = rpc('hdg_request_deletion', T['member'])
check('020 active member cannot request full deletion', s != 200, str(s))
s, _ = rpc('hdg_privacy_deletion_queue', T['am'])
check('020 district officer cannot read the maintainer queue', s != 200, str(s))
s, _ = rpc('hdg_complete_deletion', T['am'], {'p_request': str(uuid.uuid4())})
check('020 district officer cannot process queued requests', s != 200, str(s))

s, active_export = rpc('hdg_export_my_data', T['member'])
active_profile = next(p for p in active_export['people'] if p['id'] == P['member'])
for field in ('name','ti_member_id','club_number','email','city'):
    s, _ = rpc('hdg_update_my_profile', T['member'], {'p_person': active_profile['id'],
        'p_patch': {field: None}, 'p_expected_updated_at': active_profile['updated_at']})
    check(f'020 active member cannot clear roster field {field}', s != 200, str(s))
s, officer_export = rpc('hdg_export_my_data', T['officer'])
officer_profile = next(p for p in officer_export['people'] if p['id'] == P['officer'])
s, _ = rpc('hdg_update_person', T['officer'], {'p_person': officer_profile['id'],
    'p_patch': {'email': None}, 'p_expected_updated_at': officer_profile['updated_at']})
check('020 an active officer cannot clear their own email through the broader edit API', s != 200, str(s))
correction_body = {'p_field': 'city', 'p_details': 'Synthetic correction ' + stamp}
s, correction = rpc('hdg_request_privacy_correction', T['member'], correction_body)
s2, replay = rpc('hdg_request_privacy_correction', T['member'], correction_body)
check('020 an active member can request a roster correction and retries reuse the case',
      s == s2 == 200 and correction and correction == replay)
for actor in ('member','am','officer','outsider'):
    s, _ = rpc('hdg_privacy_correction_queue', T[actor])
    check(f'020 {actor} cannot read correction requests through the queue', s != 200, str(s))
s, requests = rpc('hdg_privacy_correction_queue', T['admin'])
check('020 maintainer can see the case', s == 200 and any(r['id'] == correction and r['field'] == 'city'
      for r in requests))
s, _ = rpc('hdg_resolve_privacy_correction', T['am'], {'p_request': correction})
s2, done = rpc('hdg_resolve_privacy_correction', T['admin'], {'p_request': correction})
check('020 only the maintainer can mark a correction reviewed', s != 200 and s2 == 200 and done is True)
s, owned = rpc('hdg_export_my_data', T['member'])
s2, other = rpc('hdg_export_my_data', T['officer'])
check('020 only the requesting account gets the correction case in its export', s == s2 == 200
      and any(c['id'] == correction and c['resolved_at'] for c in owned['correctionRequests'])
      and not any(c['id'] == correction for c in other['correctionRequests']))
sql(f"delete from hdg_sync_private.privacy_corrections where id='{correction}'")

step = 'member-welcome-' + stamp
s, _ = rpc('hdg_mark_onboarding_seen', None, {'p_step': step})
check('020 signed out cannot mark an onboarding step', s != 200, str(s))
s, first_seen = rpc('hdg_mark_onboarding_seen', T['member'], {'p_step': step})
s2, still_seen = rpc('hdg_mark_onboarding_seen', T['member'], {'p_step': step})
s3, member_context = rpc('hdg_my_context', T['member'])
s4, officer_context = rpc('hdg_my_context', T['officer'])
check('020 only the signed-in account sees its onboarding progress, and retries keep the first timestamp',
      s == s2 == s3 == s4 == 200 and first_seen and first_seen == still_seen
      and member_context['onboardingSeen'].get(step) == first_seen and step not in officer_context['onboardingSeen'])
s, k_context = rpc('hdg_my_context', T['dd_k'])
check('020 current roles include role and scope for tutorial selection', s == 200 and
      any(r['role'] == 'division_director' and r['scopeType'] == 'division' and r['scope'] == 'K' for r in k_context['roles']))
s, stranger_context = rpc('hdg_my_context', T['outsider'])
check('020 a signed-in account without a membership still gets its onboarding context',
      s == 200 and stranger_context.get('roles') == [] and stranger_context.get('onboardingSeen') == {})

# Seed dedicated fixtures so testing irreversible operations never touches the standard test accounts.
_, svc = keys()
pw = token_urlsafe(24)
privacy_email = f'privacy-fixture-{stamp}@example.com'
s, user = request('POST', '/auth/v1/admin/users', svc, svc,
                  {'email': privacy_email, 'password': pw, 'email_confirm': True})
assert s in (200, 201), f'Could not create synthetic privacy account: HTTP {s}'
account = user['id']
s, signed = request('POST', '/auth/v1/token?grant_type=password', KEY,
                    body={'email': privacy_email, 'password': pw})
assert s == 200, f'Could not sign in synthetic privacy account: HTTP {s}'
pt = signed['access_token']
person, role, award, expired, recent, multi, legacy = [str(uuid.uuid4()) for _ in range(7)]
ids = ','.join(f"'{x}'" for x in (person, expired, recent, multi, legacy))
try:
    sql(f"""
    insert into public.hdg_people(id,name,email,user_id,nickname,aliases,pronunciation,photo_path,photo_consent)
      values ('{person}','Synthetic Privacy Subject','{privacy_email}','{account}','Fixture alias',array['Fixture other'],
              'Fixture pronunciation','fixture-photo',true),
      ('{expired}','Nightly expired',null,null,null,'{{}}',null,null,false),
      ('{recent}','Nightly recent',null,null,null,'{{}}',null,null,false),
      ('{multi}','Nightly multi-club',null,null,null,'{{}}',null,null,false),
      ('{legacy}','Nightly legacy',null,null,null,'{{}}',null,null,false);
    insert into public.hdg_memberships(person_id,club_number,status,ended_on)
      values ('{person}','9000003','past',current_date-2),
      ('{expired}','9000003','past',(hdg_sync_private.today()-interval '12 months')::date),
      ('{recent}','9000003','past',(hdg_sync_private.today()-interval '12 months')::date + 1),
      ('{recent}','9000004','past',current_date-500),
      ('{multi}','9000003','past',current_date-500),('{multi}','9000004','active',null),
      ('{legacy}','9000003','past',current_date-500);
    insert into public.hdg_roles(id,person_id,role,scope_type,scope_code,year_start,starts_on,ends_on)
      values ('{role}','{person}','club_vpe','club','9000003',2025,'2025-07-01','2026-06-30');
    insert into hdg_sync_private.member_award_history(id,person_id,award_title)
      values ('{award}','{person}','Fictional education award');
    insert into hdg_sync_private.legacy_records(kind,key,data)
      values ('member_notes','{legacy}',jsonb_build_object('personId','{legacy}'));
    """)
    s, exported = rpc('hdg_export_my_data', pt)
    s2, member_export = rpc('hdg_export_my_data', T['member'])
    check('020 export includes only own account, profiles, memberships and roles, without auth credentials',
          s == s2 == 200 and exported['account']['id'] == account and 'encrypted_password' not in exported['account']
          and [row['id'] for row in exported['people']] == [person]
          and exported['memberships'][0]['club_number'] == '9000003' and exported['roles'][0]['id'] == role
          and all(row['id'] != person for row in member_export['people']))
    check('020 export includes both per-version acceptances and own onboarding progress',
          {a['version'] for a in member_export['consents']} >= {v1, v2} and step in member_export['onboarding'])
    s, removed = rpc('hdg_remove_my_details', pt)
    s2, after_profile = rpc('hdg_export_my_data', pt)
    current = after_profile['people'][0]
    check('020 self-service clears profile fields and their copies in edit history, keeping required identity fields',
          s == s2 == 200 and removed == 1 and current['name'] == 'Synthetic Privacy Subject'
          and current['email'] == privacy_email and current['aliases'] == [] and current['photo_consent'] is False
          and all(current[f] is None for f in ('nickname','pronunciation','photo_path'))
          and 'Fixture alias' not in str(after_profile['recordHistory']))
    check('020 award history is included only in the owner export',
          any(a['id'] == award for a in exported['awards']) and not any(a['id'] == award for a in member_export['awards']))
    sql(f"""update public.hdg_sync_state set payload=jsonb_set(payload,'{{database,memberships}}',
      (payload #> '{{database,memberships}}') || jsonb_build_array(jsonb_build_object(
        'email','{privacy_email}','active',true,'clubNumber','9000001'))) where division_code='G'""")
    s, _ = rpc('hdg_request_deletion', pt)
    check('020 a legacy-only active club membership also blocks the deletion request', s != 200)
    sql(f"""update public.hdg_sync_state set payload=jsonb_set(payload,'{{database,memberships}}',
      (select jsonb_agg(m) from jsonb_array_elements(payload #> '{{database,memberships}}') m
       where m->>'email' is distinct from '{privacy_email}')) where division_code='G'""")
    s, pending = rpc('hdg_request_deletion', pt)
    s2, repeated = rpc('hdg_request_deletion', pt)
    s3, queue = rpc('hdg_privacy_deletion_queue', T['admin'])
    request_id = pending['id']
    check('020 eligible requests enter the queue once with a 30-day deadline',
          s == s2 == s3 == 200 and pending == repeated and any(r['id'] == request_id and r['email'] == privacy_email
          and r['dueAt'] == pending['due_at'] for r in queue)
          and sql(f"""select abs(extract(epoch from (due_at-requested_at))-2592000)<1 as correct
                     from hdg_sync_private.privacy_deletion_requests where id='{request_id}'""")[0]['correct'])
    sql(f"update public.hdg_memberships set status='active' where person_id='{person}'")
    s, _ = rpc('hdg_complete_deletion', T['admin'], {'p_request': request_id})
    check('020 maintainer completion rechecks membership after the request was submitted', s != 200)
    sql(f"update public.hdg_memberships set status='past' where person_id='{person}'")
    s, completed = rpc('hdg_complete_deletion', T['admin'], {'p_request': request_id})
    ret = sql(f"""select not exists(select 1 from auth.users where id='{account}') as account_gone,
       not exists(select 1 from public.hdg_people where id='{person}') as person_gone,
       exists(select 1 from public.hdg_roles where id='{role}' and person_id is null and former_member_name='Former member') as anonymized,
       exists(select 1 from hdg_sync_private.member_award_history where id='{award}' and person_id is null
         and former_member_name='Former member') as award_anonymized,
       exists(select 1 from hdg_sync_private.privacy_deletion_requests where id='{request_id}' and user_id is null
         and completed_at is not null) as completed""")[0]
    check('020 completion erases the account and profile and preserves anonymized officer and award history',
          s == 200 and completed is True and all(ret.values()), str(s))

    erased = sql("select hdg_sync_private.privacy_nightly_erase() as n")[0]['n']
    run = sql("select * from hdg_sync_private.privacy_retention_runs order by id desc limit 1")[0]
    check('020 retention logs each successful run using only timestamps, status and aggregate count',
          erased >= 1 and run['status'] == 'completed' and run['erased_count'] == erased
          and set(run) == {'id','started_at','finished_at','status','erased_count'})
    remaining = {r['id'] for r in sql(f'select id from public.hdg_people where id in ({ids})')}
    check('020 nightly retention erases at exactly 12 months and protects newer, active and legacy-linked records',
          remaining == {recent, multi, legacy}, str(len(remaining)))
    job = sql("""select schedule, command, active from cron.job where jobname='hdg-privacy-retention'""")
    check('020 pg_cron schedules the private retention task once every night',
          len(job) == 1 and job[0]['active'] and job[0]['schedule'] == '30 18 * * *'
          and 'privacy_nightly_erase()' in job[0]['command'])
finally:
    sql(f"""delete from hdg_sync_private.privacy_deletion_requests where user_id='{account}' or id::text='{locals().get('request_id','')}';
       delete from hdg_sync_private.legacy_records where kind='member_notes' and key='{legacy}';
       delete from hdg_sync_private.member_award_history where id='{award}';
       delete from public.hdg_roles where id='{role}'; delete from public.hdg_people where id in ({ids});
       delete from auth.users where id='{account}';
       delete from hdg_sync_private.onboarding_seen where step='{step}';
       delete from hdg_sync_private.privacy_acceptances where version in ('{v1}','{v2}');
       delete from hdg_sync_private.privacy_notices where version in ('{v1}','{v2}');""")


# 027: speech records per member across clubs, written by meeting saves.
import json as _json
MSP = 'agenda-9000001-speech-test'
SDAY = sql("select (hdg_sync_private.today() - 3)::text d")[0]['d']
# Start clean (an interrupted earlier run may have left rows). 'cross' is a Test Alpha member without an officer seat.
sql(f"delete from public.hdg_meetings where meeting_id = '{MSP}'; delete from public.hdg_speeches where club_number = '{C1}' and source <> 'agenda'; "
    f"delete from public.hdg_speeches where club_number = '{C1}' and speech_date = '{SDAY}'")
def save_agenda(speakers, education=None):
    ag = {'meetingDate': SDAY, 'clubNumber': C1, 'speakers': speakers}
    if education: ag['education'] = education
    body = _json.dumps(ag).replace("'", "''")
    sql(f"insert into public.hdg_meetings(meeting_id, club_number, meeting_date, agenda) values ('{MSP}', '{C1}', '{SDAY}', '{body}'::jsonb) "
        f"on conflict (meeting_id) do update set agenda = excluded.agenda, meeting_date = excluded.meeting_date")
def speeches(where):
    return sql(f"select kind, slot, speaker_name n, title, person_id::text p, evaluator_person_id::text e, source from public.hdg_speeches where {where} order by kind, slot")
save_agenda([{'name': 'Test Member', 'memberId': mid('member'), 'title': 'First Steps', 'projectNum': 'L1P1', 'projectName': 'Ice Breaker',
              'time': '4 - 6 minutes', 'evaluator': 'Test Officer', 'evaluatorMemberId': mid('officer')},
             {'name': '(open)'},
             {'name': 'Test Member K', 'memberId': mid('member_k'), 'title': 'A Visit'}],
            {'speaker': 'Test Cross', 'title': 'Club Climate', 'time': '10-15 mins'})
rows = speeches(f"club_number = '{C1}' and speech_date = '{SDAY}'")
check('027 a meeting save writes its speeches (placeholder skipped, education kept)',
      [(r['kind'], r['slot']) for r in rows] == [('education', 0), ('speech', 1), ('speech', 3)], str(rows)[:200])
check('027 speakers and evaluators are linked by member ID',
      any(r['slot'] == 1 and r['p'] == P['member'] and r['e'] == P['officer'] for r in rows)
      and any(r['slot'] == 3 and r['p'] == P['member_k'] for r in rows), str(rows)[:200])
s, mine = rpc('hdg_my_speeches', T['member'])
check('027 a member sees their own speech, marked delivered', s == 200 and any(x['title'] == 'First Steps' and x['status'] == 'delivered'
      for x in mine.get('speeches', [])), str(mine)[:160])
s, mine = rpc('hdg_my_speeches', T['officer'])
check('027 the evaluator sees the speech they evaluated', s == 200 and any(x['title'] == 'First Steps' for x in mine.get('evaluated', [])), str(mine)[:160])
s, mine = rpc('hdg_my_speeches', T['member_k'])
check('027 a speech given while visiting another club is in the visitor\'s own record',
      s == 200 and any(x['title'] == 'A Visit' and x['club'] == C1 for x in mine.get('speeches', [])), str(mine)[:160])
s, mine = rpc('hdg_my_speeches', T['outsider'])
check('027 someone else sees none of these speeches', s == 200 and not (mine or {}).get('speeches') and not (mine or {}).get('evaluated'), str(mine)[:120])
s, log = rpc('hdg_club_speeches', T['officer'], {'p_club': C1})
check('027 a club officer sees the club\'s speech log, visitors included', s == 200 and len([x for x in log.get('atClub', []) if x['date'] == SDAY]) == 3, str(log)[:160])
for r in ('cross', 'member_k', 'outsider'):
    s, _ = rpc('hdg_club_speeches', T[r], {'p_club': C1})
    check(f'027 {r} cannot open this club\'s speech log', s != 200, str(s))
s, log = rpc('hdg_club_speeches', T['dd_k'], {'p_club': '9000003'})
check('027 the visitor\'s home-club leaders see where their member spoke elsewhere',
      s == 200 and any(x['title'] == 'A Visit' for x in log.get('membersElsewhere', [])), str(log)[:160])
s, h = rpc('hdg_speech_history', T['officer'], {'p_member_id': mid('member')})
check('027 an officer of the member\'s club gets their history for the agenda', s == 200 and any(x['title'] == 'First Steps' for x in h), str(h)[:120])
s, h = rpc('hdg_speech_history', T['member'], {'p_member_id': mid('member')})
check('027 a member gets their own history', s == 200 and len(h) >= 1, str(h)[:120])
s, _ = rpc('hdg_speech_history', T['member_k'], {'p_member_id': mid('member')})
check('027 another club\'s member cannot read someone\'s history', s != 200, str(s))
save_agenda([{'name': 'Test Member', 'memberId': mid('member'), 'title': 'First Steps, Again', 'projectNum': 'L1P1', 'projectName': 'Ice Breaker',
              'evaluator': 'Test Officer', 'evaluatorMemberId': mid('officer')}])
rows = speeches(f"club_number = '{C1}' and speech_date = '{SDAY}'")
check('027 saving the meeting again updates titles and drops speakers taken off the agenda',
      [(r['kind'], r['slot'], r['title']) for r in rows] == [('speech', 1, 'First Steps, Again')], str(rows)[:200])
sid = sql(f"select id::text i from public.hdg_speeches where club_number = '{C1}' and speech_date = '{SDAY}' and slot = 1")[0]['i']
s, _ = rpc('hdg_update_speech', T['cross'], {'p_id': sid, 'p_patch': {'cancelled': True}})
check('027 a club member without a seat cannot cancel an agenda speech', s != 200, str(s))
s, _ = rpc('hdg_update_speech', T['officer'], {'p_id': sid, 'p_patch': {'title': 'Edited'}})
check('027 agenda details are corrected in the agenda, not here', s != 200, str(s))
s, up = rpc('hdg_update_speech', T['officer'], {'p_id': sid, 'p_patch': {'cancelled': True}})
check('027 a club officer marks a speech cancelled', s == 200 and up.get('status') == 'cancelled', str(up)[:120])
save_agenda([{'name': 'Test Member', 'memberId': mid('member'), 'title': 'First Steps, Again'}])
check('027 a later meeting save keeps the cancellation', sql(f"select cancelled from public.hdg_speeches where id = '{sid}'")[0]['cancelled'] is True)
s, own = rpc('hdg_add_my_speech', T['member'], {'p_speech': {'date': SDAY, 'clubLabel': 'Online Contoh Club', 'title': 'Outside Talk', 'projectCode': 'L2P1'}})
check('027 a member adds a speech given outside the app', s == 200 and own.get('source') == 'member' and own.get('clubName') == 'Online Contoh Club', str(own)[:160])
s, _ = rpc('hdg_delete_my_speech', T['officer'], {'p_id': (own or {}).get('id')})
check('027 nobody else removes a member\'s own entry', s != 200, str(s))
s, _ = rpc('hdg_delete_my_speech', T['member'], {'p_id': (own or {}).get('id')})
check('027 the member removes their own entry', s in (200, 204), str(s))
ROWS = [{'date': SDAY, 'slot': 1, 'speaker': 'Imported Name', 'title': 'From the sheet'},
        {'date': YDAY, 'slot': 2, 'speaker': 'Test Cross', 'title': 'Sheet Speech', 'projectCode': 'L2P3', 'evaluator': 'Test Officer'}]
s, _ = rpc('hdg_import_club_speeches', T['cross'], {'p_club': C1, 'p_rows': ROWS})
check('027 a member without a seat cannot import the club\'s history', s != 200, str(s))
s, _ = rpc('hdg_import_club_speeches', T['officer'], {'p_club': C1, 'p_rows': [{'date': YDAY, 'slot': 1, 'speaker': 'X', 'phone': '0812'}]})
check('027 an import row with a phone number is refused', s != 200, str(s))
s, res = rpc('hdg_import_club_speeches', T['officer'], {'p_club': C1, 'p_rows': ROWS, 'p_note': 'test sheet'})
check('027 an officer imports history; a speech a meeting wrote is kept', s == 200 and res == {'added': 1, 'updated': 0, 'keptFromMeetings': 1, 'skipped': 0}, str(res))
imp = speeches(f"club_number = '{C1}' and speech_date = '{YDAY}' and slot = 2")
check('027 imported speakers are linked to members by name within the club', bool(imp) and imp[0]['p'] == P['cross'] and imp[0]['e'] == P['officer'], str(imp))
s, res = rpc('hdg_import_club_speeches', T['ad_g1'], {'p_club': C1, 'p_rows': ROWS})
check('027 re-importing updates the imported rows (the club\'s Area Director)', s == 200 and res.get('updated') == 1 and res.get('added') == 0, str(res))
tmp = sql("insert into public.hdg_people(ti_member_id, name) values ('T0999901', 'Test Erase Person') returning id::text i")[0]['i']
sql(f"insert into public.hdg_speeches(kind, club_number, speech_date, slot, person_id, speaker_name, source) values ('speech', '{C1}', '{YDAY}', 9, '{tmp}', 'Test Erase Person', 'import')")
sql(f"delete from public.hdg_people where id = '{tmp}'")
er = speeches(f"club_number = '{C1}' and speech_date = '{YDAY}' and slot = 9")
check('027 an erased person stays in the club history only as "Former member"', bool(er) and er[0]['n'] == 'Former member' and er[0]['p'] is None, str(er))
# Each club roster and each meeting series roster (e.g. Bali Toastmasters in Canggu) is independent.
MSP2 = 'agenda-9000001-speech-test-canggu'
def save_series(mid_, speakers, series):
    ag = {'meetingDate': SDAY, 'clubNumber': C1, 'speakers': speakers, 'meetingSeriesV500': series}
    body = _json.dumps(ag).replace("'", "''")
    sql(f"insert into public.hdg_meetings(meeting_id, club_number, meeting_date, agenda) values ('{mid_}', '{C1}', '{SDAY}', '{body}'::jsonb) "
        f"on conflict (meeting_id) do update set agenda = excluded.agenda")
save_series(MSP2, [{'name': 'Test Cross', 'title': 'Canggu Talk'}], 'canggu')
both = speeches(f"club_number = '{C1}' and speech_date = '{SDAY}' and kind = 'speech' and slot = 1")
check('027 a series meeting on the same day keeps its own speaker 1 next to the main meeting\'s',
      sorted(r['title'] for r in both) == ['Canggu Talk', 'First Steps, Again'], str(both))
s, main = rpc('hdg_club_speeches', T['officer'], {'p_club': C1, 'p_series': ''})
s2, cg = rpc('hdg_club_speeches', T['officer'], {'p_club': C1, 'p_series': 'canggu'})
check('027 the main roster and the series roster each show only their own speeches',
      s == 200 and s2 == 200 and all(x['series'] == '' for x in main['atClub']) and [x['title'] for x in cg['atClub']] == ['Canggu Talk']
      and 'canggu' in main.get('series', []), str(cg)[:160])
save_series(MSP2, [{'name': 'Test Cross', 'title': 'Canggu Talk'}], 'tropical-nomad')
moved = sql(f"select series from public.hdg_speeches where meeting_id = '{MSP2}'")
check('027 moving an agenda to another series moves its speeches', [r['series'] for r in moved] == ['tropical-nomad'], str(moved))
s, res = rpc('hdg_import_club_speeches', T['officer'], {'p_club': C1, 'p_series': 'canggu',
             'p_rows': [{'date': SDAY, 'slot': 1, 'speaker': 'Test Member', 'title': 'Canggu Sheet'}]})
main_now = speeches(f"club_number = '{C1}' and series = '' and speech_date = '{SDAY}' and slot = 1")
check('027 importing a series sheet fills that roster only', s == 200 and res.get('added') == 1
      and bool(main_now) and main_now[0]['title'] == 'First Steps, Again', str(res))
sql(f"delete from public.hdg_meetings where meeting_id = '{MSP2}'")
s, _ = rpc('hdg_my_speeches', None)
check('027 signed out: no speech records', s != 200, str(s))
sql(f"delete from public.hdg_meetings where meeting_id = '{MSP}'; delete from public.hdg_speeches where club_number = '{C1}'; "
    "delete from public.hdg_speeches where source = 'member' and club_label = 'Online Contoh Club'")

# 028. The scheduler fetches public aggregates. App accounts can only read.
for role in ('officer', 'member', 'outsider', 'signed_out'):
    status, report = rpc('hdg_dcp_report', T[role])
    if role in ('officer', 'member'):
        ok = status == 200 and isinstance(report, dict) and set(report) == {'year', 'date', 'month', 'clubs'}
        ok = ok and bool(report['clubs']) and all(set(c) == {'goals', 'members', 'growth', 'progress', 'cspSubmitted'} and isinstance(c['cspSubmitted'], bool)
                                                  for c in report['clubs'].values())
    elif role == 'outsider':
        ok = status == 200 and report is None
    else:
        ok = status != 200
    check('028 public DCP reader scope: ' + role, ok)
for role in ('anon', 'authenticated'):
    grants = sql(f"select has_schema_privilege('{role}', 'hdg_dcp_private', 'usage') as visible, "
                 f"has_function_privilege('{role}', 'hdg_dcp_private.refresh()', 'execute') as executable")
    check('028 scheduler is private: ' + role, not grants[0]['visible'] and not grants[0]['executable'])

# 034. Stage 3: visit reports (one leader record each) and agenda templates (their own table).
import json as _json
TEST_TPL = "source_id like 'tpl-%' or name like 'T34 %'"
sql("delete from public.hdg_leader_records where kind = 'visit_report'; "
    f"delete from public.hdg_agenda_templates where {TEST_TPL}; "
    "delete from public.hdg_leader_records where title in ('Stage 3 regression', 'Stage 3 save')")
rep = lambda rid, club, area, day: {'id': rid, 'type': 'clubVisit', 'clubNumber': '00' + club, 'clubName': 'Test club',
                                    'area': area, 'date': day, 'round': 1, 'status': 'Completed', 'subject': 'Visit ' + rid,
                                    'sections': [{'title': 'Observations', 'text': 'Synthetic'}]}
DBG = {'reports': [rep('vr-g1', '9000001', 'G1', '2026-09-01'),
                   rep('vr-wrong', '9000003', 'G1', '2026-09-01'),     # a Division K club: skipped, not guessed
                   {'id': 'vr-nodate', 'clubNumber': '9000001'}],
       'agendaTemplateLibrary': [{'id': 'tpl-a', 'name': 'T34 Grid', 'kind': 'built-in', 'club': 'Test Alpha Club',
                                  'preview': 'data:image/jpeg;base64,AAAA'},
                                 {'id': 'tpl-b', 'name': 'T34 Table', 'kind': 'built-in'},
                                 {'id': 'tpl-c', 'name': 'T34 Alpha own', 'kind': 'built-in'}]}
OWNED = {'tpl-c': '9000001'}
DBK = {'reports': [rep('vr-k2', '9000004', 'K2', '2026-09-02')], 'agendaTemplateLibrary': []}
lit = lambda d: "'" + _json.dumps(d).replace("'", "''") + "'::jsonb"
js = lambda x: _json.loads(x) if isinstance(x, str) else x
first = js(sql(f"select hdg_sync_private.copy_stage3('G', {lit(DBG)}, {lit(OWNED)}) c")[0]['c'])
again = js(sql(f"select hdg_sync_private.copy_stage3('G', {lit(DBG)}, {lit(OWNED)}) c")[0]['c'])
sql(f"select hdg_sync_private.copy_stage3('K', {lit(DBK)})")
check('034 the copy takes every good report and template once', first.get('reports') == 1 and first.get('templates') == 3, str(first))
check('034 reports that cannot be placed are listed, not guessed',
      sorted(x.get('report') for x in first.get('skipped', [])) == ['vr-nodate', 'vr-wrong'], str(first.get('skipped')))
check('034 copying again adds nothing', again.get('reports') == 0 and again.get('templates') == 0, str(again))
cmp = js(sql(f"select hdg_sync_private.compare_stage3('G', {lit(DBG)}, {lit(OWNED)}) c")[0]['c'])
check('034 the tables equal the shared record both ways',
      cmp.get('reports_expected') == cmp.get('reports_table') == 1 and cmp.get('templates_expected') == cmp.get('templates_table') == 3
      and not cmp.get('reports_missing') and not cmp.get('reports_extra') and not cmp.get('templates_missing')
      and not cmp.get('templates_extra') and cmp.get('duplicates') == 0, str(cmp))
sql("update public.hdg_agenda_templates set name = 'T34 Grid changed' where source_id = 'tpl-a'")
cmp2 = js(sql(f"select hdg_sync_private.compare_stage3('G', {lit(DBG)}, {lit(OWNED)}) c")[0]['c'])
check('034 the compare notices a changed template name', cmp2.get('templates_missing') == ['tpl-a'], str(cmp2))
sql("update public.hdg_agenda_templates set name = 'T34 Grid' where source_id = 'tpl-a'")
cmp3 = js(sql(f"select hdg_sync_private.compare_stage3('G', {lit(DBG)}) c")[0]['c'])
check('034 the compare notices a template copied with the wrong owner', cmp3.get('templates_missing') == ['tpl-c'], str(cmp3))
priv = sql("select r.rolname, has_function_privilege(r.rolname, p.oid, 'execute') x from pg_roles r, pg_proc p "
           "where r.rolname in ('anon','authenticated','service_role') and p.proname in ('copy_stage3','compare_stage3','stage3_expected')")
check('034 no app role can run the copy or compare', priv and not any(x['x'] for x in priv), str(priv))
for role in ('admin', 'officer', 'dd_g', 'signed_out'):
    s, _ = rpc('copy_stage3', T[role], {'p_division': 'G', 'p_db': DBG})
    check(f'034 {role} cannot run the copy', s != 200, str(s))
sql("insert into public.hdg_leader_records(kind,year_start,division_code,area_code,club_number,title,occurred_on) "
    "values('club_performance',2026,'K','K2','9000004','Stage 3 regression','2026-09-03')")

def seen(role, q):
    s, rows = request('GET', '/rest/v1/' + q, KEY, T[role])
    check(f'034 {role} list answers', role == 'signed_out' or s == 200, f'{s} {q[:40]}')
    return rows if s == 200 and isinstance(rows, list) else []
reads = {'admin': {'9000001', '9000004'}, 'dd_g': {'9000001'}, 'ad_g1': {'9000001'}, 'officer': set(), 'member': set(),
         'past_ad': set(), 'cross': set(), 'am': set(), 'prm': set(), 'chair': set(), 'council_k': set(),
         'dd_k': {'9000004'}, 'pqd': {'9000001', '9000004'}, 'outsider': set(), 'signed_out': set()}
for role, want in reads.items():
    got = {x['club_number'] for x in seen(role, 'hdg_leader_records?kind=eq.visit_report&select=club_number')}
    check(f'034 visit reports {role} reads {sorted(want) or "none"}', got == want, str(sorted(got)))
check('034 a council member still reads other Division K leader records',
      any(x['title'] == 'Stage 3 regression' for x in seen('council_k', 'hdg_leader_records?kind=eq.club_performance&select=title')))
save = lambda role, club, area, kind='visit_report': rpc('hdg_save_leader_record', T[role], {
    'p_kind': kind, 'p_id': None, 'p_year': 2026, 'p_division': area[0], 'p_area': area, 'p_club': club,
    'p_title': 'Stage 3 save', 'p_date': '2026-09-04', 'p_details': {'id': f'new-{role}-{club}-{kind}'}})
s, res = save('ad_g1', '9000001', 'G1')
check('034 the G1 Area Director saves a visit report in G1', s == 200 and res.get('applied') is True, str(res)[:120])
s, _ = save('ad_g1', '9000002', 'G2')
check('034 the G1 Area Director cannot save a G2 visit report', s != 200, str(s))
s, res = save('dd_k', '9000004', 'K2')
check('034 the Division K Director saves a K2 visit report', s == 200 and res.get('applied') is True, str(res)[:120])
s, res = save('pqd', '9000001', 'G1')
check('034 a district trio member (PQD) saves a G1 visit report', s == 200 and res.get('applied') is True, str(res)[:120])
for role, club, area in (('cross', '9000004', 'K2'), ('officer', '9000001', 'G1'), ('council_k', '9000004', 'K2'),
                         ('am', '9000001', 'G1'), ('prm', '9000001', 'G1'), ('chair', '9000001', 'G1')):
    s, _ = save(role, club, area)
    check(f'034 {role} cannot save a visit report', s != 200, str(s))
s, res = save('ad_g1', '9000001', 'G1', 'club_performance')
check('034 other leader records still save as before', s == 200 and res.get('applied') is True, str(res)[:120])
vr = {x['source_id']: x for x in sql("select id, source_id, year_start, division_code, area_code, club_number from public.hdg_leader_records "
                                     "where source_id in ('vr-g1','vr-k2')")}
stale = lambda role, r: rpc('hdg_save_leader_record', T[role], {
    'p_kind': 'visit_report', 'p_id': r['id'], 'p_year': r['year_start'], 'p_division': r['division_code'],
    'p_area': r['area_code'], 'p_club': r['club_number'], 'p_title': 'x', 'p_date': '2026-09-01', 'p_details': {},
    'p_expected_at': '2000-01-01T00:00:00Z'})
for role, key in (('am', 'vr-g1'), ('prm', 'vr-g1'), ('chair', 'vr-g1'), ('council_k', 'vr-k2'), ('cross', 'vr-k2'), ('past_ad', 'vr-g1')):
    s, res = stale(role, vr[key])
    check(f'034 {role} gets nothing back from a late save of a visit report', s != 200 and 'Synthetic' not in str(res), str(s))
s, res = stale('ad_g1', vr['vr-g1'])
check('034 the Area Director gets the newer report back on a late save',
      s == 200 and res.get('applied') is False and res['record']['source_id'] == 'vr-g1', str(res)[:120])
s, _ = request('POST', '/rest/v1/hdg_leader_records', KEY, T['dd_g'], {'kind': 'visit_report', 'year_start': 2026, 'division_code': 'G',
               'area_code': 'G1', 'club_number': '9000001', 'title': 'Direct', 'occurred_on': '2026-09-05'})
check('034 nobody writes visit reports around the save function', s >= 400, str(s))
hist = sql(f"select count(*) n from hdg_sync_private.edit_history where table_name = 'hdg_leader_records' and row_key = '{vr['vr-g1']['id']}'")
check('034 visit report changes are kept in the edit history', hist and int(hist[0]['n']) >= 1, str(hist))

tpl = lambda role: {x['source_id'] or x['name'] for x in seen(role, 'hdg_agenda_templates?select=source_id,name')}
tsave = lambda role, scope, club, name, tid=None, ver=None, delete=False, details=None: rpc('hdg_save_agenda_template', T[role], {
    'p_id': tid, 'p_division': 'G', 'p_scope': scope, 'p_club': club, 'p_name': name, 'p_details': details or {'layout': 'grid'},
    'p_preview': None, 'p_expected_version': ver, 'p_delete': delete})
check('034 a Division Director without approval reads no templates', tpl('dd_g') == set(), str(tpl('dd_g')))
s, _ = tsave('dd_g', 'division', None, 'T34 Unapproved')
check('034 a Division Director without approval cannot save a division template', s != 200, str(s))
sql(f"insert into public.hdg_officer_access(user_id, division_code, app_role, active) values "
    f"('{cfg['accounts']['dd_g']['id']}', 'G', 'officer', true) on conflict do nothing")
for role, want in {'admin': {'tpl-a', 'tpl-b', 'tpl-c'}, 'officer': {'tpl-a', 'tpl-b', 'tpl-c'}, 'dd_g': {'tpl-a', 'tpl-b', 'tpl-c'},
                   'member': set(), 'dd_k': set(), 'cross': set(), 'outsider': set(), 'signed_out': set()}.items():
    check(f'034 Division G templates {role} reads {len(want)}', tpl(role) == want, str(sorted(tpl(role))))
check('034 template lists can leave out the preview picture',
      (rows := seen('officer', 'hdg_agenda_templates?select=id,name,details')) and all('preview' not in x for x in rows))
s, res = tsave('dd_g', 'division', None, 'T34 Director design')
check('034 the approved Division Director saves a division template', s == 200 and res.get('applied') is True, str(res)[:120])
did = res.get('template', {}).get('id') if isinstance(res, dict) else None
for role in ('officer', 'ad_g1', 'dd_k'):
    s, _ = tsave(role, 'division', None, 'T34 Not allowed')
    check(f'034 {role} cannot save a Division G division template', s != 200, str(s))
s, res = tsave('officer', 'club', '9000001', 'T34 Alpha club design')
check('034 a club officer saves their own club template', s == 200 and res.get('applied') is True, str(res)[:120])
s, _ = tsave('officer', 'club', '9000002', 'T34 Beta club design')
check('034 a club officer cannot save another club template', s != 200, str(s))
s, _ = tsave('admin', 'club', '9000003', 'T34 K club as G')
check('034 a Division K club cannot hold a Division G template', s != 200, str(s))
for role, want in {'officer': True, 'dd_g': True, 'admin': True, 'ad_g1': False, 'member': False, 'dd_k': False}.items():
    check(f'034 club-owned template {"visible" if want else "hidden"} to {role}', ('T34 Alpha club design' in tpl(role)) == want)
s, _ = rpc('hdg_save_agenda_template', T['dd_k'], {'p_id': did, 'p_division': 'G', 'p_scope': 'division', 'p_club': None,
           'p_name': 'x', 'p_details': {}, 'p_preview': None, 'p_expected_version': 0})
check('034 an outsider gets nothing back from a late template save', s != 200, str(s))
# Late edits: fields merge, real clashes are set aside quietly.
s, res = tsave('dd_g', 'division', None, 'T34 Director design v2', did, 1, details={'layout': 'grid', 'colour': 'blue'})
s2, late = tsave('admin', 'division', None, 'T34 Director design', did, 1, details={'layout': 'list'})
t = late.get('template', {}) if isinstance(late, dict) else {}
check('034 a late template edit keeps both people\'s separate changes',
      s2 == 200 and t.get('name') == 'T34 Director design v2' and t.get('details') == {'layout': 'list', 'colour': 'blue'}
      and late.get('newer') is False, str(late)[:200])
s3, late2 = tsave('admin', 'division', None, 'T34 Late name', did, 2, details={'layout': 'table', 'colour': 'blue'})
t = late2.get('template', {}) if isinstance(late2, dict) else {}
check('034 a late clash answers like a save and keeps the newer value of that field only',
      s3 == 200 and late2.get('newer') is True and t.get('name') == 'T34 Late name'
      and t.get('details') == {'layout': 'list', 'colour': 'blue'} and 'preview' in t, str(late2)[:200])
kept = sql(f"select attempted from hdg_templates_private.late_edits where template_id = '{did}'")
check('034 the late clashing value is set aside, not lost',
      len(kept) == 1 and js(kept[0]['attempted']) == {'details': {'layout': 'table'}}, str(kept))
s, res = tsave('dd_g', 'division', None, 'gone', did, 4, True)
check('034 a removed template disappears for readers', s == 200 and 'T34 Late name' not in tpl('officer'), str(res)[:120])
s, late3 = tsave('admin', 'division', None, 'T34 After removal', did, 2)
check('034 a late edit after removal is quiet and set aside', s == 200 and late3.get('newer') is True
      and late3['template'].get('deleted_at'), str(late3)[:160])
vers = sql(f"select count(*) n from hdg_templates_private.history where template_id = '{did}'")
check('034 every template version is kept for undo', vers and int(vers[0]['n']) == 5, str(vers))
s, _ = request('POST', '/rest/v1/hdg_agenda_templates', KEY, T['dd_g'], {'division_code': 'G', 'name': 'Direct'})
check('034 nobody writes templates around the save function', s >= 400, str(s))
s, _ = request('GET', '/rest/v1/hdg_agenda_templates?select=id', KEY, None)
check('034 signed out: no templates', s >= 400 or _ == [], str(s))
sql("delete from public.hdg_leader_records where kind = 'visit_report' or title in ('Stage 3 regression', 'Stage 3 save'); "
    f"delete from public.hdg_agenda_templates where {TEST_TPL}; "
    f"delete from public.hdg_officer_access where user_id = '{cfg['accounts']['dd_g']['id']}'")

# 033. Private task notes ("Remind me later" and notes on dashboard tasks).
tn_id = str(uuid.uuid4())
tn_save = lambda role, fields, item=None, version=0: rpc('hdg_save_personal_workspace', T[role], {
    'p_request_id': str(uuid.uuid4()), 'p_import': False,
    'p_changes': [{'id': item or str(uuid.uuid4()), 'kind': 'tasknote', 'version': version, 'patch': fields, 'base': {}}]})
s, res = tn_save('officer', {'task_id': 'renewal-9000001', 'snooze_until': '2027-01-15', 'note': 'Call the treasurer'}, tn_id)
check('033 a leader saves a private task note', s == 200 and isinstance(res, dict) and res.get('status') == 'saved', f'{s} {str(res)[:120]}')
s, rows = request('GET', f'/rest/v1/hdg_personal_workspace_items?kind=eq.tasknote&id=eq.{tn_id}&select=id', KEY, T['officer'])
check('033 the leader reads their own task note', s == 200 and len(rows) == 1, f'{s} {rows}')
for role in ('admin', 'dd_g', 'member', 'outsider'):
    s, rows = request('GET', f'/rest/v1/hdg_personal_workspace_items?kind=eq.tasknote&select=id', KEY, T[role])
    check(f'033 {role} sees no one else\'s task notes', s != 200 or not any(x['id'] == tn_id for x in rows), str(s))
s, _ = tn_save('officer', {'task_id': 'x', 'snooze_until': 'next week'})
check('033 a snooze date must be a date', s != 200, str(s))
s, _ = tn_save('officer', {'task_id': 'x', 'colour': 'red'})
check('033 a task note takes only its own fields', s != 200, str(s))
s, _ = tn_save('officer', {'task_id': 'x', 'note': 'y' * 17000})
check('033 a task note is 16384 bytes at most', s != 200, str(s))
s, _ = tn_save('member', {'task_id': 'x', 'note': 'member'})
check('033 a member without leader access cannot save task notes', s != 200, str(s))
sql(f"delete from hdg_personal_workspace_private.receipts where user_id = '{cfg['accounts']['officer']['id']}'; "
    "delete from public.hdg_personal_workspace_items where kind = 'tasknote'")

# 035. Stage 4: leader-only club fields, one record per club, year and field.
sql("delete from public.hdg_club_leader_fields")
DB4 = {'clubs': [{'id': 'c1', 'number': '009000001', 'name': 'Test Alpha', 'city': 'Test City', 'area': 'G1',
                  'renewalStatus': 'On track', 'dcpGoals': 3, 'notes': 'Synthetic note', 'aliases': ['TA']},
                 {'id': 'c2', 'number': '9000003', 'name': 'Test Kappa', 'area': 'K1', 'notes': 'Not Division G'}]}
c4 = js(sql(f"select hdg_sync_private.copy_stage4('G', 2026, {lit(DB4)}) c")[0]['c'])
again4 = js(sql(f"select hdg_sync_private.copy_stage4('G', 2026, {lit(DB4)}) c")[0]['c'])
check('035 the copy takes each Division G club field once', c4.get('fields') == 4 and again4.get('fields') == 0, f'{c4} {again4}')
check('035 a club of another division is listed, not copied', [x.get('club') for x in c4.get('skipped', [])] == ['9000003'], str(c4))
cmp4 = js(sql(f"select hdg_sync_private.compare_stage4('G', 2026, {lit(DB4)}) c")[0]['c'])
check('035 the table equals the shared record both ways', cmp4.get('fields_expected') == cmp4.get('fields_table') == 4
      and not cmp4.get('missing') and not cmp4.get('extra'), str(cmp4))
priv4 = sql("select bool_or(has_function_privilege(r.rolname, p.oid, 'execute')) x from pg_roles r, pg_proc p "
            "where r.rolname in ('anon','authenticated','service_role') and p.proname in ('copy_stage4','compare_stage4','stage4_expected')")
check('035 no app role can run the copy or compare', priv4 and not priv4[0]['x'], str(priv4))
sql("insert into public.hdg_club_leader_fields(club_number, year_start, field, value) values ('9000004', 2026, 'notes', '\"K2 note\"')")
f4 = lambda role: {(x['club_number'], x['field']) for x in seen(role, 'hdg_club_leader_fields?select=club_number,field')}
# Members also read the owner's 13 member fields (here dcpGoals and aliases of 9000001); notes and renewal stay with leaders.
for role, want in {'admin': 5, 'pqd': 5, 'dd_g': 4, 'ad_g1': 4, 'dd_k': 3, 'council_k': 3, 'cross': 2, 'officer': 2, 'member': 2,
                   'past_ad': 2, 'outsider': 0, 'signed_out': 0}.items():
    check(f'035 {role} reads {want} club fields', len(f4(role)) == want, str(sorted(f4(role))))
check('035 a member reads only the member fields', f4('member') == {('9000001', 'dcpGoals'), ('9000001', 'aliases')}, str(sorted(f4('member'))))
csave = lambda role, club, fields, loaded=None: rpc('hdg_save_club_leader_fields', T[role],
    {'p_club': club, 'p_year': 2026, 'p_fields': fields, 'p_loaded_at': loaded})
s, r1 = csave('ad_g1', '9000001', {'renewalStatus': 'Renewed'}, '2999-01-01T00:00:00Z')
check('035 the Area Director saves a field of their club', s == 200 and r1.get('late') == [] and r1['fields']['renewalStatus'] == 'Renewed', str(r1)[:160])
loaded = r1.get('updated_at') if isinstance(r1, dict) else None
s, r2 = csave('dd_g', '9000001', {'notes': 'Director note'}, loaded)
s3, r3 = csave('ad_g1', '9000001', {'dcpGoals': 4, 'notes': 'Late AD note'}, loaded)
check('035 two leaders editing different fields keep both changes', s3 == 200 and r3['fields'].get('dcpGoals') == 4
      and r3['fields'].get('notes') == 'Director note' and r3.get('late') == ['notes'], str(r3)[:200])
kept4 = sql("select count(*) n from hdg_sync_private.superseded_edits where table_name = 'hdg_club_leader_fields'")
check('035 the late value is set aside, not lost', kept4 and int(kept4[0]['n']) >= 1, str(kept4))
for role, club in (('ad_g1', '9000002'), ('cross', '9000004'), ('officer', '9000001'), ('member', '9000001'),
                   ('dd_k', '9000001'), ('past_ad', '9000002'), ('signed_out', '9000001')):
    s, _ = csave(role, club, {'notes': 'x'}, '2999-01-01T00:00:00Z')
    check(f'035 {role} cannot save fields of club {club}', s != 200, str(s))
s, _ = csave('admin', '9000001', {'bad name!': 1})
check('035 field names are checked', s != 200, str(s))
s, _ = request('POST', '/rest/v1/hdg_club_leader_fields', KEY, T['dd_g'], {'club_number': '9000001', 'year_start': 2026, 'field': 'x', 'value': 1})
check('035 nobody writes club fields around the save function', s >= 400, str(s))
s, r5 = csave('admin', '9000001', {'aliases': None}, '2999-01-01T00:00:00Z')
check('035 a field can be removed', s == 200 and 'aliases' not in r5.get('fields', {}), str(r5)[:160])
h4 = sql("select count(*) n from hdg_sync_private.edit_history where table_name = 'hdg_club_leader_fields'")
check('035 every change is in the edit history', h4 and int(h4[0]['n']) >= 8, str(h4))
sql("delete from public.hdg_club_leader_fields")

# 036. Stage 5: saved meetings only in the shared record are copied to hdg_meetings, insert only.
sql("delete from public.hdg_meetings where meeting_id like 'agenda-09000001-2026-%' or meeting_id like 'agenda-09000003-2026-%'")
sql("insert into public.hdg_meetings(meeting_id, club_number, meeting_date, agenda) values "
    "('agenda-09000001-2026-10-02', '9000001', '2026-10-02', '{\"theme\": \"Saved in the table\"}')")
DB5 = {'meetingAgendaRecords': [
         {'id': 'agenda-09000001-2026-10-01', 'clubNumber': '09000001', 'meetingDate': '2026-10-01', 'theme': 'Old one', 'warnings': ['x']},
         {'id': 'agenda-09000001-2026-10-02', 'clubNumber': '09000001', 'meetingDate': '2026-10-02', 'theme': 'Shared copy'},
         {'id': 'agenda-09000003-2026-10-03', 'clubNumber': '09000003', 'meetingDate': '2026-10-03', 'theme': 'Division K'}],
       'meetingTools': {'agenda-09000001-2026-10-01': {'timerLog': [{'name': 'Synthetic', 'seconds': 300}], 'ballots': [], 'topics': []}}}
c5 = js(sql(f"select hdg_sync_private.copy_stage5('G', {lit(DB5)}) c")[0]['c'])
a5 = js(sql(f"select hdg_sync_private.copy_stage5('G', {lit(DB5)}) c")[0]['c'])
check('036 the copy adds each missing meeting once', c5.get('meetings') == 1 and a5.get('meetings') == 0, f'{c5} {a5}')
check('036 a meeting of another division is listed, not copied',
      [x.get('meeting') for x in c5.get('skipped', [])] == ['agenda-09000003-2026-10-03'], str(c5))
row = sql("select agenda, timer_log from public.hdg_meetings where meeting_id = 'agenda-09000001-2026-10-01'")
check('036 the copied meeting has its agenda and timer log, without the importer warnings',
      row and 'warnings' not in js(row[0]['agenda']) and js(row[0]['timer_log'])[0]['seconds'] == 300, str(row)[:160])
kept5 = sql("select agenda->>'theme' t from public.hdg_meetings where meeting_id = 'agenda-09000001-2026-10-02'")
check('036 a meeting already in the table is never changed', kept5 and kept5[0]['t'] == 'Saved in the table', str(kept5))
m5 = js(sql(f"select hdg_sync_private.compare_stage5('G', {lit(DB5)}) c")[0]['c'])
check('036 the compare shows equal, missing and changed meetings', m5.get('equal') == 1 and m5.get('missing') == []
      and m5.get('changed_in_table') == ['agenda-09000001-2026-10-02'], str(m5))
priv5 = sql("select bool_or(has_function_privilege(r.rolname, p.oid, 'execute')) x from pg_roles r, pg_proc p "
            "where r.rolname in ('anon','authenticated','service_role') and p.proname in ('copy_stage5','compare_stage5','stage5_expected')")
check('036 no app role can run the copy or compare', priv5 and not priv5[0]['x'], str(priv5))
sql("delete from public.hdg_meetings where meeting_id like 'agenda-09000001-2026-%'")

# 037. Stage 6: download only what changed since the last visit, within each reader's own rights.
since = sql("select (now() - interval '1 second')::text t")[0]['t']
sql("insert into public.hdg_club_leader_fields(club_number, year_start, field, value) values "
    "('9000001', 2026, 't37', '\"G change\"'), ('9000004', 2026, 't37', '\"K change\"')")
gone = sql("select id::text i from public.hdg_club_leader_fields where club_number = '9000001' and field = 't37'")[0]['i']
sql("delete from public.hdg_club_leader_fields where field = 't37' and club_number = '9000001'")
def changes(role, since_at=since):
    s, r = rpc('hdg_changes_since', T[role], {'p_since': since_at})
    if s != 200 or not isinstance(r, dict):
        return s, set(), set()
    rows = {(x['club_number'], x['field']) for x in r.get('rows', {}).get('hdg_club_leader_fields', [])}
    removed = {x['key'] for x in r.get('removed', []) if x.get('table') == 'hdg_club_leader_fields'}
    return s, rows, removed
s, rows, removed = changes('dd_g')
check('037 a leader gets the removal in their division since their last visit', s == 200 and gone in removed, f'{s} {removed}')
s, rows, removed = changes('dd_k')
check('037 another division gets its own change and not the removal', s == 200 and rows == {('9000004', 't37')} and gone not in removed, f'{rows} {removed}')
for role in ('officer', 'member', 'outsider'):
    s, rows, removed = changes(role)
    check(f'037 {role} gets no leader club fields and no removals', s == 200 and not rows and not removed, f'{s} {rows} {removed}')
sql("insert into public.hdg_club_leader_fields(club_number, year_start, field, value) values ('9000001', 2026, 'island', '\"Test Island\"')")
s, rows, removed = changes('member')
check('037 a member gets a change to a member field', s == 200 and rows == {('9000001', 'island')}, f'{s} {rows}')
sql("delete from public.hdg_club_leader_fields where field = 'island'")
s, _ = rpc('hdg_changes_since', T['signed_out'], {'p_since': since})
check('037 signed out gets nothing', s != 200, str(s))
s, r = rpc('hdg_changes_since', T['dd_g'], {'p_since': '2020-01-01T00:00:00Z'})
check('037 a very old visit is told to load everything', s == 200 and r.get('full') is True, str(r)[:120])
sql("insert into public.hdg_meetings(meeting_id, club_number, meeting_date) values ('agenda-09000001-2026-12-29', '9000001', '2026-12-29')")
mcodes = lambda role: {x['meeting_id'] for x in (rpc('hdg_changes_since', T[role], {'p_since': since})[1] or {}).get('rows', {}).get('hdg_meetings', [])}
check('037 a changed meeting is listed by code for those who may open it',
      'agenda-09000001-2026-12-29' in mcodes('admin') and not mcodes('outsider'), f"{mcodes('admin')} {mcodes('outsider')}")
sql("delete from public.hdg_meetings where meeting_id = 'agenda-09000001-2026-12-29'")
sql("delete from public.hdg_club_leader_fields where field = 't37'")

# 038. Copy the leader roles the shared record lists (Area Directors, division team) into hdg_roles.
sql("insert into public.hdg_leader_records(kind,year_start,division_code,area_code,club_number,title,occurred_on) "
    "values('club_performance',2026,'G','G1','9000001','Stage 38 check','2026-09-05')")
g_rec = lambda role: any(x['title'] == 'Stage 38 check' for x in seen(role, 'hdg_leader_records?kind=eq.club_performance&select=title'))
check('038 before the copy a member reads no Division G leader records', not g_rec('member'))
DB38 = {'areas': [{'code': 'G2', 'director': ' test officer '}, {'code': 'G3', 'director': 'Nobody Synthetic'}],
        'leadershipTeams': [{'name': 'Test Member', 'role': 'Public Relations', 'scope': 'G', 'scopeType': 'division'},
                            {'name': 'Test Member K', 'role': 'Immediate Past Division N Director', 'scope': 'N', 'scopeType': 'past-division'},
                            {'name': 'Test Chair', 'role': 'Area Secretary', 'scope': 'G1', 'scopeType': 'area'},
                            {'name': 'Test Chair', 'role': 'Unsupported', 'scope': 'G', 'scopeType': 'unknown'}]}
c38 = js(sql(f"select hdg_sync_private.copy_leader_roles('G', 2026, {lit(DB38)}) c")[0]['c'])
again38 = js(sql(f"select hdg_sync_private.copy_leader_roles('G', 2026, {lit(DB38)}) c")[0]['c'])
check('038 the copy adds each matched role once', c38.get('added') == 4 and again38.get('added') == 0 and again38.get('already_there') == 4, f'{c38} {again38}')
nc = c38.get('not_copied', [])
check('038 entries that match no person or no role are listed, not guessed',
      len(nc) == 2 and {x['why'] for x in nc} == {'no matching person', 'no matching role'} and 'Nobody' not in str(nc), str(nc))
r38 = sql("select role, scope_code, title from public.hdg_roles where source = 'legacy' and source_at = '2027-01-01 00:00:00+00' order by role")
check('040 copied roles have the intended scopes and titles', [(x['role'], x['scope_code'], x['title']) for x in r38]
      == [('area_director', 'G2', None), ('area_team', 'G1', 'Area Secretary'),
          ('division_council', 'G', 'Public Relations'), ('division_team', 'G', 'Immediate Past Division N Director')], str(r38))
check('038 the council member now reads Division G leader records', g_rec('member'))
for account in ('chair', 'member_k'):
    check(f'040 team title alone gives {account} no leader records', not g_rec(account))
s, got = rpc('hdg_access_mode', T['member'])
check('038 access mode is unchanged by the new roles', s == 200 and got == 'member', f'{s} {got}')
priv38 = sql("select bool_or(has_function_privilege(r.rolname, 'hdg_sync_private.copy_leader_roles(text,int,jsonb)', 'execute')) x "
             "from pg_roles r where r.rolname in ('anon','authenticated','service_role')")
check('038 no app role can run the copy', priv38 and not priv38[0]['x'], str(priv38))
sql("delete from public.hdg_roles where source = 'legacy' and source_at = '2027-01-01 00:00:00+00'; "
    "delete from public.hdg_leader_records where title = 'Stage 38 check'")

# 039. Copy nicknames from the shared record into hdg_people (the shared record wins).
DB39 = {'memberships': [{'memberId': 'T0000003', 'nickname': ' Tess '}, {'memberId': 'T0000003', 'nickname': 'Tess'},
                        {'memberId': 'T0000002', 'nickname': 'Oz'}, {'memberId': 'T0000002', 'nickname': 'Ozzy'},
                        {'memberId': 'T9999999', 'nickname': 'Ghost'}, {'memberId': 'T0000001', 'nickname': ''}]}
c39 = js(sql(f"select hdg_sync_private.copy_nicknames({lit(DB39)}) c")[0]['c'])
again39 = js(sql(f"select hdg_sync_private.copy_nicknames({lit(DB39)}) c")[0]['c'])
check('039 the copy sets each nickname once', c39.get('changed') == 1 and again39.get('changed') == 0 and again39.get('already_same') == 1, f'{c39} {again39}')
check('039 two different nicknames or an unknown member are counted, not copied',
      c39.get('two_nicknames_not_copied') == 1 and c39.get('no_matching_person') == 1, str(c39))
nk = {x['ti_member_id']: x['nickname'] for x in sql("select ti_member_id, nickname from public.hdg_people where ti_member_id in ('T0000002','T0000003')")}
check('039 the nickname is copied trimmed, the mixed one is left alone', nk.get('T0000003') == 'Tess' and nk.get('T0000002') is None, str(nk))
h39 = sql("select count(*) n from hdg_sync_private.edit_history where table_name = 'hdg_people' and at > now() - interval '5 minutes'")
check('039 the change is in the edit history', h39 and int(h39[0]['n']) >= 1, str(h39))
priv39 = sql("select bool_or(has_function_privilege(r.rolname, 'hdg_sync_private.copy_nicknames(jsonb)', 'execute')) x "
             "from pg_roles r where r.rolname in ('anon','authenticated','service_role')")
check('039 no app role can run the copy', priv39 and not priv39[0]['x'], str(priv39))
sql("update public.hdg_people p set nickname = b.nickname from hdg_sync_private.nicknames_before_039 b "
    "where p.id = b.person_id and p.nickname is not distinct from b.copied; delete from hdg_sync_private.nicknames_before_039")

failed =[r for r in results if not r[0]]
for ok, name, detail in results:
    print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if not ok and detail else ''))
print(f'\n{len(results) - len(failed)}/{len(results)} access checks passed.')
sys.exit(1 if failed else 0)
